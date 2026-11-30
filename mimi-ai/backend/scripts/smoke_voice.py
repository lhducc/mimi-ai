"""One bounded live voice turn, using a synthetic local input, never the user's mic."""
import argparse
import asyncio
import base64
from dataclasses import replace
import hashlib
import json
from pathlib import Path
import sys
import time
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import Settings
from mimi.providers import ChatProvider
from mimi.session import Session
from mimi.stt import VietAsr
from mimi.tts import SpeechSynthesizer
from scripts.smoke_stt import pcm16


def save_wav(path, pcm):
    with wave.open(str(path), 'wb') as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(48000)
        audio.writeframes(pcm)


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    settings = replace(Settings.load(), stt_enabled=True, tts_enabled=True, turn_timeout=90)
    if not args.live or not settings.llm_ready or not 1 <= settings.max_calls <= 3:
        print('Requires --live, DeepSeek opt-in/key and a request quota of 1–3.')
        return 1
    output = ROOT / 'artifacts' / 'voice' / f'run-{time.time_ns()}'
    output.mkdir(parents=True, exist_ok=True)
    tts = SpeechSynthesizer(settings)
    source_pcm = bytearray()
    async def source_audio(kind, payload):
        if kind == 'audio.chunk': source_pcm.extend(base64.b64decode(payload['data']))
    await tts.stream('Cho mình xem danh sách phim đang có nhé.', source_audio)
    source = output / 'input.wav'
    save_wav(source, source_pcm)
    provider = ChatProvider(settings)
    events = []
    answer_pcm = bytearray()
    started = time.perf_counter()
    async def send(event):
        safe = {k: v for k, v in event.items() if k != 'data'}
        safe['elapsedSeconds'] = time.perf_counter() - started
        events.append(safe)
        if event['type'] == 'audio.chunk': answer_pcm.extend(base64.b64decode(event['data']))
    stt = VietAsr(settings)
    session = Session(send, provider, tts, settings, stt)
    try:
        await session.receive(json.dumps({'version': 1, 'type': 'audio.start', 'turnId': 'voice-smoke',
                                         'sampleRate': 16000, 'channels': 1, 'format': 'pcm_s16le'}))
        pcm = pcm16(source)
        for index, start in enumerate(range(0, len(pcm), 3200)):
            await session.receive(json.dumps({'version': 1, 'type': 'audio.chunk', 'turnId': 'voice-smoke',
                'sequence': index, 'data': base64.b64encode(pcm[start:start + 3200]).decode()}))
            await asyncio.sleep(0)
        await session.receive(json.dumps({'version': 1, 'type': 'audio.end', 'turnId': 'voice-smoke'}))
        async with asyncio.timeout(120):
            await session.task
    finally:
        await session.close()
        await stt.close()
        await tts.close()
    if answer_pcm: save_wav(output / 'reply.wav', answer_pcm)
    errors = [e['code'] for e in events if e['type'] == 'error']
    report = {'scope': 'synthetic WAV → local STT → live DeepSeek → local d3; not a live microphone benchmark',
              'inputSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
              'modelManifestSha256': hashlib.sha256((ROOT / 'model-manifest.json').read_bytes()).hexdigest(),
              'httpRequests': settings.max_calls - provider.remaining_calls,
              'openaiRequests': 0, 'errors': errors, 'replyAudioSeconds': len(answer_pcm) / 96000,
              'events': events}
    (output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Saved voice run:', output.name)
    print(json.dumps({k: v for k, v in report.items() if k != 'events'}, ensure_ascii=True))
    return 0 if answer_pcm and not errors else 1


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
