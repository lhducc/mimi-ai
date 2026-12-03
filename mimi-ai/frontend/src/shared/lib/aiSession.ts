import { businessSessionToken } from './businessApi'
import { Microphone } from './microphone'
import type { UiState } from './uiActions'

export type AiCapabilities = { llm: boolean; tts: boolean; stt: boolean; demoTools: boolean }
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
}
export function aiErrorCopy(code: unknown) {
  return typeof code === 'string' && errorCopy[code]
    ? errorCopy[code]
    : 'MiMi chưa xử lý được yêu cầu. Bạn thử lại nhé.'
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
  private closed = false
  private ready = false
  private turnTimer: ReturnType<typeof setTimeout> | undefined
  private playbackTimer: ReturnType<typeof setTimeout> | undefined
  private connectTimer: ReturnType<typeof setTimeout> | undefined
  private microphone: Microphone | null = null
  private finishingMicrophone: Microphone | null = null
  private recordingTimer: ReturnType<typeof setTimeout> | undefined
  private speechReady = false
  private serverTtsReady = false
  private turnReceivedAudio = false
  private turnText = ''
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
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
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
          this.serverTtsReady = c.tts
          clearTimeout(this.connectTimer)
          const token = businessSessionToken()
          if (token) socket.send(JSON.stringify({ version: 1, type: 'session.auth', token }))
          this.callbacks.onReady(c)
        } else if (event.sessionId !== this.sessionId) throw Error('session')
        this.sequence = event.sequence
        if (event.turnId !== null && event.turnId !== this.turn) return
        if (event.type === 'input.end' || event.type === 'conversation.end')
          this.releaseMicrophone()
        if (event.type === 'assistant.delta' && typeof event.text === 'string')
          this.turnText += event.text
        if (event.type === 'assistant.done' && typeof event.text === 'string' && event.text.trim())
          this.turnText = event.text
        if (event.type === 'audio.chunk') {
          this.turnReceivedAudio = true
          this.play(event)
        }
        if (event.type === 'turn.end' && event.turnId === this.turn) {
          this.releaseMicrophone()
          clearTimeout(this.turnTimer)
          if (
            !this.turnReceivedAudio &&
            !this.serverTtsReady &&
            this.speechOutput &&
            this.turnText.trim()
          ) {
            this.speakFallback(this.turnText.trim())
          }
          this.turnText = ''
          this.turnReceivedAudio = false
          // Server generation can finish while PCM is still queued in the browser.
          // Keep the turn busy until playback ends so reopening the mic cannot cut it off.
          const finish = () => {
            if (event.turnId !== this.turn || this.closed) return
            this.turn = null
            this.callbacks.onEvent(event)
          }
          const remaining = this.audioContext
            ? Math.max(0, this.audioTail - this.audioContext.currentTime) * 1000
            : 0
          if (remaining > 0) this.playbackTimer = setTimeout(finish, remaining + 30)
          else finish()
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
    this.socket.send(JSON.stringify({ version: 1, type, turnId: this.turn, text }))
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
      this.audioContext ??= new AudioContext({ sampleRate: 48000 })
      void this.audioContext.resume().catch(() => {
        this.notice('Trình duyệt chưa cho phát tiếng. Bạn vẫn có thể đọc câu trả lời.')
      })
    } catch {
      this.notice('Thiết bị chưa phát được tiếng. Bạn vẫn có thể đọc câu trả lời.')
    }
  }

  async startRecording() {
    if (!this.ready || !this.speechReady || this.socket?.readyState !== WebSocket.OPEN) return false
    this.cancel()
    this.enableAudio()
    const microphone = new Microphone()
    this.microphone = microphone
    try {
      if (!(await microphone.open()) || this.microphone !== microphone || this.closed) return false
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
        }),
      )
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
    const context = this.audioContext
    if (!this.speechOutput || !context || context.state !== 'running') return
    const buffer = context.createBuffer(1, raw.length / 2, 48000)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) {
      const value = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)
      samples[i] = (value >= 32768 ? value - 65536 : value) / 32768
    }
    const when = Math.max(context.currentTime, this.audioTail)
    if (when - context.currentTime > 4) throw Error('audio backlog')
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    this.sources.add(source)
    source.onended = () => this.sources.delete(source)
    source.start(when)
    this.audioTail = when + buffer.duration
  }

  private speakFallback(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'vi-VN'
      const voices = window.speechSynthesis.getVoices()
      const viVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('vi')) ??
        voices.find((v) => v.name.toLowerCase().includes('vietnam'))
      if (viVoice) utterance.voice = viVoice
      window.speechSynthesis.speak(utterance)
    } catch {
      // Ignore browser speech synthesis failures in headless/restricted environments
    }
  }

  cancel() {
    this.releaseMicrophone()
    clearTimeout(this.turnTimer)
    clearTimeout(this.playbackTimer)
    if (this.turn && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ version: 1, type: 'turn.cancel', turnId: this.turn }))
    this.turn = null
    this.turnText = ''
    this.turnReceivedAudio = false
    this.sources.forEach((source) => {
      source.stop()
      source.disconnect()
    })
    this.sources.clear()
    this.audioTail = 0
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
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
