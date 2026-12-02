"""Rebuild the editorial EDL from genuine capture events, never from invented UI actions.

PCM is scheduled with the same max(arrival, audioTail) rule as aiSession.ts.
Only idle waits and trailing assistant sentences are removed. Playback stays 1x.
Run again after replacing a capture. ASR analysis is advisory, never an app transcript.
"""
from pathlib import Path
import json, wave, hashlib, os
from datetime import datetime, timedelta, timezone
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
FPS=30
segments=[]
cursor=90
proofs=[]
facts={}

def read_wav(path):
    with wave.open(str(path)) as f:
        assert f.getframerate()==48000 and f.getnchannels()==1
        return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.int32)

def add(mode,turn,role,start,end):
    global cursor
    duration=round((end-start)*FPS)
    segments.append(dict(mode=mode,turn=turn,role=role,fromFrame=cursor,duration=duration,sourceFrame=round(start*FPS)))
    cursor+=duration

for mode in os.environ.get('MIMI_EDIT_CASES','cinema,bus,drink').split(','):
    directory=ROOT/'public/voice-proof'/f'voice-{mode}'
    evidence=json.loads((directory/'evidence.json').read_text(encoding='utf8'))
    assert not evidence['errors'] and evidence['completed']==(3 if mode=='cinema' else 1)
    if mode in ['cinema','bus']:
        fixture=json.loads((ROOT/'../fixtures/production-demo.json').read_text(encoding='utf8'))
        day=datetime.fromtimestamp(evidence['started']/1000,timezone(timedelta(hours=7))).date()
        expected=(day+timedelta(days=fixture[mode]['dayOffset'])).isoformat()
        assert evidence['finalContext']['state']['date']==expected, f'{mode}: actual UI date does not match the spoken relative date'
    events=evidence['events']
    if mode=='cinema':
        proposals=[e['patch']['suggestedSeats'] for e in events if e['type']=='ui.action' and e.get('patch',{}).get('suggestedSeats')]
        facts['cinema']=dict(initial=proposals[0],refined=proposals[-1],selected=evidence['finalContext']['state']['seats'],date=evidence['finalContext']['state']['date'])
    turns=list(dict.fromkeys(e['turnId'] for e in events if e['type']=='transcript.final'))
    length=int((max(e['at'] for e in events)/1000+3)*48000)
    mix=np.zeros(length,dtype=np.int32)
    for i,turn in enumerate(turns):
        stream=[e for e in events if e.get('turnId')==turn]
        chunks=[e for e in stream if e['type']=='audio.chunk' and e['direction']=='received']
        source=read_wav(directory/f'response-{i+1}.wav')
        offset=0;tail=0;sentences=[]
        for chunk in chunks:
            arrival=chunk['at']/1000
            if tail and arrival-tail>.15:sentences.append(tail)
            start=max(arrival,tail)
            n=chunk['pcmBytes']//2
            pos=round(start*48000)
            mix[pos:pos+n]+=source[offset:offset+n]
            offset+=n;tail=start+n/48000
        sentences.append(tail)
        assert offset==len(source)
        first=chunks[0]['at']/1000
        mic=next(e for e in stream if e['type']=='audio.start')['at']/1000+.4
        name=evidence['names'][i]
        customer=read_wav(ROOT/'public/audio/voice/requests'/f'{name}.wav')
        pos=round(mic*48000);mix[pos:pos+len(customer)]+=customer
        add(mode,i,'request',mic,mic+len(customer)/48000+.12)
        actions=[e for e in stream if e['type']=='ui.action']
        assert actions, f'{mode} needs applied UI actions'
        # Keep each genuine applied UI transition; remove idle tool/network gaps
        # between them rather than implying an accelerated continuous recording.
        windows=[]
        for action in actions:
            start=action['at']/1000-.15
            end=min(first-.08,start+.85)
            if windows and start-windows[-1][1]<.25:windows[-1][1]=end
            else:windows.append([start,end])
        for start,end in windows:add(mode,i,'action',start,end)
        # Cinema keeps the central proposal + not-held sentence, the refinement
        # + not-held sentence, then the accepted choice's complete first sentence.
        count=([2,2,1][i] if mode=='cinema' else 1)
        # Bus dates can create a synthesis pause inside a sentence. Preserve
        # the whole real response rather than treating that pause as punctuation.
        end=(tail if mode=='bus' else sentences[min(count-1,len(sentences)-1)])+.15
        add(mode,i,'reply',first-.04,end)
    output=directory/'synchronized.wav'
    with wave.open(str(output),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000)
        f.writeframes(np.clip(mix,-32768,32767).astype('<i2').tobytes())
    proofs.append(dict(mode=mode,evidenceSha256=hashlib.sha256((directory/'evidence.json').read_bytes()).hexdigest(),recordingSha256=hashlib.sha256((directory/'recording.webm').read_bytes()).hexdigest()))

assert cursor<=3000, f'Edit has {cursor/30:.2f}s before crescendo; total would exceed the 180s launch + demo budget'
crescendo=cursor+min(60,max(0,2700-cursor))
outro=crescendo+180
result=dict(fps=FPS,duration=outro+120,segments=segments,contentEnd=cursor,crescendoFrom=crescendo,outroFrom=outro,proofs=proofs,facts=facts,
    method='Actual recorded UI at 1x. Idle waits and trailing reply sentences removed at hard editorial cuts. No UI reconstruction, injected transcript, assistant response or benchmark claim. Captions outside the app are editorial summaries. Original recorded microphone supplied through an isolated virtual input. Response PCM scheduled from actual received chunks using the client audioTail rule.')
(ROOT/'studio/src/voiceDemoEdit.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
(ROOT/'docs/rebuild/voice-demo-edit.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(dict(contentSeconds=cursor/FPS,segments=len(segments)),ensure_ascii=True))
