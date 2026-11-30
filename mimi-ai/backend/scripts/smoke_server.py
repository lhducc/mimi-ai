"""Exercise the real HTTP/WebSocket server on loopback, without model/API calls."""
import asyncio
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


async def main():
    temporary = tempfile.TemporaryDirectory(prefix='mimi-business-smoke-')
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        port = probe.getsockname()[1]
    env = {**os.environ, 'MIMI_ENABLE_PAID_API': '0', 'MIMI_TTS_ENABLED': '0',
           'MIMI_LLM_PROVIDER': 'disabled', 'MIMI_LLM_MODEL': '', 'MIMI_LLM_MAX_CALLS': '0',
           'MIMI_DATABASE_PATH': str(Path(temporary.name) / 'smoke.sqlite3')}
    process = subprocess.Popen([sys.executable, '-m', 'uvicorn', 'mimi.app:app', '--host', '127.0.0.1',
                                '--port', str(port), '--ws-max-size', '20000', '--no-access-log'],
                               cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                               creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
    try:
        for _ in range(100):
            if process.poll() is not None:
                raise RuntimeError('Local server exited during startup')
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/health', timeout=.2) as r:
                    health = json.load(r)
                break
            except OSError:
                await asyncio.sleep(.1)
        else:
            raise RuntimeError('Local server startup timeout')
        assert health['status'] == 'ok' and not health['capabilities']['llm']

        def api(method, path, payload=None, token=None, key=None):
            headers = {'Content-Type': 'application/json'}
            if token:
                headers['Authorization'] = 'Bearer ' + token
            if key:
                headers['Idempotency-Key'] = key
            request = urllib.request.Request(f'http://127.0.0.1:{port}/api/v1{path}',
                data=json.dumps(payload).encode('utf-8') if payload is not None else None,
                headers=headers, method=method)
            with urllib.request.urlopen(request, timeout=5) as response:
                return json.load(response) if response.status != 204 else None

        result = api('POST', '/auth/register', {'phone': '0901234567', 'password': 'smoke-fixture-password'})
        token = result['accessToken']
        api('PUT', '/me/profile', {'name': 'Smoke', 'email': 'smoke@example.com'}, token)
        api('POST', '/me/addresses', {'label': 'Nhà', 'detail': 'Địa chỉ mẫu', 'area': 'TP. Hồ Chí Minh'}, token)
        assert api('POST', '/me/consent', {'version': '2026-11-23', 'accepted': True}, token)['ready']
        order = api('POST', '/me/orders', {'kind': 'food', 'items': [{'productId': 'coffee', 'quantity': 1}],
            'fulfillment': 'pickup', 'contact': {'name': 'Smoke', 'phone': '0901234567'}}, token, 'smoke-order-001')
        assert order['amount'] == 39000 and order['demo']
        assert api('POST', '/me/orders/' + order['id'] + '/cancel', token=token)['status'] == 'cancelled'
        assert len(api('GET', '/me/orders', token=token)) == 1
        api('DELETE', '/me', {'password': 'smoke-fixture-password'}, token)
        from websockets.asyncio.client import connect
        async with connect(f'ws://127.0.0.1:{port}/api/session', origin='http://localhost:5173') as ws:
            hello = json.loads(await asyncio.wait_for(ws.recv(), 3))
            assert hello['type'] == 'session.ready'
            await ws.send(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'smoke', 'text': 'Xin chào'}))
            events = [json.loads(await asyncio.wait_for(ws.recv(), 3)) for _ in range(3)]
            assert [e['type'] for e in events] == ['state', 'error', 'turn.end']
            assert events[1]['code'] == 'LLM_DISABLED'
            assert all(e['sessionId'] == hello['sessionId'] for e in events)
        print(json.dumps({'http': 'passed', 'businessApi': 'passed', 'websocket': 'passed', 'disabledModelError': 'passed',
                          'externalApiCalls': 0, 'serverStoppedAfterTest': True}))
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)
        temporary.cleanup()


if __name__ == '__main__':
    asyncio.run(main())
