"""Isolated paid benchmark server; persistent shared USD cap, no production model changes."""
import argparse
from dataclasses import replace
import hashlib
import json
import os
from pathlib import Path
import secrets
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi import Header, HTTPException
import uvicorn
from mimi.app import create_app
from mimi.config import Settings
from mimi.benchmark_budget import BenchmarkBudget, BudgetedProvider
from mimi import partner_cinema


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    if not args.live:
        raise SystemExit('Requires explicit --live')
    root = Path(__file__).resolve().parents[2]
    out = root / 'backend/artifacts/model-flexibility-2026-12-02'
    snapshot_bytes = (out / 'snapshot.json').read_bytes()
    declaration = json.loads((out / 'declaration.json').read_text(encoding='utf-8'))
    if hashlib.sha256(snapshot_bytes).hexdigest() != declaration['snapshotSha256']:
        raise SystemExit('Declared snapshot hash changed')
    snapshot = json.loads(snapshot_bytes)
    os.environ['MIMI_LIVE_PARTNER_CINEMA'] = '1'
    partner_cinema._CACHE.clear()
    partner_cinema._fetch_json = lambda key, url, ttl=60: snapshot['responses'].get(url)
    settings = replace(Settings.load(), live_enabled=True, max_calls=80,
                       tts_enabled=True, stt_enabled=True, stt_backend='phowhisper', phowhisper_device='cpu',
                       origins=('http://127.0.0.1:5174', 'http://localhost:5174'))
    if not settings.llm_ready:
        raise SystemExit('DeepSeek key/config unavailable; no paid request sent')
    budget = BenchmarkBudget(out / 'budget.json')
    provider = BudgetedProvider(settings, budget)
    app = create_app(settings, provider=provider, database_path=out / 'isolated-business.sqlite3')
    token = secrets.token_urlsafe(32)
    (out / 'control.json').write_text(json.dumps({'token': token}), encoding='utf-8')
    @app.post('/benchmark/control')
    async def control(body: dict, authorization: str = Header('')):
        if authorization != 'Bearer ' + token:
            raise HTTPException(403)
        if provider.active or body.get('model') not in provider.providers:
            raise HTTPException(409)
        provider.model, provider.case = body['model'], str(body['case'])[:80]
        return {'ready': True, 'spentUpperUsd': budget.spent, 'capUsd': budget.cap}
    @app.get('/benchmark/budget')
    async def status(authorization: str = Header('')):
        if authorization != 'Bearer ' + token:
            raise HTTPException(403)
        return {'spentUpperUsd': budget.spent, 'capUsd': budget.cap, 'requests': len(budget.rows)}
    # Runtime sources and harness are frozen before the first paid request.
    sources = list((root / 'backend/mimi').rglob('*.py')) + list((root / 'frontend/src').rglob('*.ts*'))
    sources += [root / 'frontend/vite.config.ts', Path(__file__), root / 'frontend/scripts/benchmark-cinema.mjs']
    source_manifest = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sources}
    manifest_path = out / 'source-manifest.json'
    if manifest_path.exists() and budget.rows:
        if json.loads(manifest_path.read_text(encoding='utf-8')) != source_manifest:
            raise SystemExit('Sources changed after paid measurements; declare another run without resetting shared budget')
    manifest_path.write_text(json.dumps(source_manifest, indent=2), encoding='utf-8')
    print('Benchmark server:127.0.0.1:8766; shared conservative cap USD0.90; user maximum USD1.00', flush=True)
    uvicorn.run(app, host='127.0.0.1', port=8766, log_level='warning')


if __name__ == '__main__': main()
