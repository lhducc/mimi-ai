import hashlib
import argparse
import json
from pathlib import Path
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import numpy as np
import soundfile as sf
import soxr
from mimi.vad import SileroVad, SpeechEndpoint
from mimi.config import local_environment


def main():
    parser = argparse.ArgumentParser(description='Check VAD on a reference recording without modifying the source.')
    env = local_environment()
    fallback = ROOT.parent / 'video/public/audio/voice/launch-v3/opening-synced.wav'
    parser.add_argument('--source', type=Path, default=Path(env.get('MIMI_REFERENCE_SOURCE_AUDIO', env.get('MIMI_REFERENCE_AUDIO', str(fallback)))))
    parser.add_argument('--output-dir', type=Path, default=ROOT / 'artifacts')
    args = parser.parse_args()
    model = ROOT / 'models' / 'silero' / 'silero_vad.onnx'
    source = args.source.resolve()
    destination = args.output_dir.resolve()
    if source == destination / 'reference.wav':
        parser.error('Source must differ from the generated reference.wav; choose --output-dir or --source.')
    if not source.is_file():
        parser.error('Reference recording is missing. Set --source or MIMI_REFERENCE_SOURCE_AUDIO.')
    before = hashlib.sha256(source.read_bytes()).hexdigest()
    wav, sr = sf.read(source, dtype='float32', always_2d=True)
    wav = wav.mean(axis=1)
    audio = soxr.resample(wav, sr, 16000).astype(np.float32)
    started = time.perf_counter()
    vad = SileroVad(model)
    load_seconds = time.perf_counter() - started
    endpoint = SpeechEndpoint()
    probabilities, events = [], []
    started = time.perf_counter()
    padded = np.pad(audio, (0, (-len(audio)) % 512))
    for offset in range(0, len(padded), 512):
        p = vad.probability(padded[offset:offset + 512])
        probabilities.append(p)
        event = endpoint.feed(p)
        if event:
            events.append({'type': event, 'atSeconds': round(offset / 16000, 3)})
    elapsed = time.perf_counter() - started
    vad.reset()
    quiet = [vad.probability(np.zeros(512, dtype=np.float32)) for _ in range(40)]
    # Prepare a derived six-second segment with the most speech; never overwrite source.
    width = min(len(probabilities), int(6 / .032))
    starts = np.convolve(np.asarray(probabilities), np.ones(width), mode='valid')
    first_sample = int(np.argmax(starts)) * 512
    ref = audio[first_sample:first_sample + 6 * 16000]
    destination.mkdir(parents=True, exist_ok=True)
    sf.write(destination / 'reference.wav', ref, 16000, subtype='PCM_16')
    assert hashlib.sha256(source.read_bytes()).hexdigest() == before
    report = {
        'sourceSha256': before, 'modelSha256': hashlib.sha256(model.read_bytes()).hexdigest(),
        'loadSeconds': load_seconds, 'audioSeconds': len(audio) / 16000,
        'processingSeconds': elapsed, 'rtf': elapsed / (len(audio) / 16000),
        'speechFrames': sum(p >= .5 for p in probabilities),
        'totalFrames': len(probabilities), 'silenceMaxProbability': max(quiet),
        'referenceStartSeconds': first_sample / 16000, 'referenceSeconds': len(ref) / 16000,
        'events': events, 'scope': 'one reference recording; not a general accuracy benchmark',
    }
    (destination / 'vad-smoke.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    assert report['speechFrames'] > 0 and report['silenceMaxProbability'] < .5


if __name__ == '__main__':
    main()
