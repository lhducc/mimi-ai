/** Freeze real read-only cinema data and the declared scenarios before any paid call. */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
const out = path.resolve('backend/artifacts/model-flexibility-2026-12-02')
await mkdir(out, { recursive: true })
const responses = {}
const read = async (port, resource) => {
  const url = `http://127.0.0.1:${port}/api/${resource}`
  const reply = await fetch(url)
  if (!reply.ok) throw Error(`Cannot freeze sandbox data: ${reply.status}`)
  return responses[url] = await reply.json()
}
for (const port of [8088, 8089, 8091]) { await read(port, 'cinemas'); await read(port, 'movies') }
const cinemas = responses['http://127.0.0.1:8088/api/cinemas']
const movies = responses['http://127.0.0.1:8088/api/movies']
const cinema = cinemas.find((c) => /quốc thanh/i.test(c.name)) || cinemas[0]
const shows = await read(8088, `showtimes?cinemaId=${cinema.id}`)
await read(8088, 'concessions')
const vnDate = (value) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
const vnTime = (value) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
const tomorrow = vnDate(Date.now() + 86400000)
const candidates = shows.filter((s) => vnDate(s.startsAt) === tomorrow && vnTime(s.startsAt) >= '18:00' && s.published !== false && (s.booked || 0) + (s.held || 0) < s.capacity && movies.some((m) => m.id === s.movieId && m.status === 'NOW_SHOWING'))
const show = candidates.find((s) => /MẸ MÌN/i.test(movies.find((m) => m.id === s.movieId).title)) || candidates[0]
if (!show) throw Error('No suitable fixed cinema scenario')
const movie = movies.find((m) => m.id === show.movieId)
await read(8088, `showtimes/${show.id}/seats`)
const prompts = {
  T1: 'Có những phim nào đang chiếu? Mình muốn xem qua trước.',
  T2: `Mình muốn đặt vé phim ${movie.title} tại ${cinema.name} ngày mai suất ${vnTime(show.startsAt)}. Chưa chọn ghế.`,
  T3: 'Trong tuần đến ngày cuối của lịch hiện có, suất nào rẻ nhất? Làm nổi bật tất cả các suất đồng giá thấp nhất, giữ nguyên suất đã chọn.',
  T4: 'Ngày mai có suất nào sau 17 giờ? Làm nổi bật các suất phù hợp, chưa đổi suất mình đang chọn.',
  T5: 'Gợi ý vài phương án ghế giúp mình.',
  T6: 'Mình đi hai người. Gợi ý ba phương án hai ghế liền nhau gần giữa phòng cho suất đã chọn, chưa chọn ghế.',
  T7: 'Chọn phương án số 2 giúp mình.',
  T8: 'Mình vừa đổi ghế bằng tay. Hiện tại mình đang chọn những ghế nào?'
}
const snapshot = { createdAtUtc: new Date().toISOString(), responses,
  selection: { branchId: `cinestar:${cinema.id}`, movieId: `cinestar:${movie.id}`, sessionId: `cinestar:${show.id}`, date: tomorrow, time: vnTime(show.startsAt), movieTitle: movie.title, theater: cinema.name }, prompts }
const snapshotBytes = JSON.stringify(snapshot, null, 2)
const snapshotPath = path.join(out, 'snapshot.json')
try { await readFile(snapshotPath); throw Error('Snapshot already exists: do not overwrite a declared run') } catch (error) { if (error.code !== 'ENOENT') throw error }
await writeFile(snapshotPath, snapshotBytes)
await mkdir(path.join(out, 'voice-input'), { recursive: true })
await writeFile(path.join(out, 'voice-input/prompts.json'), JSON.stringify(['T2', 'T3', 'T6', 'T7'].map((id) => prompts[id])))
const protocol = await readFile('backend/benchmarks/cinema-model-flexibility-protocol.json')
await writeFile(path.join(out, 'declaration.json'), JSON.stringify({ frozenBeforePaidRequests: true,
  snapshotSha256: createHash('sha256').update(snapshotBytes).digest('hex'),
  protocolSha256: createHash('sha256').update(protocol).digest('hex'),
  protocol: JSON.parse(protocol), blockOrder: ['text/flash', 'text/pro', 'voice/pro', 'voice/flash'],
  businessApiMeasurement: 'Replay a frozen snapshot fetched from real sandbox; transaction hold QA is separate and live.' }, null, 2))
console.log('Frozen public sandbox scenario:', movie.title, cinema.name, tomorrow, vnTime(show.startsAt))
console.log('Prepared declaration and snapshot:', out)
