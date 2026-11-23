import { useEffect, useRef, useState } from 'react'
import { movies, showtimes } from '@/mocks/catalog'

export type VoiceStep = 'welcome' | 'movies' | 'times' | 'seats' | 'review'
type TaskState = { step: VoiceStep; count: number }
type BookingState = { movieId: string; theater: string; time: string; seats: string[] }
type Message = { role: 'user' | 'assistant'; text: string }
type TaskContext = {
  booking: BookingState
  setBooking: (booking: BookingState) => void
  messages: Message[]
  setMessages: (messages: Message[]) => void
  voiceTask: TaskState
  setVoiceTask: (task: TaskState) => void
}

// Deliberately bounded demo commands; no AI, speech recognition or live inventory.
export function useVoiceTask(context: TaskContext, findAdjacentSeats: (count: number) => string[]) {
  const { booking, setBooking, messages, setMessages, voiceTask, setVoiceTask } = context
  const { step, count } = voiceTask
  const [reply, setReply] = useState(
    messages.at(-1)?.role === 'assistant'
      ? messages.at(-1)!.text
      : 'Bạn muốn một buổi tối thế nào? Mình cùng chọn một bộ phim nhé.',
  )
  const [pending, setPending] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function setCount(count: number) {
    window.clearTimeout(timer.current)
    setPending(false)
    setVoiceTask({ ...voiceTask, count })
  }

  function update(next: VoiceStep, text: string, user: string) {
    window.clearTimeout(timer.current)
    setPending(false)
    setVoiceTask({ ...voiceTask, step: next })
    setReply(text)
    setMessages([...messages, { role: 'user', text: user }, { role: 'assistant', text }])
  }
  function chooseMovie(id: string) {
    const movie = movies.find((movie) => movie.id === id)!
    setBooking({ ...booking, movieId: id, seats: [] })
    update(
      'times',
      `Mình đã chọn ${movie.title}. Bạn thích rạp và giờ nào? Các suất dưới đây là dữ liệu demo.`,
      `Chọn ${movie.title}`,
    )
  }
  function chooseTime(time: string) {
    setBooking({ ...booking, time, seats: [] })
    update(
      'seats',
      `Suất ${time} nhé. Bạn có thể chạm vào ghế hoặc để mình tìm ${count} ghế liền nhau.`,
      `Chọn suất ${time}`,
    )
  }
  function suggest() {
    const seats = findAdjacentSeats(count)
    setBooking({ ...booking, seats })
    update(
      'seats',
      seats.length
        ? `Mình gợi ý ${seats.join(', ')}: ${count} ghế liền nhau, ưu tiên gần giữa rạp. Bạn đổi ghế trực tiếp được nhé.`
        : 'Chưa tìm được đủ ghế liền nhau. Bạn thử giảm số người nhé.',
      'MiMi chọn ghế giúp',
    )
  }
  function toggleSeat(seat: string) {
    const seats = booking.seats.includes(seat)
      ? booking.seats.filter((item) => item !== seat)
      : [...booking.seats, seat]
    if (seats.length > 10) return
    setBooking({ ...booking, seats })
    update(
      'seats',
      seats.length
        ? `Mình đã cập nhật ghế ${seats.join(', ')}. Bạn kiểm tra rồi mình đi tiếp nhé.`
        : 'Bạn đã bỏ chọn các ghế. Mình chọn lại nhé?',
      `Đổi lựa chọn ghế ${seat}`,
    )
  }
  function send(raw: string) {
    const text = raw.trim()
    if (!text) return
    window.clearTimeout(timer.current)
    setPending(true)
    timer.current = window.setTimeout(() => {
      const seats = text.toUpperCase().match(/\b[A-F](?:10|[1-9])\b/g)
      const time = showtimes.find((time) => text.includes(time))
      const movie = movies.find(
        (movie) =>
          text.toLowerCase().includes(movie.title.toLowerCase()) ||
          text.toLowerCase().includes(movie.id),
      )
      if (/jollibee/i.test(text))
        update(
          step,
          'Module Jollibee đang phát triển, hiện chưa thể đặt món. Bạn có thể thử Highlands hoặc vé xem phim từ trang chủ nhé.',
          text,
        )
      else if (/dừng|ngắt/i.test(text))
        update(step, 'Mình dừng lại rồi. Các lựa chọn của bạn vẫn còn đây.', text)
      else if (/đổi phim|chọn phim|phim khác/i.test(text))
        update('movies', 'Mình chọn lại phim nhé. Đổi phim sẽ cần chọn lại suất và ghế.', text)
      else if (/đổi giờ|đổi suất|sớm hơn/i.test(text))
        update('times', 'Mình giữ phim và số người. Đổi suất sẽ cần chọn lại ghế nhé.', text)
      else if (movie) chooseMovie(movie.id)
      else if (time && step !== 'welcome' && step !== 'movies') chooseTime(time)
      else if (/chọn giúp|liền nhau/i.test(text) && step === 'seats') suggest()
      else if (seats && step === 'seats')
        update(
          step,
          'Bạn chạm vào ghế trên sơ đồ để chọn chính xác nhé. Mình chưa tự nhận diện câu chọn ghế trong bản demo này.',
          text,
        )
      else if (/xem lại|xác nhận/i.test(text) && booking.seats.length)
        update(
          'review',
          'Đây là lựa chọn của bạn. Chưa giữ ghế hay thanh toán; bạn kiểm tra trước khi tiếp tục nhé.',
          text,
        )
      else if (/phim|vé|ghế|xem/i.test(text)) {
        const requested = Number(text.match(/\b(10|[1-9])\s*(?:người|ghế|vé)/)?.[1] || count)
        update(
          'movies',
          `Mình cùng chọn phim cho ${requested} người nhé. Đây là ba phim mẫu để thử trải nghiệm; bạn muốn xem phim nào?`,
          text,
        )
        setVoiceTask({ step: 'movies', count: requested })
      } else
        update(
          step,
          'Bản demo hiện hỗ trợ chọn phim, đổi suất và chọn ghế. Bạn thử câu gợi ý hoặc chạm lựa chọn bên dưới nhé.',
          text,
        )
    }, 650)
  }
  return {
    step,
    count,
    setCount,
    reply,
    pending,
    chooseMovie,
    chooseTime,
    suggest,
    toggleSeat,
    send,
    navigate: (next: VoiceStep) =>
      update(
        next,
        next === 'review'
          ? 'Bạn kiểm tra phim, suất và ghế trước khi tiếp tục nhé. Chưa có giao dịch nào được thực hiện.'
          : 'Bạn sửa lựa chọn tại đây nhé. Mình vẫn giữ các thông tin còn lại.',
        'Xem và sửa lựa chọn',
      ),
    interrupt: () => {
      window.clearTimeout(timer.current)
      setPending(false)
      setReply('Mình dừng lại rồi. Bạn muốn thay đổi gì?')
    },
  }
}
