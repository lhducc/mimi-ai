import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useApp } from '@/app/AppContext'
import { Avatar, Mascot, Wave } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { movies } from '@/mocks/catalog'
import { MovieCard } from '@/features/cinema/MovieCard'

export function VoicePage() {
  const { messages, setMessages, go, booking, setBooking, notify } = useApp()
  const [listening, setListening] = useState(false)
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const replyTimer = useRef<number | undefined>(undefined)
  const bottom = useRef<HTMLDivElement>(null)
  useEffect(() => () => window.clearTimeout(replyTimer.current), [])
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [messages.length])
  function send(text: string) {
    if (!text.trim() || pending) return
    const food = /cà phê|món|ăn|highlands|jollibee/i.test(text)
    const nextMessages = [...messages, { role: 'user' as const, text: text.trim() }]
    setMessages(nextMessages)
    setPending(true)
    replyTimer.current = window.setTimeout(() => {
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          text: food
            ? 'Một chút ngon miệng cho hôm nay nhé! Mình có menu trải nghiệm Jollibee và Highlands. Bạn mở menu để chọn món và chỉnh số lượng nha.'
            : 'Có nè! Mình gợi ý một vài bộ phim bên dưới. Bạn chọn phim, rạp và giờ chiếu nhé — đến bước chọn ghế mình có thể tìm ghế liền nhau cho cả nhóm.',
        },
      ])
      setPending(false)
    }, 900)
    setInput('')
    setListening(false)
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    send(input)
  }
  return (
    <div className="voice-page">
      <section className="voice-stage">
        <div className="voice-stage-top">
          <button className="icon-button" onClick={() => go('home')} aria-label="Rời phiên gọi">
            <Icon name="arrowLeft" />
          </button>
          <span className="voice-mode-label">PHIÊN TRẢI NGHIỆM</span>
          <Icon name="headphones" />
        </div>
        <span className="listening-badge">
          <Wave active={listening || pending} />
          {pending
            ? 'MiMi đang tìm giúp bạn...'
            : listening
              ? 'Đang mô phỏng lắng nghe...'
              : 'MiMi sẵn sàng nghe bạn'}
        </span>
        <div className={`voice-orb ${listening || pending ? 'is-listening' : ''}`}>
          <div className="orb-ring" />
          <Mascot pose={pending ? 'thinking' : 'listening'} />
          <span>✦</span>
        </div>
        <h1>
          Bạn muốn MiMi
          <br />
          giúp gì hôm nay?
        </h1>
        <p>Nói điều bạn muốn, xem mọi thứ thành hình.</p>
        <div className="voice-controls">
          <button
            className="round-control"
            aria-label={listening ? 'Tắt mic mô phỏng' : 'Bật mic mô phỏng'}
            aria-pressed={listening}
            onClick={() => {
              setListening(!listening)
              if (!listening)
                notify('Mic đang được mô phỏng. Hãy nhập hoặc chọn câu gợi ý để thử luồng.')
            }}
          >
            <Icon name={listening ? 'mic' : 'micOff'} size={26} />
          </button>
          <button className="end-call" aria-label="Kết thúc phiên gọi" onClick={() => go('home')}>
            <Icon name="close" size={28} />
          </button>
        </div>
        <small>Voice mô phỏng · Chưa sử dụng micro của bạn</small>
      </section>
      <section className="conversation glass" aria-label="Hội thoại với MiMi">
        <header className="conversation-header">
          <Avatar />
          <div>
            <h2>Hội thoại với MiMi</h2>
            <span>Trợ lý AI của bạn</span>
          </div>
          <button
            className="icon-button"
            aria-label="Xóa nội dung hội thoại demo"
            onClick={() => setMessages([])}
          >
            <Icon name="history" size={20} />
          </button>
        </header>
        <div className="chat-scroll">
          <div className="chat-day">Hôm nay · Hội thoại mô phỏng</div>
          {messages.length === 0 && (
            <>
              <div className="chat-message assistant">
                <Avatar />
                <p>
                  Chào bạn! Một bộ phim hay, một món ăn ngon — hôm nay mình cùng bắt đầu từ đâu nhỉ?
                </p>
              </div>
              <div className="chat-prompts">
                {[
                  'Tối nay có phim gì hay?',
                  'Tìm 5 ghế liền nhau cho nhóm mình',
                  'Mình muốn một ly cà phê',
                ].map((text) => (
                  <button className="chip" key={text} onClick={() => send(text)}>
                    {text}
                    <Icon name="arrowRight" size={15} />
                  </button>
                ))}
              </div>
            </>
          )}
          {messages.map((message, i) => (
            <div className={`chat-message ${message.role}`} key={i}>
              {message.role === 'assistant' && <Avatar />}
              <p>{message.text}</p>
            </div>
          ))}
          {pending && (
            <div className="assistant-message" role="status">
              <Avatar />
              <p>
                Đã hiểu yêu cầu của bạn.
                <br />
                Mình đang chuẩn bị vài gợi ý phù hợp...
              </p>
            </div>
          )}
          {messages.length > 0 && !pending && (
            <div className="chat-results">
              {messages.at(-1)?.text.includes('menu') ? (
                <button className="primary-button" onClick={() => go('food')}>
                  Mở menu trải nghiệm <Icon name="arrowRight" size={18} />
                </button>
              ) : (
                <>
                  <div className="movie-grid">
                    {movies.slice(0, 2).map((movie) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        onSelect={() => {
                          setBooking({ ...booking, movieId: movie.id, seats: [] })
                          go('cinema')
                        }}
                      />
                    ))}
                  </div>
                  <button className="soft-button" onClick={() => go('cinema')}>
                    Chọn rạp và suất chiếu <Icon name="arrowRight" size={17} />
                  </button>
                </>
              )}
            </div>
          )}
          <div ref={bottom} />
        </div>
        <form className="chat-input" onSubmit={submit}>
          <input
            aria-label="Nhắn cho MiMi"
            placeholder="Nhắn cho MiMi..."
            value={input}
            maxLength={500}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            className="ask-spark"
            type="submit"
            disabled={!input.trim() || pending}
            aria-label="Gửi tin nhắn"
          >
            <Icon name="arrowRight" />
          </button>
        </form>
      </section>
    </div>
  )
}
