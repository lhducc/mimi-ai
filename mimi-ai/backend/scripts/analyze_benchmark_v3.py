"""Independent analysis: all v3 outcomes, separate phases and setup turns."""
from pathlib import Path
from datetime import datetime
from collections import Counter
import csv,hashlib,json,statistics,sys
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'backend/artifacts/benchmark-v3-2026-12-02'
def load(name):return json.loads((DATA/name).read_text(encoding='utf-8'))
def main():
    phases={phase:load(f'results-{phase}.json') for phase in ('pilot','main','fault')}
    if any(not r.get('finishedAtUtc') for r in phases.values()):raise SystemExit('Run not completed')
    ledger=load('requests.json')['requests'];manifest=load('source-manifest.json')
    for name,digest in manifest.items():
        assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name
    records=[];starts=[]
    for phase,result in phases.items():
        for block in result['blocks']:
            if block.get('error'):
                records.append({'phase':phase,'model':block['model'],'variant':block['variant'],'trial':block['trial'],'setupFailure':block['error'],'passed':False})
            for row in block['rows']:
                key=f'{phase}/{block["variant"]}/{block["trial"]}/{row["id"]}'
                calls=[x for x in ledger if x['case']==key and x['model']==block['model']]
                rejected=[e for e in row.get('events',[]) if e['type']=='tool.result' and e.get('ok') is False]
                accepted=[e for e in row.get('events',[]) if e['type']=='tool.result' and e.get('ok') is True]
                item={'phase':phase,'model':block['model'],'variant':block['variant'],'trial':block['trial'],'id':row['id'],
                      'setupTurn':row['id']=='G','injected':phase=='fault' and row['id']!='G',
                      'passed':row.get('autoPassed',False),'firstAttempt':row.get('firstAttemptWithoutRecovery',False),
                      'answer':row.get('answer',''),'prompt':row.get('prompt',''),'error':row.get('error'),
                      'checks':row.get('checks',[]),'rejectedResults':len(rejected),'acceptedResults':len(accepted),
                      'requests':len(calls),'usageMissing':sum(not x.get('usage') for x in calls),
                      'upperUsd':sum(x.get('costUpperUsd',0) for x in calls),
                      'firstTextMs':row.get('firstTextMs'),'serverEndMs':row.get('completeMs'),
                      'beforeSeats':row.get('before',{}).get('state',{}).get('seats'),
                      'afterSeats':row.get('after',{}).get('state',{}).get('seats'),
                      'eventErrors':[e['code'] for e in row.get('events',[]) if e['type']=='error'],
                      'feedbackRequestCount':sum(bool(c['feedbackChanges']) for c in calls)}
                if row['id']=='O':
                    setup=next((x for x in block['rows'] if x['id']=='G'),None)
                    item['validSetup']=bool(setup and setup.get('autoPassed'))
                records.append(item)
                if calls and not item['injected']:
                    starts.append({'phase':phase,'trial':block['trial'],'id':row['id'],'model':block['model'],'variant':block['variant'],'hash':calls[0]['beforeFeedbackSha256']})
    costs={}
    for phase in phases:
        qs=[q for q in ledger if q['case'].startswith(phase+'/')];estimate=0;missing=0
        for request in qs:
            u=request.get('usage',{})
            if not all(k in u for k in ('prompt_tokens','completion_tokens')):missing+=1;continue
            dt=datetime.fromisoformat(request['startedUtc']);peak=dt.weekday()<5 and (1<=dt.hour<4 or 6<=dt.hour<10)
            # No Chinese public holiday override is needed on2026-12-02.
            rates=(.006,.30,1.20) if request['model']=='deepseek-flash' else (.044,1.32,3.96)
            factor=1 if peak else .5
            hit=u.get('prompt_cache_hit_tokens',0);miss=u.get('prompt_cache_miss_tokens',u['prompt_tokens']-hit)
            estimate+=(hit*rates[0]+miss*rates[1]+u['completion_tokens']*rates[2])*factor/1e6
        costs[phase]={'requests':len(qs),'upperUsdKnown':sum(x.get('costUpperUsd',0) for x in qs),'cacheEstimateUsdKnown':estimate,'missingUsageRequests':missing}
    groups=[]
    for phase in ('main','fault'):
        for model in ('deepseek-flash','deepseek-v4-pro'):
            for variant in ('baseline','detailed'):
                items=[x for x in records if x['phase']==phase and x['model']==model and x['variant']==variant and not x.get('setupTurn')]
                errors=[x for x in items if x.get('rejectedResults',0)>0]
                groups.append({'phase':phase,'model':model,'variant':variant,'n':len(items),'success':sum(x['passed'] for x in items),
                    'firstAttempt':sum(x.get('firstAttempt',False) for x in items),
                    'recoveryExposures':len(errors),'recovered':sum(x['passed'] for x in errors),
                    'rejectedResults':sum(x.get('rejectedResults',0) for x in items),
                    'allToolResults':sum(x.get('rejectedResults',0)+x.get('acceptedResults',0) for x in items),
                    'medianFirstTextMs':statistics.median([x['firstTextMs'] for x in items if x.get('firstTextMs') is not None]) if any(x.get('firstTextMs') is not None for x in items) else None,
                    'medianServerEndMs':statistics.median([x['serverEndMs'] for x in items if x.get('serverEndMs') is not None]) if any(x.get('serverEndMs') is not None for x in items) else None})
    comparisons=[]
    for phase,trial,id,model in sorted({(x['phase'],x['trial'],x['id'],x['model']) for x in starts}):
        items=[x for x in starts if (x['phase'],x['trial'],x['id'],x['model'])==(phase,trial,id,model)]
        if len(items)==2:comparisons.append({'phase':phase,'trial':trial,'id':id,'model':model,'sameFirstInput':items[0]['hash']==items[1]['hash']})
    summary={'groups':groups,'costs':costs,'records':records,'initialInputComparisons':comparisons,
             'requestsTotal':len(ledger),'payloadErrors':[{'case':x['case'],'error':x.get('error')} for x in ledger if x['status']!='completed']}
    (DATA/'analysis.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    out=ROOT/'output/benchmark-v3';out.mkdir(parents=True,exist_ok=True)
    with (out/'MiMi-Benchmark-v3-tung-luot.csv').open('w',encoding='utf-8-sig',newline='') as file:
        writer=csv.writer(file);writer.writerow(['Phần','Model','Phản hồi lỗi','Kịch bản/lần','Lượt','Lượt chuẩn bị','Đạt tự động','Lệnh bị từ chối','Request trả phí','Ước tính bảo thủ USD','Yêu cầu','MiMi trả lời','Tiêu chí chưa đạt'])
        for x in records:writer.writerow([x['phase'],x['model'],x['variant'],x['trial'],x.get('id'),x.get('setupTurn'),x['passed'],x.get('rejectedResults'),x.get('requests'),x.get('upperUsd'),x.get('prompt'),x.get('answer'),'; '.join(c['name'] for c in x.get('checks',[]) if not c['passed']) or x.get('setupFailure')])
    print(json.dumps({'groups':groups,'costs':costs,'payloadErrors':summary['payloadErrors']},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
