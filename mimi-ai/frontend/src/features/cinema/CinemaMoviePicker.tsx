import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/shared/ui/Icon'
import type { LiveMovie } from './cinemaPartnerApi'
import ui from '@/shared/ui/BookingFlow.module.css'
import styles from './CinemaMoviePicker.module.css'

type Props = {
  movies: LiveMovie[]
  selectedId: string
  onSelect: (id: string) => void
  onContinue: () => void
}

export function CinemaMoviePicker({ movies, selectedId, onSelect, onContinue }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [tabChoice, setTabChoice] = useState<{ name: 'now' | 'soon'; selection: string }>({
    name: 'now',
    selection: selectedId,
  })
  const tab = tabChoice.selection === selectedId ? tabChoice.name : 'now'
  const [layout, setLayout] = useState({ columns: 3, posterHeight: 180, mobile: false })
  const [pagination, setPagination] = useState({ scope: '', page: 0 })
  const changeTab = (next: 'now' | 'soon') => {
    setTabChoice({ name: next, selection: selectedId })
    setPagination({ scope: '', page: 0 })
  }
  useEffect(() => {
    const node = root.current
    if (!node) return
    const measure = () => {
      const rect = node.getBoundingClientRect()
      const mobile = window.innerWidth <= 760
      const columns = mobile ? 2 : Math.min(5, Math.max(2, Math.floor(rect.width / 200)))
      let bottom = window.innerHeight - 24
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(parent).overflowY))
          bottom = Math.min(bottom, parent.getBoundingClientRect().bottom)
      }
      const posterHeight = mobile ? 152 : Math.max(100, Math.min(240, bottom - rect.top - 330))
      setLayout((prev) =>
        prev.columns === columns && prev.posterHeight === posterHeight && prev.mobile === mobile
          ? prev
          : { columns, posterHeight, mobile },
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])
  const list = movies.filter(
    (movie) => movie.status === (tab === 'now' ? 'NOW_SHOWING' : 'COMING_SOON'),
  )
  const selected = movies.find((movie) => movie.id === selectedId && movie.status === 'NOW_SHOWING')
  const pageSize = layout.mobile ? 4 : layout.columns
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize))
  // A new AI/manual selection reveals its page; browsing pages never changes the selection.
  const scope = `${tab}:${pageSize}:${selectedId}:${list.map((movie) => movie.id).join(',')}`
  const selectedPage = Math.floor(
    Math.max(
      0,
      list.findIndex((movie) => movie.id === selectedId),
    ) / pageSize,
  )
  const page = Math.min(totalPages - 1, pagination.scope === scope ? pagination.page : selectedPage)
  const start = page * pageSize
  return (
    <div ref={root} className={styles.browser}>
      <div className={styles.toolbar}>
        <div className={ui.filters}>
          <button aria-pressed={tab === 'now'} onClick={() => changeTab('now')}>
            Đang chiếu
          </button>
          <button aria-pressed={tab === 'soon'} onClick={() => changeTab('soon')}>
            Sắp chiếu
          </button>
        </div>
        <span className={styles.count}>{list.length} phim</span>
      </div>
      {list.length ? (
        <div
          className={styles.movies}
          style={{ gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))` }}
        >
          {list.slice(start, start + pageSize).map((movie) => {
            const content = (
              <>
                <span className={styles.poster} style={{ height: layout.posterHeight }}>
                  <img src={movie.poster} alt="" />
                </span>
                <span className={styles.details}>
                  <strong>{movie.title}</strong>
                  <small>
                    {movie.age} · {movie.duration} phút
                  </small>
                  <small className={styles.genre}>{movie.genre}</small>
                </span>
                {tab === 'now' && (
                  <span className={styles.selection}>
                    <Icon name={selectedId === movie.id ? 'check' : 'plus'} size={18} />
                  </span>
                )}
              </>
            )
            return tab === 'now' ? (
              <button
                key={movie.id}
                className={styles.movie}
                aria-label={`Chọn phim ${movie.title}`}
                aria-pressed={selectedId === movie.id}
                onClick={() => onSelect(movie.id)}
              >
                {content}
              </button>
            ) : (
              <article key={movie.id} className={styles.movie} aria-label={movie.title}>
                {content}
              </article>
            )
          })}
        </div>
      ) : (
        <div className={`${ui.panel} ${ui.empty}`}>
          <Icon name="calendar" size={30} />
          <h2>{tab === 'soon' ? 'Chưa có phim sắp chiếu' : 'Chưa có phim đang chiếu'}</h2>
          {tab === 'soon' && (
            <button className="soft-button" onClick={() => changeTab('now')}>
              Xem phim đang chiếu
            </button>
          )}
        </div>
      )}
      {list.length > pageSize && (
        <nav className={styles.pagination} aria-label="Phân trang phim">
          <button
            className="soft-button"
            aria-label="Trang phim trước"
            disabled={page === 0}
            onClick={() => setPagination({ scope, page: page - 1 })}
          >
            <Icon name="arrowLeft" size={16} />
            <span>Trước</span>
          </button>
          <span role="status" aria-live="polite">
            Trang {page + 1}/{totalPages}
            <small>
              {start + 1}–{Math.min(start + pageSize, list.length)} / {list.length} phim
            </small>
          </span>
          <button
            className="soft-button"
            aria-label="Trang phim sau"
            disabled={page === totalPages - 1}
            onClick={() => setPagination({ scope, page: page + 1 })}
          >
            <span>Sau</span>
            <Icon name="arrowRight" size={16} />
          </button>
        </nav>
      )}
      {tab === 'now' && (
        <div className={styles.footer}>
          <div className={styles.chosen}>
            <small>{selected ? 'Phim đã chọn' : 'Chưa chọn phim'}</small>
            <strong>{selected?.title ?? 'Chọn một phim để xem lịch'}</strong>
          </div>
          <button className="primary-button" disabled={!selected} onClick={onContinue}>
            Xem suất chiếu <Icon name="arrowRight" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
