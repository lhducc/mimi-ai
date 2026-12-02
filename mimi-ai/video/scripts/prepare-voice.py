"""Regenerate only the approved MiMi clips from the untouched ElevenLabs master."""
from pathlib import Path
import io,subprocess,wave,json,hashlib
r=Path(__file__).resolve().parents[1];voice=r/'public/audio/voice'
ff=r/'studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
raw=subprocess.check_output([str(ff),'-loglevel','error','-i',str(voice/'mimi-launch.mp3'),'-ar','48000','-ac','1','-f','wav','pipe:1'])
with wave.open(io.BytesIO(raw)) as w:pcm=w.readframes(w.getnframes());sr=w.getframerate()
end=len(pcm)/2/sr
jobs=[('clips/mimi01.wav',0,3.815),('clips/mimi02.wav',3.815,7.875),('clips/mimi05.wav',15.23,end),('requests/mimi-journey.wav',7.875,9.375),('requests/mimi-coffee.wav',9.375,11.105),('requests/mimi-your-way.wav',13.925,15.23)]
rows=[]
for name,start,stop in jobs:
 p=voice/name;p.parent.mkdir(exist_ok=True)
 with wave.open(str(p),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(pcm[round(start*sr)*2:round(stop*sr)*2])
 rows.append(dict(file=name,sourceStart=start,sourceEnd=stop,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
(voice/'mimi-clips-manifest.json').write_text(json.dumps(dict(source='mimi-launch.mp3',masterUnchanged=True,clips=rows),indent=2),encoding='utf8')
