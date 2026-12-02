"""Explicit isolated benchmark server; production configuration untouched."""
from pathlib import Path
from dataclasses import replace
import argparse,hashlib,json,os,secrets,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi import Header,HTTPException
import uvicorn
from mimi.config import Settings
from mimi.app import create_app
from mimi.benchmark_v4_live import EvaluationProvider
from mimi import partner_cinema

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--live',action='store_true');a=p.parse_args()
 if not a.live:raise SystemExit('Requires --live')
 root=Path(__file__).resolve().parents[2];out=root/'backend/artifacts/benchmark-v4-2026-12-02'
 if (out/'requests.json').exists() and json.loads((out/'requests.json').read_text(encoding='utf-8'))['requests']:raise SystemExit('Paid run exists; do not overwrite/restart')
 raw=(out/'snapshot.json').read_bytes();decl=json.loads((out/'declaration.json').read_text(encoding='utf-8'))
 assert hashlib.sha256(raw).hexdigest()==decl['snapshotSha256']
 snapshot=json.loads(raw);os.environ['MIMI_LIVE_PARTNER_CINEMA']='1';os.environ['MIMI_CINESTAR_HOLDS_ENABLED']='0'
 partner_cinema._CACHE.clear();partner_cinema._fetch_json=lambda key,url,ttl=60:snapshot['responses'].get(url)
 settings=replace(Settings.load(),live_enabled=True,max_calls=-1,tts_enabled=False,stt_enabled=False,origins=('http://127.0.0.1:5174',))
 if not settings.llm_ready:raise SystemExit('Missing paid opt-in config')
 provider=EvaluationProvider(settings,out)
 app=create_app(settings,provider=provider,database_path=out/'isolated.sqlite3')
 token=secrets.token_urlsafe(32);(out/'control.json').write_text(json.dumps({'token':token}),encoding='utf-8')
 @app.post('/benchmark/control')
 async def control(body:dict,authorization:str=Header('')):
  if authorization!='Bearer '+token:raise HTTPException(403)
  if provider.active:raise HTTPException(409)
  if body.get('model') not in provider.providers or body.get('variant') not in ('baseline','detailed'):raise HTTPException(400)
  provider.model=body['model'];provider.variant=body['variant'];provider.case=str(body['case'])[:120];provider.inject=body.get('inject');provider.preparing=body.get('preparing',False);provider.prepare_round=0
  return {'ready':True}
 sources=list((root/'backend/mimi').rglob('*.py'))+list((root/'frontend/src').rglob('*.ts*'))
 sources += [Path(__file__),root/'backend/scripts/prepare_benchmark_v4.py',root/'frontend/scripts/benchmark-cinema-v4.mjs',root/'frontend/vite.config.ts']
 manifest={str(f.relative_to(root)).replace('\\','/'):hashlib.sha256(f.read_bytes()).hexdigest() for f in sources}
 for name in manifest:
  target=out/'frozen-source'/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes((root/name).read_bytes())
 (out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
 print('v4 ready: no USD/request quota; text only; baseline/detailed feedback',flush=True)
 uvicorn.run(app,host='127.0.0.1',port=8766,log_level='warning')
