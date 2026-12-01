"""Local VietASR with bounded queues and hard cancellation of native inference."""
import asyncio
import base64
import hashlib
import importlib.util
import json
from pathlib import Path
from .config import ROOT
from .worker import ModelWorker


class SttUnavailable(Exception):
    pass


def verify_stt(model_dir):
    spec = json.loads((ROOT / 'model-manifest.json').read_text())['stt']
    record = Path(model_dir) / 'verified.json'
    if not record.is_file():
        raise SttUnavailable('STT_MODEL_NOT_READY')
    data = json.loads(record.read_text())
    if data.get('repo') != spec['repo'] or data.get('revision') != spec['revision']:
        raise SttUnavailable('STT_REVISION_MISMATCH')
    for name, expected in spec['sha256'].items():
        path = Path(model_dir) / name
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise SttUnavailable('STT_CHECKSUM_MISMATCH')


def verify_phowhisper(model_dir):
    spec = json.loads((ROOT / 'model-manifest.json').read_text())['sttCandidates']['phowhisper']
    directory = Path(model_dir)
    if not (directory / 'verified.json').is_file():
        raise SttUnavailable('STT_MODEL_NOT_READY')
    record = json.loads((directory / 'verified.json').read_text())
    if (record.get('repo'), record.get('revision')) != (spec['repo'], spec['revision']):
        raise SttUnavailable('STT_REVISION_MISMATCH')
    for name, expected in spec['sha256'].items():
        path = directory / name
        if not path.is_file():
            raise SttUnavailable('STT_CHECKSUM_MISMATCH')
        with path.open('rb') as file:
            actual = hashlib.file_digest(file, 'sha256').hexdigest()
        if actual != expected:
            raise SttUnavailable('STT_CHECKSUM_MISMATCH')


class VietAsr:
    automatic_endpointing = True
    def __init__(self, settings):
        self.settings = settings
        self.lock = asyncio.Lock()
        self.worker = ModelWorker('mimi.stt_worker',
                                  {'model_dir': str(settings.stt_model_dir.resolve())}, SttUnavailable,
                                  {'VIETASR_OFFLINE': '1', 'VIETASR_ONNX_VARIANT': 'cpu'})

    async def warmup(self):
        await self.worker.start()

    async def close(self):
        await self.worker.close()

    @property
    def ready(self):
        return (self.settings.stt_enabled and importlib.util.find_spec('vietasr') is not None and
                (self.settings.stt_model_dir / 'verified.json').is_file())

    async def stream(self, queue, emit):
        if not self.ready:
            raise SttUnavailable('STT_MODEL_NOT_READY')
        if self.lock.locked():
            raise SttUnavailable('STT_BUSY')
        async with self.lock:
            async def exchange(payload):
                await self.worker.write(payload)
                return await self.worker.read()
            try:
                await self.worker.start()
                await exchange({'type': 'start'})
                previous = ''
                while True:
                    pcm = await queue.get()
                    if pcm is None:
                        await emit('input.end', {'reason': 'speech-end'})
                        result = await exchange({'type': 'end'})
                        text = result.get('text', '').strip()
                        if not text:
                            raise SttUnavailable('STT_NO_SPEECH')
                        if len(text) > 2000:
                            raise SttUnavailable('STT_TRANSCRIPT_TOO_LONG')
                        return text
                    result = await exchange({'type': 'audio', 'data': base64.b64encode(pcm).decode()})
                    text = result.get('text', '')
                    if text and text != previous:
                        await emit('transcript.partial', {'text': text[:2000]})
                        previous = text
                    if result.get('endpoint'):
                        await emit('input.end', {'reason': 'speech-end'})
                        final = await exchange({'type': 'end'})
                        text = final.get('text', '').strip()
                        if not text:
                            raise SttUnavailable('STT_NO_SPEECH')
                        if len(text) > 2000:
                            raise SttUnavailable('STT_TRANSCRIPT_TOO_LONG')
                        return text
            except SttUnavailable as exc:
                # These are raised only after a complete final response: the next
                # recording can reuse the clean pipeline even after a silent turn.
                if str(exc) not in ('STT_NO_SPEECH', 'STT_TRANSCRIPT_TOO_LONG'):
                    await self.worker.close()
                raise
            except BaseException:
                await self.worker.close()
                raise


class PhoWhisper(VietAsr):
    """Same bounded audio protocol, Silero endpoint then local whole-utterance decode."""
    def __init__(self, settings):
        self.settings = settings
        self.lock = asyncio.Lock()
        self.worker = ModelWorker('mimi.phowhisper_worker', {
            'model_dir': str(settings.phowhisper_model_dir.resolve()),
            'vad_model': str((ROOT / 'models/silero/silero_vad.onnx').resolve()),
            'device': settings.phowhisper_device,
        }, SttUnavailable, {'HF_HUB_OFFLINE': '1', 'TRANSFORMERS_OFFLINE': '1'}, python=settings.phowhisper_python)

    @property
    def ready(self):
        return (self.settings.stt_enabled and self.settings.phowhisper_python.is_file() and
                (self.settings.phowhisper_model_dir / 'verified.json').is_file() and
                (ROOT / 'models/silero/silero_vad.onnx').is_file())


def create_transcriber(settings):
    if settings.stt_backend == 'phowhisper':
        return PhoWhisper(settings)
    if settings.stt_backend == 'vietasr':
        return VietAsr(settings)
    raise ValueError('Unknown STT backend')
