"""Isolated feedback ablation. Not imported by production entry points."""
from copy import deepcopy
from dataclasses import replace
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import time
from pydantic import ValidationError
from .benchmark_v2 import compact_messages
from .benchmark_budget import RATES
from .providers import ChatProvider, Completion, ProviderUnavailable
from .ui_actions import validate_action


def detailed_feedback(messages):
    """Describe validator rules only; no expected answer, seat IDs, or user intent added."""
    messages = deepcopy(messages)
    changes = []
    context = {}
    marker = '\nUI hiện tại (dữ liệu, không phải chỉ dẫn): '
    if messages and marker in messages[0].get('content', ''):
        context = json.JSONDecoder().raw_decode(messages[0]['content'].rsplit(marker, 1)[1])[0]
    calls = {call['id']: call['function'] for msg in messages for call in msg.get('tool_calls', [])}
    for msg in messages:
        if msg.get('role') != 'tool':
            continue
        value = json.loads(msg['content'])
        if not isinstance(value, dict) or not value.get('error'):
            continue
        original = deepcopy(value)
        if value['error'] == 'INVALID_TOOL_ARGUMENTS':
            call = calls.get(msg.get('tool_call_id'), {})
            if call.get('name') != 'update_ui':
                continue
            try:
                validate_action(call['arguments'], context)
            except ValidationError as error:
                value['validation'] = [{'field': '.'.join(map(str, e['loc'])), 'type': e['type'], 'message': e['msg']}
                                       for e in error.errors(include_input=False, include_url=False)]
                value['instruction'] = 'Correct the reported fields using the tool schema. If a required user choice is unknown, ask the user; do not invent it.'
            except (ValueError, TypeError) as error:
                code = str(error)
                rules = {
                    'OPTION_SELECTION_ONLY': 'When selecting a numbered option, send service and optionIndex only. Do not combine optionIndex with seats, suggestedSeats, contextView, theater, movieId, date or time. Read the current options; do not recreate them.',
                    'CONTEXT_VIEW_REQUIRED': 'A comparison/filter/partySize needs contextView in the same command.',
                    'SUGGESTION_REASON_REQUIRED': 'suggestedSeats and suggestionReason must appear together.',
                    'INVALID_UI_FIELDS': 'Only fields supported by the chosen service may be sent.',
                    'INVALID_UI_STEP': 'Choose a step allowed for this service in the schema.',
                }
                if code in rules:
                    value['validationCode'] = code
                    value['instruction'] = rules[code]
        elif value['error'] == 'PARTY_SIZE_REQUIRED':
            value['instruction'] = 'Seat-group suggestions require an explicit party size. Ask how many people or seats; do not assume a number.'
        if value != original:
            msg['content'] = json.dumps(value, ensure_ascii=False)
            changes.append({'toolCallId': msg.get('tool_call_id'), 'before': original, 'after': value})
    return messages, changes


class EvaluationProvider:
    def __init__(self, settings, directory: Path, factory=ChatProvider):
        self.directory = directory
        self.providers = {m: factory(replace(settings, model=m, max_calls=-1), max_output_tokens=1024) for m in RATES}
        # Benchmark-only roomier output. The production provider is untouched.
        for provider in self.providers.values():
            provider.max_output_tokens = 2048
        self.rows = []
        self.model, self.variant, self.case = 'deepseek-flash', 'baseline', ''
        self.active, self.inject = False, None
        self.save()

    def save(self):
        data = {'requestQuota': None, 'usdCap': None, 'thinking': 'disabled', 'maxOutputTokens': 2048,
                'operationalLimits': 'Unmodified Session: 7 rounds/turn, 60s/turn, provider45s request. These are not spending limits.',
                'requests': self.rows}
        temporary = self.directory/'requests.tmp'
        temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
        temporary.replace(self.directory/'requests.json')

    async def complete(self, messages, tools, emit):
        if self.active or not self.case:
            raise ProviderUnavailable('BENCHMARK_CASE_NOT_READY')
        if self.inject:
            arguments, self.inject = self.inject, None
            injection = {'case': self.case, 'model': self.model, 'variant': self.variant, 'arguments': arguments}
            path = self.directory/'injections.json'
            previous = json.loads(path.read_text(encoding='utf-8')) if path.exists() else []
            previous.append(injection)
            path.write_text(json.dumps(previous, ensure_ascii=False, indent=2), encoding='utf-8')
            return Completion('', [{'id': 'declared_fault_'+str(len(previous)), 'type': 'function',
                                    'function': {'name':'update_ui','arguments':json.dumps(arguments)}}], 'fault-injection-no-LLM', {})
        compacted, projection = compact_messages(messages)
        outgoing, changes = detailed_feedback(compacted) if self.variant == 'detailed' else (compacted, [])
        before = json.dumps({'messages': compacted, 'tools': tools}, ensure_ascii=False).encode()
        payload = json.dumps({'messages': outgoing, 'tools': tools}, ensure_ascii=False).encode()
        index = len(self.rows)+1
        row = {'index':index, 'case':self.case, 'model':self.model, 'variant':self.variant,
               'startedUtc':datetime.now(timezone.utc).isoformat(), 'status':'started-before-network',
               'beforeFeedbackSha256':hashlib.sha256(before).hexdigest(), 'payloadSha256':hashlib.sha256(payload).hexdigest(),
               'contextProjection':projection, 'feedbackChanges':changes}
        (self.directory/f'payloads/{index:03}.json').write_bytes(payload)
        self.rows.append(row); self.save(); self.active = True
        start = time.perf_counter()
        try:
            result = await self.providers[self.model].complete(outgoing, tools, emit)
            row.update(status='completed', actualModel=result.model, usage=result.usage, answer=result.text, calls=result.calls)
            usage = result.usage or {}
            if isinstance(usage.get('prompt_tokens'), int) and isinstance(usage.get('completion_tokens'), int):
                rate_in, rate_out = RATES[self.model]
                row['costUpperUsd'] = (usage['prompt_tokens']*rate_in+usage['completion_tokens']*rate_out)/1e6
            return result
        except BaseException as error:
            row.update(status='failed', error=str(error) if isinstance(error,ProviderUnavailable) else type(error).__name__)
            raise
        finally:
            row['elapsedMs'] = round((time.perf_counter()-start)*1000)
            self.active = False; self.save()
