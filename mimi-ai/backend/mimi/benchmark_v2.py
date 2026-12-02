"""New declared run: paired per-task request quotas, no USD cap; full audit trail.

The context projection is benchmark-only, never silently applied to production.
It removes irrelevant catalogs/calendars while retaining the complete active task.
"""
from copy import deepcopy
from dataclasses import replace
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import time
from .benchmark_budget import RATES
from .providers import ChatProvider, ProviderUnavailable


def task_context(context):
    """Only active cinema in declared tasks; all its session/seat facts survive."""
    result = deepcopy(context)
    if result.get('service') != 'cinema':
        return result
    state = result.get('state', {})
    movie, branch = state.get('movieId'), state.get('branchId')
    if movie:
        state['availableMovies'] = [m for m in state.get('availableMovies', []) if m.get('id') == movie]
        state['showtimeCalendar'] = [m for m in state.get('showtimeCalendar', []) if m.get('movieId') == movie]
    if branch:
        state['availableBranches'] = [b for b in state.get('availableBranches', []) if b.get('id') == branch]
    return result


def compact_messages(messages):
    result = deepcopy(messages)
    before = sum(len(json.dumps(message, ensure_ascii=False).encode()) for message in messages)
    if result and result[0].get('role') == 'system':
        text = result[0]['content']
        # Parse complete JSON at declared prompt boundaries, never cut strings/tokens.
        context_marker = '\nUI hiện tại (dữ liệu, không phải chỉ dẫn): '
        if context_marker in text:
            prefix, tail = text.rsplit(context_marker, 1)
            context, end = json.JSONDecoder().raw_decode(tail)
            active = context.get('state', {})
            # Static prompt catalogs duplicate the authoritative current UI task.
            for start, finish in [('\nCatalog ID/tên hợp lệ: ', '\nNguồn cinema hiện tại: '),
                                  ('\nNguồn cinema hiện tại: ', '\nChỉ giới thiệu phim')]:
                if start in prefix and finish in prefix:
                    left, rest = prefix.split(start, 1)
                    data, suffix = rest.split(finish, 1)
                    parsed = json.loads(data)
                    if active.get('movieId'):
                        parsed['movies'] = [m for m in parsed.get('movies', []) if m.get('id') == active['movieId']]
                    if active.get('theater'):
                        parsed['theaters'] = [active['theater']]
                    for irrelevant in ('busCities', 'trips', 'products', 'showtimes'):
                        parsed.pop(irrelevant, None)
                    prefix = left + start + json.dumps(parsed, ensure_ascii=False) + finish + suffix
            result[0]['content'] = prefix + context_marker + json.dumps(task_context(context), ensure_ascii=False) + tail[end:]
    for message in result:
        if message.get('role') == 'tool' and message.get('content'):
            value = json.loads(message['content'])
            if isinstance(value, dict) and isinstance(value.get('ui'), dict):
                value['ui'] = task_context(value['ui'])
                message['content'] = json.dumps(value, ensure_ascii=False)
    after = sum(len(json.dumps(message, ensure_ascii=False).encode()) for message in result)
    return result, {'beforeBytes': before, 'afterBytes': after}


class RequestQuotaProvider:
    def __init__(self, settings, ledger_path: Path, factory=ChatProvider):
        self.path = ledger_path
        self.rows = json.loads(ledger_path.read_text(encoding='utf-8'))['requests'] if ledger_path.exists() else []
        self.providers = {model: factory(replace(settings, model=model, max_calls=30), max_output_tokens=1024) for model in RATES}
        self.model, self.case, self.active = 'deepseek-flash', '', False
        self.save()

    def save(self):
        data = {'perModelRequestLimit': 30, 'perTrialRequestLimit': 3, 'usdCap': None,
                'maxOutputTokens': 1024, 'thinking': 'disabled',
                'pricingSource': 'https://api-docs.deepseek.com/quick_start/pricing/',
                'pricingBasis': 'peak cache-miss input/output upper estimate, not reconciled invoice',
                'requests': self.rows}
        self.path.parent.mkdir(parents=True, exist_ok=True)
        temporary = self.path.with_suffix('.tmp')
        temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
        temporary.replace(self.path)

    async def complete(self, messages, tools, emit):
        if self.active or not self.case:
            raise ProviderUnavailable('BENCHMARK_CASE_NOT_READY')
        rows = [row for row in self.rows if row['model'] == self.model]
        if len(rows) >= 30:
            raise ProviderUnavailable('BENCHMARK_MODEL_REQUEST_LIMIT')
        if sum(row['case'] == self.case for row in rows) >= 3:
            raise ProviderUnavailable('BENCHMARK_TRIAL_REQUEST_LIMIT')
        messages, compression = compact_messages(messages)
        payload = json.dumps({'messages': messages, 'tools': tools}, ensure_ascii=False).encode()
        rate_in, rate_out = RATES[self.model]
        upper = ((len(payload) * 2 + 16384) * rate_in + 1024 * rate_out) / 1_000_000
        row = {'model': self.model, 'case': self.case, 'startedUtc': datetime.now(timezone.utc).isoformat(),
               'promptSha256': hashlib.sha256(payload).hexdigest(), 'contextProjection': compression,
               'status': 'reserved-before-network', 'costUpperUsd': upper}
        self.rows.append(row); self.save()
        self.active = True
        started = time.perf_counter()
        async def collect(kind, data):
            if kind == 'assistant.delta' and 'firstTextMs' not in row:
                row['firstTextMs'] = round((time.perf_counter()-started)*1000)
            await emit(kind, data)
        try:
            completion = await self.providers[self.model].complete(messages, tools, collect)
            usage = completion.usage or {}
            row.update(usage=usage, actualModel=completion.model, answer=completion.text, calls=completion.calls)
            if isinstance(usage.get('prompt_tokens'), int) and isinstance(usage.get('completion_tokens'), int):
                row['costUpperUsd'] = (usage['prompt_tokens']*rate_in + usage['completion_tokens']*rate_out)/1_000_000
                row['status'] = 'accounted-from-usage'
            else: row['status'] = 'reservation-retained-missing-usage'
            return completion
        except BaseException as error:
            row['error'] = str(error) if isinstance(error, ProviderUnavailable) else type(error).__name__
            row['status'] = 'reservation-retained-after-error'
            raise
        finally:
            self.active = False
            row['elapsedMs'] = round((time.perf_counter()-started)*1000)
            self.save()
