/* global AudioWorkletNode */
'use strict'
const $ = (id) => document.getElementById(id)
let prompts = [],
  completed = [],
  index = 0,
  busy = false,
  stream,
  context,
  node,
  mute
let chunks = [],
  blob,
  url,
  heard = false,
  started = 0,
  timer,
  ticker,
  flushed
const categories = {
  mimi: 'MiMi',
  cinema: 'Rạp & phim',
  bus: 'Vé xe',
  highlands: 'Highlands',
  correction: 'Đổi ý & sửa lời',
  contrast: 'Câu đối chứng',
}
const list = () => prompts.filter((p) => $('split').value === 'all' || p.split === $('split').value)
const selected = () => list()[index]
const speaker = () => $('speaker').value.trim()
function fail(message) {
  $('error').textContent = message
  $('error').hidden = false
}
function clearError() {
  $('error').hidden = true
}
function updateButtons() {
  $('record').disabled = busy || !!stream || !$('consent').checked || !selected()
  $('stop').disabled = !stream || busy
  $('retake').disabled = !blob || busy || !!stream
  $('save').disabled =
    !blob ||
    !heard ||
    !$('reviewed').checked ||
    !$('consent').checked ||
    busy ||
    !!stream ||
    !$('transcript').value.trim()
  for (const id of ['speaker', 'split', 'previous', 'next']) $(id).disabled = busy || !!stream
}
function discard() {
  blob = null
  heard = false
  $('reviewed').checked = false
  $('preview').hidden = true
  if (url) URL.revokeObjectURL(url)
  url = null
  $('audio').removeAttribute('src')
}
function render() {
  const items = list()
  index = Math.max(0, Math.min(index, items.length - 1))
  const prompt = selected()
  if (!prompt) return
  discard()
  clearError()
  $('prompt').textContent = prompt.text
  $('transcript').value = prompt.text
  $('position').textContent = `Câu ${index + 1} / ${items.length} · ${prompt.split}`
  $('category').textContent = categories[prompt.category]
  $('status').textContent = completed.some(
    (r) => r.speaker === speaker() && r.promptId === prompt.id,
  )
    ? 'Câu này đã có bản lưu. Bạn vẫn có thể thu thêm một lượt.'
    : 'Chưa thu âm.'
  const done = new Set(completed.filter((r) => r.speaker === speaker()).map((r) => r.promptId))
  $('count').textContent = `${done.size} / ${prompts.length} câu đã kiểm tra`
  $('remaining').textContent = `${prompts.length - done.size} câu còn lại`
  $('progress').value = done.size
  updateButtons()
}
function nextIncomplete() {
  const items = list()
  const done = new Set(completed.filter((r) => r.speaker === speaker()).map((r) => r.promptId))
  const next = items.findIndex((p, i) => i > index && !done.has(p.id))
  index = next >= 0 ? next : Math.min(index + 1, items.length - 1)
  render()
  $('prompt').focus({ preventScroll: true })
}
function wavFromChunks() {
  const length = Math.min(
    320000,
    chunks.reduce((sum, c) => sum + c.length, 0),
  )
  const buffer = new ArrayBuffer(44 + length * 2),
    view = new DataView(buffer)
  const ascii = (offset, s) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true)
  view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, length * 2, true)
  let at = 0
  for (const chunk of chunks)
    for (const sample of chunk) {
      if (at >= length) break
      view.setInt16(44 + at++ * 2, sample, true)
    }
  return new Blob([buffer], { type: 'audio/wav' })
}
async function release() {
  clearTimeout(timer)
  clearInterval(ticker)
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
  node?.disconnect()
  mute?.disconnect()
  node = null
  mute = null
  if (context) await context.close().catch(() => {})
  context = null
  document.body.dataset.recording = 'false'
}
async function startRecording() {
  if (busy || stream || !$('consent').checked) return
  clearError()
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,23}$/.test(speaker())) {
    fail('Dùng mã người đọc như s01, chỉ chữ/số/gạch ngang.')
    return
  }
  busy = true
  discard()
  updateButtons()
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
    if (!$('consent').checked) {
      await release()
      return
    }
    context = new AudioContext({ sampleRate: 16000 })
    await context.resume()
    await context.audioWorklet.addModule('/pcm-worklet.js')
    if (!$('consent').checked) {
      await release()
      return
    }
    chunks = []
    node = new AudioWorkletNode(context, 'mimi-pcm-capture')
    mute = context.createGain()
    mute.gain.value = 0
    node.port.onmessage = ({ data }) => {
      if (data === 'flushed') flushed?.()
      else if (data instanceof ArrayBuffer) chunks.push(new Int16Array(data))
    }
    context.createMediaStreamSource(stream).connect(node)
    node.connect(mute)
    mute.connect(context.destination)
    started = performance.now()
    document.body.dataset.recording = 'true'
    $('status').textContent = 'Đang thu · Bạn đọc câu phía trên nhé.'
    ticker = setInterval(() => {
      $('status').textContent =
        `Đang thu · ${Math.floor((performance.now() - started) / 1000)} / 20 giây`
    }, 250)
    timer = setTimeout(() => void stopRecording(), 20000)
  } catch {
    await release()
    fail('Chưa mở được micro. Cho phép micro trong trình duyệt rồi bấm thu lại nhé.')
  } finally {
    busy = false
    updateButtons()
  }
}
async function stopRecording() {
  if (!stream || busy) return
  busy = true
  updateButtons()
  try {
    await Promise.race([
      new Promise((resolve) => {
        flushed = resolve
        node.port.postMessage('flush')
      }),
      new Promise((resolve) => setTimeout(resolve, 600)),
    ])
    const seconds = Math.min(20, chunks.reduce((n, c) => n + c.length, 0) / 16000)
    if (seconds < 0.35) throw Error('Bản ghi quá ngắn. Đọc trọn câu rồi thu lại nhé.')
    blob = wavFromChunks()
    url = URL.createObjectURL(blob)
    $('audio').src = url
    $('preview').hidden = false
    $('status').textContent = `Đã thu ${seconds.toFixed(1)} giây. Nghe lại trước khi lưu.`
  } catch (error) {
    fail(error.message || 'Chưa tạo được bản ghi. Bạn thu lại nhé.')
  } finally {
    await release()
    busy = false
    updateButtons()
  }
}
async function save() {
  if ($('save').disabled) return
  busy = true
  clearError()
  updateButtons()
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    const response = await fetch('/api/recordings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        promptId: selected().id,
        speaker: speaker(),
        text: $('transcript').value.trim(),
        audio: btoa(binary),
        consent: true,
        reviewed: true,
      }),
    })
    const result = await response.json()
    if (!response.ok) throw Error(result.error)
    completed.push({ speaker: speaker(), promptId: result.promptId })
    nextIncomplete()
    $('status').textContent = 'Đã lưu trên máy. Bạn có thể thu câu tiếp theo.'
  } catch (error) {
    fail(error.message || 'Chưa lưu được. Bản vừa thu vẫn còn để thử lại.')
  } finally {
    busy = false
    updateButtons()
  }
}
$('record').addEventListener('click', startRecording)
$('stop').addEventListener('click', stopRecording)
$('retake').addEventListener('click', startRecording)
$('save').addEventListener('click', save)
$('audio').addEventListener('ended', () => {
  heard = true
  updateButtons()
})
for (const id of ['consent', 'reviewed', 'transcript'])
  $(id).addEventListener('input', updateButtons)
$('split').addEventListener('change', () => {
  index = 0
  render()
})
$('speaker').addEventListener('change', () => {
  index = 0
  render()
})
$('previous').addEventListener('click', () => {
  index--
  render()
})
$('next').addEventListener('click', () => {
  index++
  render()
})
window.addEventListener('pagehide', () => {
  stream?.getTracks().forEach((t) => t.stop())
  void context?.close()
})
Promise.all([
  fetch('/api/prompts').then((r) => r.json()),
  fetch('/api/progress').then((r) => r.json()),
])
  .then(([items, progress]) => {
    prompts = items
    completed = progress.completed
    $('storage').textContent = `Thư mục lưu: ${progress.storage}`
    render()
  })
  .catch(() => fail('Chưa tải được bộ câu. Kiểm tra server local rồi mở lại trang.'))
