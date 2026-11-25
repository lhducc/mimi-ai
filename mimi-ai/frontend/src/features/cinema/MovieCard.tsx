import { useState } from 'react'
import type { Movie } from './types'
import { Icon } from '@/shared/ui/Icon'
export function MovieCard({
  movie,
  onSelect,
  selected = false,
}: {
  movie: Movie
  onSelect: () => void
  selected?: boolean
}) {
  const [failed, setFailed] = useState(false)
  return (
    <button
      className={`movie-card glass ${selected ? 'selected' : ''}`}
      onClick={onSelect}
      aria-label={`Chọn phim ${movie.title}`}
      aria-pressed={selected}
    >
      <div className="poster-wrap" style={{ background: movie.color }}>
        {failed ? (
          <span className="poster-fallback">{movie.title}</span>
        ) : (
          <img
            src={movie.poster}
            alt={`Poster ${movie.title}`}
            loading="lazy"
            onError={() => setFailed(true)}
          />
        )}
        <span className="age-badge">{movie.age}</span>
        <span className="poster-action">
          <Icon name={selected ? 'check' : 'plus'} size={19} />
        </span>
      </div>
      <div className="movie-card-copy">
        <h3>{movie.title}</h3>
        <p>
          <span className="rating">★ {movie.rating}</span>
          <span>{movie.duration} phút</span>
        </p>
        <small>{movie.genre}</small>
      </div>
    </button>
  )
}
