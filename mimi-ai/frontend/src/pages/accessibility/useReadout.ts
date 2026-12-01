import { useEffect, useState } from 'react'
import { useApp } from '@/app/AppContext'

export function useReadout() {
  const { ai, accessibilityPreferences } = useApp()
  const [announcement, setAnnouncement] = useState('')
  const [error, setError] = useState('')
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel()
    },
    [],
  )
  function read(text: string) {
    setError('')
    ai.pauseMicrophone()
    ai.interrupt()
    window.speechSynthesis?.cancel()
    if (accessibilityPreferences.output === 'reader') {
      setAnnouncement('')
      requestAnimationFrame(() => setAnnouncement(text))
      return
    }
    if (ai.enabled && ai.connected && ai.capabilities.tts) {
      ai.replyLocally('Đọc lại thông tin đang chọn', text)
      return
    }
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'))
    if (!voice) {
      setError('Chưa có giọng đọc tiếng Việt trên thiết bị. Bạn có thể dùng trình đọc màn hình.')
      return
    }
    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = 'vi-VN'
    speech.voice = voice
    speech.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted')
        setError('Chưa đọc được thông tin. Bạn thử lại hoặc dùng trình đọc màn hình.')
    }
    window.speechSynthesis.speak(speech)
  }
  return { read, announcement, error }
}
