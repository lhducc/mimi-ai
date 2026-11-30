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
from mimi.stt import VietAsr


def main():
    settings = Settings.load()
    env = local_environment()
    manifest = json.loads((ROOT / 'model-manifest.json').read_text())
    report = {
        'python': platform.python_version(), 'platform': platform.system(),
        'packages': {name: importlib.metadata.version(name) for name in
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
        'stt': {'ready': VietAsr(settings).ready, 'enabled': settings.stt_enabled,
                'repo': manifest['stt']['repo'], 'revision': manifest['stt']['revision'],
                'verifiedRecordPresent': (settings.stt_model_dir / 'verified.json').is_file(),
                'streamingMode': manifest['stt']['streamingMode']},
        'derivedReferencePresent': settings.reference.is_file(),
        'freeDiskGiB': round(shutil.disk_usage(ROOT).free / 2**30, 2),
        'networkChecked': False,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
