/** Opt-in local integration check. Real partner HTTP, WebSocket, DeepSeek and d3.
 * Voice input is synthetic d3 audio through a virtual mic, never a human-mic benchmark.
 * Does not submit a booking/payment or send profile/contact data to the model.
 */
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

if (!process.argv.includes('--live'))
  throw Error('Pass --live to call the running DeepSeek-enabled backend.')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const partner = process.env.MIMI_QA_PARTNER || 'cinestar'
const port = { cinestar: 8088, cgv: 8089, lotte: 8091 }[partner]
if (!port) throw Error('Unknown partner')
const mode = process.env.MIMI_QA_INPUT || 'text'
const contextual = process.env.MIMI_QA_CONTEXT === '1'
const weekly = process.env.MIMI_QA_WEEK === '1'
const steps = Number(process.env.MIMI_QA_STEPS || 1)
const out = path.join(root, 'backend/artifacts/cinema-voice-qa', `${Date.now()}-${partner}-${mode}`)
await mkdir(out, { recursive: true })
const read = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw Error(`HTTP ${response.status} from local service`)
  return response.json()
}
const health = await read('http://127.0.0.1:8765/api/health')
if (!health.capabilities.llm || !health.capabilities.tts || !health.capabilities.stt)
  throw Error('Start the voice-enabled local backend first.')
const api = `http://127.0.0.1:${port}/api/`
const branches = await read(api + 'cinemas')
const branch = branches.find((b) => /quốc thanh/i.test(b.name)) || branches[0]
const shows = await read(api + `showtimes?cinemaId=${branch.id}`)
const movies = await read(api + 'movies')
const vnDay = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
const tomorrow = vnDay(new Date(Date.now() + 86400000))
const timeOf = (date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
const show = shows.find(
  (s) =>
    movies.some((m) => m.id === s.movieId && m.status === 'NOW_SHOWING') &&
    vnDay(new Date(s.startsAt)) === tomorrow &&
    timeOf(new Date(s.startsAt)) >= '18:00' &&
    s.published !== false &&
    (s.booked || 0) + (s.held || 0) < s.capacity,
)
if (!show) throw Error('No available evening show tomorrow in this QA catalog.')
const movie = movies.find((m) => m.id === show.movieId)
const time = timeOf(new Date(show.startsAt))
const prompts = contextual
  ? [
      `Mình muốn đặt vé xem phim ${movie.title} tại ${branch.name} vào ngày mai, suất ${time}. Chưa chọn ghế.`,
      weekly
        ? 'Trong tuần đến ngày cuối của lịch hiện có, giá nào rẻ nhất? Làm nổi bật tất cả ngày và suất đồng giá thấp nhất, giữ nguyên suất đã chọn.'
        : 'Suất nào rẻ nhất ngày mai? Hiện giá lên từng suất để mình so sánh, chưa đổi suất đã chọn.',
      'Ngày mai có suất nào sau 17 giờ? Làm nổi bật các suất phù hợp, chưa tự chọn nhé.',
      'Gợi ý ba phương án hai ghế liền nhau ở giữa phòng cho suất mình đã chọn.',
      'Chọn phương án số 2 giúp mình.',
    ]
  : [
      `Mình muốn đặt vé xem phim ${movie.title} tại ${branch.name} vào ngày mai, suất ${time}. Chưa chọn ghế.`,
      'Gợi ý giúp mình hai ghế liền nhau ở giữa phòng.',
      'Đồng ý, chọn hai ghế vừa gợi ý giúp mình.',
      'Mình muốn đổi sang ngày kia, giữ phim và rạp, chưa chọn suất mới.',
    ]
const expected = {
  branchId: `${partner}:${branch.id}`,
  movieId: `${partner}:${movie.id}`,
  sessionId: `${partner}:${show.id}`,
  date: tomorrow,
  time,
}
let files = []
if (mode === 'voice') {
  await writeFile(path.join(out, 'prompts.json'), JSON.stringify(prompts.slice(0, steps)))
  await new Promise((resolve, reject) => {
    const child = spawn(
      path.join(root, 'backend/.venv/Scripts/python.exe'),
      [path.join(root, 'backend/scripts/synthesize_qa.py'), out],
      { stdio: 'inherit' },
    )
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? resolve() : reject(Error('Local synthesis failed'))))
  })
  files = await Promise.all(
    prompts
      .slice(0, steps)
      .map(async (_, i) => (await readFile(path.join(out, `input-${i}.wav`))).toString('base64')),
  )
}
const events = [],
  errors = [],
  turns = []
