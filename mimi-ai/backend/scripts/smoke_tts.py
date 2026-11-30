import asyncio
import base64
from dataclasses import replace
import json
from pathlib import Path
import sys
import time
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import Settings
from mimi.tts import SpeechSynthesizer, verify_d3, TtsUnavailable

SENTENCES = [
    'MiMi đây! Bạn muốn xem phim nào?',
    'Suất chiếu lúc mười chín giờ mười lăm, giá vé sáu mươi lăm nghìn đồng.',
    'Bạn chọn hai ghế liền nhau ở Cinestar Quốc Thanh nhé.',
    'Mình chưa xác nhận đặt vé. Bạn kiểm tra lại thông tin giúp mình nha.',
]


async def main():
    settings = replace(Settings.load(), tts_enabled=True)
    output = ROOT / 'artifacts' / 'tts'
    output.mkdir(parents=True, exist_ok=True)
    try:
        verify_d3(settings)
    except TtsUnavailable as exc:
        report = {'status': 'blocked', 'code': str(exc), 'synthesisRan': False}
        (output / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
        print(json.dumps(report))
        return 1
    engine = SpeechSynthesizer(settings)
    results = []
    try:
        for index, text in enumerate(SENTENCES):
            pcm = bytearray()
            first = None
            chunks = 0
            started = time.perf_counter()
            async def collect(kind, payload):
                nonlocal first, chunks
                if kind == 'audio.chunk':
                    if first is None:
                        first = time.perf_counter() - started
                    pcm.extend(base64.b64decode(payload['data']))
                    chunks += 1
            async with asyncio.timeout(120):
                await engine.stream(text, collect)
            elapsed = time.perf_counter() - started
            filename = output / f'mimi-d3-{index + 1:02}.wav'
            with wave.open(str(filename), 'wb') as audio:
                audio.setnchannels(1)
                audio.setsampwidth(2)
                audio.setframerate(48000)
                audio.writeframes(pcm)
            duration = len(pcm) / 96000
            results.append({'file': filename.name, 'text': text, 'firstAudioSeconds': first,
                            'elapsedSeconds': elapsed, 'audioSeconds': duration, 'chunks': chunks,
                            'rtfIncludingLoadAndPlaybackPacing': elapsed / duration})
    finally:
        await engine.close()
    report = {'status': 'technical-smoke-only', 'humanVoiceApproval': 'pending', 'results': results,
              'note': 'First request includes load and verification; subsequent requests reuse the worker. All include playback pacing.'}
    (output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
