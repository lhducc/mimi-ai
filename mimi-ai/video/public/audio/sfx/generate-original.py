"""Original MiMi motion sound cues. Deterministic, stdlib-only, PCM16 mono 48kHz.

No third-party recordings or Freesound samples are used. These are restrained
designed motion punctuation, not representations of sounds emitted by the app.
"""
import array
import hashlib
import json
import math
from pathlib import Path
import random
import wave

ROOT = Path(__file__).resolve().parent
SR = 48000


def smooth_noise(n, seed, coefficient):
    rng = random.Random(seed)
    low = 0.0
    out = []
    for _ in range(n):
        low += coefficient * (rng.uniform(-1, 1) - low)
        out.append(low)
    return out


def save(name, values, peak_db, purpose):
    peak = max(abs(x) for x in values)
    gain = 10 ** (peak_db / 20) / peak
    ints = array.array('h', (int(max(-32767, min(32767, x * gain * 32767))) for x in values))
    path = ROOT / name
    with wave.open(str(path), 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(ints.tobytes())
    floats = [x / 32768 for x in ints]
    rms = (sum(x*x for x in floats)/len(floats))**0.5
    win = 480
    energies = [(sum(x*x for x in floats[i:i+win])/len(floats[i:i+win]))**0.5 for i in range(0,len(floats),win)]
    max_i = max(range(len(energies)), key=lambda i: energies[i])
    return {
        'file':name, 'source':'Original procedural sound design generated for MiMi; no sampled recordings',
        'author':'MiMi video production', 'purpose':purpose,
        'rights':'Original project asset; no third-party sample license required',
        'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
        'duration_seconds':len(ints)/SR,'sample_rate':SR,'channels':1,'codec':'pcm_s16le',
        'sample_peak_dbfs':round(20*math.log10(max(abs(x) for x in floats)),3),
        'rms_dbfs':round(20*math.log10(rms),3),
        'energy_peak_10ms_seconds':max_i*0.01,
        'energy_peak_30fps_frames':round(max_i*0.3,2),
        'changes':['Generated directly as WAV; peak-scaled to '+str(peak_db)+' dBFS'],
        'audition_status':'Not listened to by this sourcing agent; technical analysis only'
    }


manifest = []

# Airy motion: low-passed noise with a smooth single envelope, no pitch motif.
n = int(.65*SR)
noise = smooth_noise(n, 102, .13)
v = []
for i in range(n):
    t=i/SR
    u=t/.65
    env=math.sin(math.pi*u)**2.4
    v.append(noise[i]*env*(.8+.2*math.sin(2*math.pi*1.4*t)))
manifest.append(save('mimi-soft-whoosh.wav',v,-12,'Single camera/page movement; airy onset and soft tail'))

# Dry tactile punctuation: filtered noise burst and a heavily damped wood-like body.
n=int(.13*SR)
noise=smooth_noise(n,104,.6)
v=[]
for i in range(n):
    t=i/SR
    env=(1-math.exp(-t*2400))*math.exp(-t*76)
    body=math.sin(2*math.pi*780*t)*math.exp(-t*110)
    v.append(.8*noise[i]*env+.12*body)
manifest.append(save('mimi-dry-click.wav',v,-14,'Single deliberate touch/click emphasis, not app notification tone'))

# Soft reveal weight: low noise/bass, deliberately restrained rather than trailer boom.
n=int(.85*SR)
noise=smooth_noise(n,108,.04)
v=[]
phase=0
for i in range(n):
    t=i/SR
    env=(1-math.exp(-t*180))*math.exp(-t*9)
    freq=58+44*math.exp(-t*16)
    phase+=2*math.pi*freq/SR
    v.append((.45*math.sin(phase)+noise[i]*1.3)*env)
manifest.append(save('mimi-soft-impact.wav',v,-15,'Restrained logo/hero settle; no explosive or trailer-like weight'))

# Two-part glass-like shimmer with harmonics: original brand flourish, only at reveal.
n=int(1.25*SR)
v=[]
for i in range(n):
    t=i/SR
    x=0.0
    for start,freq,amp in [(0,1174.659,.46),(.13,1567.982,.30),(.23,2349.318,.10)]:
        tt=t-start
        if tt>=0:
            env=(1-math.exp(-tt*400))*math.exp(-tt*5.5)
            x+=amp*env*(math.sin(2*math.pi*freq*tt)+.14*math.sin(2*math.pi*freq*2.71*tt))
    v.append(x)
manifest.append(save('mimi-brand-shimmer.wav',v,-17,'Original light brand punctuation for launch reveal/sign-off; not live system feedback'))

(ROOT/'original-audio-manifest.json').write_text(json.dumps({'generator':'generate-original.py','version':1,'assets':manifest},indent=2),encoding='utf-8')
print(json.dumps(manifest,indent=2))
