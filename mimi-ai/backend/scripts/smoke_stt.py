"""Offline STT on approved local fixtures, including changed partials."""
import asyncio
import argparse
from dataclasses import replace
import json
from pathlib import Path
import sys
import time
import wave
import numpy as np
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import Settings
from mimi.stt import VietAsr, verify_stt


def pcm16(path):
    with wave.open(str(path), 'rb') as audio:
        if audio.getsampwidth() != 2 or audio.getnchannels() != 1:
            raise ValueError('Expected mono PCM16 fixture')
        rate = audio.getframerate()
        samples = np.frombuffer(audio.readframes(audio.getnframes()), dtype='<i2').astype(np.float32)
    if rate != 16000:
        from math import gcd
        divisor = gcd(rate, 16000)
        samples = resample_poly(samples, 16000 // divisor, rate // divisor)
    return np.clip(np.rint(samples), -32768, 32767).astype('<i2').tobytes()


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--automatic', action='store_true')
    automatic = parser.parse_args().automatic
    settings = replace(Settings.load(), stt_enabled=True)
    verify_stt(settings.stt_model_dir)
    engine = VietAsr(settings)
    rows = []
    sources = sorted((ROOT / 'artifacts' / 'tts').glob('mimi-d3-*.wav'))
    if not sources:
        raise RuntimeError('No local speech fixtures available')
    try:
        for path in sources:
            pcm = pcm16(path)
            if automatic:
                pcm += b'\0\0' * 32000
            queue = asyncio.Queue(maxsize=64)
            events = []
            started = time.perf_counter()
            async def emit(kind, payload):
                events.append({'type': kind, 'text': payload.get('text', ''), 'elapsedSeconds': time.perf_counter() - started})
            async def feed():
                for start in range(0, len(pcm), 3200):
                    await queue.put(pcm[start:start + 3200])
                if not automatic:
                    await queue.put(None)
            producer = asyncio.create_task(feed())
            try:
                async with asyncio.timeout(60):
                    text = await engine.stream(queue, emit)
                    if not automatic:
                        await producer
            finally:
                producer.cancel()
            rows.append({'file': path.name, 'audioSeconds': len(pcm) / 32000,
                         'elapsedSeconds': time.perf_counter() - started, 'text': text, 'partials': events})
    finally:
        await engine.close()
    output = ROOT / 'artifacts' / 'stt'
    output.mkdir(parents=True, exist_ok=True)
    report = {'status': 'technical-smoke-only', 'offline': True, 'realTimePacing': False,
              'automaticEndpointing': automatic, 'manualEndSent': not automatic,
              'source': 'synthetic d3 audio; not an accuracy benchmark or live microphone test',
              'results': rows}
    (output / ('automatic-report.json' if automatic else 'report.json')).write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, ensure_ascii=True, indent=2))


if __name__ == '__main__':
    asyncio.run(main())
