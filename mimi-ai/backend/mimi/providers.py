"""DeepSeek Flash/Pro through one bounded streaming contract."""
import json
from dataclasses import dataclass
import httpx
from .config import Settings


class ProviderUnavailable(Exception):
    pass


@dataclass
class Completion:
    text: str
    calls: list[dict]
    model: str
    usage: dict


class ChatProvider:
    def __init__(self, settings: Settings, transport=None, *, max_output_tokens=512):
        if max_output_tokens not in (512, 1024):
            raise ValueError('Unsupported output token setting')
        self.max_output_tokens = max_output_tokens
        self.settings = settings
        self.remaining_calls = settings.max_calls
        self.transport = transport

    async def complete(self, messages, tools, emit):
        s = self.settings
        if s.provider not in ('disabled', 'deepseek'):
            raise ProviderUnavailable('LLM_PROVIDER_NOT_ALLOWED')
        if not s.llm_ready or self.remaining_calls == 0:
            raise ProviderUnavailable('LLM_DISABLED')
        # Decrement before the await: all concurrent sessions share this process quota.
        # -1 explicitly disables the local request quota; paid opt-in still applies.
        if self.remaining_calls > 0:
            self.remaining_calls -= 1
        base = 'https://api.deepseek.com'
        payload = {'model': s.model, 'messages': messages, 'tools': tools,
                   'stream': True, 'stream_options': {'include_usage': True},
                   'max_tokens': self.max_output_tokens}
        # Keep the same mode for both models in the initial comparison.
        payload['thinking'] = {'type': 'disabled'}
        text, calls, usage, actual_model = '', {}, {}, s.model
        bytes_read = 0
        completed = False
        async with httpx.AsyncClient(timeout=httpx.Timeout(45, connect=10),
                                     transport=self.transport, follow_redirects=False) as client:
            async with client.stream('POST', base + '/chat/completions', json=payload,
                                     headers={'Authorization': 'Bearer ' + s.api_key}) as response:
                if response.status_code != 200:
                    # Never surface provider error bodies or request headers to a browser/log.
                    raise ProviderUnavailable('LLM_HTTP_' + str(response.status_code))
                async for line in response.aiter_lines():
                    bytes_read += len(line.encode())
                    if bytes_read > 256_000 or len(line) > 64_000:
                        raise ProviderUnavailable('LLM_RESPONSE_TOO_LARGE')
                    if not line.startswith('data:'):
                        continue
                    data = line[5:].strip()
                    if data == '[DONE]':
                        completed = True
                        break
                    chunk = json.loads(data)
                    actual_model = chunk.get('model', actual_model)
                    usage = chunk.get('usage') or usage
                    for choice in chunk.get('choices', []):
                        if choice.get('finish_reason') == 'length':
                            raise ProviderUnavailable('LLM_OUTPUT_TRUNCATED')
                        delta = choice.get('delta', {})
                        if content := delta.get('content'):
                            text += content
                            if len(text) > 8000:
                                raise ProviderUnavailable('LLM_RESPONSE_TOO_LARGE')
                            await emit('assistant.delta', {'text': content})
                        for fragment in delta.get('tool_calls', []):
                            index = fragment.get('index', 0)
                            if index not in calls:
                                if len(calls) >= 4:
                                    raise ProviderUnavailable('TOO_MANY_TOOLS')
                                calls[index] = {'id': '', 'type': 'function',
                                                'function': {'name': '', 'arguments': ''}}
                            call = calls[index]
                            call['id'] += fragment.get('id', '')
                            for key in ('name', 'arguments'):
                                call['function'][key] += fragment.get('function', {}).get(key, '')
        if not completed:
            raise ProviderUnavailable('LLM_STREAM_INTERRUPTED')
        ordered = [calls[k] for k in sorted(calls)]
        if any(not c['id'] or not c['function']['name'] for c in ordered):
            raise ProviderUnavailable('INVALID_TOOL_CALL')
        return Completion(text, ordered, actual_model, usage)
