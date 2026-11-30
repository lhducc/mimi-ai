"""Load d3 and the MiMi reference once; synthesize successive requests offline."""
import base64
from dataclasses import replace
import json
import logging
from pathlib import Path
import sys
from .config import Settings
from .tts import verify_d3, TtsUnavailable


def main():
    logging.disable(logging.CRITICAL)
    request = json.loads(sys.stdin.readline())
    settings = replace(Settings(), model_dir=Path(request['model_dir']), reference=Path(request['reference']))
    verify_d3(settings)
    import numpy as np
    from vieneu import Vieneu
    tts = Vieneu(backbone_repo=str(settings.model_dir), backend='onnx',
                 onnx_dir=str(settings.model_dir / 'onnx_update'), device='cpu',
                 dtype='float32', precision='fp32', threads=4)
    if getattr(tts.engine, 'sess_codec_step', None) is None:
        raise RuntimeError('True streaming decoder is unavailable')
    tts.encode_reference(str(settings.reference))
    print(json.dumps({'type': 'ready'}), flush=True)
    for line in sys.stdin:
        text = json.loads(line).get('text')
        if not isinstance(text, str) or not 1 <= len(text) <= 500:
            raise ValueError('Invalid speech text')
        for audio in tts.infer_stream(text, ref_audio=str(settings.reference), denoise=True):
            audio = np.asarray(audio, dtype=np.float32).reshape(-1)
            if not np.isfinite(audio).all():
                raise ValueError('Nonfinite audio')
            # At most 0.2 s per transport chunk; model generation granularity is unchanged.
            for start in range(0, len(audio), 9600):
                pcm = (np.clip(audio[start:start + 9600], -1, 1) * 32767).astype('<i2').tobytes()
                if pcm:
                    print(json.dumps({'type': 'audio', 'data': base64.b64encode(pcm).decode()}), flush=True)
        print(json.dumps({'type': 'done'}), flush=True)


if __name__ == '__main__':
    try:
        main()
    except TtsUnavailable as exc:
        print(json.dumps({'type': 'error', 'code': str(exc)}), flush=True)
        sys.exit(1)
    except Exception:
        print(json.dumps({'type': 'error', 'code': 'TTS_RUNTIME_FAILED'}), flush=True)
        sys.exit(1)
