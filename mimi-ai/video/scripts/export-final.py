"""Join the two approved exports without changing their encoded pictures."""
from pathlib import Path
import hashlib
import io
import json
import subprocess
import wave

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'out/final'
FF = ROOT / 'studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
FP = FF.with_name('ffprobe.exe')
SOURCES = [(OUT / 'mimi-launch-v3.mp4', 2306),
           (OUT / 'mimi-demo-full-ui-voice-music.mp4', 3000)]
OUT.mkdir(parents=True, exist_ok=True)
parts = []
for source, frames in SOURCES:
    decoded = subprocess.check_output([str(FF), '-loglevel', 'error', '-i', str(source),
        '-vn', '-ar', '48000', '-ac', '2', '-f', 'wav', 'pipe:1'])
    with wave.open(io.BytesIO(decoded)) as audio:
        pcm = audio.readframes(audio.getnframes())
    length = frames * 1600 * 4  # 48kHz, stereo PCM16, 30fps
    parts.append((pcm + bytes(max(0, length - len(pcm))))[:length])
listing = OUT / 'launch-demo-final-inputs.txt'
listing.write_text(''.join(f"file '{p.as_posix()}'\nduration {n / 30}\n"
                          for p, n in SOURCES), encoding='utf8')
mixed = OUT / 'launch-demo-final-mix.wav'
with wave.open(str(mixed), 'wb') as audio:
    audio.setnchannels(2)
    audio.setsampwidth(2)
    audio.setframerate(48000)
    audio.writeframes(b''.join(parts))
output = OUT / 'mimi-launch-demo-final.mp4'
subprocess.run([str(FF), '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0',
    '-i', str(listing), '-i', str(mixed), '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', str(5306 / 30),
    '-movflags', '+faststart', str(output)], check=True)
metadata = json.loads(subprocess.check_output([str(FP), '-v', 'error', '-show_streams',
    '-show_format', '-of', 'json', str(output)]))
assert int(next(s for s in metadata['streams'] if s['codec_type'] == 'video')['nb_frames']) == 5306
assert float(metadata['format']['duration']) < 180
print(json.dumps(dict(output=str(output), sha256=hashlib.sha256(output.read_bytes()).hexdigest(),
                      seconds=metadata['format']['duration'])))
# These are newly generated intermediates, never user inputs.
listing.unlink()
mixed.unlink()
