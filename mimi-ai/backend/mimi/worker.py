"""Reusable offline native process; cancel kills it, next request starts clean."""
import asyncio
import json
import os
import sys
from .config import ROOT


class ModelWorker:
    def __init__(self, module, config, error, environment=None, python=None):
        self.module, self.config, self.error = module, config, error
        self.environment = environment or {}
        self.python = str(python or sys.executable)
        self.process = None
        self.starting = None

    @property
    def loaded(self):
        return (self.process is not None and self.process.returncode is None and
                self.starting is not None and self.starting.done() and
                not self.starting.cancelled() and self.starting.exception() is None)

    async def _start(self):
        env = dict(os.environ)
        for key in ('HF_TOKEN', 'OPENAI_API_KEY', 'DEEPSEEK_API_KEY'):
            env.pop(key, None)
        env.update(PYTHONIOENCODING='utf-8', **self.environment)
        creation = asyncio.create_task(asyncio.create_subprocess_exec(
            self.python, '-m', self.module, cwd=str(ROOT), env=env,
            stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL, limit=256_000))
        try:
            self.process = await asyncio.shield(creation)
        except asyncio.CancelledError:
            self.process = await creation
            if self.process.returncode is None:
                self.process.kill()
            await self.process.wait()
            raise
        await self.write(self.config)
        async with asyncio.timeout(90):
            if (await self.read()).get('type') != 'ready':
                raise self.error('WORKER_NOT_READY')

    async def start(self):
        if self.starting is None or (self.process is not None and self.process.returncode is not None):
            self.starting = asyncio.create_task(self._start())
        await asyncio.shield(self.starting)

    async def write(self, value):
        self.process.stdin.write((json.dumps(value) + '\n').encode())
        await self.process.stdin.drain()

    async def read(self):
        line = await self.process.stdout.readline()
        if not line:
            raise self.error('WORKER_EXITED')
        value = json.loads(line)
        if value.get('type') == 'error':
            # Workers never return provider bodies, credentials or native error messages.
            raise self.error(value.get('code', 'WORKER_FAILED'))
        return value

    async def close(self):
        if self.starting is not None:
            if not self.starting.done():
                self.starting.cancel()
            try:
                await self.starting
            except (asyncio.CancelledError, Exception):
                pass
            self.starting = None
        if self.process is not None:
            if self.process.returncode is None:
                self.process.kill()
            await self.process.wait()
            self.process = None
