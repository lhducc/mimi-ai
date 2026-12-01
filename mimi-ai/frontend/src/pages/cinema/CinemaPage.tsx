import { useApp } from '@/app/AppContext'
import { CinemaBookingSurface } from '@/features/cinema/CinemaBookingSurface'
import { useEffect, useState } from 'react'

export function CinemaPage() {
  const app = useApp()
  const [requestedMovieId] = useState(() => {
    try {
      return sessionStorage.getItem('mimi.cinema.requestedMovie') ?? ''
    } catch {
      return ''
    }
  })
  useEffect(() => {
    try {
      sessionStorage.removeItem('mimi.cinema.requestedMovie')
    } catch {
      /* Continue with the in-memory request. */
    }
  }, [])
  return (
    <div className="page-stack">
      <CinemaBookingSurface
        requestedMovieId={requestedMovieId}
        profile={app.profile}
        signedIn={app.signedIn}
        aiController={app.ai.ui}
        onBack={() => app.go('home')}
        onLogin={() => app.requireLogin('cinema')}
        onSave={app.addOrder}
        onTickets={() => app.go('tickets')}
      />
    </div>
  )
}
