"""Create local synthetic QA prompts via the running d3 server; no LLM or microphone."""
import asyncio
import base64
import json
from pathlib import Path
import sys
import wave

from websockets.asyncio.client import connect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.smoke_stt import pcm16


async def main():
    target = Path(sys.argv[1])
    prompts = json.loads((target / 'prompts.json').read_text(encoding='utf-8'))
    async with connect('ws://127.0.0.1:8765/api/session', origin='http://127.0.0.1:5173') as socket:
        await socket.recv()
        for i, text in enumerate(prompts):
            pcm = bytearray()
            await socket.send(json.dumps({'version': 1, 'type': 'turn.speak', 'turnId': f'source{i}', 'text': text}))
            while True:
                event = json.loads(await asyncio.wait_for(socket.recv(), 65))
                if event['type'] == 'error': raise RuntimeError(event['code'])
                if event['type'] == 'audio.chunk': pcm.extend(base64.b64decode(event['data']))
                if event['type'] == 'turn.end': break
            if not pcm: raise RuntimeError('No synthetic audio generated')
            raw = target / f'source-{i}.wav'
            with wave.open(str(raw), 'wb') as audio:
                audio.setnchannels(1); audio.setsampwidth(2); audio.setframerate(48000)
                audio.writeframes(pcm)
            converted = pcm16(raw)
            with wave.open(str(target / f'input-{i}.wav'), 'wb') as audio:
                audio.setnchannels(1); audio.setsampwidth(2); audio.setframerate(16000)
                audio.writeframes(converted)
            print(f'Prepared synthetic prompt {i + 1}', flush=True)


if __name__ == '__main__':
    asyncio.run(main())
