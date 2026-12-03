"""Reusable offline d3 worker with hard cancellation and bounded audio output."""
import asyncio
import base64
import hashlib
import json
import re
from collections import OrderedDict
from pathlib import Path
from .config import ROOT, Settings
from .worker import ModelWorker

# Exact public copy only: never retain personal replies or arbitrary LLM output.
CACHEABLE_PHRASES = frozenset({
    'Jollibee đang sắp mở trên MiMi. Bạn có thể thử vé phim, vé xe hoặc Highlands trước nhé.',
    'Dịch vụ này đang phát triển. MiMi hiện có vé phim, vé xe và Highlands demo nhé.',
    'Có MiMi đây! Khi nào cần, bạn cứ gọi mình nhé.',
    'Highlands Coffee là chuỗi cà phê. Trên MiMi, bạn có thể thử chọn món và lưu đơn demo; chưa gửi tới cửa hàng.',
    'MiMi ở đây với bạn. Mình nghỉ một chút rồi cùng làm từng việc nhỏ nhé.',
    'Đã lưu việc cần nhớ trên thiết bị. MiMi chưa gửi thông báo nền trong bản demo này nhé.',
})
CACHE_MAX_BYTES = 8 * 1024 * 1024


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
        self.audio_cache = OrderedDict()
        self.cache_bytes = 0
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
        self.audio_cache.clear()
        self.cache_bytes = 0
        await self.worker.close()

    async def stream(self, text, emit):
        if not self.settings.tts_enabled:
            raise TtsUnavailable('TTS_DISABLED')
        if self.lock.locked():
            raise TtsUnavailable('TTS_BUSY')
        async with self.lock:
            cached = self.audio_cache.get(text)
            if cached:
                self.audio_cache.move_to_end(text)
                for count, data in enumerate(cached):
                    await emit('audio.chunk', {'format': 'pcm_s16le', 'sampleRate': 48000,
                                              'channels': 1, 'audioSequence': count, 'data': data})
                    await asyncio.sleep(len(base64.b64decode(data)) / 96000)
                await emit('audio.end', {})
                return
            pending = [] if text in CACHEABLE_PHRASES else None
            pending_bytes = 0
            try:
                await self.worker.start()
                # Partner catalogs use an uppercase logo name, which d3 spells
                # letter by letter. Normalize only speech input, never UI/STT text.
                speech_text = re.sub(r'\bCINESTAR\b', 'Cinestar', text, flags=re.IGNORECASE)
                speech_text = re.sub(r'\bLOTTE\b', 'lót te', speech_text, flags=re.IGNORECASE)
                await self.worker.write({'text': speech_text})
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
                    if pending is not None:
                        pending_bytes += len(item['data'])
                        if pending_bytes <= CACHE_MAX_BYTES:
                            pending.append(item['data'])
                        else:
                            pending = None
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
                # Commit only complete, validated output; cancellation cannot cache a fragment.
                if pending:
                    while self.cache_bytes + pending_bytes > CACHE_MAX_BYTES:
                        _, removed = self.audio_cache.popitem(last=False)
                        self.cache_bytes -= sum(map(len, removed))
                    self.audio_cache[text] = tuple(pending)
                    self.cache_bytes += pending_bytes
            except BaseException:
                await self.worker.close()
                raise
