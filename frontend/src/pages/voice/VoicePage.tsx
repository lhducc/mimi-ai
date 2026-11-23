import { useEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Mascot } from '@/shared/ui/Brand'
import { VoiceCapture } from '@/features/voice/VoiceCapture'
import { Icon } from '@/shared/ui/Icon'
import { movies, theaters, showtimes, money, seatPrice } from '@/mocks/catalog'
import { seatRows, reservedSeats, findAdjacentSeats } from '@/features/cinema/seatSelection'
import { useVoiceTask } from '@/features/voice/useVoiceTask'
import styles from './VoicePage.module.css'

export function VoicePage() {
  const app = useApp()
  const { booking, setBooking, go, requireLogin, messages } = app
  const task = useVoiceTask(app, findAdjacentSeats)
  const [input, setInput] = useState('')
  const [mic, setMic] = useState(false)
  const [transcript, setTranscript] = useState(false)
  const workspaceScroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    workspaceScroll.current?.scrollTo({ top: 0 })
  }, [task.step])
  const movie = movies.find((movie) => movie.id === booking.movieId) ?? movies[0]!
  const active = task.step !== 'welcome'
  const callPose = task.pending
    ? 'callThinking'
    : mic
      ? 'callListening'
      : task.step === 'welcome'
        ? 'callIdle'
        : task.step === 'movies'
          ? 'callSuggesting'
          : 'callWaiting'
  const headings = {
    welcome: 'Hôm nay, mình cùng làm gì?',
    movies: 'Một bộ phim hợp với bạn',
    times: 'Chọn một cuộc hẹn với điện ảnh',
    seats: 'Chỗ ngồi cho cả nhóm',
    review: 'Mọi thứ đã đúng ý bạn chưa?',
  }
  function send(text: string) {
    task.send(text)
    setInput('')
  }
  return (
    <div className={styles.session}>
      <header className={styles.header}>
        <div>
          <span className={styles.statusDot} /> Cùng MiMi{' '}
          <span className={styles.demo}>Voice / Calling · Demo</span>
        </div>
        <button className={styles.quiet} onClick={() => go('cinema')}>
          Tự đặt vé <Icon name="arrowRight" size={16} />
        </button>
      </header>
      <div className={styles.body}>
        <aside className={styles.presence} aria-label="Trạng thái MiMi">
          <div className={styles.mobileSessionLabel}>
            <span>PHIÊN TRẢI NGHIỆM</span>
            <Icon name="headphones" size={21} />
          </div>
          <div className={styles.portrait}>
            <div className={styles.orbit} />
            <Mascot pose={callPose} />
          </div>
          <div className={styles.captureSlot}>
            <VoiceCapture listening={mic} pending={task.pending} draft={input} />
          </div>
          <div className={styles.callControls}>
            <button
              aria-label={mic ? 'Tắt mic mô phỏng' : 'Bật mic mô phỏng'}
              aria-pressed={mic}
              onClick={() => {
                if (task.pending) task.interrupt()
                setMic(!mic)
              }}
            >
              <Icon name={mic ? 'mic' : 'micOff'} />
            </button>
            <button
              className={styles.interrupt}
              aria-label="Ngắt lời MiMi"
              onClick={task.interrupt}
            >
              <Icon name="volume" />
            </button>
            <button
              className={styles.end}
              aria-label="Kết thúc phiên gọi"
              onClick={() => go('home')}
            >
              <Icon name="close" />
            </button>
          </div>
          <small>Voice demo · Chưa dùng micro hay phát giọng nói.</small>
        </aside>
        <section className={styles.workspace} aria-label="Không gian tác vụ với MiMi">
          <div className={styles.mobileTaskHeader}>
            <span>Cùng MiMi lựa chọn</span>
            <button className={styles.quiet} onClick={() => go('cinema')}>
              Tự đặt vé <Icon name="arrowRight" size={14} />
            </button>
          </div>
          <div className={styles.scroll} ref={workspaceScroll}>
            {active && (
              <nav className={styles.progress} aria-label="Tiến trình cùng MiMi">
                {(['movies', 'times', 'seats', 'review'] as const).map((step, i) => (
                  <button
                    key={step}
                    aria-current={task.step === step ? 'step' : undefined}
                    disabled={step === 'review' && !booking.seats.length}
                    onClick={() => task.navigate(step)}
                  >
                    <span>{i + 1}</span>
                    {['Phim', 'Suất', 'Ghế', 'Xem lại'][i]}
                  </button>
                ))}
              </nav>
            )}
            <div className={styles.reply} role="status" aria-live="polite">
              <Icon name="sparkles" size={21} />
              <p>
                {task.pending
                  ? 'Mình đang chuẩn bị lựa chọn cho bạn… Bạn vẫn có thể chạm hoặc ngắt lời.'
                  : task.reply}
              </p>
            </div>
            <div className={styles.taskContent} data-step={task.step}>
              <h2>{headings[task.step]}</h2>
              {task.step === 'welcome' && (
                <div className={styles.starters}>
                  {booking.seats.length > 0 && (
                    <button onClick={() => task.navigate('review')}>
                      <Icon name="ticket" />
                      <strong>Tiếp tục lựa chọn đang có</strong>
                      <span>
                        {movie.title} · {booking.time} · {booking.seats.join(', ')}
                      </span>
                      <Icon name="arrowRight" />
                    </button>
                  )}
                  <button onClick={() => send('Tìm phim cho 2 người')}>
                    <Icon name="film" />
                    <strong>Tối nay xem phim nhé</strong>
                    <span>Cùng chọn phim, suất chiếu và ghế</span>
                    <Icon name="arrowRight" />
                  </button>
                  <button onClick={() => send('Tìm 5 ghế liền nhau cho nhóm mình')}>
                    <Icon name="ticket" />
                    <strong>Một buổi hẹn cho cả nhóm</strong>
                    <span>Thử chọn 5 ghế liền nhau</span>
                    <Icon name="arrowRight" />
                  </button>
                  <p>
                    Thử một kịch bản điện ảnh trước nhé. Dữ liệu phim, giá và ghế đều là mô phỏng.
                  </p>
                </div>
              )}
              {task.step === 'movies' && (
                <div className={styles.movies}>
                  {movies.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => task.chooseMovie(item.id)}
                      className={styles.movie}
                    >
                      <img src={item.poster} alt="" />
                      <div>
                        <span className={styles.tag}>
                          {i === 1 ? 'Cho buổi xem cùng gia đình' : item.age}
                        </span>
                        <h3>{item.title}</h3>
                        <p>
                          {item.genre} · {item.duration} phút
                        </p>
                        <span>
                          {i === 1
                            ? 'Thời lượng ngắn nhất trong ba phim mẫu.'
                            : i === 0
                              ? 'Nếu bạn thích thế giới viễn tưởng và phim dài.'
                              : 'Nếu bạn thích hành động pha hài.'}
                        </span>
                        <strong>
                          Chọn phim <Icon name="arrowRight" size={16} />
                        </strong>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {task.step !== 'welcome' && task.step !== 'movies' && (
                <div className={styles.context}>
                  <img src={movie.poster} alt="" />
                  <div>
                    <strong>{movie.title}</strong>
                    <span>
                      {booking.theater} · {booking.time} · Hôm nay (demo)
                    </span>
                  </div>
                  {task.step !== 'seats' && (
                    <button className={styles.quiet} onClick={() => task.navigate('movies')}>
                      Đổi phim
                    </button>
                  )}
                </div>
              )}
              {task.step === 'times' && (
                <div className={styles.options}>
                  <h3>Bạn muốn xem ở đâu?</h3>
                  {theaters.map((theater) => (
                    <button
                      key={theater}
                      aria-pressed={booking.theater === theater}
                      onClick={() => {
                        task.interrupt()
                        setBooking({ ...booking, theater, seats: [] })
                      }}
                    >
                      <Icon name="pin" size={17} />
                      {theater}
                    </button>
                  ))}
                  <h3>Chọn suất chiếu</h3>
                  <div className={styles.times}>
                    {showtimes.map((time) => (
                      <button key={time} onClick={() => task.chooseTime(time)}>
                        {time}
                      </button>
                    ))}
                  </div>
                  <p>Đổi rạp hoặc suất sẽ bỏ ghế cũ để bạn chọn lại.</p>
                </div>
              )}
              {task.step === 'seats' && (
                <div className={styles.seatTask}>
                  <div className={styles.assist}>
                    <label>
                      Số người{' '}
                      <select
                        aria-label="Số người"
                        value={task.count}
                        onChange={(e) => task.setCount(Number(e.target.value))}
                      >
                        {Array.from({ length: 10 }, (_, i) => (
                          <option key={i} value={i + 1}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className="soft-button" onClick={task.suggest}>
                      <Icon name="sparkles" size={17} />
                      MiMi chọn giúp
                    </button>
                  </div>
                  <div className={styles.legend}>
                    <span>□ Trống</span>
                    <span>■ Đang chọn</span>
                    <span>▧ Đã đặt</span>
                  </div>
                  <div
                    className={styles.seatScroll}
                    tabIndex={0}
                    role="region"
                    aria-label="Sơ đồ ghế, cuộn ngang để xem đủ ghế"
                  >
                    <div className={styles.seatMap}>
                      <div className={styles.screen}>Màn hình</div>
                      {seatRows.map((row) => (
                        <div className={styles.row} key={row}>
                          <span>{row}</span>
                          {Array.from({ length: 10 }, (_, i) => row + (i + 1)).map((seat) => (
                            <button
                              key={seat}
                              aria-label={`Ghế ${seat}${reservedSeats.has(seat) ? ', đã đặt' : ''}`}
                              disabled={reservedSeats.has(seat)}
                              aria-pressed={booking.seats.includes(seat)}
                              onClick={() => task.toggleSeat(seat)}
                            >
                              {seat.slice(1)}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className={styles.hint}>
                    Chạm để đổi ghế · Vuốt ngang nếu chưa thấy đủ sơ đồ.
                  </p>
                  <div className={styles.total}>
                    <span>{booking.seats.join(', ') || 'Chưa chọn ghế'}</span>
                    <strong>{money(booking.seats.length * seatPrice)}</strong>
                  </div>
                  <button
                    className="primary-button full"
                    disabled={!booking.seats.length}
                    onClick={() => task.navigate('review')}
                  >
                    Xem lại lựa chọn <Icon name="arrowRight" size={17} />
                  </button>
                </div>
              )}
              {task.step === 'review' && (
                <div className={styles.review}>
                  <dl>
                    <div>
                      <dt>Ghế đã chọn</dt>
                      <dd>{booking.seats.join(', ')}</dd>
                    </div>
                    <div>
                      <dt>Tổng tiền demo</dt>
                      <dd>{money(booking.seats.length * seatPrice)}</dd>
                    </div>
                  </dl>
                  <button className={styles.quiet} onClick={() => task.navigate('seats')}>
                    Sửa ghế
                  </button>
                  <p>
                    Chưa giữ chỗ tại rạp. Bước tiếp theo mở màn kiểm tra thông tin nhận vé và thanh
                    toán demo.
                  </p>
                  <button
                    className="primary-button full"
                    disabled={!booking.seats.length}
                    onClick={() => requireLogin('checkout')}
                  >
                    Tiếp tục với lựa chọn này <Icon name="arrowRight" size={17} />
                  </button>
                </div>
              )}
            </div>
            <div className={styles.secondary}>
              {active && task.step !== 'seats' && (
                <div className={styles.suggestions}>
                  {['Đổi phim', 'Đổi suất chiếu'].map((text) => (
                    <button key={text} onClick={() => send(text)}>
                      {text}
                    </button>
                  ))}
                </div>
              )}
              <button
                className={styles.transcriptToggle}
                aria-expanded={transcript}
                onClick={() => setTranscript(!transcript)}
              >
                <Icon name="chat" size={16} />
                {transcript ? 'Ẩn' : 'Xem'} nội dung trao đổi ({messages.length})
              </button>
              {transcript && (
                <div className={styles.transcript}>
                  {messages.length ? (
                    messages.map((message, i) => (
                      <p key={i}>
                        <strong>{message.role === 'user' ? 'Bạn' : 'MiMi'}:</strong> {message.text}
                      </p>
                    ))
                  ) : (
                    <p>Chưa có nội dung trao đổi.</p>
                  )}
                </div>
              )}
            </div>
          </div>
          <form
            className={styles.composer}
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <Icon name="chat" size={19} />
            <input
              aria-label="Nhắn cho MiMi"
              placeholder="Thử: “Đổi suất chiếu”"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" aria-label="Gửi tin nhắn" disabled={!input.trim()}>
              <Icon name="arrowRight" size={20} />
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
