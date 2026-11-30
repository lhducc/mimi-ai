"""Silero ONNX streaming at 16 kHz; recurrent state is per utterance/session."""
from pathlib import Path
import numpy as np
import onnxruntime as ort


class SileroVad:
    frame_samples = 512
    sample_rate = 16000

    def __init__(self, model: Path):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        self.session = ort.InferenceSession(str(model), options, providers=['CPUExecutionProvider'])
        self.reset()

    def reset(self):
        self.state = np.zeros((2, 1, 128), dtype=np.float32)
        self.context = np.zeros((1, 64), dtype=np.float32)

    def probability(self, frame: np.ndarray) -> float:
        frame = np.asarray(frame, dtype=np.float32)
        if frame.shape != (self.frame_samples,) or not np.isfinite(frame).all():
            raise ValueError('Silero requires 512 finite mono float32 samples at 16000 Hz')
        combined = np.concatenate((self.context, frame[None, :]), axis=1)
        out, self.state = self.session.run(None, {
            'input': combined, 'state': self.state, 'sr': np.array(16000, dtype=np.int64),
        })
        self.context = combined[:, -64:].copy()
        return float(out[0, 0])


class SpeechEndpoint:
    """Endpoint hysteresis; silence duration uses audio time, not wall time."""
    def __init__(self, threshold=0.5, silence_ms=600, min_speech_ms=96):
        self.threshold = threshold
        self.silence_frames = max(1, (silence_ms + 31) // 32)
        self.minimum_frames = max(1, (min_speech_ms + 31) // 32)
        self.reset()

    def reset(self):
        self.speaking = False
        self.speech_frames = 0
        self.quiet_frames = 0

    def feed(self, probability: float) -> str | None:
        if probability >= self.threshold:
            self.speech_frames += 1
            self.quiet_frames = 0
            if not self.speaking and self.speech_frames >= self.minimum_frames:
                self.speaking = True
                return 'speech.start'
        elif self.speaking:
            self.quiet_frames += 1
            if self.quiet_frames >= self.silence_frames:
                self.reset()
                return 'speech.end'
        else:
            self.speech_frames = 0
        return None
