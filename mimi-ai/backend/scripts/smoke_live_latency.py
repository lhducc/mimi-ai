"""One synthetic, realtime-paced microphone turn against the bounded local server."""
import argparse
import asyncio
import base64
import json
from pathlib import Path
import sys
import time
import urllib.request
import wave
from websockets.asyncio.client import connect

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.smoke_stt import pcm16


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    if not parser.parse_args().live:
        raise SystemExit('Requires --live; consumes the running server’s finite DeepSeek quota.')
    with urllib.request.urlopen('http://127.0.0.1:8765/api/health') as response:
        health = json.load(response)
    if not all(health.get('modelsLoaded', {}).values()):
        raise RuntimeError('Wait for STT/TTS preloading before measuring')
    output = ROOT / 'artifacts' / 'latency' / f'live-{time.time_ns()}'
    output.mkdir(parents=True)
    events, source = [], bytearray()
    async with connect('ws://127.0.0.1:8765/api/session', origin='http://localhost:5173') as ws:
        await ws.recv()
        await ws.send(json.dumps({'version': 1, 'type': 'turn.speak', 'turnId': 'source', 'text': 'Xin chào MiMi.'}))
        while True:
            event = json.loads(await asyncio.wait_for(ws.recv(), 65))
            if event['type'] == 'error': raise RuntimeError(event['code'])
            if event['type'] == 'audio.chunk': source.extend(base64.b64decode(event['data']))
            if event['type'] == 'turn.end': break
        with wave.open(str(output / 'input.wav'), 'wb') as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(48000)
            wav.writeframes(source)
        pcm = pcm16(output / 'input.wav')
        started = time.perf_counter()
        input_end = None
        async def feed():
            nonlocal input_end
            await ws.send(json.dumps({'version': 1, 'type': 'audio.start', 'turnId': 'voice',
                                      'sampleRate': 16000, 'channels': 1, 'format': 'pcm_s16le'}))
            for index, at in enumerate(range(0, len(pcm) + 64000, 3200)):
                part = pcm[at:at + 3200] if at < len(pcm) else b'\0\0' * 1600
                await ws.send(json.dumps({'version': 1, 'type': 'audio.chunk', 'turnId': 'voice',
                                          'sequence': index, 'data': base64.b64encode(part).decode()}))
                if input_end is None and at + 3200 >= len(pcm):
                    input_end = time.perf_counter() - started
                await asyncio.sleep(len(part) / 32000)
        feeder = asyncio.create_task(feed())
        try:
            while True:
                event = json.loads(await asyncio.wait_for(ws.recv(), 65))
                event['observedMs'] = round((time.perf_counter() - started) * 1000)
                events.append({k: v for k, v in event.items() if k != 'data'})
                if event['type'] == 'input.end':
                    feeder.cancel()
                if event['type'] == 'turn.end': break
        finally:
            feeder.cancel()
            await asyncio.gather(feeder, return_exceptions=True)
    report = {'scope': 'one synthetic d3 greeting, realtime-paced input → VietASR → live DeepSeek → d3; not a human microphone benchmark',
              'lastSourceChunkSentMs': round(input_end * 1000) if input_end is not None else None,
              'firstTranscriptMs': next((e['observedMs'] for e in events if e['type'] == 'transcript.final'), None),
              'firstAudioMs': next((e['observedMs'] for e in events if e['type'] == 'audio.chunk'), None),
              'errors': [e['code'] for e in events if e['type'] == 'error'], 'events': events}
    (output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: v for k, v in report.items() if k != 'events'}, indent=2))
    print('Saved:', output / 'report.json')
    return 1 if report['errors'] or report['firstAudioMs'] is None else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
