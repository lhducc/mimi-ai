import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AiSession, aiErrorCopy } from '@/shared/lib/aiSession'
import type { AiCapabilities } from '@/shared/lib/aiSession'
import type { Service } from '@/shared/types/services'

type Callbacks = {
  onReply: (text: string) => void
  onExchange: (request: string, reply: string) => void
  onService: (service: Service, request: string) => boolean | void
}
const noCapabilities: AiCapabilities = { llm: false, tts: false, stt: false, demoTools: false }

export function useAiAssistant(accountKey: string, callbacks: Callbacks) {
  const enabled =
    import.meta.env.VITE_MIMI_AI_ENABLED === '1' ||
    (import.meta.env.DEV && new URLSearchParams(location.search).get('ai') === 'local')
  const latest = useRef(callbacks)
  const session = useRef<AiSession | null>(null)
  const request = useRef('')
  const answer = useRef('')
  const microphoneAttempt = useRef(0)
  const voiceActive = useRef(false)
  const intentHandled = useRef(false)
  const [conversationActive, setConversationActive] = useState(false)
  const [capabilities, setCapabilities] = useState(noCapabilities)
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [recording, setRecording] = useState(false)
  const [startingMic, setStartingMic] = useState(false)
  const [heard, setHeard] = useState('')
  const [response, setResponse] = useState('')
  const [phase, setPhase] = useState<
    'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'opening'
  >('idle')

  useEffect(() => {
    latest.current = callbacks
  }, [callbacks])
  useEffect(() => {
    if (!enabled) return
    let active = true
    const client = new AiSession({
      onRecording: (value) => {
        if (!active) return
        setRecording(value)
        if (value) setPhase('listening')
      },
      onNotice: (message) => {
        if (!active) return
        setError(message)
        setBusy(false)
        setPhase('idle')
        voiceActive.current = false
        setConversationActive(false)
      },
      onReady: (value) => {
        if (!active) return
        setCapabilities(value)
        setConnected(true)
        setConversationActive(false)
      },
      onError: (message) => {
        if (!active) return
        setError(message)
        setBusy(false)
        setConnected(false)
        setPhase('idle')
        voiceActive.current = false
        setConversationActive(false)
      },
      onEvent: (event) => {
        if (!active) return
        if (event.type === 'input.end') setPhase('transcribing')
        if (event.type === 'conversation.end') {
          voiceActive.current = false
          setConversationActive(false)
          latest.current.onReply('Đã kết thúc cuộc nói chuyện.')
        }
        if (
          event.type === 'state' &&
          ['listening', 'transcribing', 'thinking', 'speaking'].includes(String(event.state))
        )
          setPhase(event.state as 'listening' | 'transcribing' | 'thinking' | 'speaking')
        if (event.type === 'transcript.partial' && typeof event.text === 'string') {
          setHeard(event.text)
          setResponse('')
          latest.current.onReply(`MiMi nghe được: ${event.text}`)
        }
        if (event.type === 'transcript.final' && typeof event.text === 'string') {
          request.current = event.text
          setHeard(event.text)
          setResponse('')
          latest.current.onReply('MiMi đang xem yêu cầu…')
        }
        if (event.type === 'assistant.delta' && typeof event.text === 'string') {
          answer.current += event.text
          setResponse(answer.current)
          latest.current.onReply(answer.current)
        }
        if (event.type === 'assistant.final' && typeof event.text === 'string') {
          answer.current = event.text
          setResponse(event.text)
          latest.current.onReply(event.text)
          latest.current.onExchange(request.current, event.text)
        }
        if (
          event.type === 'ui.proposal' &&
          !intentHandled.current &&
          event.catalogVersion === 'mimi-sandbox-v1'
        ) {
          const allowed: Record<string, string[]> = {
            cinema: ['theaters', 'movies', 'times', 'seats'],
            bus: ['search'],
            highlands: ['menu'],
          }
          if (
            typeof event.service === 'string' &&
            typeof event.surface === 'string' &&
            allowed[event.service]?.includes(event.surface)
          ) {
            if (latest.current.onService(event.service as Service, request.current) === false)
              return
            intentHandled.current = true
            setPhase('opening')
            return
          }
        }
        if (event.type === 'error') {
          if (event.code === 'STT_NO_SPEECH' && voiceActive.current) return
          voiceActive.current = false
          setConversationActive(false)
          setBusy(false)
          setError(aiErrorCopy(event.code))
        }
        if (event.type === 'turn.end') {
          setBusy(false)
          setPhase('idle')
        }
      },
    })
    session.current = client
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    client.connect(`${protocol}//${location.host}/api/session`)
    return () => {
      active = false
      voiceActive.current = false
      client.close()
      session.current = null
      request.current = ''
      answer.current = ''
    }
  }, [enabled, accountKey])

  function cancel() {
    voiceActive.current = false
    setConversationActive(false)
    microphoneAttempt.current++
    setStartingMic(false)
    session.current?.cancel()
    if (busy) latest.current.onReply('Đã dừng phản hồi.')
    setBusy(false)
    setPhase('idle')
  }

  async function startRecording() {
    if (startingMic || !connected || !capabilities.stt || !capabilities.llm) return
    const client = session.current
    if (!client) return
    request.current = ''
    setHeard('')
    intentHandled.current = false
    answer.current = ''
    setError('')
    setBusy(true)
    setPhase('thinking')
    setStartingMic(true)
    const attempt = ++microphoneAttempt.current
    const started = await client.startRecording()
    if (session.current !== client || microphoneAttempt.current !== attempt) return
    setStartingMic(false)
    if (started) latest.current.onReply('MiMi đang nghe bạn.')
    else {
      setBusy(false)
      voiceActive.current = false
      setConversationActive(false)
    }
  }

  function startConversation() {
    if (!connected || !capabilities.stt || !capabilities.llm) {
      setError('Cuộc nói chuyện chưa sẵn sàng. Bạn có thể nhắn MiMi trước nhé.')
      return
    }
    voiceActive.current = true
    setHeard('')
    setResponse('')
    setConversationActive(true)
    void startRecording()
  }

  function interrupt() {
    microphoneAttempt.current++
    session.current?.cancel()
    setStartingMic(false)
    setBusy(false)
    setPhase('idle')
  }

  const continueListening = useEffectEvent(() => {
    if (voiceActive.current) void startRecording()
  })
  useEffect(() => {
    if (!conversationActive || busy || recording || startingMic || !connected) return
    const timer = setTimeout(() => continueListening(), phase === 'opening' ? 900 : 400)
    return () => clearTimeout(timer)
  }, [conversationActive, busy, recording, startingMic, connected, phase])

  function send(text: string) {
    if (!connected || !capabilities.llm) {
      setError(
        connected
          ? 'AI chưa được bật. Bạn vẫn có thể dùng các tác vụ hiện có.'
          : 'Chưa kết nối được AI local. Bạn thử lại khi backend sẵn sàng nhé.',
      )
      return false
    }
    request.current = text
    setHeard(text)
    setResponse('')
    intentHandled.current = false
    microphoneAttempt.current++
    setStartingMic(false)
    answer.current = ''
    setError('')
    if (capabilities.tts) session.current?.enableAudio()
    if (!session.current?.send(text)) return false
    setBusy(true)
    latest.current.onReply('MiMi đang xem yêu cầu…')
    return true
  }

  return {
    enabled,
    connected,
    capabilities,
    busy,
    error,
    send,
    cancel,
    recording,
    conversationActive,
    startConversation,
    interrupt,
    startingMic,
    heard,
    response,
    toggleRecording: () => (conversationActive ? cancel() : startConversation()),
    phase,
  }
}

export type AiAssistant = ReturnType<typeof useAiAssistant>
