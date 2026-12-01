"""Download pinned official PhoWhisper and convert locally; never uploads recordings."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mimi.config import Settings
from mimi.stt import verify_phowhisper


def digest(path):
    with path.open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--python', type=Path, default=Settings().phowhisper_python)
    args = parser.parse_args()
    spec = json.loads((ROOT / 'model-manifest.json').read_text())['sttCandidates']['phowhisper']
    source = ROOT / 'models/phowhisper-small-source'
    converted = Settings().phowhisper_model_dir
    if not (source / 'pytorch_model.bin').is_file():
        from huggingface_hub import snapshot_download
        snapshot_download(spec['repo'], revision=spec['revision'], local_dir=source,
                          allow_patterns=['*.json', 'merges.txt', 'pytorch_model.bin'], token=False)
    if digest(source / 'pytorch_model.bin') != spec['sourceWeightSha256']:
        raise ValueError('Source checkpoint checksum mismatch')
    if not converted.exists():
        converter = args.python.parent / ('ct2-transformers-converter.exe' if os.name == 'nt' else 'ct2-transformers-converter')
        if not converter.is_file():
            raise ValueError('Install requirements-phowhisper.txt into the isolated environment first')
        env = dict(os.environ)
        for name in ('DEEPSEEK_API_KEY', 'OPENAI_API_KEY', 'HF_TOKEN'):
            env.pop(name, None)
        env.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1')
        subprocess.run([str(converter), '--model', str(source), '--output_dir', str(converted),
                        '--copy_files', 'tokenizer.json', 'preprocessor_config.json', '--quantization', 'int8'],
                       env=env, check=True)
    # Converted hashes are pinned in source control for this tested toolchain.
    for name, expected in spec['sha256'].items():
        if digest(converted / name) != expected:
            raise ValueError('Converted checksum differs; preserve files and review toolchain, do not mark verified')
    (converted / 'verified.json').write_text(json.dumps(spec, indent=2), encoding='utf-8')
    verify_phowhisper(converted)
    print(json.dumps({'repo': spec['repo'], 'revision': spec['revision'], 'verified': True}))


if __name__ == '__main__':
    main()
