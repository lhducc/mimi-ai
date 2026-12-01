import { useApp } from '@/app/AppContext'
import { BusTaskSurface } from '@/features/bus/BusTaskSurface'
export function BusPage() {
  const { profile, signedIn, requireLogin, addOrder, go, ai } = useApp()
  return (
    <div className="page-stack">
      <BusTaskSurface
        profile={profile}
        aiController={ai.ui}
        onTickets={() => go('tickets')}
        onBack={() => go('home')}
        signedIn={signedIn}
        onLogin={() => requireLogin('bus')}
        onSave={(order) => {
          addOrder(order)
        }}
      />
    </div>
  )
}
