import { businessSessionToken } from './businessApi'
import { Microphone } from './microphone'
import type { UiState } from './uiActions'

export type AiCapabilities = { llm: boolean; tts: boolean; stt: boolean; demoTools: boolean; turnLocation?: boolean }
export type AiEvent = {
  version: 1
  sessionId: string
  turnId: string | null
  sequence: number
  type: string
  [key: string]: unknown
}
type Callbacks = {
  onReady: (capabilities: AiCapabilities) => void
  onEvent: (event: AiEvent) => void
  onError: (message: string) => void
  onDisconnected?: () => void
  onNotice?: (message: string) => void
  onRecording?: (recording: boolean) => void
}

async function currentPosition(allowPermissionPrompt = true, waitMs = 10000) {
  if (!allowPermissionPrompt) {
    const permission = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => undefined)
    if (permission?.state !== 'granted') return undefined
  }
  return new Promise<{ latitude: number; longitude: number; accuracy: number } | undefined>(
    (resolve) => {
      if (!navigator.geolocation) return resolve(undefined)
      // Bound the wait even if the system permission dialog remains open.
      const timeout = setTimeout(() => resolve(undefined), waitMs)
      navigator.geolocation.getCurrentPosition(
        ({ coords: { latitude, longitude, accuracy } }) => {
          clearTimeout(timeout)
          resolve({ latitude, longitude, accuracy })
        },
        () => {
          clearTimeout(timeout)
          resolve(undefined)
        },
        { maximumAge: 10000, timeout: waitMs - 300, enableHighAccuracy: true },
      )
    },
  ).catch(() => undefined)
}

const errorCopy: Record<string, string> = {
  UNAUTHORIZED: 'Bạn đăng nhập để sử dụng MiMi nhé.',
  LLM_DISABLED: 'AI chưa được bật hoặc đã hết giới hạn lượt thử. Bạn thử lại sau nhé.',
  STT_CHECKPOINT_NOT_CONFIGURED: 'Nhận giọng nói đang được chuẩn bị. Bạn nhập chữ giúp MiMi nhé.',
  TURN_TIMEOUT: 'MiMi chờ hơi lâu. Bạn thử gửi lại nhé.',
  TTS_MODEL_NOT_READY: 'Giọng MiMi chưa sẵn sàng. Bạn vẫn có thể đọc câu trả lời.',
  TTS_DISABLED: 'Giọng MiMi chưa được bật.',
  TTS_BUSY: 'Giọng MiMi đang bận. Bạn vẫn có thể đọc câu trả lời.',
  STT_BUSY: 'Nhận giọng nói đang bận. Bạn thử lại sau một chút nhé.',
  STT_NO_SPEECH: 'MiMi chưa nghe rõ lời nói. Bạn thử nói lại nhé.',
  STT_BACKPRESSURE: 'Âm thanh đến nhanh hơn khả năng xử lý. Bạn thử lại nhé.',
  STT_FAILED: 'MiMi chưa nhận được lời nói. Bạn thử lại hoặc nhập chữ nhé.',
  STT_PHOWHISPER_FAILED: 'Chưa xử lý được giọng nói. Bạn thử nói lại hoặc nhắn MiMi nhé.',
  LLM_STREAM_INTERRUPTED: 'Kết nối tới AI bị gián đoạn. Bạn gửi lại giúp MiMi nhé.',
}
// Provider outages (LLM_HTTP_401/429/5xx…) are not something the user caused or can fix by rephrasing.
const AI_UNAVAILABLE = 'MiMi đang tạm mất kết nối AI. Bạn thử lại sau ít phút nhé.'
export function aiErrorCopy(code: unknown) {
  if (typeof code !== 'string') return 'MiMi chưa xử lý được yêu cầu. Bạn thử lại nhé.'
  if (errorCopy[code]) return errorCopy[code]
  if (code.startsWith('LLM_HTTP_') || code === 'LLM_PROVIDER_NOT_ALLOWED') return AI_UNAVAILABLE
  return 'MiMi chưa xử lý được yêu cầu. Bạn thử lại nhé.'
}

