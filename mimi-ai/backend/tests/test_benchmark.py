import asyncio
import copy
from pathlib import Path
import sys
from datetime import datetime

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.config import Settings, DEEPSEEK_MODELS
from mimi.providers import Completion, ProviderUnavailable
from scripts.benchmark_text import benchmark


def fixture_factory(seen):
    class Provider:
        def __init__(self, settings):
            self.settings = settings
            self.remaining_calls = settings.max_calls

        async def complete(self, messages, tools, emit):
            if self.remaining_calls <= 0:
                raise ProviderUnavailable('LLM_DISABLED')
            self.remaining_calls -= 1
            seen.append((self.settings.model, copy.deepcopy(messages), copy.deepcopy(tools)))
            if messages[-1]['role'] == 'user':
                return Completion('', [{'id': 'fixture', 'type': 'function', 'function': {
                    'name': 'catalog', 'arguments': '{"service":"cinema"}'}}], self.settings.model, {})
            return Completion('Danh mục demo.', [], self.settings.model, {'total_tokens': 10})
    return Provider


def test_comparison_uses_identical_prompts_tools_and_fresh_sessions(monkeypatch):
    class FixedDateTime(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime.fromisoformat('2026-12-03T10:03:00+07:00').astimezone(tz)
    monkeypatch.setattr('mimi.session.datetime', FixedDateTime)
    seen = []
    tasks = [{'id': 'catalog', 'text': 'Xem phim demo.', 'expectedTool': 'catalog'}]
    settings = Settings(api_key='test-only', live_enabled=True, max_calls=4)
    report = asyncio.run(benchmark(settings, tasks, DEEPSEEK_MODELS, fixture_factory(seen)))
    assert len(seen) == 4 and report['remainingProcessCalls'] == 0
    assert seen[0][1:] == seen[2][1:]
    assert [r['requestedModel'] for r in report['tasks']] == list(DEEPSEEK_MODELS)
    assert all(not r['errors'] and r['expectedToolObserved'] for r in report['tasks'])
    assert report['thinking'] == 'disabled' and report['crossProviderEvidence'] is False


def test_comparison_request_limit_is_shared_across_both_models():
    seen = []
    tasks = [{'id': 'catalog', 'text': 'Xem phim demo.', 'expectedTool': 'catalog'}]
    settings = Settings(api_key='test-only', live_enabled=True, max_calls=3)
    report = asyncio.run(benchmark(settings, tasks, DEEPSEEK_MODELS, fixture_factory(seen)))
    assert len(seen) == 3 and report['remainingProcessCalls'] == 0
    assert sum(r['httpRequests'] for r in report['tasks']) == 3
    assert report['tasks'][1]['errors'] == ['LLM_DISABLED']
