import { useEffect, useRef, useState } from 'react'
import { movies, theaters } from '@/mocks/catalog'
import { cinemaSessions, adjacentSeatsForSession } from '@/mocks/cinemaSessions'
import { isTimePreferenceOnly } from '@/shared/lib/requestIntent'

export type VoiceStep = 'welcome' | 'theaters' | 'movies' | 'times' | 'seats' | 'review'
export type VoiceTaskState = {
  step: VoiceStep
  count: number
  theaterChosen?: boolean
  movieChosen?: boolean
  timeChosen?: boolean
  compare?: boolean
  requestedMovie?: string
}
type BookingState = { movieId: string; theater: string; time: string; seats: string[] }
type Message = { role: 'user' | 'assistant'; text: string }
type TaskContext = {
  booking: BookingState
  setBooking: (booking: BookingState) => void
  messages: Message[]
  setMessages: (messages: Message[]) => void
  voiceTask: VoiceTaskState
  setVoiceTask: (task: VoiceTaskState) => void
}
const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')

// Bounded local intents. No LLM, speech recognition or booking API.
export function useVoiceTask(context: TaskContext) {
  const { booking, setBooking, messages, setMessages, voiceTask, setVoiceTask } = context
  const { step, count } = voiceTask
  const [reply, setReply] = useState(messages.at(-1)?.text ?? 'Bạn muốn MiMi giúp gì?')
  const [pending, setPending] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function stop() {
    window.clearTimeout(timer.current)
    setPending(false)
  }
  function update(
    next: Partial<VoiceTaskState>,
    text: string,
    user: string,
    nextBooking = booking,
  ) {
    stop()
    setBooking(nextBooking)
    setVoiceTask({ ...voiceTask, ...next })
    setReply(text)
    setMessages([...messages, { role: 'user', text: user }, { role: 'assistant', text }])
  }
  function chooseTheater(theater: string) {
    if (!theaters.includes(theater)) return
    const hasMovie = voiceTask.movieChosen && !voiceTask.requestedMovie
    update(
      {
        step: hasMovie ? 'times' : 'movies',
        theaterChosen: true,
        timeChosen: false,
        compare: false,
      },
      hasMovie ? 'Bạn muốn xem lúc mấy giờ?' : 'Bạn muốn xem phim nào?',
      `Chọn ${theater}`,
      { ...booking, theater, seats: [] },
    )
  }
  function chooseMovie(id: string) {
    const movie = movies.find((movie) => movie.id === id)
    if (!movie) return
    update(
      {
        step: voiceTask.theaterChosen ? 'times' : 'theaters',
        movieChosen: true,
        timeChosen: false,
        compare: false,
        requestedMovie: undefined,
      },
      voiceTask.theaterChosen
        ? 'Bạn muốn xem lúc mấy giờ?'
        : `Bạn muốn xem ${movie.title} ở rạp nào?`,
      `Chọn ${movie.title}`,
      { ...booking, movieId: id, seats: [] },
    )
  }
  function chooseTime(time: string) {
    const session = cinemaSessions(booking.movieId, booking.theater).find(
      (item) => item.time === time,
    )
    if (!voiceTask.theaterChosen || !voiceTask.movieChosen || !session?.available) {
      update(
        {},
        'Mình cần rạp, phim và một suất còn chỗ trước khi chọn ghế nhé.',
        `Chọn suất ${time}`,
      )
      return
    }
    update(
      { step: 'seats', timeChosen: true },
      `Suất ${time} nhé. Chạm chọn ghế hoặc để mình tìm ${count} ghế liền nhau.`,
      `Chọn suất ${time}`,
      { ...booking, time, seats: [] },
    )
  }
  function suggest() {
    if (!voiceTask.timeChosen) return
    const seats = adjacentSeatsForSession(booking.movieId, booking.theater, booking.time, count)
    update(
      { step: 'seats' },
      seats.length
        ? `Gợi ý ghế ${seats.join(', ')}.`
        : 'Chưa đủ ghế liền nhau. Bạn thử giảm số người hoặc đổi suất nhé.',
      'MiMi chọn ghế giúp',
      { ...booking, seats },
    )
  }
  function toggleSeat(seat: string) {
    const session = cinemaSessions(booking.movieId, booking.theater).find(
      (item) => item.time === booking.time,
    )
    if (
      !voiceTask.timeChosen ||
      !/^[A-F](10|[1-9])$/.test(seat) ||
      !session ||
      session.reserved.has(seat)
    )
      return
    const seats = booking.seats.includes(seat)
      ? booking.seats.filter((item) => item !== seat)
      : [...booking.seats, seat]
    if (seats.length > 10) return
    update(
      {},
      seats.length ? `Đã chọn ghế ${seats.join(', ')}.` : 'Mình chọn lại ghế nhé?',
      `Đổi lựa chọn ghế ${seat}`,
      { ...booking, seats },
    )
  }
  function navigate(next: VoiceStep) {
    if (next === 'review' && !booking.seats.length) return
    if (next === 'seats' && !voiceTask.timeChosen && !booking.seats.length) return
    if (next === 'times' && (!voiceTask.theaterChosen || !voiceTask.movieChosen)) next = 'theaters'
    update(
      {
        step: next,
        ...(next === 'review' ? { theaterChosen: true, movieChosen: true, timeChosen: true } : {}),
      },
      {
        welcome: 'Bạn muốn MiMi giúp gì?',
        theaters: 'Bạn muốn xem ở rạp nào?',
        movies: 'Bạn muốn xem phim nào?',
        times: 'Bạn muốn xem lúc mấy giờ?',
        seats: 'Bạn muốn chọn ghế nào?',
        review: 'Bạn kiểm tra lại thông tin vé nhé.',
      }[next],
      'Xem và sửa lựa chọn',
    )
  }
  function send(raw: string) {
    const text = raw.trim()
    if (!text) return
    stop()
    setPending(true)
    timer.current = window.setTimeout(() => {
      const value = normalize(text)
      const movie = movies.find(
        (movie) => value.includes(normalize(movie.title)) || value.includes(movie.id),
      )
      const theater = theaters.find((theater) =>
        value.includes(normalize(theater.replace('Cinestar ', ''))),
      )
      const requested = Number(value.match(/\b(10|[1-9])\s*(?:nguoi|ghe|ve)/)?.[1] || count)
      if (/may bay|khach san/.test(value)) {
        update(
          {},
          'Bạn có thể chọn vé phim, vé xe hoặc Highlands trên MiMi. Vé máy bay và khách sạn sắp ra mắt nhé.',
          text,
        )
      } else if (/dung|ngat/.test(value)) {
        update({}, 'Mình dừng lại rồi. Các lựa chọn vẫn còn đây.', text)
      } else if (/doi rap|chon rap/.test(value) && !theater) {
        update(
          { step: 'theaters' },
          'Bạn chọn rạp mới nhé. Mình giữ phim; đổi rạp sẽ cần chọn lại suất và ghế.',
          text,
        )
      } else if (/doi phim|phim khac|chon phim/.test(value) && !movie) {
        update(
          { step: voiceTask.theaterChosen ? 'movies' : 'theaters', requestedMovie: undefined },
          'Mình chọn lại phim nhé. Phim và ghế cũ chỉ thay đổi khi bạn chọn mới.',
          text,
        )
      } else if (/trai giam hanh phuc/.test(value)) {
        update(
          {
            step: voiceTask.theaterChosen ? 'movies' : 'theaters',
            requestedMovie: 'Trại Giam Hạnh Phúc',
            movieChosen: false,
            timeChosen: false,
            count: requested,
          },
          'Phim Trại Giam Hạnh Phúc chưa có trong danh sách. Bạn chọn một phim khác nhé.',
          text,
          { ...booking, seats: [] },
        )
      } else if (movie || theater) {
        const hasTheater = Boolean(theater || voiceTask.theaterChosen)
        const hasMovie = Boolean(movie || (voiceTask.movieChosen && !voiceTask.requestedMovie))
        update(
          {
            step: !hasTheater ? 'theaters' : !hasMovie ? 'movies' : 'times',
            theaterChosen: hasTheater,
            movieChosen: hasMovie,
            timeChosen: false,
            requestedMovie: movie ? undefined : voiceTask.requestedMovie,
            compare: false,
            count: requested,
          },
          !hasTheater
            ? `Bạn muốn xem ${movie!.title} ở rạp nào?`
            : !hasMovie
              ? 'Bạn muốn xem phim nào?'
              : 'Bạn muốn xem lúc mấy giờ?',
          text,
          {
            ...booking,
            movieId: movie?.id ?? booking.movieId,
            theater: theater ?? booking.theater,
            seats: [],
          },
        )
      } else if (
        /nhieu ghe|ghe dep|so sanh|ghe trong/.test(value) &&
        voiceTask.theaterChosen &&
        voiceTask.movieChosen
      ) {
        update(
          { step: 'times', compare: true },
          'Mình so sánh số ghế trống và khả năng ngồi liền nhau cho bạn đây.',
          text,
        )
      } else if (/doi gio|doi suat|som hon/.test(value)) {
        update(
          {
            step: voiceTask.theaterChosen && voiceTask.movieChosen ? 'times' : 'theaters',
            compare: false,
          },
          'Mình giữ phim và số người. Bạn chọn suất mới rồi mình chọn lại ghế nhé.',
          text,
        )
      } else if (isTimePreferenceOnly(text) && voiceTask.theaterChosen && voiceTask.movieChosen) {
        update(
          { step: 'times' },
          'Mình giữ lựa chọn hiện có. Bạn xem các suất rồi chọn giờ phù hợp nhé.',
          text,
        )
      } else if (
        /\b\d{1,2}[:h]\d{2}\b/.test(value) &&
        voiceTask.theaterChosen &&
        voiceTask.movieChosen
      ) {
        const time = value.match(/\b(\d{1,2})[:h](\d{2})\b/)!
        const requestedTime = `${time[1]!.padStart(2, '0')}:${time[2]}`
        if (
          cinemaSessions(booking.movieId, booking.theater).some(
            (item) => item.time === requestedTime && item.available,
          )
        )
          chooseTime(requestedTime)
        else
          update(
            { step: 'times' },
            'Giờ này chưa có suất còn chỗ. Bạn chọn một suất bên dưới nhé.',
            text,
          )
      } else if (/chon giup|lien nhau/.test(value) && step === 'seats') {
        const seats = adjacentSeatsForSession(
          booking.movieId,
          booking.theater,
          booking.time,
          requested,
        )
        update(
          { count: requested },
          seats.length
            ? `Mình gợi ý ${seats.join(', ')} cho ${requested} người.`
            : 'Chưa đủ ghế liền nhau. Bạn thử giảm số người hoặc đổi suất nhé.',
          text,
          { ...booking, seats },
        )
      } else if (/xem lai|xac nhan/.test(value) && booking.seats.length) {
        update(
          { step: 'review' },
          'Bạn kiểm tra lựa chọn trước khi tiếp tục nhé. Chưa giữ ghế hay thanh toán.',
          text,
        )
      } else if (/phim|ve|ghe|xem/.test(value)) {
        update({ step: 'theaters', count: requested }, 'Bạn muốn xem ở rạp nào?', text)
      } else {
        update(
          {},
          'Mình chưa hiểu yêu cầu này. Bạn có thể chọn trực tiếp hoặc thử “Đổi rạp”, “Đổi suất chiếu”.',
          text,
        )
      }
    }, 450)
  }
  return {
    ...voiceTask,
    reply,
    pending,
    chooseTheater,
    chooseMovie,
    chooseTime,
    suggest,
    toggleSeat,
    send,
    navigate,
    setCount: (count: number) => {
      stop()
      setVoiceTask({ ...voiceTask, count })
    },
    interrupt: () => {
      stop()
      setReply('Mình dừng lại rồi. Bạn muốn thay đổi gì?')
    },
  }
}
