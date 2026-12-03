import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from .config import Settings
from .providers import ChatProvider
from .session import Session
from .tts import SpeechSynthesizer
from .stt import create_transcriber
from .business.api import install_business
from .config import ROOT, local_environment
from .cinema_holds import install_cinema_holds
from .partner_booking import install_partner_bookings

RECORDING_PACKET_TIMEOUT = 60


def create_app(settings=None, provider=None, tts=None, transcriber=None, database_path=None):
    settings = settings or Settings.load()
    provider = provider or ChatProvider(settings)
    tts = tts or SpeechSynthesizer(settings)
    if transcriber is None:
        candidate = create_transcriber(settings)
        transcriber = candidate if candidate.ready else None
    engines = [engine for engine in (tts, transcriber) if engine is not None and getattr(engine, 'ready', False) and hasattr(engine, 'warmup')]
    @asynccontextmanager
    async def lifespan(app):
        # Accept connections while offline models preload; first use joins the same load.
        warmups = [asyncio.create_task(engine.warmup()) for engine in engines]
        # Retrieve failures even if nobody starts a conversation; requests report errors normally.
        for task in warmups:
            task.add_done_callback(lambda done: None if done.cancelled() else done.exception())
        try:
            yield
        finally:
            for session in tuple(sessions):
                await session.close()
            for task in warmups:
                task.cancel()
            await asyncio.gather(*warmups, return_exceptions=True)
            for engine in engines:
                await engine.close()
            await holds.close()
    app = FastAPI(title='MiMi local backend', docs_url='/api/docs', redoc_url=None, openapi_url='/api/openapi.json', lifespan=lifespan)
    install_business(app, database_path or local_environment().get('MIMI_DATABASE_PATH', ROOT / 'data' / 'mimi.sqlite3'))
    install_partner_bookings(app, settings.origins)
    holds = install_cinema_holds(app, settings.origins, local_environment().get('MIMI_CINESTAR_HOLDS_ENABLED') == '1')
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=['localhost', '127.0.0.1', 'testserver'])
    app.add_middleware(CORSMiddleware, allow_origins=list(settings.origins),
                       allow_methods=['GET', 'POST', 'PUT', 'DELETE'],
                       allow_headers=['Authorization', 'Content-Type', 'Idempotency-Key'])
    sessions = set()

    @app.get('/api/health')
    async def health():
        return {'status': 'ok', 'protocolVersion': 1, 'mode': 'local', 'sttBackend': settings.stt_backend,
                'modelsLoaded': {name: getattr(getattr(engine, 'worker', None), 'loaded', False)
                                 for name, engine in [('tts', tts), ('stt', transcriber)]},
                'capabilities': {'llm': settings.llm_ready, 'tts': tts.ready,
                                 'stt': transcriber is not None, 'demoTools': True}}

    @app.websocket('/api/session')
    async def session_endpoint(socket: WebSocket):
        # Browsers must send an exact trusted Origin; rejects cross-site WebSocket hijacking.
        if socket.headers.get('origin') not in settings.origins:
            await socket.close(code=1008)
            return
        if len(sessions) >= settings.max_sessions:
            await socket.close(code=1013)
            return
        session = Session(socket.send_json, provider, tts, settings, transcriber=transcriber, business_database=app.state.business_database)
        # Reserve before the accept await, so simultaneous handshakes cannot exceed the cap.
        sessions.add(session)
        try:
            await socket.accept()
            await session.hello()
            while True:
                # Idle conversations remain connected. Only an unfinished recording
                # needs a packet deadline; transport ping/pong detects dead peers.
                try:
                    async with asyncio.timeout(RECORDING_PACKET_TIMEOUT if session.recording else None):
                        packet = await socket.receive()
                except TimeoutError:
                    if session.recording:
                        await session.cancel()
                        await session.emit('error', {'code': 'STT_NO_SPEECH'})
                    continue
                if packet['type'] == 'websocket.disconnect':
                    break
                raw = packet.get('text')
                if raw is None:
                    await session.emit('error', {'code': 'TEXT_ENVELOPE_REQUIRED'})
                    continue
                await session.receive(raw)
        except (WebSocketDisconnect, TimeoutError):
            pass
        finally:
            sessions.discard(session)
            await session.close()

    return app


app = create_app()
