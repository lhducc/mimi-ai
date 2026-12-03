import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temporary = await mkdtemp(path.join(tmpdir(), 'mimi-calendar-'))
const children = []
async function port() {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const value = server.address().port
  await new Promise((resolve) => server.close(resolve))
  return value
}
const apiPort = await port()
const uiPort = await port()
const apiUrl = `http://127.0.0.1:${apiPort}`
const uiUrl = `http://127.0.0.1:${uiPort}`
const live = process.argv.includes('--live-ai')
const env = {
  ...process.env,
  ...(live
    ? {
        MIMI_CALENDAR_LIVE_AI: '1',
        MIMI_ENABLE_PAID_API: '1',
        MIMI_LLM_MAX_CALLS: String(
          Math.max(1, Math.min(60, Number(process.env.MIMI_QA_LLM_MAX_CALLS) || 60)),
        ),
        MIMI_TTS_ENABLED: '0',
        MIMI_STT_ENABLED: '0',
        MIMI_PARTNER_MODE: 'live',
        VITE_MIMI_AI_ENABLED: '1',
        MIMI_ALLOWED_ORIGINS: uiUrl,
      }
    : {}),
  MIMI_ALLOWED_ORIGINS: uiUrl,
  MIMI_DATABASE_PATH: path.join(temporary, 'calendar.sqlite3'),
  MIMI_DEV_BACKEND_URL: apiUrl,
  MIMI_CALENDAR_E2E_URL: uiUrl,
}
function start(command, args, cwd) {
  const child = spawn(command, args, { cwd, env, stdio: 'inherit', windowsHide: true })
  children.push(child)
  return child
}
async function ready(url) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(url)
      return
    } catch {
      /* Wait for the process to listen. */
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error(`Server did not become ready at ${url}`)
}
try {
  const python = path.join(
    root,
    'backend',
    '.venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  )
  start(
    python,
    [
      '-m',
      'uvicorn',
      'mimi.app:app',
      '--host',
      '127.0.0.1',
      '--port',
      String(apiPort),
      '--no-access-log',
    ],
    path.join(root, 'backend'),
  )
  start(
    process.execPath,
    [
      path.join(root, 'node_modules/vite/bin/vite.js'),
      '--host',
      '127.0.0.1',
      '--port',
      String(uiPort),
      '--strictPort',
    ],
    path.join(root, 'frontend'),
  )
  await Promise.all([ready(`${apiUrl}/api/v1/me`), ready(uiUrl)])
  const test = start(
    process.execPath,
    [
      path.join(root, 'node_modules/@playwright/test/cli.js'),
      'test',
      live ? 'tests/personal-calendar-live.spec.ts' : 'tests/personal-calendar.spec.ts',
      '--reporter=line',
      ...process.argv.slice(2).filter((arg) => arg !== '--live-ai'),
    ],
    path.join(root, 'frontend'),
  )
  process.exitCode = await new Promise((resolve) => {
    test.on('exit', (code) => resolve(code ?? 1))
    test.on('error', () => resolve(1))
  })
} finally {
  for (const child of children) child.kill()
  await Promise.all(
    children
      .filter((child) => child.exitCode === null)
      .map((child) => new Promise((resolve) => child.once('exit', resolve))),
  )
  await rm(temporary, { recursive: true, force: true })
}
