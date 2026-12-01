import { useApp } from '@/app/AppContext'
import { HighlandsTaskSurface } from '@/features/food/HighlandsTaskSurface'

export function FoodPage() {
  const { profile, requireLogin, signedIn, addOrder, go, ai } = useApp()
  return (
    <div className="page-stack">
      <HighlandsTaskSurface
        profile={profile}
        aiController={ai.ui}
        onTickets={() => go('tickets')}
        onBack={() => go('home')}
        signedIn={signedIn}
        onLogin={() => requireLogin('highlands')}
        onSave={addOrder}
      />
    </div>
  )
}
