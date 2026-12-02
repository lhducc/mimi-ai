from dataclasses import dataclass, field
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parents[1]
DEEPSEEK_MODELS = ('deepseek-flash', 'deepseek-v4-pro')


def local_environment(path: Path = ROOT / '.env.local') -> dict[str, str]:
    """Read secrets without logging them; process environment has precedence."""
    values = {}
    if path.is_file():
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            name, separator, value = line.partition('=')
            if not separator or not name.strip().isidentifier():
                raise ValueError('Invalid local environment format')
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            values[name.strip()] = value
    return values | dict(os.environ)


@dataclass(frozen=True)
class Settings:
    provider: str = 'deepseek'
    model: str = 'deepseek-flash'
    api_key: str = field(default='', repr=False)
    live_enabled: bool = False
    max_calls: int = 0
    tts_enabled: bool = False
    stt_enabled: bool = False
    stt_backend: str = 'vietasr'
    stt_model_dir: Path = ROOT / 'models' / 'vietasr'
    phowhisper_model_dir: Path = ROOT / 'models' / 'phowhisper-small-ct2'
    phowhisper_python: Path = ROOT / 'artifacts/phowhisper-env' / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    phowhisper_device: str = 'cpu'
    origins: tuple[str, ...] = ('http://localhost:5173', 'http://127.0.0.1:5173')
    max_sessions: int = 4
    turn_timeout: float = 60.0
    model_dir: Path = ROOT / 'models' / 'blaze-d3'
    reference: Path = ROOT / 'artifacts' / 'reference.wav'

    @classmethod
    def load(cls):
        env = local_environment()
        provider = env.get('MIMI_LLM_PROVIDER', 'deepseek')
        if provider not in ('disabled', 'deepseek'):
            raise ValueError('MiMi currently supports only DeepSeek; OpenAI calls are disabled')
        model = env.get('MIMI_LLM_MODEL') or 'deepseek-flash'
        if model not in DEEPSEEK_MODELS:
            raise ValueError('MIMI_LLM_MODEL must be deepseek-flash or deepseek-v4-pro')
        stt_backend = env.get('MIMI_STT_BACKEND', 'vietasr')
        if stt_backend not in ('vietasr', 'phowhisper'):
            raise ValueError('MIMI_STT_BACKEND must be vietasr or phowhisper')
        phowhisper_device = env.get('MIMI_PHOWHISPER_DEVICE', 'cpu')
        if phowhisper_device not in ('cpu', 'cuda'):
            raise ValueError('MIMI_PHOWHISPER_DEVICE must be cpu or cuda')
        return cls(
            provider=provider, model=model,
            origins=tuple(value.strip() for value in env.get('MIMI_ALLOWED_ORIGINS', ','.join(cls.origins)).split(',') if value.strip()),
            api_key=env.get('DEEPSEEK_API_KEY', ''),
            live_enabled=env.get('MIMI_ENABLE_PAID_API') == '1',
            max_calls=max(-1, int(env.get('MIMI_LLM_MAX_CALLS', '0'))),
            tts_enabled=env.get('MIMI_TTS_ENABLED') == '1',
            stt_enabled=env.get('MIMI_STT_ENABLED') == '1',
            stt_backend=stt_backend,
            stt_model_dir=Path(env.get('MIMI_STT_MODEL_DIR', str(cls.stt_model_dir))),
            phowhisper_model_dir=Path(env.get('MIMI_PHOWHISPER_MODEL_DIR', str(cls.phowhisper_model_dir))),
            phowhisper_python=Path(env.get('MIMI_PHOWHISPER_PYTHON', str(cls.phowhisper_python))),
            phowhisper_device=phowhisper_device,
            model_dir=Path(env.get('MIMI_TTS_MODEL_DIR', str(cls.model_dir))),
            reference=Path(env.get('MIMI_REFERENCE_AUDIO', str(cls.reference))),
        )

    @property
    def llm_ready(self):
        return (self.provider == 'deepseek' and self.model in DEEPSEEK_MODELS and
                self.live_enabled and bool(self.api_key) and
                (self.max_calls == -1 or self.max_calls > 0))
