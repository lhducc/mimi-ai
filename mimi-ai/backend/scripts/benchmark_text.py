"""Bounded paired DeepSeek benchmark. Live calls require explicit opt-in."""
import argparse
import asyncio
from dataclasses import replace
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import DEEPSEEK_MODELS, Settings
from mimi.providers import ChatProvider
from mimi.session import Session


class NoSpeech:
    ready = False


async def benchmark(settings, tasks, models, provider_factory=ChatProvider):
    if any(model not in DEEPSEEK_MODELS for model in models):
        raise ValueError('Only the approved DeepSeek models can be benchmarked')
    remaining = settings.max_calls
    rows = []
    for model in models:
        provider = provider_factory(replace(settings, provider='deepseek', model=model, max_calls=remaining))
        for task in tasks:
            if provider.remaining_calls <= 0:
                rows.append({'taskId': task['id'], 'requestedModel': model,
                             'errors': ['QUOTA_EXHAUSTED_BEFORE_TASK'], 'httpRequests': 0,
                             'qualityReview': 'not-run'})
                continue
            events = []
            started = time.perf_counter()
            first = None
            calls_before = provider.remaining_calls
            async def collect(event):
                nonlocal first
                events.append(event)
                if first is None and event['type'] == 'assistant.delta':
                    first = time.perf_counter() - started
            session = Session(collect, provider, NoSpeech(), settings)
            try:
                await session.receive(json.dumps({'version': 1, 'type': 'turn.text',
                                                   'turnId': task['id'], 'text': task['text']}))
                await session.task
                tools = [{'name': e['name'], 'ok': e['ok']} for e in events if e['type'] == 'tool.result']
                expected = task['expectedTool']
                rows.append({
                    'taskId': task['id'], 'requestedModel': model,
                    'elapsedSeconds': time.perf_counter() - started, 'firstTextSeconds': first,
                    'httpRequests': calls_before - provider.remaining_calls,
                    'expectedTool': expected, 'toolResults': tools,
                    'expectedToolObserved': any(t['name'] == expected and t['ok'] for t in tools)
                                            if expected else not tools,
                    'errors': [e['code'] for e in events if e['type'] == 'error'],
                    'usage': [{'model': e['model'], 'usage': e['usage']} for e in events if e['type'] == 'llm.usage'],
                    'answer': [e['text'] for e in events if e['type'] == 'assistant.final'],
                    'qualityReview': 'pending-human-review',
                })
            finally:
                await session.close()
        # Share one process quota across both models, including every tool round.
        remaining = provider.remaining_calls
    fixture = ROOT.parent / 'fixtures' / 'services.json'
    task_bytes = json.dumps(tasks, ensure_ascii=False, sort_keys=True).encode()
    return {
        'provider': 'deepseek', 'requestedModels': list(models), 'thinking': 'disabled',
        'createdAtUtc': datetime.now(timezone.utc).isoformat(),
        'maxOutputTokensPerRequest': 512, 'initialProcessCallLimit': settings.max_calls,
        'remainingProcessCalls': remaining, 'catalogVersion': 'mimi-sandbox-v1',
        'catalogSha256': hashlib.sha256(fixture.read_bytes()).hexdigest(),
        'tasksSha256': hashlib.sha256(task_bytes).hexdigest(),
        'scope': 'text only, one run per task/model; no STT/TTS; no p95/quality/cost verdict',
        'crossProviderEvidence': False, 'tasks': rows,
    }


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--limit', type=int, default=1)
    choice = parser.add_mutually_exclusive_group()
    choice.add_argument('--compare', action='store_true', help='Run identical tasks on Flash and Pro')
    choice.add_argument('--model', choices=DEEPSEEK_MODELS)
    args = parser.parse_args()
    settings = Settings.load()
    if not args.live or not settings.llm_ready or settings.max_calls < 1:
        print('Blocked: requires --live, paid API opt-in, DEEPSEEK_API_KEY and a process call limit.')
        return 1
    tasks = json.loads((ROOT / 'benchmarks' / 'tasks.json').read_text(encoding='utf-8'))
    if not 1 <= args.limit <= len(tasks):
        parser.error('--limit must be between 1 and the task count')
    models = DEEPSEEK_MODELS if args.compare else (args.model or settings.model,)
    report = await benchmark(settings, tasks[:args.limit], models)
    output = ROOT / 'artifacts' / 'benchmarks'
    output.mkdir(parents=True, exist_ok=True)
    destination = output / f'deepseek-{time.time_ns()}.json'
    destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Saved text benchmark:', destination.name)
    for row in report['tasks']:
        print(json.dumps({key: row[key] for key in ('requestedModel', 'taskId', 'errors', 'httpRequests')}))
    print('Remaining shared request quota:', report['remainingProcessCalls'])
    return 0 if all(not r['errors'] for r in report['tasks']) else 1


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
