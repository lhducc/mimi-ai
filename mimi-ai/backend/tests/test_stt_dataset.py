import base64
import io
import json
import math
from pathlib import Path
import struct
import sys
import threading
import urllib.error
import urllib.request
import wave
import pytest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from training.collect import save_recording, make_server
from training.prompts import PROMPTS
from training.dataset import export_dataset, distance, normalize


def audio(seed=1):
    buffer=io.BytesIO()
    with wave.open(buffer,'wb') as wav:
        wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(16000)
        wav.writeframes(b''.join(struct.pack('<h',int(1000*math.sin(i*.02*seed))) for i in range(8000)))
    return base64.b64encode(buffer.getvalue()).decode()


def payload(prompt,seed=1):
    return {'promptId':prompt['id'],'speaker':'qa01','text':prompt['text'],'audio':audio(seed),'consent':True,'reviewed':True}


def test_prompt_splits_are_distinct_and_cover_names_and_negative_examples():
    assert len(PROMPTS)==84 and len({p['id'] for p in PROMPTS})==84
    assert len({' '.join(normalize(p['text'])) for p in PROMPTS})==84
    assert {s:sum(p['split']==s for p in PROMPTS) for s in ('train','dev','test')}=={'train':60,'dev':12,'test':12}
    assert any('MiMi' in p['text'] for p in PROMPTS)
    assert any('Cinestar' in p['text'] for p in PROMPTS)
    assert any(p['category']=='contrast' and 'mình' in p['text'] for p in PROMPTS)


def test_only_reviewed_consented_wav_can_be_saved_and_path_is_server_chosen(tmp_path):
    data=payload(PROMPTS[0]);lock=threading.Lock()
    for patch in [{'consent':False},{'reviewed':False},{'speaker':'../outside'},{'audio':'invalid'},{'text':'...'}]:
        with pytest.raises(ValueError):save_recording(tmp_path,{**data,**patch},lock)
    assert not (tmp_path/'recordings.jsonl').exists()
    row=save_recording(tmp_path,data,lock)
    assert row['source']=='human' and row['split']=='train' and row['reviewed']
    with wave.open(str(tmp_path/row['audio']),'rb') as wav:
        assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate())==(1,2,16000)


def test_export_keeps_latest_take_and_never_leaks_audio_between_splits(tmp_path):
    lock=threading.Lock()
    selected=[next(p for p in PROMPTS if p['split']==split) for split in ('train','dev','test')]
    for i,prompt in enumerate(selected,1):save_recording(tmp_path,payload(prompt,i),lock)
    save_recording(tmp_path,payload(selected[0],4),lock)
    report=export_dataset(tmp_path)
    assert report['counts']=={'train':1,'dev':1,'test':1}
    save_recording(tmp_path,payload(selected[2],4),lock)
    with pytest.raises(ValueError,match='Audio bị trùng'):export_dataset(tmp_path)


def test_export_requires_all_splits_and_valid_recording_paths(tmp_path):
    save_recording(tmp_path,payload(PROMPTS[0]),threading.Lock())
    with pytest.raises(ValueError,match='cả train, dev và test'):export_dataset(tmp_path)
    path=tmp_path/'recordings.jsonl'
    row=json.loads(path.read_text(encoding='utf-8'));row['audio']='../outside.wav'
    path.write_text(json.dumps(row),encoding='utf-8')
    with pytest.raises(ValueError,match='Đường dẫn'):export_dataset(tmp_path)


def test_metrics_keep_brand_errors_instead_of_catalog_correcting_them():
    ref=normalize('Xin chào MiMi!');hyp=normalize('Xin chào mình.')
    assert distance(ref,hyp)==1
    assert distance(ref,ref)==0


def test_recorder_accepts_only_its_own_origin_and_never_lists_audio_files(tmp_path):
    server=make_server(tmp_path,0)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}'
    try:
        with urllib.request.urlopen(base+'/api/prompts') as response:assert len(json.load(response))==84
        req=urllib.request.Request(base+'/api/recordings',data=json.dumps(payload(PROMPTS[0])).encode(),headers={'Content-Type':'application/json','Origin':'https://untrusted.example'},method='POST')
        with pytest.raises(urllib.error.HTTPError) as error:urllib.request.urlopen(req)
        assert error.value.code==403
        req.add_header('Origin',base)
        with urllib.request.urlopen(req) as response:assert response.status==201
        with pytest.raises(urllib.error.HTTPError) as error:urllib.request.urlopen(base+'/recordings/qa01/')
        assert error.value.code==404
    finally:server.shutdown();server.server_close();thread.join(timeout=3)
