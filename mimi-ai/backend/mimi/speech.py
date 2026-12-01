"""Bounded sentence pipeline: LLM text and d3 audio run concurrently."""
import asyncio
import re


class SpeechStream:
    def __init__(self, tts, emit):
        self.tts, self.emit = tts, emit
        self.queue = asyncio.Queue(maxsize=64)
        self.buffer = ''
        self.characters = 0
        self.sequence = 0
        self.task = asyncio.create_task(self.consume())

    def put(self, text):
        if self.task.done():
            self.task.result()
        if text.strip():
            self.queue.put_nowait(text.strip())

    def feed(self, text):
        # Same spoken-text budget as before, bounded independently of token generation.
        available = max(0, 500 - self.characters)
        text = text[:available]
        self.characters += len(text)
        self.buffer += text
        while self.buffer:
            boundary = next((m.end() for m in re.finditer(r'[.!?…]\s+', self.buffer)
                             if m.end() >= 16), None)
            if boundary is None and len(self.buffer) >= 160:
                boundary = self.buffer.rfind(' ', 16, 160)
                if boundary < 0:
                    boundary = 160
            if boundary is None:
                break
            self.put(self.buffer[:boundary])
            self.buffer = self.buffer[boundary:]

    def flush(self):
        self.put(self.buffer)
        self.buffer = ''

    async def consume(self):
        async def audio(kind, payload):
            if kind == 'audio.chunk':
                if self.sequence == 0:
                    await self.emit('state', {'state': 'speaking'})
                await self.emit(kind, {**payload, 'audioSequence': self.sequence})
                self.sequence += 1
            elif kind != 'audio.end':
                await self.emit(kind, payload)
        while (text := await self.queue.get()) is not None:
            await self.tts.stream(text, audio)
        if self.sequence:
            await self.emit('audio.end', {})

    async def finish(self):
        self.flush()
        self.put_sentinel()
        await self.task

    def put_sentinel(self):
        if self.task.done():
            self.task.result()
        self.queue.put_nowait(None)

    async def close(self):
        if not self.task.done():
            self.task.cancel()
        try:
            await self.task
        except (asyncio.CancelledError, Exception):
            pass
