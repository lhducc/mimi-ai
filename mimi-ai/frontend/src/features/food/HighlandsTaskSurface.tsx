import { useRef, useState } from 'react'
import type { DemoOrder } from '@/shared/types/services'
import { Form, FieldError } from '@/shared/ui/Form'
import { ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { money, products } from '@/mocks/catalog'
import { useStoredState } from '@/shared/hooks/useStoredState'
import styles from './HighlandsTaskSurface.module.css'

type Props = {
  profile: {
    name: string
    phone: string
    addresses?: { detail: string; area: string; id: string }[]
    defaultAddressId?: string
  }
  signedIn: boolean
  onLogin: () => void
  onSave: (order: DemoOrder) => void
  embedded?: boolean
}
export function HighlandsTaskSurface({
  profile,
  signedIn,
  onLogin,
  onSave,
  embedded = false,
}: Props) {
  const Heading = embedded ? 'h2' : 'h1'
  const menuHeading = useRef<HTMLHeadingElement>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const [cart, setCart] = useStoredState<Record<string, number>>('mimi.demo.cart', {})
  const [note, setNote] = useStoredState('mimi.demo.foodNote', '')
  const [review, setReview] = useStoredState('mimi.demo.foodReview', false)
  const [fulfillment, setFulfillment] = useStoredState<'pickup' | 'delivery'>(
    'mimi.demo.foodMethod',
    'pickup',
  )
  const address =
    profile.addresses?.find((a) => a.id === profile.defaultAddressId) ?? profile.addresses?.[0]
  const [location, setLocation] = useStoredState(
    'mimi.demo.foodLocation',
    address ? `${address.detail}, ${address.area}` : '',
  )
  const [contact, setContact] = useState({ name: profile.name, phone: profile.phone })
  const total = products.reduce((sum, item) => sum + item.price * (cart[item.id] || 0), 0)
  const fee = fulfillment === 'delivery' ? 15000 : 0
  const selected = products.filter((item) => (cart[item.id] || 0) > 0)
  function save() {
    if (!total) return
    if (!signedIn) {
      onLogin()
      return
    }
    onSave({
      id: `MIMI-HL-${crypto.randomUUID().slice(0, 8)}`,
      title: 'Đơn Highlands của bạn',
      detail:
        selected.map((item) => `${cart[item.id]} × ${item.title}`).join(', ') +
        (note.trim() ? ` · ${note.trim()}` : ''),
      amount: total + fee,
      kind: 'food',
      status: 'saved',
      fulfillment,
      location: fulfillment === 'delivery' ? location.trim() : 'Highlands MiMi · Quầy nhận mẫu',
      contact: `${contact.name} · ${contact.phone}`,
      createdAt: new Date().toISOString(),
    })
    setCart({})
    setNote('')
    setReview(false)
  }
  return (
    <section
      className={styles.surface}
      aria-label="Đặt Highlands demo"
      data-embedded={embedded}
      data-has-cart={!review && total > 0}
    >
      <header className={embedded ? styles.srOnly : styles.header}>
        {!embedded && <span className="small-label">ĐỒ UỐNG · DEMO</span>}
        <Heading ref={menuHeading} tabIndex={-1}>
          Highlands Coffee
        </Heading>
        {!embedded && (
          <p>Chọn món, kiểm tra cách nhận và theo dõi tiến trình mô phỏng trong Ví tiện ích.</p>
        )}
      </header>
      {!review || !total ? (
        <>
          <div className="food-grid">
            {products.map((item) => (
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
                      onClick={() =>
                        setCart({ ...cart, [item.id]: Math.max(0, (cart[item.id] || 0) - 1) })
                      }
                      aria-label={`Bớt ${item.title}`}
                    >
                      <Icon name="minus" size={15} />
                    </button>
                    <span>{cart[item.id] || 0}</span>
                    <button
                      disabled={(cart[item.id] || 0) >= 10}
                      onClick={() =>
                        setCart({ ...cart, [item.id]: Math.min(10, (cart[item.id] || 0) + 1) })
                      }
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
            <section className={`glass cart-summary ${styles.cart}`}>
              <h2>
                <Icon name="bag" /> Giỏ Highlands
              </h2>
              {selected.map((item) => (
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
                  name="note"
                  value={note}
                  maxLength={200}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: ít đá, ít đường…"
                />
              </label>
              <div className="receipt-row receipt-total">
                <span>Tổng tạm tính</span>
                <strong>{money(total)}</strong>
              </div>
              <p className="data-note">Chưa gửi đơn đến cửa hàng.</p>
              <button
                className="primary-button full"
                onClick={() => {
                  setReview(true)
                  requestAnimationFrame(() => reviewHeading.current?.focus())
                }}
              >
                Kiểm tra đơn <Icon name="arrowRight" size={18} />
              </button>
            </section>
          )}
        </>
      ) : (
        <Form
          className={`glass ${styles.review}`}
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <h2 ref={reviewHeading} tabIndex={-1}>
            Kiểm tra đơn Highlands
          </h2>
          {selected.map((item) => (
            <div className="receipt-row" key={item.id}>
              <span>
                {cart[item.id]} × {item.title}
              </span>
              <strong>{money(item.price * (cart[item.id] || 0))}</strong>
            </div>
          ))}
          {note && <p>Ghi chú: {note}</p>}
          <fieldset className={styles.methods}>
            <legend>Cách nhận món</legend>
            <label>
              <input
                name="fulfillment"
                type="radio"
                checked={fulfillment === 'pickup'}
                onChange={() => setFulfillment('pickup')}
              />{' '}
              Đến lấy tại quầy
            </label>
            <label>
              <input
                name="fulfillment"
                type="radio"
                checked={fulfillment === 'delivery'}
                onChange={() => setFulfillment('delivery')}
              />{' '}
              Giao đến địa chỉ
            </label>
          </fieldset>
          {fulfillment === 'delivery' ? (
            <label>
              Địa chỉ nhận món
              <input
                name="address"
                required
                maxLength={250}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <FieldError name="address" />
            </label>
          ) : (
            <p>Highlands MiMi · Quầy nhận mẫu (cửa hàng mô phỏng).</p>
          )}
          <div className={styles.fields}>
            <label>
              Tên người nhận
              <input
                name="recipient"
                required
                maxLength={60}
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
              <FieldError name="recipient" />
            </label>
            <label>
              Số điện thoại nhận món
              <input
                name="phone"
                type="tel"
                required
                pattern="0[0-9]{9}"
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              />
              <FieldError name="phone" />
            </label>
          </div>
          {fee > 0 && (
            <div className="receipt-row">
              <span>Phí giao hàng mẫu</span>
              <strong>{money(fee)}</strong>
            </div>
          )}
          <div className="receipt-row receipt-total">
            <span>Tổng dự kiến</span>
            <strong>{money(total + fee)}</strong>
          </div>
          <p className="data-note">
            Đơn và tiến trình đều là demo. Chưa kết nối Highlands, đơn vị giao hàng hay cổng thanh
            toán.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className="soft-button"
              onClick={() => {
                setReview(false)
                requestAnimationFrame(() => menuHeading.current?.focus())
              }}
            >
              Sửa món
            </button>
            <button
              type={signedIn ? 'submit' : 'button'}
              onClick={() => {
                if (!signedIn) onLogin()
              }}
              className="primary-button"
            >
              {signedIn ? 'Lưu đơn demo' : 'Đăng nhập để lưu'}
            </button>
          </div>
        </Form>
      )}
    </section>
  )
}
