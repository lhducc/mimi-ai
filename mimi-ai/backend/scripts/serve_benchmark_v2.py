"""Isolated v2 benchmark with persistent30-request quota/model, no USD cap."""
import argparse
from dataclasses import replace
import hashlib,json,os,secrets,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi import Header,HTTPException
import uvicorn
from mimi.app import create_app
from mimi.config import Settings
from mimi.benchmark_v2 import RequestQuotaProvider
from mimi import partner_cinema

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--live',action='store_true');a=p.parse_args()
 if not a.live:raise SystemExit('Requires --live')
 root=Path(__file__).resolve().parents[2];out=root/'backend/artifacts/model-flexibility-v2-2026-12-02'
 raw=(out/'snapshot.json').read_bytes();decl=json.loads((out/'declaration.json').read_text(encoding='utf-8'))
 if hashlib.sha256(raw).hexdigest()!=decl['snapshotSha256']:raise SystemExit('Snapshot changed')
 snapshot=json.loads(raw)
 os.environ['MIMI_LIVE_PARTNER_CINEMA']='1'
 os.environ['MIMI_CINESTAR_HOLDS_ENABLED']='0'
 partner_cinema._CACHE.clear()
 partner_cinema._fetch_json=lambda key,url,ttl=60:snapshot['responses'].get(url)
 settings=replace(Settings.load(),live_enabled=True,max_calls=30,tts_enabled=True,stt_enabled=True,
                  stt_backend='phowhisper',phowhisper_device='cpu',origins=('http://127.0.0.1:5174',))
 if not settings.llm_ready:raise SystemExit('DeepSeek unavailable')
 provider=RequestQuotaProvider(settings,out/'requests.json')
 app=create_app(settings,provider=provider,database_path=out/'isolated.sqlite3')
 token=secrets.token_urlsafe(32);(out/'control.json').write_text(json.dumps({'token':token}),encoding='utf-8')
 @app.post('/benchmark/control')
 async def control(body:dict,authorization:str=Header('')):
  if authorization!='Bearer '+token:raise HTTPException(403)
  if provider.active or body.get('model') not in provider.providers:raise HTTPException(409)
  provider.model=body['model'];provider.case=str(body['case'])[:80]
  return {'ready':True}
 sources=list((root/'backend/mimi').rglob('*.py'))+list((root/'frontend/src').rglob('*.ts*'))
 sources += [Path(__file__),root/'frontend/scripts/benchmark-cinema-v2.mjs',root/'backend/scripts/prepare_benchmark_v2.py',root/'frontend/vite.config.ts']
 manifest={str(file.relative_to(root)):hashlib.sha256(file.read_bytes()).hexdigest() for file in sources}
 target=out/'source-manifest.json'
 if target.exists() and provider.rows and json.loads(target.read_text())!=manifest:raise SystemExit('Source changed after paid requests')
 target.write_text(json.dumps(manifest,indent=2),encoding='utf-8')
 print('v2 ready:30 requests/model,1024 output tokens, thinking disabled, no USD cap',flush=True)
 uvicorn.run(app,host='127.0.0.1',port=8766,log_level='warning')
