import { useApp } from '@/app/AppContext'
import { BusTaskSurface } from '@/features/bus/BusTaskSurface'
export function BusPage() {
  const { profile, signedIn, requireLogin, addOrder, go, notify } = useApp()
  return (
    <div className="page-stack">
      <BusTaskSurface
        profile={profile}
        signedIn={signedIn}
        onLogin={() => requireLogin('bus')}
        onSave={(order) => {
          addOrder(order)
          notify('Đã lưu vé xe demo vào Ví tiện ích.')
          go('tickets')
        }}
      />
    </div>
  )
}
