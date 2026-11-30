"""Download the approved VietASR snapshot without credentials or SDK auto-fetch."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.prepare_models import download, sha256


def main():
    spec = json.loads((ROOT / 'model-manifest.json').read_text())['stt']
    target = ROOT / 'models' / 'vietasr'
    for name, expected in spec['sha256'].items():
        path = target / name
        if not path.is_file() or sha256(path) != expected:
            print('Downloading VietASR:', name, flush=True)
            download(f"https://huggingface.co/{spec['repo']}/resolve/{spec['revision']}/int8/{name}", path)
        if sha256(path) != expected:
            raise RuntimeError('VietASR checksum mismatch: ' + name)
    (target / 'verified.json').write_text(json.dumps(spec, indent=2) + '\n')
    print('VietASR pinned snapshot verified.', flush=True)


if __name__ == '__main__':
    main()
