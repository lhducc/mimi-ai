"""Prepare reviewed speech splits and measure raw pinned STT. Does not train weights."""
import argparse
import asyncio
import csv
from dataclasses import replace
import hashlib
import json
from pathlib import Path
import re
import unicodedata
import wave
from .prompts import PROMPTS
from .collect import ROOT, PROMPT_BY_ID


def normalize(text):
    return re.sub(r'[^\w\s]', ' ', unicodedata.normalize('NFC', text).lower()).split()


def distance(reference, hypothesis):
    row=list(range(len(hypothesis)+1))
    for i,left in enumerate(reference,1):
        next_row=[i]
        for j,right in enumerate(hypothesis,1):
            next_row.append(min(next_row[-1]+1,row[j]+1,row[j-1]+(left!=right)))
        row=next_row
    return row[-1]


def export_dataset(directory):
    directory=Path(directory).resolve()
    source=directory/'recordings.jsonl'
    if not source.is_file(): raise ValueError('Chưa có bản ghi đã xác nhận.')
    latest={}
    for line in source.read_text(encoding='utf-8').splitlines():
        row=json.loads(line)
        if row.get('source')!='human' or row.get('reviewed') is not True or row.get('consent')!='local-stt-training':
            raise ValueError('Chỉ xuất giọng người thật đã được kiểm tra và đồng ý sử dụng.')
        prompt=PROMPT_BY_ID.get(row.get('promptId'))
        if not prompt or row.get('split')!=prompt['split'] or row.get('promptGroup')!=prompt['group']:
            raise ValueError('Split/nhóm câu đã bị thay đổi; không được trộn holdout vào train.')
        latest[(row['speaker'],row['promptId'])]=row
    splits={name:[] for name in ('train','dev','test')}
    hashes,labels={},{}
    for row in latest.values():
        path=(directory/row['audio']).resolve()
        if not path.is_relative_to(directory/'recordings') or not path.is_file(): raise ValueError('Đường dẫn audio không hợp lệ.')
        with wave.open(str(path),'rb') as wav:
            if (wav.getnchannels(),wav.getsampwidth(),wav.getframerate())!=(1,2,16000): raise ValueError('Audio chưa đúng PCM16 mono 16 kHz.')
            pcm=wav.readframes(wav.getnframes())
            duration=len(pcm)/32000
            if not .35<=duration<=20: raise ValueError('Độ dài audio không hợp lệ.')
        digest=hashlib.sha256(pcm).hexdigest(); label=' '.join(normalize(row['text']))
        if not label: raise ValueError('Bản chép lời rỗng.')
        split=row['split']
        if digest in hashes and hashes[digest]!=split: raise ValueError('Audio bị trùng giữa train/dev/test.')
        if label in labels and labels[label]!=split: raise ValueError('Câu chép lời bị trùng giữa train/dev/test.')
        hashes[digest]=split;labels[label]=split
        splits[split].append({**row,'audio':str(path),'duration':duration,'pcmSha256':digest})
    if any(not rows for rows in splits.values()): raise ValueError('Cần có bản ghi ở cả train, dev và test trước khi xuất dataset.')
    output=directory/'export';output.mkdir(parents=True,exist_ok=True)
    for split,rows in splits.items():
        (output/f'{split}.jsonl').write_text(''.join(json.dumps(row,ensure_ascii=False)+'\n' for row in rows),encoding='utf-8')
    report={'status':'data-prepared-not-trained','counts':{k:len(v) for k,v in splits.items()},
            'seconds':{k:round(sum(r['duration'] for r in v),2) for k,v in splits.items()},
            'speakers':{k:sorted({r['speaker'] for r in v}) for k,v in splits.items()},
            'scope':'Phrase-heldout starter set. Same speaker across splits is personal adaptation, not unseen-speaker evidence.'}
    (output/'dataset-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    return report


async def evaluate(directory, split):
    # Training dependencies never enter the live inference environment.
    from mimi.config import Settings
    from mimi.stt import VietAsr, SttUnavailable
    directory=Path(directory).resolve()
    export_dataset(directory)
    rows=[json.loads(line) for line in (directory/'export'/f'{split}.jsonl').read_text(encoding='utf-8').splitlines()]
    engine=VietAsr(replace(Settings(),stt_enabled=True))
    results=[];edits=words=char_edits=chars=0
    try:
        await engine.warmup()
        for row in rows:
            with wave.open(row['audio'],'rb') as wav: pcm=wav.readframes(wav.getnframes())
            queue=asyncio.Queue(maxsize=64)
            async def feed():
                for at in range(0,len(pcm),3200):await queue.put(pcm[at:at+3200])
                await queue.put(None)
            async def ignore(*args):pass
            producer=asyncio.create_task(feed())
            try:
                try:
                    async with asyncio.timeout(60):text=await engine.stream(queue,ignore)
                except SttUnavailable as error:
                    if str(error)!='STT_NO_SPEECH':raise
                    text=''  # A missed utterance counts as deletions, never disappears from WER.
            finally:
                producer.cancel();await asyncio.gather(producer,return_exceptions=True)
            ref,hyp=normalize(row['text']),normalize(text)
            e=distance(ref,hyp);c=distance(' '.join(ref),' '.join(hyp))
            edits+=e;words+=len(ref);char_edits+=c;chars+=len(' '.join(ref))
            results.append({'promptId':row['promptId'],'speaker':row['speaker'],'reference':row['text'],'rawTranscript':text,'wordEdits':e})
    finally:await engine.close()
    report={'status':'baseline-only-not-finetuned','split':split,'utterances':len(results),
            'werNormalized':edits/words if words else None,'cerNormalized':char_edits/chars if chars else None,
            'normalization':'NFC, lowercase, punctuation removed; no catalog correction or alias replacement.',
            'results':results}
    (directory/'export'/f'baseline-{split}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    return {k:v for k,v in report.items() if k!='results'}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('command',choices=['prompts','export','evaluate'])
    parser.add_argument('--data-dir',type=Path,default=ROOT/'data/stt-training')
    parser.add_argument('--split',choices=['dev','test'],default='dev')
    args=parser.parse_args()
    if args.command=='prompts':
        args.data_dir.mkdir(parents=True,exist_ok=True)
        with (args.data_dir/'prompts.csv').open('w',encoding='utf-8-sig',newline='') as file:
            writer=csv.DictWriter(file,fieldnames=['id','split','category','group','text']);writer.writeheader();writer.writerows(PROMPTS)
        result={'prompts':len(PROMPTS),'path':str((args.data_dir/'prompts.csv').resolve()),'trainingStarted':False}
    elif args.command=='export':result=export_dataset(args.data_dir)
    else:result=asyncio.run(evaluate(args.data_dir,args.split))
    print(json.dumps(result,ensure_ascii=True,indent=2))


if __name__=='__main__':main()
