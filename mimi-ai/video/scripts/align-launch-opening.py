from pathlib import Path
import json,wave,numpy as np,hashlib,subprocess,io
r=Path(__file__).resolve().parents[1];p=r/'public/audio/voice/launch-v3'
ff=r/'studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
decoded=subprocess.check_output([str(ff),'-loglevel','error','-i',str(r/'public/audio/voice/gia-huy-launch-opening.mp3'),'-ar','48000','-ac','1','-f','wav','pipe:1'])
with wave.open(io.BytesIO(decoded)) as w:a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2');sr=w.getframerate()
bounds=[0,3.285,5.96,10.11,11.745,14.3,16.35,19.14,22.555,len(a)/sr]
starts=[.55,4.5,7,11.1,12.55,15.1,17.1,20.45,25.05]
script=(r/'docs/rebuild/gia-huy-opening-reference-25s.txt').read_text(encoding='utf8').strip().split('\n\n')
mix=np.zeros(28*sr,dtype=np.int32);clips=[]
for i,(left,right,start,text) in enumerate(zip(bounds,bounds[1:],starts,script)):
 x=a[round(left*sr):round(right*sr)];env=np.array([np.sqrt(np.mean((x[j:j+480].astype(float)/32768)**2)) for j in range(0,len(x),480)]);active=np.where(env>.008)[0]
 l=max(0,active[0]*480-round(.08*sr));h=min(len(x),(active[-1]+1)*480+round(.1*sr));x=x[l:h]
 assert start+len(x)/sr<= (starts[i+1] if i<8 else 28), (i,start,len(x)/sr)
 pos=round(start*sr);mix[pos:pos+len(x)]+=x
 clip=p/f'paragraph-{i+1:02}.wav'
 with wave.open(str(clip),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(x.tobytes())
 clips.append(dict(paragraph=i+1,text=text,sourceStart=left+l/sr,sourceEnd=left+h/sr,placedAt=start,seconds=len(x)/sr))
with wave.open(str(p/'opening-synced.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(mix.astype('<i2').tobytes())
(p/'manifest.json').write_text(json.dumps({'source':'gia-huy-launch-opening.mp3','sha256':hashlib.sha256((r/'public/audio/voice/gia-huy-launch-opening.mp3').read_bytes()).hexdigest(),'process':'Decoded48kHz mono. Paragraph cuts in measured quiet gaps,80ms head100ms tail retained, idle pauses aligned to original scene boundaries. No speech speed or pitch change. ASR advisory only. Master unchanged.','clips':clips},ensure_ascii=False,indent=2),encoding='utf8')
# Approved reference is already preserved in public/reference; never overwrite it.
print(json.dumps(clips,ensure_ascii=True))
