import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(fileURLToPath(import.meta.url))
const python = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
if (!existsSync(python)) {
  console.error('Create backend/.venv and install backend/requirements.lock.txt first. See backend/README.md.')
  process.exit(1)
}
const commands = {
  serve: ['-m', 'uvicorn', 'mimi.app:app', '--host', '127.0.0.1', '--port', '8765',
    '--ws-max-size', '128000', '--ws-max-queue', '4', '--no-access-log'],
  test: ['-m', 'pytest', 'tests', '-q'],
  doctor: ['scripts/doctor.py'],
  vad: ['scripts/prepare_models.py', '--component', 'vad'],
  tts: ['scripts/prepare_models.py', '--component', 'tts'],
  stt: ['scripts/prepare_stt.py'],
  'smoke-stt': ['scripts/smoke_stt.py'],
  'smoke-voice': ['scripts/smoke_voice.py'],
  codec: ['scripts/prepare_models.py', '--component', 'codec'],
  'smoke-vad': ['scripts/smoke_vad.py'],
  'smoke-tts': ['scripts/smoke_tts.py'],
  'smoke-server': ['scripts/smoke_server.py'],
  benchmark: ['scripts/benchmark_text.py'],
  'collect-stt': ['-m', 'training.collect'],
  'stt-dataset': ['-m', 'training.dataset'],
}
const command = process.argv[2] || 'serve'
// Explicit opt-in entry point; ordinary backend startup keeps paid calls off.
commands['serve-voice'] = commands.serve
if (!Object.hasOwn(commands, command)) {
  console.error('Unknown backend command')
  process.exit(1)
}
const child = spawn(python, [...commands[command], ...process.argv.slice(3)], {
  cwd: root, stdio: 'inherit', env: {
    ...process.env, PYTHONIOENCODING: 'utf-8',
    ...(command === 'serve-voice' ? {
      MIMI_ENABLE_PAID_API: '1', MIMI_STT_ENABLED: '1', MIMI_TTS_ENABLED: '1',
      MIMI_CINESTAR_HOLDS_ENABLED: '1',
      MIMI_STT_BACKEND: process.env.MIMI_STT_BACKEND || 'phowhisper',
    } : {}),
  },
})
child.on('error', () => { console.error('Unable to start backend Python'); process.exitCode = 1 })
child.on('exit', (code) => { process.exitCode = code ?? 1 })
process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
