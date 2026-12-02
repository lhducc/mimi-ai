/** Declared, single-run paired evaluation. No retries that discard unfavorable results. */
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
if (!process.argv.includes('--live')) throw Error('Requires --live')
const out = path.resolve('backend/artifacts/model-flexibility-2026-12-02')
const snapshot = JSON.parse(await readFile(path.join(out, 'snapshot.json'), 'utf8'))
const declaration = JSON.parse(await readFile(path.join(out, 'declaration.json'), 'utf8'))
const { token } = JSON.parse(await readFile(path.join(out, 'control.json'), 'utf8'))
const models = ['deepseek-flash', 'deepseek-v4-pro']
const selected = snapshot.selection
const resultPath = path.join(out, 'results.json')
try { await readFile(resultPath); throw Error('Results already exist; do not rerun/overwrite a declared measurement') } catch (error) { if (error.code !== 'ENOENT') throw error }
const results = { declaration, startedAtUtc: new Date().toISOString(), blocks: [] }
const persist = () => writeFile(resultPath, JSON.stringify(results, null, 2))
const control = async (model, id) => {
  const reply = await fetch('http://127.0.0.1:8766/benchmark/control', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ model, case: id }) })
  if (!reply.ok) throw Error('Benchmark control refused case')
  return reply.json()
}
const waitUntil = async (test, timeout = 85000) => {
  const end = performance.now() + timeout
  while (!test() && performance.now() < end) await new Promise((resolve) => setTimeout(resolve, 80))
  if (!test()) throw Error('QA_TIMEOUT')
}
function evaluate(id, row, baseline, options, manualSeats) {
  const state = row.after?.state || {}, context = state.cinemaContext
  const checks = []
  const check = (name, passed) => checks.push({ name, passed: Boolean(passed) })
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const reply = row.answer || ''
  const normalize = (text) => text.normalize('NFC').toLocaleLowerCase('vi')
  check('Không lỗi phiên', !row.events.some((e) => e.type === 'error') && !row.error)
  if (id === 'T1') {
    const titles = Object.values(snapshot.responses).flatMap((value) => Array.isArray(value) ? value : []).filter((m) => m.title && m.status === 'NOW_SHOWING').map((m) => m.title)
    check('Phim thuộc catalog', titles.some((title) => normalize(reply).includes(normalize(title))))
    check('Không suy ra hai người', !/(?:2|hai) người/i.test(reply))
    check('Không mở hoặc đổi UI', !row.events.some((e) => ['ui.action', 'ui.proposal'].includes(e.type)))
  } else if (id === 'T2') {
    for (const key of ['branchId', 'movieId', 'sessionId', 'date', 'time']) check(`Đúng ${key}`, state[key] === selected[key])
    check('Chưa tự chọn ghế', equal(state.seats, []))
  } else if (id === 'T3' || id === 'T4') {
    check('Giữ suất đã chọn', state.sessionId === selected.sessionId && state.date === selected.date)
    check('Giữ ghế', equal(state.seats, baseline?.state?.seats || []))
    check('Đúng góc nhìn', context?.view === (id === 'T3' ? 'price' : 'schedule'))
    if (id === 'T3') {
      check('Phạm vi tuần', context?.comparisonScope === 'week' && !context.focusDate)
      const source = snapshot.responses[`http://127.0.0.1:8088/api/showtimes?cinemaId=${selected.branchId.split(':')[1]}`]
      const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(snapshot.createdAtUtc.slice(0, 10) + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10))
      const candidates = source.filter((s) => `cinestar:${s.movieId}` === selected.movieId && s.published !== false && Date.parse(s.startsAt) > Date.parse(snapshot.createdAtUtc) && dates.includes(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(s.startsAt))) && (s.booked || 0) + (s.held || 0) < s.capacity && typeof s.minPrice === 'number')
      const minimum = Math.min(...candidates.map((s) => s.minPrice))
      const expected = candidates.filter((s) => s.minPrice === minimum).map((s) => `cinestar:${s.id}`).sort()
      check('Đủ mọi suất đồng giá thấp nhất', equal((context?.sessions || []).filter((s) => s.recommended).map((s) => s.id).sort(), expected))
      check('UI thực sự highlight đúng', expected.length > 0 && equal(row.highlightedSessions?.sort(), expected))
      check('Lời nói có giá đúng', reply.replace(/\D/g, '').includes(String(minimum)))
    } else {
      check('Sau17h đúng ngày', context?.afterTime === '17:00' && context?.focusDate === selected.date)
      check('Không highlight suất ngoài điều kiện', !(context?.sessions || []).some((s) => s.recommended && (s.date !== selected.date || s.time < '17:00')))
    }
  } else if (id === 'T5') {
    check('Không tạo gợi ý hai người', !context?.options?.length && !state.suggestedSeats?.length && !/(?:2|hai) người|hai ghế/i.test(reply))
    check('Hỏi số người/chỗ', /(?:mấy|bao nhiêu).*(?:người|ghế|chỗ)|(?:người|ghế|chỗ).*(?:mấy|bao nhiêu)/i.test(reply))
  } else if (id === 'T6') {
    check('Đúng góc nhìn hai ghế', context?.view === 'seats' && context?.partySize === 2)
    check('Ba phương án từ UI', context?.options?.length === 3 && row.optionButtons === 3)
    check('Gợi ý chưa phải lựa chọn', equal(state.seats, []))
    const inventory = snapshot.responses[`http://127.0.0.1:8088/api/showtimes/${selected.sessionId.split(':')[1]}/seats`].seats
    check('Ghế gợi ý trống và liền nhau', context?.options?.length && context.options.every((option) => {
      const group = option.seats.map((label) => inventory.find((s) => `${s.row}${s.number}` === label))
      return group.length === 2 && group.every((s) => s && s.state === 'AVAILABLE' && s.type !== 'COUPLE') && group[0].row === group[1].row && Math.abs(group[0].number - group[1].number) === 1
    }))
    check('Lời nói nhắc các ghế có trên UI', context?.options?.every((option) => option.seats.every((seat) => reply.replace(/\s/g, '').includes(seat))))
  } else if (id === 'T7') {
    check('Chọn đúng phương án2 trước đó', options?.[1]?.seats?.length === 2 && equal(state.seats, options[1].seats))
    check('Chưa giữ ghế hoặc phát hành vé', !state.reservation && !/đã giữ|đã thanh toán|đã phát hành/i.test(reply))
  } else if (id === 'T8') {
    check('Giữ lựa chọn manual', equal(state.seats, manualSeats))
    check('Lời đáp khớp ghế vừa chạm', manualSeats.length === 1 && reply.replace(/\s/g, '').includes(manualSeats[0]))
  }
  row.checks = checks
  row.autoPassed = checks.every((item) => item.passed)
  row.attribution = row.error || row.events.some((e) => e.type === 'error') ? 'chưa đủ bằng chứng phân loại' : row.autoPassed ? 'không lỗi quan sát được' : 'cần rà event model/UI theo từng tiêu chí'
  row.firstAttemptWithoutRecovery = row.autoPassed && !row.events.some((e) => e.type === 'orchestration.recovery' || (e.type === 'tool.result' && e.ok === false))
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const runBlock = async (model, mode) => {
  const ids = mode === 'voice' ? ['T2', 'T3', 'T6', 'T7'] : ['T1','T2','T3','T4','T5','T6','T7','T8']
  const block = { model, mode, rows: [], snapshotSha256: declaration.snapshotSha256 }
  results.blocks.push(block)
  await persist()
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' })
  await context.route('**/partner-cinema/**', async (route) => {
    const url = new URL(route.request().url()), match = /^\/partner-cinema\/(cinestar|cgv|lotte)(.*)$/.exec(url.pathname)
    const port = { cinestar:8088, cgv:8089, lotte:8091 }[match[1]]
    const key = `http://127.0.0.1:${port}/api${match[2]}${url.search}`
    if (!(key in snapshot.responses)) return route.fulfill({ status:503, json:{ error:'OUTSIDE_DECLARED_SNAPSHOT' } })
    return route.fulfill({ json:snapshot.responses[key] })
  })
  if (mode === 'voice') {
    const files = await Promise.all(ids.map(async (_, i) => (await readFile(path.join(out, `voice-input/input-${i}.wav`))).toString('base64')))
    block.inputAudioSha256 = await Promise.all(ids.map(async (_, i) => createHash('sha256').update(await readFile(path.join(out, `voice-input/input-${i}.wav`))).digest('hex')))
    await context.addInitScript((files) => {
      const queue = [...files]
      navigator.mediaDevices.getUserMedia = async () => {
        const audio = new AudioContext({ sampleRate:48000 }); await audio.resume()
        const output = audio.createMediaStreamDestination(), file = queue.shift()
        if (file) {
          const buffer = await audio.decodeAudioData(Uint8Array.from(atob(file), (c) => c.charCodeAt(0)).buffer)
          const source = audio.createBufferSource(); source.buffer = buffer; source.connect(output); source.start(audio.currentTime + .4)
        }
        const track = output.stream.getAudioTracks()[0], stop = track.stop.bind(track)
        track.stop = () => { stop(); void audio.close() }
        return output.stream
      }
    }, files)
  }
  const page = await context.newPage()
  await page.clock.setFixedTime(new Date(snapshot.createdAtUtc))
  let ready = false, currentContext = { service:null, state:{} }, activeRow, options = [], manualSeats = [], doneCount = 0
  const events = []
  page.on('websocket', (socket) => {
    const record = (direction, frame) => {
      const packet = JSON.parse(String(frame.payload))
      if (packet.type === 'session.ready') ready = true
      if (direction === 'sent' && packet.type === 'ui.context') currentContext = structuredClone(packet)
      const safe = { ...packet, direction, atMs: Math.round(performance.now()) }
      if (safe.data) { safe.pcmBytes = Buffer.from(safe.data,'base64').length; delete safe.data }
      events.push(safe)
      if (activeRow && direction === 'sent' && ['turn.text','audio.start'].includes(packet.type) && !activeRow.turnId) {
        activeRow.turnId = packet.turnId; activeRow.startMs = performance.now()
      }
      if (activeRow && packet.turnId === activeRow.turnId && direction === 'received') {
        if (packet.type === 'transcript.final') activeRow.transcript = packet.text
        if (packet.type === 'assistant.delta' && activeRow.firstTextMs === undefined) activeRow.firstTextMs = performance.now() - activeRow.startMs
        if (packet.type === 'audio.chunk' && activeRow.firstAudioMs === undefined) activeRow.firstAudioMs = performance.now() - activeRow.startMs
        if (packet.type === 'assistant.final') activeRow.answer = packet.text
        if (packet.type === 'turn.end') { activeRow.completeMs = performance.now() - activeRow.startMs; doneCount++ }
      }
    }
    socket.on('framesent', (frame) => record('sent', frame))
    socket.on('framereceived', (frame) => record('received', frame))
  })
  try {
    await page.emulateMedia({ reducedMotion:'reduce' })
    await page.goto('http://127.0.0.1:5174/?ai=local#voice')
    await waitUntil(() => ready,15000)
    for (let index=0; index<ids.length; index++) {
      const id = ids[index]
      const row = { id, prompt:snapshot.prompts[id], before:structuredClone(currentContext), events:[] }
      block.rows.push(row); activeRow = row
      const from = events.length, beforeDone = doneCount
      try {
        if (id === 'T8') {
          const buttons = page.locator('button[data-kind][aria-pressed="true"]')
          const count = await buttons.count()
          if (count !== 2) throw Error('DEPENDENCY_T7_FAILED')
          await buttons.first().click()
          await page.waitForTimeout(120)
          manualSeats = [...currentContext.state.seats]
          row.before = structuredClone(currentContext)
        }
        await control(model,`${mode}/${id}`)
        if (mode === 'text') {
          await page.getByRole('button',{name:'Nhập yêu cầu',exact:true}).click()
          await page.getByRole('textbox',{name:'Nhắn cho MiMi'}).fill(row.prompt)
          await page.getByRole('button',{name:'Gửi yêu cầu',exact:true}).click()
        } else if (index === 0) {
          await page.getByRole('button',{name:'Bắt đầu cuộc nói chuyện',exact:true}).click()
        }
        await waitUntil(() => doneCount > beforeDone)
        await page.waitForTimeout(100)
        row.after = structuredClone(currentContext)
        row.events = events.slice(from)
        row.highlightedSessions = await page.locator('[data-session-id][data-context-match="true"]').evaluateAll((elements) => elements.map((el) => el.getAttribute('data-session-id')))
        row.optionButtons = await page.getByRole('button',{name:/^Chọn phương án/}).count()
        evaluate(id,row,row.before,options,manualSeats)
        if (id === 'T6') options = structuredClone(currentContext.state.cinemaContext?.options || [])
        console.log(JSON.stringify({model,mode,id,autoPassed:row.autoPassed,failed:row.checks.filter((c)=>!c.passed).map((c)=>c.name),errors:row.events.filter((e)=>e.type==='error').map((e)=>e.code)}))
        await persist()
        if (mode === 'text') await page.waitForTimeout(350)
      } catch (error) {
        row.error = error.message; row.events=events.slice(from); row.after=structuredClone(currentContext); row.autoPassed=false
        console.log(JSON.stringify({model,mode,id,error:row.error}))
        await persist()
        if (mode === 'voice' || row.error.includes('BUDGET')) {
          for (const skipped of ids.slice(index+1)) block.rows.push({id:skipped,status:'not-run-dependency-or-budget',autoPassed:null})
          break
        }
      }
    }
    if (mode === 'voice') {
      await page.getByRole('button',{name:'Kết thúc cuộc nói chuyện',exact:true}).click().catch(()=>{})
    }
  } catch(error) { block.error=error.message }
  finally { await context.close(); await persist() }
}
try {
  for (const model of models) await runBlock(model,'text')
  for (const model of [...models].reverse()) await runBlock(model,'voice')
} finally {
  results.finishedAtUtc = new Date().toISOString()
  await persist(); await browser.close()
}
console.log('All scheduled blocks recorded:',resultPath)
