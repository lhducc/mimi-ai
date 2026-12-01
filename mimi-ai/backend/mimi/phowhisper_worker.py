"""Persistent offline PhoWhisper; Silero endpoints, then final utterance decoding."""
import base64
import json
import os
from pathlib import Path
import sys


def gpu_libraries():
    handles = []
    if os.name == 'nt':
        root = Path(sys.prefix) / 'Lib/site-packages/nvidia'
        paths = [path for path in root.glob('*/bin') if path.is_dir()]
        os.environ['PATH'] = os.pathsep.join(map(str, paths)) + os.pathsep + os.environ.get('PATH', '')
        handles = [os.add_dll_directory(str(path)) for path in paths]
    return handles


class Recognizer:
    def __init__(self, model_dir, device='cpu'):
        from .stt import verify_phowhisper
        verify_phowhisper(model_dir)
        self.dll_handles = gpu_libraries() if device == 'cuda' else []
        from faster_whisper import WhisperModel
        self.model = WhisperModel(str(model_dir), device=device,
                                  compute_type='int8_float16' if device == 'cuda' else 'int8',
                                  cpu_threads=4, num_workers=1, local_files_only=True)

    def decode(self, audio):
        segments, _ = self.model.transcribe(audio, language='vi', task='transcribe',
                                            beam_size=5, temperature=0,
                                            condition_on_previous_text=False, vad_filter=False,
                                            no_repeat_ngram_size=3,
                                            max_new_tokens=256)
        text = ' '.join(segment.text.strip() for segment in segments).strip()
        return text if any(character.isalnum() for character in text) else ''


class Recording:
    def __init__(self, vad):
        from .vad import SpeechEndpoint
        self.vad = vad
        self.vad.reset()
        self.endpoint = SpeechEndpoint(silence_ms=650, min_speech_ms=160)
        self.pcm = bytearray()
        self.cursor = 0
        self.start = None
        self.last_voice = 0
        self.finished = False

    def feed(self, pcm):
        import numpy as np
        if not pcm or len(pcm) % 2 or len(pcm) > 8192 or len(self.pcm) + len(pcm) > 960000:
            raise ValueError('Invalid PCM')
        self.pcm.extend(pcm)
        while self.cursor + 1024 <= len(self.pcm):
            frame = np.frombuffer(bytes(self.pcm[self.cursor:self.cursor + 1024]), dtype='<i2').astype(np.float32) / 32768
            self.cursor += 1024
            probability = self.vad.probability(frame)
            state = self.endpoint.feed(probability)
            if state == 'speech.start' and self.start is None:
                self.start = max(0, self.cursor - 5 * 1024 - 6400)
            if probability >= .5 and self.start is not None:
                self.last_voice = self.cursor
            if state == 'speech.end':
                self.finished = True
                break
        return self.finished

    def audio(self):
        import numpy as np
        if self.start is None:
            return np.array([], dtype=np.float32)
        end = min(len(self.pcm), self.last_voice + 6400)
        return np.frombuffer(bytes(self.pcm[self.start:end]), dtype='<i2').astype(np.float32) / 32768


def respond(value):
    print(json.dumps(value, ensure_ascii=True), flush=True)


def main():
    import numpy as np
    from .vad import SileroVad
    config = json.loads(sys.stdin.readline())
    recognizer = Recognizer(config['model_dir'], config.get('device', 'cpu'))
    vad = SileroVad(Path(config['vad_model']))
    recognizer.decode(np.zeros(16000, dtype=np.float32))  # initialize kernels before accepting a call
    respond({'type': 'ready'})
    for line in sys.stdin:
        if json.loads(line).get('type') != 'start':
            raise ValueError('Expected start')
        recording = Recording(vad)
        respond({'type': 'recording'})
        for line in sys.stdin:
            message = json.loads(line)
            if message.get('type') == 'end':
                audio = recording.audio()
                text = recognizer.decode(audio) if len(audio) else ''
                respond({'type': 'final', 'text': text})
                break
            if message.get('type') != 'audio':
                raise ValueError('Expected audio')
            endpoint = recording.feed(base64.b64decode(message['data'], validate=True))
            respond({'type': 'partial', 'text': '', 'endpoint': endpoint})


if __name__ == '__main__':
    try:
        main()
    except Exception:
        respond({'type': 'error', 'code': 'STT_PHOWHISPER_FAILED'})
        sys.exit(1)
