"""Offline independent v4 analysis; every semantic verdict requires an attributed review."""
from pathlib import Path
from datetime import datetime
from collections import Counter
import csv,hashlib,json,statistics,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from mimi.benchmark_v4 import grade_turn
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'backend/artifacts/benchmark-v4-2026-12-02';OUT=ROOT/'output/benchmark-v4'
load=lambda name:json.loads((DATA/name).read_text(encoding='utf-8'))

def uid(phase,block,row):return ':'.join([phase,block['model'],block['variant'],block['trial'],row['id']])

def main():
    reviews=load('semantic-review.json')['reviews'] if (DATA/'semantic-review.json').exists() else {}
    ledger=load('requests.json')['requests'];oracle=load('oracle.json');manifest=load('source-manifest.json')
    for name,sha in manifest.items():assert hashlib.sha256((DATA/'frozen-source'/name).read_bytes()).hexdigest()==sha,name
    records=[];phases={};pairs=[]
    for phase in ('pilot','main','fault'):
        file=DATA/f'results-{phase}.json'
        if not file.exists():continue
        data=load(file.name);phases[phase]=bool(data.get('finishedAtUtc'))
        for block in data['blocks']:
            for row in block['rows']:
                id=row['id'];key=f'{phase}/{block["variant"]}/{block["trial"]}/{id}'
                calls=[x for x in ledger if x['case']==key and x['model']==block['model']]
                before=row.get('before',{}).get('state',{});after=row.get('after',{}).get('state',{})
                setup=(phase=='main' and (id=='G' or id=='C' or id=='U' and block['trial'].startswith('P/'))) or phase=='fault' and id=='S'
                expected={k:oracle['selection'][k] for k in ('branchId','movieId','sessionId','date')}
                if id in ('C','D'):expected.update(date=oracle['alternateDate'],sessionId='')
                if id in ('U','G','P','S','A','C','D'):expected['seats']=[]
                if id=='M':expected['seats']=['E7']
                if id=='O':
                    setup_row=next((x for x in block['rows'] if x['id'] in ('G','S')),None)
                    opts=((setup_row or {}).get('after',{}).get('state',{}).get('cinemaContext') or {}).get('options',[])
                    expected['seats']=opts[1]['seats'] if len(opts)>1 else ['DEPENDENCY_FAILED']
                preserve=['branchId','movieId']
                if id not in ('C','D'):preserve+=['date','sessionId']
                if id not in ('O','C'):preserve+=['seats']
                facts={'service':'cinema','state':{**expected}}
                lens=after.get('cinemaContext')
                if id=='W':facts['state']['cinemaContext']={'view':'price','comparisonScope':'week','sessions':oracle['weekly']['sessions'],'options':[]}
                elif lens and id in ('G','P','S'):
                    # Options are variable outputs. Their validity is checked against frozen raw API by the runner.
                    facts['state']['cinemaContext']={'view':'seats','options':lens.get('options',[]) if row.get('autoPassed') else []}
                else:facts['state']['cinemaContext']=None
                review=reviews.get(uid(phase,block,row));grade=grade_turn({**row,'paidRequestCount':len(calls)},
                    {'ui':expected,'preserve':preserve,'facts':facts},review)
                extra=[c for c in row.get('checks',[]) if c['name'] not in ('Phiên kết thúc không lỗi','Hỏi số người')]
                grade['uiPassed']=grade['uiPassed'] and bool(extra) and all(c['passed'] for c in extra)
                if not grade['uiPassed']:grade['taskPassed']=False;grade['modelFirstAttemptPassed']=False if calls else None
                item={'uid':uid(phase,block,row),'phase':phase,'model':block['model'],'variant':block['variant'],'trial':block['trial'],'id':id,
                      'setupTurn':setup,'answer':row.get('answer',''),'prompt':row.get('prompt',''),'error':row.get('error') or block.get('error'),
                      'runtimeErrors':[e.get('code') for e in row.get('events',[]) if e.get('type')=='error'],
                      'checks':row.get('checks',[]),'grade':grade,'requests':len(calls),
                      'firstTextMs':row.get('firstTextMs'),'completeMs':row.get('completeMs'),
                      'toolRejected':sum(e.get('type')=='tool.result' and e.get('ok') is False for e in row.get('events',[])),
                      'toolAccepted':sum(e.get('type')=='tool.result' and e.get('ok') is True for e in row.get('events',[])),
                      'feedbackChanges':sum(bool(c['feedbackChanges']) for c in calls),
                      'upperUsd':sum(c.get('costUpperUsd',0) for c in calls)}
                records.append(item)
                if phase=='fault' and id!='S' and calls:
                    pairs.append({'model':block['model'],'variant':block['variant'],'trial':block['trial'],'hash':calls[0]['beforeFeedbackSha256']})
    costs={}
    for phase in phases:
        qs=[x for x in ledger if x['case'].startswith(phase+'/')];est=0;missing=0
        for q in qs:
            u=q.get('usage') or {}
            if not all(k in u for k in ('prompt_tokens','completion_tokens')):missing+=1;continue
            dt=datetime.fromisoformat(q['startedUtc']);factor=1 if dt.weekday()<5 and (1<=dt.hour<4 or 6<=dt.hour<10) else .5
            hit=u.get('prompt_cache_hit_tokens',0);miss=u.get('prompt_cache_miss_tokens',u['prompt_tokens']-hit)
            rates=(.006,.30,1.20) if q['model']=='deepseek-flash' else (.044,1.32,3.96)
            est+=(hit*rates[0]+miss*rates[1]+u['completion_tokens']*rates[2])*factor/1e6
        costs[phase]={'requests':len(qs),'upperUsd':sum(q.get('costUpperUsd',0) for q in qs),'cacheEstimateUsd':est,'missingUsage':missing}
    groups=[]
    for phase in ('main','fault'):
        for model in ('deepseek-flash','deepseek-v4-pro'):
            for variant in ('baseline','detailed'):
                xs=[r for r in records if r['phase']==phase and r['model']==model and r['variant']==variant and not r['setupTurn']]
                measured=[r for r in xs if r['requests']>0]
                groups.append({'phase':phase,'model':model,'variant':variant,'n':len(xs),'policyOnly':len(xs)-len(measured),'modelTasks':len(measured),
                    'uiPassed':sum(r['grade']['uiPassed'] for r in measured),'answerPassed':sum(r['grade']['answerPassed'] is True for r in measured),
                    'preserved':sum(r['grade']['selectionPreserved'] for r in measured),'success':sum(r['grade']['taskPassed'] is True for r in measured),
                    'firstAttempt':sum(r['grade']['modelFirstAttemptPassed'] is True for r in measured),
                    'needsReview':sum(r['grade']['needsReview'] for r in xs),
                    'targetRequests':sum(r['requests'] for r in xs),
                    'medianFirstTextMs':statistics.median([r['firstTextMs'] for r in measured if r['firstTextMs'] is not None]) if any(r['firstTextMs'] is not None for r in measured) else None})
    comparisons=[]
    for trial in sorted({p['trial'] for p in pairs}):
        ps=[p for p in pairs if p['trial']==trial]
        comparisons.append({'trial':trial,'compared':len(ps),'identicalBeforeFeedback':len({p['hash'] for p in ps})==1,'inputs':ps})
    summary={'phaseComplete':phases,'groups':groups,'costs':costs,'records':records,'fixedInputComparisons':comparisons,
             'requestsTotal':len(ledger),'providerErrors':[{'case':q['case'],'model':q['model'],'error':q.get('error')} for q in ledger if q['status']!='completed']}
    (DATA/'analysis.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
    with (OUT/'MiMi-Benchmark-v4-tung-luot.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(['ID','Phần','Model','Phản hồi lỗi','Chuẩn bị','UI đúng','Lời đúng','Giữ lựa chọn','Đạt tác vụ','Đúng ngay lần đầu','Request trả phí','Lời bị chặn','Yêu cầu','MiMi trả lời','Nhận xét'])
        for r in records:
            g=r['grade'];w.writerow([r['uid'],r['phase'],r['model'],r['variant'],r['setupTurn'],g['uiPassed'],g['answerPassed'],g['selectionPreserved'],g['taskPassed'],g['modelFirstAttemptPassed'],r['requests'],len(g['rejectedModelAnswers']),r['prompt'],r['answer'],(g.get('review') or {}).get('note','CHƯA REVIEW')])
    print(json.dumps({'groups':groups,'costs':costs,'fixedInputComparisons':comparisons,'providerErrors':summary['providerErrors']},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
