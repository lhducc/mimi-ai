import { useApp } from '@/app/AppContext'
import { HighlandsTaskSurface } from '@/features/food/HighlandsTaskSurface'

export function FoodPage() {
  const { profile, requireLogin, signedIn, addOrder, go, notify } = useApp()
  return (
    <div className="page-stack">
      <HighlandsTaskSurface
        profile={profile}
        signedIn={signedIn}
        onLogin={() => requireLogin('highlands')}
        onSave={(order) => {
          addOrder(order)
          notify('Đã lưu đơn Highlands demo. Chưa gửi tới cửa hàng.')
          go('tickets')
        }}
      />
    </div>
  )
}