/** One account session; requests are never replayed automatically after a disconnect. */
export class AiSession {
  setUiContext(context: { service: string | null; revision: number; state: UiState }) {
    if (this.ready && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ version: 1, type: 'ui.context', ...context }))
  }

  isCurrentTurn(turn: unknown) {
    return typeof turn === 'string' && turn === this.turn && !this.closed
  }

  acknowledgeUi(turnId: string, actionId: string, ok: boolean, error?: string) {
    if (this.isCurrentTurn(turnId) && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(
        JSON.stringify({
          version: 1,
          type: 'ui.result',
          turnId,
          actionId,
          ok,
          ...(error ? { error } : {}),
        }),
      )
  }
  private socket: WebSocket | null = null
  private sessionId: string | null = null
  private sequence = 0
  private turn: string | null = null
  private audioSequence = 0
  private audioContext: AudioContext | null = null
  private sources = new Set<AudioBufferSourceNode>()
  private audioTail = 0
  private pendingAudio: AiEvent[] = []
  private pendingTurnEnd: AiEvent | undefined
  private resumingAudio = false
  private closed = false
  private ready = false
  private turnTimer: ReturnType<typeof setTimeout> | undefined
  private playbackTimer: ReturnType<typeof setTimeout> | undefined
  private connectTimer: ReturnType<typeof setTimeout> | undefined
  private microphone: Microphone | null = null
  private finishingMicrophone: Microphone | null = null
  private recordingTimer: ReturnType<typeof setTimeout> | undefined
  private speechReady = false
  private asyncLocation = false
  private speechOutput = true
  setSpeechOutputEnabled(enabled: boolean) {
    this.speechOutput = enabled
    if (!enabled) {
      this.sources.forEach((source) => {
        source.stop()
        source.disconnect()
      })
      this.sources.clear()
      this.audioTail = 0
    }
  }

  constructor(private callbacks: Callbacks) {}

  connect(url: string) {
    if (this.socket || this.closed) return
    const socket = new WebSocket(url)
    this.socket = socket
    this.connectTimer = setTimeout(() => {
      if (!this.ready) this.fail('Chưa kết nối được MiMi. Bạn thử lại sau nhé.')
    }, 8000)
    socket.onmessage = (message) => {
      try {
        if (typeof message.data !== 'string' || message.data.length > 160000)
          throw Error('envelope')
        const event = JSON.parse(message.data) as AiEvent
        if (
          event.version !== 1 ||
          typeof event.type !== 'string' ||
          typeof event.sessionId !== 'string' ||
          !Number.isSafeInteger(event.sequence) ||
          event.sequence <= this.sequence ||
          (event.turnId !== null && typeof event.turnId !== 'string')
        )
          throw Error('schema')
        if (event.type === 'session.ready') {
          if (this.ready || this.sessionId) throw Error('duplicate ready')
          const c = event.capabilities as AiCapabilities
          if (
            !c ||
            ['llm', 'tts', 'stt', 'demoTools'].some(
              (key) => typeof c[key as keyof AiCapabilities] !== 'boolean',
            )
          )
            throw Error('capabilities')
          this.sessionId = event.sessionId
          this.ready = true
          this.speechReady = c.stt && c.llm
          this.asyncLocation = c.turnLocation === true
          clearTimeout(this.connectTimer)
          const token = businessSessionToken()
          if (token) socket.send(JSON.stringify({ version: 1, type: 'session.auth', token }))
          this.callbacks.onReady(c)
        } else if (event.sessionId !== this.sessionId) throw Error('session')
        this.sequence = event.sequence
        if (event.turnId !== null && event.turnId !== this.turn) return
        if (event.type === 'input.end' || event.type === 'conversation.end')
          this.releaseMicrophone()
        if (event.type === 'audio.chunk') this.play(event)
        if (event.type === 'turn.end' && event.turnId === this.turn) {
          this.releaseMicrophone()
          clearTimeout(this.turnTimer)
          this.finishAfterPlayback(event)
          return
        }
        this.callbacks.onEvent(event)
      } catch {
        this.fail('Kết nối AI trả dữ liệu không hợp lệ. Bạn mở lại trợ lý nhé.')
      }
    }
    socket.onerror = () => this.fail('Chưa kết nối được MiMi. Bạn thử lại sau nhé.')
    socket.onclose = () => {
      if (!this.closed) this.fail('Kết nối AI đã ngắt. Bạn mở lại trợ lý để thử tiếp nhé.')
    }
  }

  send(text: string) {
    return this.startTextTurn(text, 'turn.text', 2000)
  }

  speak(text: string) {
    return this.startTextTurn(text, 'turn.speak', 500)
  }

  private startTextTurn(text: string, type: 'turn.text' | 'turn.speak', limit: number) {
    if (
      !this.ready ||
      this.socket?.readyState !== WebSocket.OPEN ||
      !text.trim() ||
      text.length > limit
    )
      return false
    this.cancel()
    this.turn = crypto.randomUUID()
    this.audioSequence = 0
    const turnId = this.turn
    const send = (location?: Awaited<ReturnType<typeof currentPosition>>) => {
      if (this.isCurrentTurn(turnId) && this.socket?.readyState === WebSocket.OPEN)
        this.socket.send(JSON.stringify({ version: 1, type, turnId, text, location }))
    }
    const query = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
      .replace(/[^a-z0-9]+/g, ' ').trim()
    const explicitArea = /\b(?:minh|toi|em|tao)\s+(?:dang\s+)?o\s+(?!(?:day|gan day)\b)[a-z]/.test(query)
    const findCinema = /^tim(?: giup)?(?: toi| minh)? rap(?: chieu phim| phim)?(?: nao)?(?: voi| nhe)?$/.test(query)
    if (
      type === 'turn.text' &&
      (findCinema || (
        /\b(rap|xem phim|ve phim|suat chieu)\b/.test(query) &&
        /\b(?:gan|quanh)(?:\s+voi)?(?:\s+(?:cho|noi|khu vuc))?\s+(?:day|toi|minh|vi tri|nhat)\b/.test(query)
      )) &&
      !explicitArea
    )
      void currentPosition().then(send)
    else send()
    this.turnTimer = setTimeout(() => {
      this.cancel()
      this.notice(aiErrorCopy('TURN_TIMEOUT'))
    }, 65000)
    return true
  }

  enableAudio() {
    if (!this.speechOutput) return
    // Called only from the user's send gesture; a suspended browser context stays optional.
    try {
      if (!this.audioContext) {
        try {
          this.audioContext = new AudioContext({ sampleRate: 48000 })
        } catch {
          this.audioContext = new AudioContext()
        }
      }
      if (this.audioContext.state === 'suspended') {
        void this.audioContext
          .resume()
          .then(() => this.flushPendingAudio())
          .catch(() => {
            this.pendingAudio = []
            this.notice('Trình duyệt chưa cho phát tiếng. Bạn vẫn có thể đọc câu trả lời.')
          })
      }
    } catch {
      this.notice('Thiết bị chưa phát được tiếng. Bạn vẫn có thể đọc câu trả lời.')
    }
  }

  async startRecording(allowLocationPrompt = false) {
    if (!this.ready || !this.speechReady || this.socket?.readyState !== WebSocket.OPEN) return false
    this.cancel()
    this.enableAudio()
    const microphone = new Microphone()
    this.microphone = microphone
    try {
      const opening = microphone.open()
      const position = currentPosition(allowLocationPrompt, this.asyncLocation ? 10000 : 3800)
      const opened = await opening
      const location = this.asyncLocation ? undefined : await position
      if (!opened || this.microphone !== microphone || this.closed) return false
      this.turn = crypto.randomUUID()
      const turn = this.turn
      let sequence = 0
      this.audioSequence = 0
      this.socket.send(
        JSON.stringify({
          version: 1,
          type: 'audio.start',
          turnId: turn,
          sampleRate: 16000,
          format: 'pcm_s16le',
          channels: 1,
          ...(this.asyncLocation ? { locationPending: true } : { location }),
        }),
      )
      if (this.asyncLocation) {
        void position.then((location) => {
          if (this.turn !== turn || this.socket?.readyState !== WebSocket.OPEN) return
          this.socket.send(JSON.stringify({
            version: 1, type: 'turn.location', turnId: turn, location: location ?? null,
          }))
        })
      }
      microphone.start(
        (data) => {
          if (this.turn !== turn || this.socket?.readyState !== WebSocket.OPEN) return
          if (this.socket.bufferedAmount > 256000) {
            this.cancel()
            this.notice(aiErrorCopy('STT_BACKPRESSURE'))
            return
          }
          const bytes = new Uint8Array(data)
          let binary = ''
          for (const byte of bytes) binary += String.fromCharCode(byte)
          this.socket.send(
            JSON.stringify({
              version: 1,
              type: 'audio.chunk',
              turnId: turn,
              sequence: sequence++,
              data: btoa(binary),
            }),
          )
        },
        () => {
          this.cancel()
          this.notice('Micro đã ngắt. Bạn thử lại hoặc nhập chữ nhé.')
        },
      )
      this.callbacks.onRecording?.(true)
      // One user-controlled recording is capped below the server's 30-second limit.
      this.recordingTimer = setTimeout(() => {
        void this.finishRecording()
      }, 29000)
      return true
    } catch {
      if (this.microphone === microphone) {
        this.releaseMicrophone()
        this.notice('Chưa mở được micro. Bạn kiểm tra quyền micro hoặc nhập chữ nhé.')
      }
      return false
    } finally {
      if (this.microphone !== microphone) microphone.close()
    }
  }

  async finishRecording() {
    const microphone = this.microphone
    const turn = this.turn
    if (!microphone || !turn || this.finishingMicrophone === microphone) return
    this.finishingMicrophone = microphone
    clearTimeout(this.recordingTimer)
    await microphone.finish()
    if (this.microphone !== microphone || this.turn !== turn) return
    this.microphone = null
    this.finishingMicrophone = null
    this.callbacks.onRecording?.(false)
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ version: 1, type: 'audio.end', turnId: turn }))
      this.turnTimer = setTimeout(() => {
        this.cancel()
        this.notice(aiErrorCopy('TURN_TIMEOUT'))
      }, 65000)
    }
  }

  private releaseMicrophone() {
    clearTimeout(this.recordingTimer)
    this.microphone?.close()
    this.microphone = null
    this.finishingMicrophone = null
    this.callbacks.onRecording?.(false)
  }

  private notice(message: string) {
    ;(this.callbacks.onNotice ?? this.callbacks.onError)(message)
  }

  private flushPendingAudio() {
    if (!this.audioContext || this.audioContext.state !== 'running') return
    const queued = this.pendingAudio.splice(0)
    for (const item of queued) this.scheduleAudio(item)
    if (this.pendingTurnEnd) this.finishAfterPlayback(this.pendingTurnEnd)
  }

  private finishAfterPlayback(event: AiEvent) {
    clearTimeout(this.playbackTimer)
    const finish = () => {
      if (event.turnId !== this.turn || this.closed) return
      this.pendingAudio = []
      this.pendingTurnEnd = undefined
      this.turn = null
      this.callbacks.onEvent(event)
    }
    // The server can finish before the browser unlocks a queued short reply.
    if (this.pendingAudio.length) {
      this.pendingTurnEnd = event
      this.playbackTimer = setTimeout(finish, 1000)
      return
    }
    this.pendingTurnEnd = undefined
    const remaining = this.audioContext
      ? Math.max(0, this.audioTail - this.audioContext.currentTime) * 1000
      : 0
    if (remaining > 0) this.playbackTimer = setTimeout(finish, remaining + 30)
    else finish()
  }

  private play(event: AiEvent) {
    if (
      event.format !== 'pcm_s16le' ||
      event.sampleRate !== 48000 ||
      event.channels !== 1 ||
      event.sequence === undefined ||
      event.sequence < 0 ||
      typeof event.data !== 'string'
    )
      throw Error('audio schema')
    // Transport event sequence and audio sequence must be separate fields.
    if (event.audioSequence !== this.audioSequence++) throw Error('audio sequence')
    const raw = atob(event.data)
    if (!raw.length || raw.length % 2 || raw.length > 96000) throw Error('audio size')
    if (!this.speechOutput) return
    this.enableAudio()
    const context = this.audioContext
    if (!context) return
    if (context.state !== 'running') {
      if (this.pendingAudio.length < 64) this.pendingAudio.push(event)
      if (!this.resumingAudio) {
        this.resumingAudio = true
        void context
          .resume()
          .then(() => {
            this.resumingAudio = false
            this.flushPendingAudio()
          })
          .catch(() => {
            this.resumingAudio = false
            this.pendingAudio = []
          })
      }
      return
    }
    this.flushPendingAudio()
    this.scheduleAudio(event)
  }

  private scheduleAudio(event: AiEvent) {
    const context = this.audioContext
    if (!this.speechOutput || !context || context.state !== 'running') return
    const raw = atob(event.data as string)
    const buffer = context.createBuffer(1, raw.length / 2, 48000)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) {
      const value = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)
      samples[i] = (value >= 32768 ? value - 65536 : value) / 32768
    }
    const now = context.currentTime
    // Let chunks arriving slightly late join the audio already scheduled on the same clock.
    const when = this.audioTail > now ? this.audioTail : now + 0.18
    if (when - now > 4) throw Error('audio backlog')
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    this.sources.add(source)
    source.onended = () => this.sources.delete(source)
    source.start(when)
    this.audioTail = when + buffer.duration
  }

  cancel() {
    this.releaseMicrophone()
    clearTimeout(this.turnTimer)
    clearTimeout(this.playbackTimer)
    if (this.turn && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ version: 1, type: 'turn.cancel', turnId: this.turn }))
    this.turn = null
    this.pendingAudio = []
    this.pendingTurnEnd = undefined
    this.resumingAudio = false
    this.sources.forEach((source) => {
      source.stop()
      source.disconnect()
    })
    this.sources.clear()
    this.audioTail = 0
  }

  private fail(message: string) {
    if (this.closed) return
    this.close()
    this.callbacks.onError(message)
    this.callbacks.onDisconnected?.()
  }

  close() {
    if (this.closed) return
    this.cancel()
    this.closed = true
    this.ready = false
    clearTimeout(this.connectTimer)
    this.socket?.close()
    if (this.audioContext) void this.audioContext.close().catch(() => {})
    this.audioContext = null
  }
}
