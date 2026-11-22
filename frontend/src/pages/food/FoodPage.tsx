import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { BrandIllustration, ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { money, products } from '@/mocks/catalog'
import { useStoredState } from '@/shared/hooks/useStoredState'

export function FoodPage() {
  const { requireLogin, signedIn, addOrder, go, notify } = useApp()
  const [brand, setBrand] = useState('Tất cả')
  const [cart, setCart] = useStoredState<Record<string, number>>('mimi.demo.cart', {})
  const [note, setNote] = useStoredState('mimi.demo.foodNote', '')
  const total = products.reduce((sum, item) => sum + item.price * (cart[item.id] || 0), 0)
  function change(id: string, diff: number) {
    setCart({ ...cart, [id]: Math.min(10, Math.max(0, (cart[id] || 0) + diff)) })
  }
  function save() {
    if (!signedIn) {
      requireLogin('food')
      return
    }
    addOrder({
      id: `DEMO-${crypto.randomUUID().slice(0, 8)}`,
      title: 'Đơn món ngon của bạn',
      detail:
        products
          .filter((item) => cart[item.id])
          .map((item) => `${cart[item.id]} × ${item.title}`)
          .join(', ') + (note ? ` · ${note}` : ''),
      amount: total,
      kind: 'food',
      createdAt: new Date().toISOString(),
    })
    setCart({})
    setNote('')
    notify('Đã lưu đơn trải nghiệm. Chưa gửi đơn đến cửa hàng hoặc thanh toán.')
    go('tickets')
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">NGON MIỆNG CÙNG MIMI</span>
        <h1>Một chút ngon, một ngày vui</h1>
        <p>Chọn món yêu thích, còn lại để MiMi giúp bạn chuẩn bị.</p>
      </div>
      <div className="food-hero">
        <div>
          <span className="small-label">GIỜ NGHỈ NHỎ CỦA BẠN</span>
          <h2>
            Cà phê hay burger?
            <br />
            Hay là cả hai nhỉ.
          </h2>
          <span>Menu và giá minh họa cho bản trải nghiệm</span>
        </div>
        <BrandIllustration kind="coffeeBreak" />
      </div>
      <div className="filter-row">
        {['Tất cả', 'Jollibee', 'Highlands'].map((item) => (
          <button
            key={item}
            className={`chip ${brand === item ? 'active' : ''}`}
            aria-pressed={brand === item}
            onClick={() => setBrand(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="food-grid">
        {products
          .filter((item) => brand === 'Tất cả' || brand === item.brand)
          .map((item) => (
            <article className="food-card glass" key={item.id}>
              <div className={`food-art food-${item.art}`}>
                <ProductArt kind={item.art} />
              </div>
              <span className="small-label">{item.brand}</span>
              <h2>{item.title}</h2>
              <p>{item.subtitle}</p>
              <div className="food-card-bottom">
                <strong>{money(item.price)}</strong>
                <div className="stepper">
                  <button
                    disabled={!cart[item.id]}
                    onClick={() => change(item.id, -1)}
                    aria-label={`Bớt ${item.title}`}
                  >
                    <Icon name="minus" size={15} />
                  </button>
                  <span>{cart[item.id] || 0}</span>
                  <button
                    disabled={(cart[item.id] || 0) >= 10}
                    onClick={() => change(item.id, 1)}
                    aria-label={`Thêm ${item.title}`}
                  >
                    <Icon name="plus" size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
      </div>
      {total > 0 && (
        <section className="glass cart-summary">
          <h2>
            <Icon name="bag" /> Giỏ món ngon
          </h2>
          {products
            .filter((item) => cart[item.id])
            .map((item) => (
              <div className="receipt-row" key={item.id}>
                <span>
                  {cart[item.id]} × {item.title}
                </span>
                <strong>{money(item.price * (cart[item.id] || 0))}</strong>
              </div>
            ))}
          <label>
            Ghi chú cho đơn
            <input
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: ít đá, ít đường..."
            />
          </label>
          <div className="receipt-row receipt-total">
            <span>Tổng tạm tính</span>
            <strong>{money(total)}</strong>
          </div>
          <p className="data-note">
            Chưa đặt hàng thật. Hình thức nhận món sẽ được chốt khi có API đối tác.
          </p>
          <button className="primary-button full" onClick={save}>
            Lưu đơn trải nghiệm <Icon name="arrowRight" size={18} />
          </button>
        </section>
      )}
    </div>
  )
}
