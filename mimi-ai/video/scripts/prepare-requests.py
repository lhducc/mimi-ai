"""Split the saved Gia Huy master at measured quiet paragraph boundaries."""
from pathlib import Path
import subprocess,wave,math,json,hashlib,io
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
ff=ROOT/'studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
src=ROOT/'public/audio/voice/gia-huy-requests-v2.mp3'
decoded=subprocess.check_output([str(ff),'-loglevel','error','-i',str(src),'-ar','48000','-ac','1','-f','wav','pipe:1'])
with wave.open(io.BytesIO(decoded)) as w:a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2');sr=w.getframerate()
names=['customer-cinema','customer-refine','customer-accept','customer-bus','customer-drink','call01','call02','call03']
bounds=[0,10.18,13.155,15.355,22.30,28.30,29.425,31.19,len(a)/sr]
out=ROOT/'public/audio/voice/requests';out.mkdir(exist_ok=True)
manifest={'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'tool':'ElevenLabs UI; Gia Huy - Southern TV Host; Generation 1','credits_used':495,'process':'48kHz PCM paragraph splits at measured quiet intervals; master unchanged; 16kHz derivative for virtual microphone','clips':[]}
for name,start,end in zip(names,bounds,bounds[1:]):
 part=a[round(start*sr):round(end*sr)];p=out/f'{name}.wav'
 with wave.open(str(p),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(part.tobytes())
 subprocess.run([str(ff),'-loglevel','error','-y','-i',str(p),'-ar','16000',str(out/f'{name}-16k.wav')],check=True)
 manifest['clips'].append({'name':name,'source_start':start,'source_end':end,'seconds':len(part)/sr,'frames30':math.ceil(len(part)/sr*30)})
 if name=='customer-cinema':
  env=[round(min(1,float(np.sqrt(np.mean((part[i:i+1600].astype(float)/32768)**2)))*12),4) for i in range(0,len(part),1600)]
  (ROOT/'studio/src/customerEnvelope.ts').write_text('export const customerEnvelope='+json.dumps(env)+';\n',encoding='utf8')
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(manifest['clips'],ensure_ascii=True))
