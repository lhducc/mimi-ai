/** Real Cinestar API/UI QA; no LLM requests, payments or ticket issuance. */
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
const out = path.resolve('backend/artifacts/cinema-hold-qa', String(Date.now()))
await mkdir(out, { recursive: true })
const read = async (resource) => {
  const reply = await fetch(`http://127.0.0.1:8088/api/${resource}`)
  if (!reply.ok) throw Error(`Sandbox HTTP ${reply.status}`)
  return reply.json()
}
const cinemas = await read('cinemas'), movies = await read('movies')
const cinema = cinemas.find((item) => /hiệp phú/i.test(item.name)) || cinemas[0]
const shows = await read(`showtimes?cinemaId=${cinema.id}`)
const dateVN = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
const tomorrow = dateVN(Date.now() + 86400000)
const show = shows.find((item) => dateVN(item.startsAt) === tomorrow && item.published !== false && movies.some((movie) => movie.id === item.movieId && movie.status === 'NOW_SHOWING'))
if (!show) throw Error('No test show tomorrow')
const layout = (await read(`showtimes/${show.id}/seats`)).seats
const available = layout.filter((seat) => seat.state === 'AVAILABLE' && seat.type !== 'COUPLE')
const chosen = available.slice(0, 2).map((seat) => `${seat.row}${seat.number}`)
if (chosen.length !== 2) throw Error('No two available seats')
const selection = { branchId: `cinestar:${cinema.id}`, movieId: `cinestar:${show.movieId}`, sessionId: `cinestar:${show.id}`, seats: chosen }
const draft = { ...selection, chain: 'Cinestar', date: tomorrow, snacks: {}, step: 'review' }
const profile = { name: 'Khách QA MiMi', phone: '0901234567', email: 'qa@example.invalid', area: 'TP. Hồ Chí Minh', ready: true,
  addresses: [{ id: 'qa', label: 'Nhà', detail: 'Địa chỉ thử nghiệm', area: 'TP. Hồ Chí Minh' }], defaultAddressId: 'qa',
  consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' } }
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const clients = []
const evidence = { selection, checks: [], startedAt: new Date().toISOString() }
const save = () => writeFile(path.join(out, 'evidence.json'), JSON.stringify(evidence, null, 2))
try {
  for (let i = 0; i < 2; i++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    await context.addInitScript(({ draft, profile }) => {
      localStorage.setItem('mimi.demo.signedIn', 'true')
      localStorage.setItem('mimi.demo.profile', JSON.stringify(profile))
      localStorage.setItem('mimi.demo.cinemaFlow.v2', JSON.stringify(draft))
      localStorage.setItem('mimi.demo.cinemaContact.v2', JSON.stringify(profile))
    }, { draft, profile })
    const page = await context.newPage()
    clients.push({ context, page })
    await page.goto('http://127.0.0.1:5173/#cinema')
    await page.getByRole('button', { name: 'Tiếp tục thanh toán', exact: true }).click()
    await page.getByRole('button', { name: 'Giữ ghế 5 phút', exact: true }).waitFor()
  }
  const [a, b] = clients
  const heldReply = a.page.waitForResponse((reply) => reply.url().endsWith('/api/cinema/holds') && reply.request().method() === 'POST')
  await a.page.getByRole('button', { name: 'Giữ ghế 5 phút', exact: true }).click()
  const hold = await (await heldReply).json()
  if (hold.status !== 'PENDING_PAYMENT') throw Error('UI hold failed: ' + JSON.stringify(hold))
  await a.page.getByRole('heading', { name: 'Ghế đang được giữ', exact: true }).waitFor()
  const verifyState = async (state) => {
    const fresh = (await read(`showtimes/${show.id}/seats`)).seats
    return chosen.every((label) => fresh.find((seat) => `${seat.row}${seat.number}` === label)?.state === state)
  }
  if (!await verifyState('HELD')) throw Error('Independent sandbox observer did not see HELD')
  evidence.checks.push({ check: 'UI hold observed independently in sandbox', passed: true, reference: hold.reference })
  const conflictReply = b.page.waitForResponse((reply) => reply.url().endsWith('/api/cinema/holds') && reply.request().method() === 'POST')
  await b.page.getByRole('button', { name: 'Giữ ghế 5 phút', exact: true }).click()
  if ((await conflictReply).status() !== 409) throw Error('Second browser took occupied seats')
  evidence.checks.push({ check: 'Second browser cannot hold the same seats', passed: true })
  await a.page.getByRole('button', { name: 'Huỷ giữ ghế', exact: true }).click()
  await a.page.getByRole('heading', { name: 'Đã huỷ giữ ghế', exact: true }).waitFor()
  if (!await verifyState('AVAILABLE')) throw Error('Cancelled seats not released')
  evidence.checks.push({ check: 'UI cancellation releases seats in sandbox', passed: true })
  await save()
  console.log('Hold, conflict and cancellation checks passed. Evidence:', out)
  if (process.env.MIMI_QA_HOLD_EXPIRY === '1') {
    const expiryReply = a.page.waitForResponse((reply) => reply.url().endsWith('/api/cinema/holds') && reply.request().method() === 'POST')
    await a.page.getByRole('button', { name: 'Giữ ghế 5 phút', exact: true }).click()
    const expiryHold = await (await expiryReply).json()
    if (expiryHold.status !== 'PENDING_PAYMENT') throw Error('Expiry hold not created')
    evidence.expiry = { id: expiryHold.id, reference: expiryHold.reference, deadline: expiryHold.holdExpiresAt }
    await save()
    console.log('Waiting for the real five-minute deadline:', expiryHold.holdExpiresAt)
    const end = Date.parse(expiryHold.holdExpiresAt) + 60000
    let expired = false
    while (Date.now() < end) {
      await new Promise((resolve) => setTimeout(resolve, 5000))
      const current = await (await a.context.request.get('http://127.0.0.1:5173/api/cinema/holds/current')).json()
      if (current?.status === 'EXPIRED' && await verifyState('AVAILABLE')) { expired = true; break }
    }
    evidence.checks.push({ check: 'Actual default five-minute expiry releases seats in sandbox', passed: expired })
    await save()
    if (!expired) throw Error('Actual expiry did not release seats')
    console.log('Actual expiry verified.')
  }
} catch (error) {
  evidence.error = error.message
  if (clients[0]) evidence.uiOnFailure = { url: clients[0].page.url(), text: await clients[0].page.locator('body').innerText().catch(() => '') }
  await save()
  throw error
} finally {
  await browser.close()
}
