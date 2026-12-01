"""Download only pinned d3 CPU artifacts. Credentials never enter output."""
import hashlib
import json
from pathlib import Path
import sys
import urllib.error
import urllib.request
import argparse
import os

ROOT = Path(__file__).resolve().parents[1]
os.environ['HF_HOME'] = str(ROOT / '.cache' / 'huggingface')
os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'
os.environ['HF_HUB_DISABLE_PROGRESS_BARS'] = '1'
sys.path.insert(0, str(ROOT))
from mimi.config import local_environment


def download(url, target, token=None):
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_name(target.name + '.part')
    headers = {'User-Agent': 'MiMi-model-setup/1'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    # urllib drops Authorization only if explicitly managed; HF redirects to a CDN.
    # Use the hub client for authenticated files to avoid sending bearer to other hosts.
    if token:
        from huggingface_hub import hf_hub_download
        repo, revision, filename = url
        result = hf_hub_download(repo, filename, revision=revision, token=token,
                                 local_dir=str(target.parents[len(Path(filename).parts) - 1]))
        assert Path(result).resolve() == target.resolve()
    else:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as r:
            with temporary.open('wb') as out:
                while data := r.read(1024 * 1024):
                    out.write(data)
        temporary.replace(target)


def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as f:
        while data := f.read(1024 * 1024):
            digest.update(data)
    return digest.hexdigest()


def prepare_vad(manifest):
    spec = manifest['vad']
    path = ROOT / 'models' / 'silero' / 'silero_vad.onnx'
    download('https://raw.githubusercontent.com/snakers4/silero-vad/' + spec['revision'] +
             '/src/silero_vad/data/silero_vad.onnx', path)
    license_path = path.with_name('LICENSE')
    download('https://raw.githubusercontent.com/snakers4/silero-vad/' + spec['revision'] + '/LICENSE', license_path)
    if sha256(path) != spec['sha256']:
        raise RuntimeError('Silero checksum mismatch')
    path.with_name('verified.json').write_text(json.dumps({
        'source': spec['source'], 'revision': spec['revision'], 'sha256': sha256(path),
    }, indent=2) + '\n')
    print('Silero ONNX downloaded and fingerprinted.', flush=True)


def prepare_codec(manifest):
    from huggingface_hub import HfApi, hf_hub_download
    spec = manifest['codec']
    repo = spec['repo']
    info = HfApi().model_info(repo, revision=spec['revision'], files_metadata=True)
    names = ('moss_audio_tokenizer_decode_full.onnx', 'moss_audio_tokenizer_decode_shared.data',
             'moss_audio_tokenizer_decode_step.onnx', 'codec_browser_onnx_meta.json',
             'moss_audio_tokenizer_encode.onnx', 'moss_audio_tokenizer_encode.data')
    entries = {f.rfilename: f for f in info.siblings}
    hashes = {}
    for name in names:
        print('Downloading auxiliary codec:', name, flush=True)
        path = Path(hf_hub_download(repo, name, revision=spec['revision']))
        if path.parent.name != info.sha:
            raise RuntimeError('Codec revision changed during preparation')
        digest = sha256(path)
        if entries[name].lfs and digest != entries[name].lfs.sha256:
            raise RuntimeError('Codec checksum mismatch')
        if digest != spec['sha256'][name]:
            raise RuntimeError('Pinned codec checksum mismatch')
        hashes[name] = digest
    # SDK 3.8.3 reads this auxiliary dependency through `main`; pin only our
    # repository-local offline cache ref, never the user's global HF cache.
    reference = path.parent.parent.parent / 'refs' / 'main'
    reference.parent.mkdir(parents=True, exist_ok=True)
    reference.write_text(spec['revision'])
    record = ROOT / 'models' / 'codec' / 'verified.json'
    record.parent.mkdir(parents=True, exist_ok=True)
    record.write_text(json.dumps({'repo': repo, 'revision': info.sha, 'sha256': hashes}, indent=2) + '\n')
    print('Auxiliary ONNX codec pinned and verified.', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--component', choices=('tts', 'vad', 'codec'), default='tts')
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'model-manifest.json').read_text())
    if args.component == 'codec':
        prepare_codec(manifest)
        return
    if args.component == 'vad':
        prepare_vad(manifest)
        return
    spec = manifest['tts']
    token = local_environment().get('HF_TOKEN')
    if not token:
        raise RuntimeError('HF_TOKEN is missing')
    from huggingface_hub import HfApi
    api = HfApi(token=token)
    info = api.model_info(spec['repo'], revision=spec['revision'])
    filenames = ['onnx_update/' + name for name in (
        'config.json', 'kiem_tra.json', 'tokenizer.json', 'vieneu_acoustic_cached.onnx',
        'vieneu_backbone_shared.data', 'vieneu_decode_step.onnx',
        'vieneu_prefill.onnx', 'vieneu_v3_heads.npz',
    )]
    filenames += ['config.json', 'speaker_encoder.onnx', 'denoiser.onnx', 'SHA256SUMS']
    if not set(filenames).issubset({f.rfilename for f in info.siblings}):
        raise RuntimeError('Pinned d3 snapshot is missing required artifacts')
    target_dir = ROOT / 'models' / 'blaze-d3'
    for name in filenames:
        print('Downloading d3 artifact:', name, flush=True)
        download((spec['repo'], spec['revision'], name), target_dir / name, token)
    expected = {}
    for line in (target_dir / 'SHA256SUMS').read_text().splitlines():
        parts = line.split(maxsplit=1)
        if len(parts) == 2:
            expected[parts[1].lstrip('*').removeprefix('./')] = parts[0]
    hashes = {}
    for name in filenames:
        if name == 'SHA256SUMS':
            continue
        actual = sha256(target_dir / name)
        if name not in expected or actual != expected[name]:
            raise RuntimeError('Checksum mismatch: ' + name)
        hashes[name] = actual
    if hashes['onnx_update/vieneu_backbone_shared.data'] != spec['backboneSha256']:
        raise RuntimeError('Not the approved d3 backbone')
    (target_dir / 'verified.json').write_text(json.dumps({
        'repo': spec['repo'], 'revision': spec['revision'], 'sha256': hashes,
    }, indent=2) + '\n')
    print('All downloaded d3 artifacts verified.', flush=True)


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        # SDK exceptions may contain request headers/URLs; do not dump their repr.
        print('Model setup failed:', type(exc).__name__, flush=True)
        status = getattr(getattr(exc, 'response', None), 'status_code', None)
        if status:
            print('HTTP status:', status)
        if type(exc).__name__ == 'GatedRepoError':
            print('Check the account model-access conditions and token read scope for this gated repo.')
        if isinstance(exc, urllib.error.HTTPError):
            print('HTTP status:', exc.code)
        sys.exit(1)
