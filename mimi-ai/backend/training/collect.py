"""Loopback-only recorder. No models, API keys or cloud uploads are used."""
import argparse
import base64
import io
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import threading
import uuid
import wave
from datetime import datetime, timezone
from .prompts import PROMPTS

ROOT = Path(__file__).resolve().parents[1]
PROMPT_BY_ID = {p['id']: p for p in PROMPTS}


def save_recording(directory, payload, lock):
    if payload.get('consent') is not True or payload.get('reviewed') is not True:
        raise ValueError('Cần đồng ý lưu và kiểm tra bản ghi trước khi lưu.')
    prompt = PROMPT_BY_ID.get(payload.get('promptId'))
    speaker = payload.get('speaker', '')
    text = payload.get('text', '')
    if not isinstance(text, str): raise ValueError('Bản chép lời không hợp lệ.')
    text = text.strip()
    if prompt is None or not isinstance(speaker, str) or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{1,23}', speaker):
        raise ValueError('Mã người đọc hoặc mã câu không hợp lệ.')
    if not 1 <= len(text) <= 300 or not any(c.isalnum() for c in text):
        raise ValueError('Bản chép lời cần từ 1 đến 300 ký tự.')
    try:
        raw = base64.b64decode(payload['audio'], validate=True)
        if not 44 <= len(raw) <= 640_044: raise ValueError()
        with wave.open(io.BytesIO(raw), 'rb') as wav:
            if wav.getnchannels() != 1 or wav.getsampwidth() != 2 or wav.getframerate() != 16000:
                raise ValueError()
            frames = wav.getnframes()
            pcm = wav.readframes(frames)
            duration = frames / 16000
            if len(pcm) != frames * 2 or not .35 <= duration <= 20: raise ValueError()
    except (KeyError, TypeError, ValueError, wave.Error, EOFError):
        raise ValueError('Bản ghi phải là WAV PCM16 mono 16 kHz, dài 0,35–20 giây.') from None
    record_id = uuid.uuid4().hex
    relative = Path('recordings') / speaker / f'{prompt["id"]}-{record_id}.wav'
    row = {'id': record_id, 'audio': relative.as_posix(), 'text': text, 'promptId': prompt['id'],
           'promptGroup': prompt['group'], 'split': prompt['split'], 'category': prompt['category'],
           'speaker': speaker, 'duration': duration, 'sampleRate': 16000, 'source': 'human',
           'reviewed': True, 'consent': 'local-stt-training', 'createdAt': datetime.now(timezone.utc).isoformat()}
    with lock:
        path = directory / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        # Store only validated PCM, rebuilding the WAV without uploaded metadata.
        with wave.open(str(path), 'wb') as wav:
            wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(16000); wav.writeframes(pcm)
        try:
            with (directory / 'recordings.jsonl').open('a', encoding='utf-8') as out:
                out.write(json.dumps(row, ensure_ascii=False) + '\n')
        except Exception:
            path.unlink(missing_ok=True)
            raise
    return row


def make_server(directory, port=8770):
    directory = Path(directory).resolve()
    lock = threading.Lock()
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args): pass
        def reply(self, status, data, kind='application/json; charset=utf-8'):
            body = json.dumps(data, ensure_ascii=False).encode() if isinstance(data, (dict, list)) else data
            self.send_response(status)
            self.send_header('Content-Type', kind)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'")
            self.end_headers(); self.wfile.write(body)
        def trusted(self):
            return self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}')
        def do_GET(self):
            if not self.trusted(): self.reply(403, {'error':'Chỉ phục vụ trên máy local.'}); return
            assets = {'/': ('recorder.html','text/html; charset=utf-8'),
                      '/recorder.js': ('recorder.js','text/javascript; charset=utf-8'),
                      '/recorder.css': ('recorder.css','text/css; charset=utf-8')}
            if self.path in assets:
                filename, kind = assets[self.path]
                self.reply(200, (Path(__file__).parent / filename).read_bytes(), kind)
            elif self.path == '/pcm-worklet.js':
                self.reply(200, (ROOT.parent / 'frontend/src/shared/lib/pcm-worklet.js').read_bytes(), 'text/javascript; charset=utf-8')
            elif self.path == '/api/prompts': self.reply(200, PROMPTS)
            elif self.path == '/api/progress':
                manifest = directory / 'recordings.jsonl'
                with lock:
                    rows = [json.loads(line) for line in manifest.read_text(encoding='utf-8').splitlines()] if manifest.exists() else []
                self.reply(200, {'completed': [{'speaker': r['speaker'], 'promptId': r['promptId']} for r in rows], 'storage': str(directory)})
            else: self.reply(404, {'error':'Không tìm thấy.'})
        def do_POST(self):
            origins = (f'http://127.0.0.1:{self.server.server_port}', f'http://localhost:{self.server.server_port}')
            if not self.trusted() or self.headers.get('Origin') not in origins:
                self.reply(403, {'error':'Nguồn gửi không hợp lệ.'}); return
            if self.path != '/api/recordings': self.reply(404, {'error':'Không tìm thấy.'}); return
            try:
                length = int(self.headers.get('Content-Length','0'))
                if not 1 <= length <= 900_000: self.reply(413, {'error':'Bản ghi quá lớn.'}); return
                payload = json.loads(self.rfile.read(length))
                if not isinstance(payload, dict): raise ValueError('Dữ liệu không hợp lệ.')
                row = save_recording(directory, payload, lock)
                self.reply(201, {'id': row['id'], 'promptId':row['promptId']})
            except (ValueError, TypeError, AttributeError): self.reply(422, {'error':'Kiểm tra mã người đọc, bản chép lời, xác nhận và định dạng WAV.'})
    return ThreadingHTTPServer(('127.0.0.1', port), Handler)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8770)
    parser.add_argument('--data-dir',type=Path,default=ROOT/'data/stt-training')
    args=parser.parse_args()
    server=make_server(args.data_dir,args.port)
    print(f'MiMi STT recorder: http://127.0.0.1:{server.server_port}',flush=True)
    print('Audio stays local; no model training has started.',flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()


if __name__=='__main__': main()
