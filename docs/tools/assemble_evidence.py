"""Copy selected, already completed evidence without modifying original measurements."""
from pathlib import Path
import hashlib
import json
import shutil
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'docs/research'
SOURCES = {
    '01-llm-interchangeability/preliminary/v1/report.pdf': 'mimi-ai/output/pdf/MiMi-benchmark-Flash-Pro-2026-12-02.pdf',
    '01-llm-interchangeability/preliminary/v1/evidence.zip': 'mimi-ai/output/pdf/MiMi-benchmark-evidence-2026-12-02.zip',
    '01-llm-interchangeability/preliminary/v2/report.pdf': 'mimi-ai/output/pdf/MiMi-benchmark-Flash-Pro-luot-moi-2026-12-02.pdf',
    '01-llm-interchangeability/preliminary/v2/results.csv': 'mimi-ai/output/pdf/MiMi-benchmark-ket-qua-tung-luot-2026-12-02.csv',
    '01-llm-interchangeability/preliminary/v2/evidence.zip': 'mimi-ai/output/pdf/MiMi-benchmark-minh-chung-luot-moi-2026-12-02.zip',
    '04-ai-reliability/evidence/cinestar-holds.json': 'mimi-ai/backend/artifacts/cinema-hold-qa/1796205260072/evidence.json',
    '04-ai-reliability/evidence/idle-65s.json': 'mimi-ai/backend/artifacts/connection-qa/idle-65s.json',
}
sha = lambda data: hashlib.sha256(data).hexdigest()

def main():
    old_path = TARGET / 'evidence-manifest.json'
    old = json.loads(old_path.read_text(encoding='utf-8'))['files'] if old_path.exists() else {}
    # Verify every input and archive before writing any destination.
    staged = {}
    sensitive = []
    for version in ('model-flexibility-2026-12-02', 'model-flexibility-v2-2026-12-02'):
        control = ROOT / 'mimi-ai/backend/artifacts' / version / 'control.json'
        if control.exists():
            sensitive.append(json.loads(control.read_text())['token'].encode())
    for directory in (ROOT, ROOT/'mimi-ai/backend', ROOT/'mimi-ai/frontend'):
        for env in directory.glob('.env*'):
            if not env.is_file() or env.name.endswith('.example'):
                continue
            for line in env.read_text(encoding='utf-8').splitlines():
                key, sep, value = line.partition('=')
                value = value.strip().strip('\"\'')
                if sep and len(value) >= 20 and any(k in key.upper() for k in ('KEY', 'TOKEN', 'SECRET', 'PASSWORD')):
                    sensitive.append(value.encode())
    for dest, source in SOURCES.items():
        raw = (ROOT/source).read_bytes()
        if dest in old and old[dest]['sha256'] != sha(raw):
            raise SystemExit('Previously copied evidence changed: '+source)
        if source.endswith('.zip'):
            with zipfile.ZipFile(ROOT/source) as archive:
                if archive.testzip() is not None:
                    raise SystemExit('Archive corrupted: '+source)
                for item in archive.infolist():
                    name = Path(item.filename)
                    if name.is_absolute() or '..' in name.parts or name.name == 'control.json' or name.name.startswith('.env') or name.suffix in ('.sqlite3', '.db'):
                        raise SystemExit('Unexpected sensitive/archive entry: '+item.filename)
                    payload = archive.read(item)
                    if any(secret in payload for secret in sensitive):
                        raise SystemExit('Known secret found in archive; not copied')
        elif any(secret in raw for secret in sensitive):
            raise SystemExit('Known secret found; not copied')
        staged[dest] = raw
    records = {}
    for dest, raw in staged.items():
        target = TARGET / dest
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and sha(target.read_bytes()) != sha(raw):
            raise SystemExit('Refuse to overwrite different evidence: '+dest)
        if not target.exists():
            shutil.copyfile(ROOT/SOURCES[dest], target)
        assert sha(target.read_bytes()) == sha(raw)
        records[dest] = {'source': SOURCES[dest], 'bytes': len(raw), 'sha256': sha(raw)}
    old_path.write_text(json.dumps({'recordedDate':'2026-12-02', 'scope':'Copies of existing preliminary evaluations and local QA; no new measurements.', 'files':records}, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'Verified {len(records)} unchanged evidence copies; no API calls.')

if __name__ == '__main__':
    main()
