import { useState } from 'react'
import { posterFallback } from './posterFallback'

/** Poster <img> that falls back to the movie's own title card when the URL is missing or fails to load. */
export function PosterImg({ src, title, alt = '' }: { src?: string | null; title: string; alt?: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  const usable = src && failed !== src ? src : posterFallback(title)
  return <img src={usable} alt={alt} loading="lazy" onError={() => src && setFailed(src)} />
}
