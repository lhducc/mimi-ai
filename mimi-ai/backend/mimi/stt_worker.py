"""Keep the verified pipeline loaded; create a fresh stream per recording."""
import base64
import json
from pathlib import Path
import sys
from .stt import verify_stt


def respond(payload):
    print(json.dumps(payload, ensure_ascii=True), flush=True)


def speech_ended(payload):
    regions = payload.get('voiced_regions', [])
    speech = payload.get('speech', {})
    return bool(regions and speech.get('voiced_duration_s', 0) >= 0.16 and
                speech.get('total_duration_s', 0) - regions[-1]['end'] >= 0.65)


def main():
    request = json.loads(sys.stdin.readline())
    model_dir = Path(request['model_dir'])
    verify_stt(model_dir)
    from vietasr import Pipeline
    from vietasr.ffi import native
    native.lib.vietasr_set_log_level(4)
    # Module-level model_dir is essential: pipeline.set_model_dir alone permits
    # the SDK to prefer its embedded model over this verified checkpoint.
    pipe = Pipeline.new().set_execution_provider('cpu').add('vietasr', {
        'model_dir': str(model_dir), 'download': False, 'num_threads': 2,
        'partial_interval_ms': 640, 'vad_backend': 'silero',
        'emit_voiced_regions': True, 'min_silence_ms': 900,
        'min_speech_ms': 160, 'speech_pad_ms': 160,
    }).build()
    try:
        respond({'type': 'ready'})
        for line in sys.stdin:
            if json.loads(line).get('type') != 'start':
                raise ValueError('Expected recording start')
            with pipe.stream(sample_rate=16000) as stream:
                respond({'type': 'recording'})
                total = 0
                for line in sys.stdin:
                    message = json.loads(line)
                    if message['type'] == 'end':
                        respond({'type': 'final', 'text': stream.final().text})
                        break
                    pcm = base64.b64decode(message['data'], validate=True)
                    total += len(pcm)
                    if not pcm or len(pcm) % 2 or len(pcm) > 8192 or total > 960000:
                        raise ValueError('Invalid audio')
                    stream.accept(pcm)
                    result = stream.partial()
                    respond({'type': 'partial', 'text': result.text or result.partial,
                             'endpoint': speech_ended(result.payload)})
    finally:
        pipe.close()


if __name__ == '__main__':
    try:
        main()
    except Exception:
        respond({'type': 'error'})
        sys.exit(1)
