import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { AiSession, aiErrorCopy } from '@/shared/lib/aiSession'
import type { AiCapabilities } from '@/shared/lib/aiSession'
import type { Service } from '@/shared/types/services'
import { parseUiAction } from '@/shared/lib/uiActions'
import type { UiController, UiHandler, UiState } from '@/shared/lib/uiActions'

type Callbacks = {
  onReply: (text: string) => void
  onExchange: (request: string, reply: string) => void
  onService: (service: Service, request: string) => boolean | void
}
const noCapabilities: AiCapabilities = { llm: false, tts: false, stt: false, demoTools: false }

export function useAiAssistant(accountKey: string, callbacks: Callbacks, authenticated: boolean) {
  const enabled =
    authenticated &&
    (import.meta.env.VITE_MIMI_AI_ENABLED === '1' ||
      (import.meta.env.DEV && new URLSearchParams(location.search).get('ai') === 'local'))
  const latest = useRef(callbacks)
  const session = useRef<AiSession | null>(null)
  const speechOutput = useRef(true)
  const setSpeechOutputEnabled = useCallback((enabled: boolean) => {
    speechOutput.current = enabled
    session.current?.setSpeechOutputEnabled(enabled)
  }, [])
  const request = useRef('')
  const answer = useRef('')
  const localSpeech = useRef<string[]>([])
  const microphoneAttempt = useRef(0)
  const voiceActive = useRef(false)
  const voiceAccount = useRef(accountKey)
  const [microphoneBlocked, setMicrophoneBlocked] = useState(false)
  const intentHandled = useRef(false)
  const reconnectAttempts = useRef(0)
  const uiHandlers = useRef(new Map<Service, UiHandler>())
  const uiContext = useRef<{ service: Service | null; revision: number; state: UiState }>({
    service: null,
    revision: 0,
    state: {},
  })
  const publish = useCallback<UiController['publish']>((service, state) => {
    if (
      uiContext.current.service === service &&
      JSON.stringify(uiContext.current.state) === JSON.stringify(state)
    )
      return
    uiContext.current = { service, revision: uiContext.current.revision + 1, state }
    session.current?.setUiContext(uiContext.current)
  }, [])
  const register = useCallback<UiController['register']>(
    (service, handler) => {
      uiHandlers.current.set(service, handler)
      return () => {
        if (uiHandlers.current.get(service) !== handler) return
        uiHandlers.current.delete(service)
        if (uiContext.current.service === service) publish(null, {})
      }
    },
    [publish],
  )
  const [sessionGeneration, setSessionGeneration] = useState(0)
  const [conversationActive, setConversationActive] = useState(false)
  const [capabilities, setCapabilities] = useState(noCapabilities)
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [recording, setRecording] = useState(false)
  const [startingMic, setStartingMic] = useState(false)
  const [heard, setHeard] = useState('')
  const [response, setResponse] = useState('')
  const [audioStarted, setAudioStarted] = useState(false)
  const [slowResponse, setSlowResponse] = useState(false)
  const [phase, setPhase] = useState<
    'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'opening'
  >('idle')

  const waiting =
    enabled &&
    connected &&
    busy &&
    !recording &&
    !startingMic &&
    !audioStarted &&
    !error &&
    (!response || phase === 'speaking') &&
    phase !== 'opening'
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setSlowResponse(true), 2500)
    return () => {
      clearTimeout(timer)
      setSlowResponse(false)
    }
  }, [waiting])
  const waitingMessage =
    !enabled || error
      ? ''
      : !connected
        ? 'MiMi đang kết nối, bạn đợi xíu nha…'
        : startingMic
          ? 'MiMi đang mở micro, bạn đợi xíu nha…'
          : waiting && slowResponse
            ? phase === 'speaking'
              ? 'MiMi đang chuẩn bị giọng nói, bạn đợi xíu nha…'
              : 'Bạn đợi MiMi xíu nha, mình đang xử lý yêu cầu…'
            : ''

  useEffect(() => {
    latest.current = callbacks
  }, [callbacks])
  useEffect(() => {
    if (!enabled || voiceAccount.current !== accountKey) {
      voiceActive.current = false
      voiceAccount.current = accountKey
    }
    if (!enabled) return
    let active = true
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    const client = new AiSession({
      onRecording: (value) => {
        if (!active) return
        setRecording(value)
        if (value) setPhase('listening')
      },
      onNotice: (message) => {
        if (!active) return
        if (/Trình duyệt chưa cho phát tiếng|Thiết bị chưa phát được tiếng/.test(message)) {
          setError(message)
          return
        }
        localSpeech.current = []
        setError(message)
        setBusy(false)
        setPhase('idle')
        setStartingMic(false)
        setMicrophoneBlocked(/quyền micro|Chưa mở được micro/.test(message))
      },
      onReady: (value) => {
        if (!active) return
        reconnectAttempts.current = 0
        setError('')
        setCapabilities(value)
        setConnected(true)
        if (uiContext.current.service) client.setUiContext(uiContext.current)
        setConversationActive(voiceActive.current)
        setBusy(false)
        setStartingMic(false)
      },
      onDisconnected: () => {
        if (!active) return
        const delay = Math.min(15000, 1000 * 2 ** Math.min(reconnectAttempts.current++, 4))
        reconnectTimer = setTimeout(() => {
          if (active) setSessionGeneration((generation) => generation + 1)
        }, delay)
      },
      onError: (message) => {
        if (!active) return
        localSpeech.current = []
        setError(message)
        setBusy(false)
        setConnected(false)
        setPhase('idle')
        setStartingMic(false)
      },
      onEvent: (event) => {
        if (!active) return
        if (event.type === 'ui.action') {
          const action = parseUiAction(event)
          if (!action || typeof event.turnId !== 'string') {
            if (
              typeof event.turnId === 'string' &&
              typeof event.actionId === 'string' &&
              /^[a-zA-Z0-9_-]{1,64}$/.test(event.actionId)
            )
              client.acknowledgeUi(event.turnId, event.actionId, false, 'INVALID_UI_ACTION')
            return
          }
          const turnId = event.turnId
          void (async () => {
            // A proposal may arrive while Stinger is mounting the target surface.
            for (
              let attempt = 0;
              attempt < 30 &&
              (!uiHandlers.current.has(action.service) ||
                uiContext.current.service !== action.service);
              attempt++
            ) {
              if (!client.isCurrentTurn(turnId)) return
              await new Promise((resolve) => setTimeout(resolve, 50))
            }
            if (!client.isCurrentTurn(turnId)) return
            if (
              action.expectedRevision !== null &&
              action.expectedRevision !== uiContext.current.revision
            ) {
              client.setUiContext(uiContext.current)
              client.acknowledgeUi(turnId, action.actionId, false, 'STALE_UI_CONTEXT')
              return
            }
            const handler = uiHandlers.current.get(action.service)
            if (!handler || uiContext.current.service !== action.service) {
              client.acknowledgeUi(turnId, action.actionId, false, 'UI_NOT_ACTIVE')
              return
            }
            try {
              const result = await handler(
                action.patch,
                () =>
                  client.isCurrentTurn(turnId) &&
                  uiHandlers.current.get(action.service) === handler &&
                  uiContext.current.service === action.service,
              )
              if (!client.isCurrentTurn(turnId)) return
              if (result.ok && result.state) publish(action.service, result.state)
              await new Promise((resolve) => setTimeout(resolve, 0))
              client.acknowledgeUi(turnId, action.actionId, result.ok, result.error)
            } catch {
              client.acknowledgeUi(turnId, action.actionId, false, 'UI_ACTION_FAILED')
            }
          })()
          return
        }
        if (event.type === 'audio.chunk') setAudioStarted(true)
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
            cinema: ['theaters', 'movies', 'times', 'seats', 'review'],
            bus: ['search', 'trips', 'seats', 'stops', 'review'],
            highlands: ['receive', 'menu', 'review'],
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
          localSpeech.current = []
          if (event.code === 'UNAUTHORIZED') {
            voiceActive.current = false
            setConversationActive(false)
          }
          setBusy(false)
          setError(aiErrorCopy(event.code))
        }
        if (event.type === 'turn.end') {
          const next = localSpeech.current.shift()
          if (next && client.speak(next)) return
          if (next) {
            localSpeech.current = []
            setError('Chưa đọc hết câu trả lời. Bạn thử lại nhé.')
          }
          setBusy(false)
          setPhase('idle')
        }
      },
    })
    client.setSpeechOutputEnabled(speechOutput.current)
    session.current = client
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    client.connect(`${protocol}//${location.host}/api/session`)
    return () => {
      active = false
      clearTimeout(reconnectTimer)
      localSpeech.current = []
      client.close()
      session.current = null
      request.current = ''
      answer.current = ''
    }
  }, [enabled, accountKey, publish, sessionGeneration])

  function cancel() {
    localSpeech.current = []
    voiceActive.current = false
    setConversationActive(false)
    microphoneAttempt.current++
    setStartingMic(false)
    session.current?.cancel()
    if (busy) latest.current.onReply('Đã dừng phản hồi.')
    setBusy(false)
    setPhase('idle')
  }

  function endConversation() {
    cancel()
    session.current?.close()
    session.current = null
    request.current = ''
    answer.current = ''
    intentHandled.current = false
    setConnected(false)
    setCapabilities(noCapabilities)
    setHeard('')
    setResponse('')
    setError('')
    latest.current.onReply('Đã kết thúc cuộc nói chuyện. Bạn có thể bắt đầu phiên mới.')
    // A new socket gets a fresh server context; this does not delete visible history.
    setSessionGeneration((generation) => generation + 1)
  }

  async function startRecording(allowLocationPrompt = false) {
    if (startingMic || !connected || !capabilities.stt || !capabilities.llm) return
    const client = session.current
    if (!client) return
    request.current = ''
    setHeard('')
    setResponse('')
    setAudioStarted(false)
    intentHandled.current = false
    answer.current = ''
    setError('')
    setBusy(true)
    setPhase('thinking')
    setStartingMic(true)
    setMicrophoneBlocked(false)
    const attempt = ++microphoneAttempt.current
    const started = await client.startRecording(allowLocationPrompt)
    if (session.current !== client || microphoneAttempt.current !== attempt) return
    setStartingMic(false)
    if (started) latest.current.onReply('MiMi đang nghe bạn.')
    else {
      setBusy(false)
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
    void startRecording(true)
  }

  function pauseMicrophone() {
    voiceActive.current = false
    setConversationActive(false)
    if (recording || startingMic) {
      microphoneAttempt.current++
      session.current?.cancel()
      setStartingMic(false)
      setBusy(false)
      setPhase('idle')
    }
  }

  function interrupt() {
    localSpeech.current = []
    microphoneAttempt.current++
    session.current?.cancel()
    setStartingMic(false)
    setBusy(false)
    setPhase('idle')
  }

  function replyLocally(text: string, reply: string) {
    setAudioStarted(false)
    // Replace only the current turn; an ongoing hands-free session keeps listening.
    interrupt()
    request.current = text
    answer.current = reply
    setHeard(text)
    setResponse(reply)
    setError('')
    latest.current.onReply(reply)
    latest.current.onExchange(text, reply)
    if (!enabled) return
    if (!connected || !capabilities.tts) {
      const fallback = `${reply}\nGiọng MiMi chưa sẵn sàng.`
      setResponse(fallback)
      latest.current.onReply(fallback)
      return
    }
    let remaining = reply.trim()
    while (remaining) {
      const boundary = remaining.length > 500 ? remaining.lastIndexOf(' ', 500) : remaining.length
      const end = boundary > 0 ? boundary : 500
      localSpeech.current.push(remaining.slice(0, end))
      remaining = remaining.slice(end).trimStart()
    }
    session.current?.enableAudio()
    const first = localSpeech.current.shift()
    if (first && session.current?.speak(first)) {
      setBusy(true)
      setPhase('speaking')
    } else {
      localSpeech.current = []
      setError('Chưa phát được giọng MiMi. Bạn thử lại nhé.')
    }
  }

  const continueListening = useEffectEvent(() => {
    if (voiceActive.current) void startRecording()
  })
  useEffect(() => {
    if (
      !conversationActive ||
      busy ||
      recording ||
      startingMic ||
      !connected ||
      microphoneBlocked ||
      !capabilities.stt ||
      !capabilities.llm
    )
      return
    const timer = setTimeout(
      () => continueListening(),
      error ? 2000 : phase === 'opening' ? 900 : 400,
    )
    return () => clearTimeout(timer)
  }, [
    conversationActive,
    busy,
    recording,
    startingMic,
    connected,
    phase,
    microphoneBlocked,
    capabilities.stt,
    capabilities.llm,
    error,
  ])

  function send(text: string) {
    if (!connected || !capabilities.llm) {
      setError(
        connected
          ? 'AI chưa được bật. Bạn vẫn có thể dùng các tác vụ hiện có.'
          : 'Chưa kết nối được MiMi. Bạn thử lại sau nhé.',
      )
      return false
    }
    request.current = text
    setAudioStarted(false)
    setPhase('thinking')
    localSpeech.current = []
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
    setSpeechOutputEnabled,
    enabled,
    connected,
    waitingMessage,
    capabilities,
    busy,
    error,
    send,
    cancel,
    recording,
    conversationActive,
    startConversation,
    pauseMicrophone,
    interrupt,
    replyLocally,
    startingMic,
    ui: { register, publish } satisfies UiController,
    heard,
    response,
    endConversation,
    toggleRecording: () => (conversationActive ? cancel() : startConversation()),
    phase,
  }
}

export type AiAssistant = ReturnType<typeof useAiAssistant>
