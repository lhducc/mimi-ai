"""Offline cold/warm timings on the pinned models; no paid API or microphone."""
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
from mimi.tts import SpeechSynthesizer
from mimi.stt import VietAsr
from mimi.session import Session
from mimi.providers import Completion
from scripts.smoke_stt import pcm16


async def main():
    settings = replace(Settings(), tts_enabled=True, stt_enabled=True)
    tts, stt = SpeechSynthesizer(settings), VietAsr(settings)
    output = ROOT / 'artifacts' / 'latency' / f'run-{time.time_ns()}'
    output.mkdir(parents=True)
    report = {'scope': 'offline pinned d3/VietASR; synthetic input and deterministic LLM; no live microphone or paid API',
              'tts': [], 'stt': []}
    try:
        for i in range(3):
            start, first, pcm = time.perf_counter(), None, bytearray()
            async def audio(kind, payload):
                nonlocal first
                if kind == 'audio.chunk':
                    if first is None: first = time.perf_counter() - start
                    pcm.extend(base64.b64decode(payload['data']))
            await tts.stream('MiMi đây! Bạn cần mình giúp gì?', audio)
            report['tts'].append({'warm': i > 0, 'firstAudioSeconds': first,
                                  'elapsedIncludingPlaybackPacing': time.perf_counter() - start,
                                  'workerPid': tts.worker.process.pid})
            with wave.open(str(output / f'reply-{i}.wav'), 'wb') as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(48000)
                wav.writeframes(pcm)
        source = pcm16(output / 'reply-0.wav') + b'\0\0' * 24000
        for i in range(2):
            queue = asyncio.Queue()
            for at in range(0, len(source), 3200): queue.put_nowait(source[at:at + 3200])
            queue.put_nowait(None)
            start = time.perf_counter()
            async def ignore(*args): pass
            text = await stt.stream(queue, ignore)
            report['stt'].append({'warm': i > 0, 'unpacedFileSeconds': time.perf_counter() - start,
                                  'transcript': text, 'workerPid': stt.worker.process.pid})
        events = []
        class Provider:
            async def complete(self, messages, tools, emit):
                await emit('assistant.delta', {'text': 'MiMi đây! Bạn cần mình giúp gì? '})
                await asyncio.sleep(2)
                return Completion('MiMi đây! Bạn cần mình giúp gì?', [], 'deterministic-fixture', {})
        async def send(event):
            if event['type'] != 'audio.chunk': events.append(event)
        session = Session(send, Provider(), tts, settings)
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'latency', 'text': 'Chào MiMi'}))
        await session.task
        report['pipeline'] = next(e for e in events if e['type'] == 'turn.end')
        report['errors'] = [e for e in events if e['type'] == 'error']
    finally:
        await tts.close()
        await stt.close()
    path = output / 'report.json'
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report, ensure_ascii=True, indent=2))
    print('Saved:', path)
    return 1 if report['errors'] else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
