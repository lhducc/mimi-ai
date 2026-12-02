"""Persistent, conservative USD cap for the explicitly opted-in benchmark only."""
from dataclasses import replace
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import time
from .providers import ChatProvider, ProviderUnavailable

# Official peak, uncached prices per1M tokens, checked2026-12-02.
# https://api-docs.deepseek.com/quick_start/pricing/
RATES = {'deepseek-flash': (0.30, 1.20), 'deepseek-v4-pro': (1.32, 3.96)}


class BenchmarkBudget:
    def __init__(self, path: Path, cap=0.90):
        if not 0 < cap <= 0.90:
            raise ValueError('Benchmark keeps at least USD0.10 headroom below user USD1 maximum')
        self.path, self.cap = path, cap
        self.rows = json.loads(path.read_text(encoding='utf-8'))['requests'] if path.exists() else []
        self.save()

    @property
    def spent(self):
        return sum(row['chargedUpperUsd'] for row in self.rows)

    def save(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        data = {'capUsd': self.cap, 'userMaximumUsd': 1.0, 'spentUpperUsd': self.spent,
                'pricingSource': 'https://api-docs.deepseek.com/quick_start/pricing/',
                'pricingBasis': 'peak uncached input, peak output; actual bill may be lower',
                'ratesPerMillion': RATES, 'requests': self.rows}
        temporary = self.path.with_suffix('.tmp')
        temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
        temporary.replace(self.path)

    def reserve(self, model, messages, tools, case):
        if model not in RATES:
            raise ProviderUnavailable('BENCHMARK_MODEL_NOT_APPROVED')
        payload = json.dumps({'messages': messages, 'tools': tools}, ensure_ascii=False).encode('utf-8')
        # UTF8 byte bound plus generous chat/tool envelope overhead. No text/image
        # input or hidden thinking beyond this512-token non-thinking contract.
        input_bound = len(payload) * 2 + 16384
        rate_in, rate_out = RATES[model]
        reserved = (input_bound * rate_in + 512 * rate_out) / 1_000_000
        if len(self.rows) >= 80 or self.spent + reserved > self.cap:
            raise ProviderUnavailable('BENCHMARK_BUDGET_LIMIT')
        row = {'model': model, 'case': case, 'startedUtc': datetime.now(timezone.utc).isoformat(),
               'promptSha256': hashlib.sha256(payload).hexdigest(), 'inputTokenBound': input_bound,
               'reservedUsd': reserved, 'chargedUpperUsd': reserved, 'status': 'reserved-before-network'}
        self.rows.append(row)
        self.save()  # A crash/restart never refunds an unaccounted network attempt.
        return row

    def finish(self, row, completion=None, error=None):
        if completion is not None:
            usage = completion.usage or {}
            prompt, output = usage.get('prompt_tokens'), usage.get('completion_tokens')
            if isinstance(prompt, int) and isinstance(output, int) and 0 <= prompt <= row['inputTokenBound'] and 0 <= output <= 512:
                rate_in, rate_out = RATES[row['model']]
                row['chargedUpperUsd'] = (prompt * rate_in + output * rate_out) / 1_000_000
                row['status'] = 'accounted-from-usage-at-conservative-rates'
            else:
                row['status'] = 'full-reservation-retained-missing-or-unexpected-usage'
            row.update(actualModel=completion.model, usage=usage, calls=completion.calls, answer=completion.text)
        if error:
            row.update(status='full-reservation-retained-after-error', error=error)
        self.save()


class BudgetedProvider:
    def __init__(self, settings, budget, provider_factory=ChatProvider):
        self.settings, self.budget = settings, budget
        self.providers = {model: provider_factory(replace(settings, model=model, max_calls=80)) for model in RATES}
        self.model, self.case = 'deepseek-flash', 'not-assigned'
        self.active = False

    async def complete(self, messages, tools, emit):
        if self.active or self.case == 'not-assigned':
            raise ProviderUnavailable('BENCHMARK_CASE_NOT_READY')
        row = self.budget.reserve(self.model, messages, tools, self.case)
        self.active = True
        started = time.perf_counter()
        async def capture(kind, payload):
            if kind == 'assistant.delta' and 'firstModelTextMs' not in row:
                row['firstModelTextMs'] = round((time.perf_counter() - started) * 1000)
            await emit(kind, payload)
        try:
            result = await self.providers[self.model].complete(messages, tools, capture)
            self.budget.finish(row, completion=result)
            return result
        except BaseException as error:
            self.budget.finish(row, error=str(error) if isinstance(error, ProviderUnavailable) else type(error).__name__)
            raise
        finally:
            row['elapsedMs'] = round((time.perf_counter() - started) * 1000)
            self.active = False
            self.budget.save()