let currentContext,
  ready = false
const started = Date.now()
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  locale: 'vi-VN',
  timezoneId: 'Asia/Ho_Chi_Minh',
})
if (mode === 'voice')
  await context.addInitScript((sources) => {
    const queue = [...sources]
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext({ sampleRate: 48000 })
      await audio.resume()
      const output = audio.createMediaStreamDestination()
      const file = queue.shift()
      if (file) {
        const bytes = Uint8Array.from(atob(file), (c) => c.charCodeAt(0))
        const buffer = await audio.decodeAudioData(bytes.buffer)
        const source = audio.createBufferSource()
        source.buffer = buffer
        source.connect(output)
        source.start(audio.currentTime + 0.4)
      }
      const track = output.stream.getAudioTracks()[0]
      const stop = track.stop.bind(track)
      track.stop = () => {
        stop()
        void audio.close()
      }
      return output.stream
    }
  }, files)
const page = await context.newPage()
page.on('pageerror', (e) => errors.push(e.message))
page.on('websocket', (ws) => {
  if (!ws.url().includes('/api/session')) return
  const record = (direction, payload) => {
    const packet = JSON.parse(String(payload))
    if (packet.type === 'ui.context') currentContext = packet
    if (packet.type === 'session.ready') ready = true
    if (packet.type === 'error') errors.push(packet.code)
    if (packet.type === 'turn.end') turns.push(packet.turnId)
    const safe = { ...packet, direction, atMs: Date.now() - started }
    if (packet.data) {
      safe.pcmBytes = Buffer.from(packet.data, 'base64').length
      delete safe.data
    }
    events.push(safe)
  }
  ws.on('framesent', ({ payload }) => record('sent', payload))
  ws.on('framereceived', ({ payload }) => record('received', payload))
})
const waitFor = async (condition, timeout = 90000) => {
  const until = Date.now() + timeout
  while (!condition() && Date.now() < until) await page.waitForTimeout(100)
  if (!condition()) throw Error('Timed out waiting for QA outcome')
}
try {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:5173/?ai=local#voice')
  await waitFor(() => ready, 15000)
  if (mode === 'voice')
    await page.getByRole('button', { name: 'Bắt đầu cuộc nói chuyện', exact: true }).click()
  for (const prompt of prompts.slice(0, steps)) {
    const before = turns.length,
      from = events.length
    if (mode === 'text') {
      await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
      await page.getByRole('textbox', { name: 'Nhắn cho MiMi' }).fill(prompt)
      await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
    }
    await waitFor(() => turns.length > before)
    await page.waitForTimeout(200)
    const turn = events.slice(from)
    if (contextual) {
      const index = prompts.indexOf(prompt),
        state = currentContext?.state
      if (index > 0 && (state?.sessionId !== expected.sessionId || state?.date !== expected.date))
        throw Error('Context comparison changed selected session/date')
      if (index === 1 && state?.cinemaContext?.view !== 'price')
        throw Error('Price comparison not applied')
      if (index === 1 && weekly) {
        const comparison = state?.cinemaContext
        if (comparison?.comparisonScope !== 'week' || comparison.focusDate)
          throw Error('Week comparison was narrowed to a date')
        const priced = comparison.sessions.filter((s) => s.matches && s.price !== null)
        const minimum = Math.min(...priced.map((s) => s.price))
        const best = priced.filter((s) => s.price === minimum)
        if (!best.length || best.some((s) => !s.recommended))
          throw Error('Tied cheapest sessions were not all recommended')
        for (const s of best) {
          const card = page.locator(`[data-session-id="${s.id}"]`)
          if (await card.getAttribute('data-context-match') !== 'true')
            throw Error('Cheapest session not highlighted on UI')
          if (await page.locator(`[data-date="${s.date}"]`).getAttribute('data-context-match') !== 'true')
            throw Error('Cheapest day not highlighted on UI')
        }
      }
      if (index === 2 && state?.cinemaContext?.view !== 'schedule')
        throw Error('Schedule highlighting not applied')
      if (index === 3 && (state?.cinemaContext?.options?.length < 2 || state?.seats?.length))
        throw Error('Numbered options missing or selected without consent')
      if (index === 4 && state?.seats?.length !== 2) throw Error('Numbered option was not selected')
    }
    console.log(
      JSON.stringify(
        {
          prompt,
          transcript: turn.find((e) => e.type === 'transcript.final')?.text,
          reply: turn.find((e) => e.type === 'assistant.final')?.text,
          errors: turn.filter((e) => e.type === 'error').map((e) => e.code),
          actions: turn.filter((e) => e.type === 'ui.action').map((e) => e.patch),
          acknowledgements: turn
            .filter((e) => e.type === 'ui.result')
            .map((e) => ({ ok: e.ok, error: e.error })),
          state: Object.fromEntries(
            [
              'branchId',
              'movieId',
              'date',
              'time',
              'sessionId',
              'step',
              'seats',
              'suggestedSeats',
              'cinemaContext',
            ].map((key) => [key, currentContext?.state?.[key]]),
          ),
        },
        null,
        0,
      ),
    )
    await writeFile(
      path.join(out, 'evidence.json'),
      JSON.stringify(
        {
          expected,
          prompts,
          mode,
          scope: `Real sandbox HTTP and DeepSeek/d3; ${mode === 'voice' ? 'synthetic d3 WAV through virtual microphone and local PhoWhisper' : 'text input'}; no human microphone`,
          health,
          events,
          errors,
          finalContext: currentContext,
        },
        null,
        2,
      ),
    )
  }
  const state = currentContext?.state
  if (
    steps >= 1 &&
    ['branchId', 'movieId', 'sessionId', 'date', 'time'].some(
      (key) => state?.[key] !== expected[key],
    ) &&
    steps < 4
  )
    throw Error('Requested live cinema selection was not applied')
  if (
    !contextual &&
    steps >= 2 &&
    steps < 4 &&
    !state?.suggestedSeats?.length &&
    !state?.seats?.length &&
    !state?.cinemaContext?.options?.length
  )
    throw Error('No UI seat recommendation')
  if (!contextual && steps === 3 && state?.seats?.length !== 2)
    throw Error('Seat acceptance was not applied')
  if (
    !contextual &&
    steps === 4 &&
    (state?.date !== vnDay(new Date(Date.now() + 2 * 86400000)) ||
      state?.sessionId ||
      state?.seats?.length)
  )
    throw Error('Changing date did not clear the old session/seats')
  if (mode === 'voice') {
    if (
      events.filter((e) => e.type === 'transcript.final').length < steps ||
      !events.some((e) => e.direction === 'received' && e.type === 'audio.chunk')
    )
      throw Error('Voice pipeline did not produce transcripts and response audio')
    await waitFor(
      () => events.filter((e) => e.direction === 'sent' && e.type === 'audio.start').length > steps,
    )
    await page.getByRole('button', { name: 'Kết thúc cuộc nói chuyện', exact: true }).click()
  }
  if (errors.length) throw Error(errors.join(','))
} finally {
  await context.close()
  await browser.close()
  console.log(`Evidence: ${out}`)
}
