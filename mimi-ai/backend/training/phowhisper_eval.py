"""Evaluate actual PhoWhisper worker on reviewed train/dev; no LLM or test access."""
import asyncio
import argparse
from dataclasses import replace
import json
from pathlib import Path
from time import perf_counter
import wave
from mimi.config import ROOT, Settings
from mimi.stt import create_transcriber, SttUnavailable
from .dataset import normalize, distance
from .decoder_bias import names


async def evaluate(device='cuda', backend='phowhisper', splits=('train', 'dev')):
    directory = ROOT / 'data/stt-training/export'
    engine = create_transcriber(replace(Settings(), stt_enabled=True, stt_backend=backend, phowhisper_device=device))
    reports = {}
    try:
        await engine.warmup()
        for split in splits:
            edits = words = hits = targets = extras = 0
            details = []
            for line in (directory / f'{split}.jsonl').read_text(encoding='utf-8').splitlines():
                row = json.loads(line)
                with wave.open(row['audio'], 'rb') as wav:
                    pcm = wav.readframes(wav.getnframes())
                queue = asyncio.Queue()
                for at in range(0, len(pcm), 3200):
                    queue.put_nowait(pcm[at:at + 3200])
                queue.put_nowait(None)
                endpoint_at = None
                start = perf_counter()
                async def emit(kind, payload):
                    nonlocal endpoint_at
                    if kind == 'input.end':
                        endpoint_at = perf_counter()
                try:
                    text = await engine.stream(queue, emit)
                except SttUnavailable as error:
                    if str(error) != 'STT_NO_SPEECH':
                        raise
                    text = ''
                end = perf_counter()
                ref, hyp = normalize(row['text']), normalize(text)
                expected, actual = names(row['text']), names(text)
                edits += distance(ref, hyp)
                words += len(ref)
                hits += len(expected & actual)
                targets += len(expected)
                extras += len(actual - expected)
                details.append({'promptId': row['promptId'], 'reference': row['text'], 'rawTranscript': text,
                                'processingMs': round((end - start) * 1000, 2),
                                'afterEndpointMs': round((end - (endpoint_at or start)) * 1000, 2),
                                'missedNames': sorted(expected - actual), 'falseNames': sorted(actual - expected)})
            result = {'utterances': len(details), 'werNormalized': edits / words,
                      'namesRecognized': hits, 'expectedNames': targets, 'falseNames': extras,
                      'meanAfterEndpointMs': round(sum(row['afterEndpointMs'] for row in details) / len(details), 2),
                      'details': details}
            reports[split] = result
            print(json.dumps({'split': split, **{k: v for k, v in result.items() if k != 'details'}}), flush=True)
            report = {'status': 'model-comparison-not-finetuned', 'engine': 'PhoWhisper-small' if backend == 'phowhisper' else 'VietASR',
                      'device': device if backend == 'phowhisper' else 'cpu', 'computeType': 'int8_float16' if device == 'cuda' and backend == 'phowhisper' else 'int8',
                      'testEvaluated': False, 'hints': None,
                      'scope': 'Actual persistent worker + Silero; WAV fed faster than realtime. After-endpoint time excludes human pause, LLM and TTS. Same speaker, small dataset; raw WER includes number-format differences.',
                      'splits': reports}
            (directory / f'{backend}-evaluation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    finally:
        await engine.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--backend', choices=['vietasr', 'phowhisper'], default='phowhisper')
    parser.add_argument('--split', choices=['train', 'dev'])
    args = parser.parse_args()
    asyncio.run(evaluate(backend=args.backend, splits=(args.split,) if args.split else ('train', 'dev')))
