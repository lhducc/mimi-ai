import importlib.metadata
import json
from pathlib import Path
import platform
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import Settings, local_environment
from mimi.tts import SpeechSynthesizer
from mimi.stt import create_transcriber


def package_version(name):
    try:
        return importlib.metadata.version(name)
    except importlib.metadata.PackageNotFoundError:
        return 'not-installed'


def main():
    settings = Settings.load()
    env = local_environment()
    manifest = json.loads((ROOT / 'model-manifest.json').read_text())
    stt = create_transcriber(settings)
    stt_spec = manifest['sttCandidates']['phowhisper'] if settings.stt_backend == 'phowhisper' else manifest['stt']
    stt_directory = settings.phowhisper_model_dir if settings.stt_backend == 'phowhisper' else settings.stt_model_dir
    report = {
        'python': platform.python_version(), 'platform': platform.system(),
        'packages': {name: package_version(name) for name in
                     ('vieneu', 'viet-asr', 'onnxruntime', 'fastapi', 'httpx', 'numpy')},
        'credentialPresent': {name: bool(env.get(name)) for name in
                              ('DEEPSEEK_API_KEY', 'HF_TOKEN')},
        'llm': {'provider': settings.provider, 'model': settings.model, 'openaiCallsAllowed': False,
                'paidApiEnabled': settings.live_enabled, 'processCallLimit': settings.max_calls,
                'ready': settings.llm_ready},
        'tts': {'repo': manifest['tts']['repo'], 'revision': manifest['tts']['revision'],
                'enabled': settings.tts_enabled, 'ready': SpeechSynthesizer(settings).ready,
                'artifactsPrepared': (settings.reference.is_file() and
                    (settings.model_dir / 'verified.json').is_file() and
                    (ROOT / 'models' / 'codec' / 'verified.json').is_file()),
                'verifiedRecordPresent': (settings.model_dir / 'verified.json').is_file()},
        'vad': {'modelPresent': (ROOT / 'models' / 'silero' / 'silero_vad.onnx').is_file()},
        'stt': {'ready': stt.ready, 'enabled': settings.stt_enabled, 'backend': settings.stt_backend,
                'repo': stt_spec['repo'], 'revision': stt_spec['revision'],
                'verifiedRecordPresent': (stt_directory / 'verified.json').is_file(),
                'streamingMode': stt_spec.get('streamingMode', 'Silero endpoint then whole-utterance decode; no ASR partials')},
        'derivedReferencePresent': settings.reference.is_file(),
        'freeDiskGiB': round(shutil.disk_usage(ROOT).free / 2**30, 2),
        'networkChecked': False,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
