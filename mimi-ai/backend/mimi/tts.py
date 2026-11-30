"""Reusable offline d3 worker with hard cancellation and bounded audio output."""
import asyncio
import base64
import hashlib
import json
from pathlib import Path
from .config import ROOT, Settings
from .worker import ModelWorker


class TtsUnavailable(Exception):
    pass


def verify_d3(settings: Settings):
    spec = json.loads((ROOT / 'model-manifest.json').read_text())['tts']
    model_dir = settings.model_dir
    verified = model_dir / 'verified.json'
    if not settings.reference.is_file() or not verified.is_file():
        raise TtsUnavailable('TTS_MODEL_NOT_READY')
    record = json.loads(verified.read_text())
    if record.get('repo') != spec['repo'] or record.get('revision') != spec['revision']:
        raise TtsUnavailable('TTS_REVISION_MISMATCH')
    hashes = record.get('sha256', {})
    required = ('config.json', 'speaker_encoder.onnx', 'denoiser.onnx',
                'onnx_update/config.json', 'onnx_update/tokenizer.json',
                'onnx_update/vieneu_prefill.onnx', 'onnx_update/vieneu_decode_step.onnx',
                'onnx_update/vieneu_acoustic_cached.onnx',
                'onnx_update/vieneu_v3_heads.npz', 'onnx_update/vieneu_backbone_shared.data')
    for name in required:
        path = model_dir / name
        if not path.is_file() or name not in hashes:
            raise TtsUnavailable('TTS_MODEL_NOT_READY')
        digest = hashlib.sha256()
        with path.open('rb') as f:
            while chunk := f.read(1024 * 1024):
                digest.update(chunk)
        if digest.hexdigest() != hashes[name]:
            raise TtsUnavailable('TTS_CHECKSUM_MISMATCH')
    if hashes['onnx_update/vieneu_backbone_shared.data'] != spec['backboneSha256']:
        raise TtsUnavailable('TTS_NOT_D3')
    codec_record = ROOT / 'models' / 'codec' / 'verified.json'
    if not codec_record.is_file():
        raise TtsUnavailable('TTS_CODEC_NOT_READY')
    codec = json.loads(codec_record.read_text())
    from huggingface_hub import hf_hub_download
    for name, expected in codec['sha256'].items():
        # SDK 3.8.3 resolves the auxiliary codec through the offline 'main' cache ref.
        path = Path(hf_hub_download(codec['repo'], name, revision='main', local_files_only=True,
                                    cache_dir=str(ROOT / '.cache' / 'huggingface' / 'hub')))
        if path.parent.name != codec['revision']:
            raise TtsUnavailable('TTS_CODEC_REVISION_MISMATCH')
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise TtsUnavailable('TTS_CODEC_CHECKSUM_MISMATCH')


class SpeechSynthesizer:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.lock = asyncio.Lock()
        self.worker = ModelWorker('mimi.tts_worker', {
            'model_dir': str(settings.model_dir.resolve()),
            'reference': str(settings.reference.resolve())}, TtsUnavailable, {
            'HF_HUB_OFFLINE': '1', 'HF_HOME': str(ROOT / '.cache' / 'huggingface'),
            'HF_HUB_DISABLE_TELEMETRY': '1'})

    @property
    def ready(self):
        return (self.settings.tts_enabled and self.settings.reference.is_file() and
                (self.settings.model_dir / 'verified.json').is_file() and
                (ROOT / 'models' / 'codec' / 'verified.json').is_file())

    async def warmup(self):
        await self.worker.start()

    async def close(self):
        await self.worker.close()

    async def stream(self, text, emit):
        if not self.settings.tts_enabled:
            raise TtsUnavailable('TTS_DISABLED')
        if self.lock.locked():
            raise TtsUnavailable('TTS_BUSY')
        async with self.lock:
            try:
                await self.worker.start()
                await self.worker.write({'text': text})
                count = 0
                while True:
                    item = await self.worker.read()
                    if item.get('type') == 'done':
                        break
                    if item.get('type') != 'audio':
                        raise TtsUnavailable('TTS_INVALID_AUDIO')
                    raw = base64.b64decode(item['data'], validate=True)
                    if not raw or len(raw) % 2 or len(raw) > 96_000:
                        raise TtsUnavailable('TTS_INVALID_AUDIO')
                    await emit('audio.chunk', {'format': 'pcm_s16le', 'sampleRate': 48000,
                                              'channels': 1, 'audioSequence': count, 'data': item['data']})
                    count += 1
                    if count > 6000:
                        raise TtsUnavailable('TTS_OUTPUT_TOO_LONG')
                    # Match playback speed, keeping the browser queue bounded.
                    await asyncio.sleep(len(raw) / 96000)
                if not count:
                    raise TtsUnavailable('TTS_FAILED')
                await emit('audio.end', {})
            except BaseException:
                await self.worker.close()
                raise
