import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DemoOrder } from '@/shared/types/services'
import { Form, FieldError } from '@/shared/ui/Form'
import { ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { BookingOutcome } from '@/shared/ui/BookingOutcome'
import { money } from '@/mocks/catalog'
import { useStoredState } from '@/shared/hooks/useStoredState'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import type { UiController } from '@/shared/lib/uiActions'
import {
  highlandsMenu,
  highlandsStores,
  emptyHighlandsDraft,
  legacyHighlandsDraft,
  restoreHighlandsDraft,
  validReceive,
  validCart,
  validLine,
  foodTotals,
  linePrice,
  lineDescription,
  mergeLine,
  type FoodDraft,
  type FoodLine,
  type FoodStep,
} from '@/mocks/highlandsBooking'
import { HighlandsOverlay } from './HighlandsOverlay'
import { HighlandsItemEditor } from './HighlandsItemEditor'
import ui from '@/shared/ui/BookingFlow.module.css'
import review from '@/shared/ui/BookingReview.module.css'
import styles from './HighlandsBooking.module.css'
import { livePartners } from '@/shared/lib/partnerApi'
import { LiveHighlandsSurface } from './LiveHighlandsSurface'

export type HighlandsSurfaceProps = {
  profile: {
    name: string
    phone: string
    addresses?: {
      detail: string
      area: string
      id: string
      location?: { latitude: number; longitude: number }
    }[]
    defaultAddressId?: string
  }
  signedIn: boolean
  onLogin: () => void
  onSave: (order: DemoOrder) => void
  onTickets?: () => void
  onReadReview?: (text: string) => void
  onStepChange?: (step: string) => void
  headerAction?: ReactNode
  embedded?: boolean
  aiController?: UiController
  onBack?: () => void
}
const stages = ['receive', 'menu', 'review'] as const
const titles: Record<FoodStep, string> = {
  receive: 'Highlands Coffee',
  menu: 'Chọn món Highlands',
  customize: 'Tùy chỉnh món',
  cart: 'Giỏ Highlands',
  review: 'Kiểm tra đơn Highlands',
  payment: 'Thanh toán',
  saved: 'Đã lưu lựa chọn',
}
export function HighlandsTaskSurface(props: HighlandsSurfaceProps) {
  return livePartners ? <LiveHighlandsSurface {...props} /> : <FixtureHighlandsSurface {...props} />
}
function FixtureHighlandsSurface({
  profile,
  signedIn,
  onLogin,
  onSave,
  onTickets,
  onReadReview,
  onStepChange,
  headerAction,
  embedded = false,
  aiController,
  onBack,
}: HighlandsSurfaceProps) {
  const defaultAddress =
    profile.addresses?.find((a) => a.id === profile.defaultAddressId) ?? profile.addresses?.[0]
  const [draft, setDraft] = useStoredState<FoodDraft>(
    'mimi.demo.highlandsFlow.v2',
    {
      ...legacyHighlandsDraft(),
      address: defaultAddress ? `${defaultAddress.detail}, ${defaultAddress.area}` : '',
    },
    restoreHighlandsDraft,
  )
  useEffect(() => {
    onStepChange?.(draft.step)
  }, [draft.step, onStepChange])
  const [contact, setContact] = useStoredState('mimi.demo.highlandsContact.v2', {
    name: profile.name,
    phone: profile.phone,
  })
  const [editing, setEditing] = useState<FoodLine | null>(null)
  const [editingId, setEditingId] = useState<string | undefined>()
  const [cartOpen, setCartOpen] = useState(false)
  const cartHeading = useRef<HTMLHeadingElement>(null)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const submitted = useRef(false)
  const previous = useRef(draft.step)
  useEffect(() => {
    if (previous.current !== draft.step) {
      heading.current?.focus({ preventScroll: true })
      let node = heading.current?.parentElement
      while (node) {
        if (['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) {
          node.scrollTop = 0
          break
        }
        node = node.parentElement
      }
    }
    previous.current = draft.step
  }, [draft.step])
  const store = highlandsStores.find((s) => s.id === draft.storeId)
  const totals = foodTotals(draft)
  const index =
    draft.step === 'receive' ? 0 : ['menu', 'customize', 'cart'].includes(draft.step) ? 1 : 2
  function patch(value: Partial<FoodDraft>) {
    setError('')
    setDraft({ ...draft, ...value })
  }
  function go(step: FoodStep) {
    setEditing(null)
    setCartOpen(false)
    patch({ step: step === 'cart' || step === 'customize' ? 'menu' : step })
  }
  function showCart() {
    if (window.matchMedia('(max-width: 760px)').matches) setCartOpen(true)
    else {
      cartHeading.current?.scrollIntoView({ block: 'nearest' })
      cartHeading.current?.focus({ preventScroll: true })
    }
  }
  function back() {
    if (draft.step === 'receive' || draft.step === 'saved') onBack?.()
    else go(draft.step === 'menu' ? 'receive' : draft.step === 'review' ? 'menu' : 'review')
  }
  function openItem(productId: string, line?: FoodLine) {
    setEditingId(line?.id)
    setEditing(
      line ?? {
        id: crypto.randomUUID(),
        productId,
        size: 'M',
        ice: 'Bình thường',
        sugar: 'Bình thường',
        note: '',
        quantity: 1,
      },
    )
  }
  function applyLine(line: FoodLine) {
    if (!validLine(line) || !store || store.unavailable.includes(line.productId))
      return 'Món hoặc tùy chọn không còn phù hợp. Bạn kiểm tra lại nhé.'
    const lines = mergeLine(draft.lines, line, editingId)
    if (!lines) return 'Tối đa 10 ly cho cùng một cấu hình món.'
    patch({ lines })
    setEditing(null)
  }
  function changeQuantity(line: FoodLine, delta: number) {
    if (line.quantity + delta > 10) return
    patch({
      lines:
        line.quantity + delta < 1
          ? draft.lines.filter((l) => l.id !== line.id)
          : draft.lines.map((l) => (l.id === line.id ? { ...l, quantity: l.quantity + delta } : l)),
    })
  }
  function stateFor(draft: FoodDraft) {
    return {
      step: ['customize', 'cart'].includes(draft.step) ? 'menu' : draft.step,
      fulfillment: draft.method,
      storeId: draft.storeId,
      receiptReady: validReceive(draft),
      availableStores: highlandsStores.map(({ id, name, delivery, unavailable }) => ({
        id,
        name,
        delivery,
        unavailable,
      })),
      menuOptions: highlandsMenu.map(({ id, title, sizes, ice, sugar }) => ({
        id,
        title,
        sizes,
        ice,
        sugar,
      })),
      lines: draft.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        size: l.size,
        ice: l.ice,
        sugar: l.sugar,
        quantity: l.quantity,
      })),
      cart: Object.fromEntries(
        highlandsMenu.map((p) => [
          p.id,
          draft.lines.filter((l) => l.productId === p.id).reduce((n, l) => n + l.quantity, 0),
        ]),
      ),
    }
  }
  const state = stateFor(draft)
  useAiSurface(aiController, 'highlands', state, (incoming) => {
    if (editing || cartOpen) return { ok: false, error: 'ITEM_EDIT_IN_PROGRESS' }
    if (draft.step === 'payment' || draft.step === 'saved')
      return { ok: false, error: 'TASK_NOT_EDITABLE' }
    let next = { ...draft, method: incoming.fulfillment ?? draft.method }
    if (incoming.storeId) {
      if (!highlandsStores.some((s) => s.id === incoming.storeId))
        return { ok: false, error: 'UNKNOWN_STORE' }
      next.storeId = incoming.storeId
    }
    if (incoming.productId) {
      const product = highlandsMenu.find((p) => p.id === incoming.productId)
      if (
        !product ||
        !Number.isInteger(incoming.quantity) ||
        incoming.quantity! < 0 ||
        incoming.quantity! > 10
      )
        return { ok: false, error: 'UNKNOWN_PRODUCT_OR_QUANTITY' }
      if (!validReceive(next)) return { ok: false, error: 'RECEIPT_REQUIRED' }
      if (
        (incoming.size && !product.sizes.some((s) => s.id === incoming.size)) ||
        (incoming.ice && !product.ice.includes(incoming.ice)) ||
        (incoming.sugar && !product.sugar.includes(incoming.sugar))
      )
        return { ok: false, error: 'INVALID_ITEM_OPTIONS' }
      if (highlandsStores.find((s) => s.id === next.storeId)?.unavailable.includes(product.id))
        return { ok: false, error: 'PRODUCT_UNAVAILABLE' }
      const lines = next.lines.filter((l) => l.productId === product.id)
      if (lines.length > 1) return { ok: false, error: 'AMBIGUOUS_ITEM_VARIANT' }
      next = { ...next, lines: next.lines.filter((l) => l.productId !== product.id) }
      if (incoming.quantity)
        next.lines = [
          ...next.lines,
          {
            ...(lines[0] ?? {
              id: crypto.randomUUID(),
              productId: product.id,
              size: 'M',
              ice: 'Bình thường',
              sugar: 'Bình thường',
              note: '',
            }),
            quantity: incoming.quantity,
            ...(incoming.size ? { size: incoming.size } : {}),
            ...(incoming.ice ? { ice: incoming.ice } : {}),
            ...(incoming.sugar ? { sugar: incoming.sugar } : {}),
          },
        ]
    }
    if (incoming.productId && next.step === 'receive' && validReceive(next)) next.step = 'menu'
    if (incoming.step === 'review') {
      if (!validCart(next)) return { ok: false, error: 'INVALID_CART_OR_RECEIPT' }
      next.step = 'review'
    } else if (incoming.step === 'menu') next.step = validReceive(next) ? 'menu' : 'receive'
    if (!validReceive(next)) next.step = 'receive'
    setEditing(null)
    setDraft(next)
    return { ok: true, state: stateFor(next) }
  })
  function save() {
    if (submitted.current) return
    if (!signedIn || !validCart(draft)) {
      setError('Bạn kiểm tra lại món và cách nhận nhé.')
      return
    }
    submitted.current = true
    onSave({
      id: `MIMI-HL-${crypto.randomUUID().slice(0, 8)}`,
      kind: 'food',
      title: 'Đơn Highlands của bạn',
      detail: draft.lines
        .map(
          (l) =>
            `${l.quantity} × ${highlandsMenu.find((p) => p.id === l.productId)!.title} (${lineDescription(l)})`,
        )
        .join('; '),
      amount: totals.total,
      status: 'saved',
      fulfillment: draft.method,
      location:
        draft.method === 'delivery'
          ? `${draft.address}${draft.instructions ? ` · ${draft.instructions}` : ''}`
          : `${store!.name} · Điểm nhận`,
      contact: `${contact.name} · ${contact.phone}`,
      createdAt: new Date().toISOString(),
    })
    try {
      localStorage.removeItem('mimi.demo.cart')
      localStorage.removeItem('mimi.demo.foodNote')
      localStorage.removeItem('mimi.demo.foodReview')
    } catch {
      /* Saved order remains usable in memory. */
    }
    patch({ step: 'saved' })
  }
  const receiptText = `${store?.name ?? 'Chưa chọn cửa hàng'} · ${draft.method === 'pickup' ? 'Nhận tại quán' : 'Giao hàng'}`
  const summary = (
    <>
      <div className={review.sectionHeader}>
        <h2>Món đã chọn</h2>
        <button className={review.edit} type="button" onClick={() => go('menu')}>
          Sửa món <Icon name="chevronRight" size={13} />
        </button>
      </div>
      <div className={review.identity}>
        <ProductArt kind="highlands" className={styles.logo} />
        <div>
          <strong>{receiptText}</strong>
          <small>{draft.method === 'delivery' ? draft.address : store?.area}</small>
        </div>
      </div>
      {draft.lines.map((l) => (
        <div className={review.item} key={l.id}>
          <span>
            <b>
              {l.quantity} × {highlandsMenu.find((p) => p.id === l.productId)?.title}
            </b>
            <small className={styles.lineDetails}>{lineDescription(l)}</small>
          </span>
          <strong>{money(linePrice(l) * l.quantity)}</strong>
        </div>
      ))}
      <dl className={review.amounts}>
        <div>
          <dt>Tiền món</dt>
          <dd>{money(totals.subtotal)}</dd>
        </div>
        {draft.method === 'delivery' && (
          <div>
            <dt>Phí giao hàng</dt>
            <dd>{money(totals.fee)}</dd>
          </div>
        )}
        <div className={review.total}>
          <dt>Tổng tiền</dt>
          <dd>{money(totals.total)}</dd>
        </div>
      </dl>
    </>
  )
  const cartContent = (
    <div className={`${ui.panel} ${styles.cartPanel}`}>
      <h2 ref={cartOpen ? undefined : cartHeading} tabIndex={-1}>
        Giỏ Highlands
      </h2>
      {draft.lines.length ? (
        <div className={styles.cartLines}>
          {draft.lines.map((l) => (
            <article key={l.id} className={styles.cartLine}>
              <ProductArt kind={highlandsMenu.find((p) => p.id === l.productId)!.art} />
              <div>
                <h3>{highlandsMenu.find((p) => p.id === l.productId)!.title}</h3>
                <p>{lineDescription(l)}</p>
                {(!store || store.unavailable.includes(l.productId)) && (
                  <p className={ui.error}>Món không còn phục vụ ở cửa hàng này.</p>
                )}
                <div className={styles.lineActions}>
                  <button
                    className="text-button"
                    onClick={() => openItem(l.productId, l)}
                    disabled={!store || store.unavailable.includes(l.productId)}
                  >
                    Sửa món
                  </button>
                  <button
                    className="text-button"
                    onClick={() => patch({ lines: draft.lines.filter((item) => item.id !== l.id) })}
                  >
                    Xóa món
                  </button>
                </div>
              </div>
              <div className={styles.quantity}>
                <strong>{money(linePrice(l) * l.quantity)}</strong>
                <div className={styles.stepper}>
                  <button
                    aria-label={`Bớt ${highlandsMenu.find((p) => p.id === l.productId)!.title}, ${lineDescription(l)}`}
                    onClick={() => changeQuantity(l, -1)}
                  >
                    <Icon name="minus" size={14} />
                  </button>
                  <output>{l.quantity}</output>
                  <button
                    disabled={l.quantity >= 10}
                    aria-label={`Thêm ${highlandsMenu.find((p) => p.id === l.productId)!.title}, ${lineDescription(l)}`}
                    onClick={() => changeQuantity(l, 1)}
                  >
                    <Icon name="plus" size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={ui.empty}>
          <ProductArt kind="highlands" />
          <h3>Giỏ chưa có món</h3>
          <button className="soft-button" onClick={() => setCartOpen(false)}>
            Chọn món
          </button>
        </div>
      )}
      {draft.lines.length > 0 && (
        <div className={styles.footer}>
          <div>
            <span>{totals.count} món · Tạm tính</span>
            <strong>{money(totals.subtotal)}</strong>
          </div>
          <div className={styles.actions}>
            {cartOpen && (
              <button className="soft-button" onClick={() => setCartOpen(false)}>
                Thêm món
              </button>
            )}
            <button
              className="primary-button"
              disabled={!validCart(draft)}
              onClick={() => go('review')}
            >
              Kiểm tra đơn
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
  return (
    <section className={ui.flow} aria-label="Đặt Highlands" data-food-step={draft.step}>
      <ServiceHeader
        title={titles[draft.step]}
        level={embedded ? 2 : 1}
        action={headerAction}
        headingRef={heading}
        onBack={back}
        backLabel={
          draft.step === 'receive' || draft.step === 'saved'
            ? embedded
              ? 'Về danh sách dịch vụ'
              : 'Về trang chủ'
            : 'Quay lại bước trước'
        }
      />
      {!['payment', 'saved'].includes(draft.step) && (
        <BookingSteps
          labels={['Nhận món', 'Chọn món', 'Kiểm tra']}
          current={index}
          onSelect={(i) => go(stages[i]!)}
        />
      )}
      {!['receive', 'review', 'payment', 'saved'].includes(draft.step) && (
        <nav className={ui.context} aria-label="Cách nhận Highlands">
          <button onClick={() => go('receive')}>
            <Icon name={draft.method === 'pickup' ? 'bag' : 'pin'} size={15} />
            {receiptText}
          </button>
        </nav>
      )}
      {draft.step === 'receive' && (
        <Form
          className={ui.panel}
          onSubmit={(e) => {
            e.preventDefault()
            if (!validReceive(draft)) {
              setError('Chọn điểm nhận phù hợp và kiểm tra địa chỉ nhé.')
              return
            }
            go('menu')
          }}
        >
          <div className={styles.receiveHeading}>
            <ProductArt kind="highlands" />
            <h2>Bạn muốn nhận món thế nào?</h2>
          </div>
          <div className={styles.methods}>
            {(['pickup', 'delivery'] as const).map((method) => (
              <button
                type="button"
                key={method}
                aria-pressed={draft.method === method}
                onClick={() => patch({ method })}
              >
                <Icon name={method === 'pickup' ? 'bag' : 'pin'} size={20} />
                <strong>{method === 'pickup' ? 'Nhận tại quán' : 'Giao hàng'}</strong>
              </button>
            ))}
          </div>
          {draft.method === 'delivery' && (
            <div className={`${ui.fields} ${styles.deliveryFields}`}>
              <label>
                Khu vực
                <select
                  name="area"
                  aria-label="Khu vực"
                  value={draft.area}
                  onChange={(e) => patch({ area: e.target.value })}
                >
                  <option value="hcm">TP. Hồ Chí Minh</option>
                  <option value="other">Khu vực khác</option>
                </select>
              </label>
              <label>
                Địa chỉ nhận món
                <input
                  name="address"
                  aria-label="Địa chỉ nhận món"
                  required
                  minLength={8}
                  maxLength={250}
                  value={draft.address}
                  onChange={(e) => patch({ address: e.target.value })}
                />
                <FieldError name="address" />
              </label>
              {profile.addresses && profile.addresses.length > 0 && (
                <label>
                  Địa chỉ đã lưu
                  <select
                    name="savedAddress"
                    aria-label="Chọn địa chỉ đã lưu"
                    value=""
                    onChange={(e) => {
                      const a = profile.addresses?.find((a) => a.id === e.target.value)
                      if (a) patch({ address: `${a.detail}, ${a.area}` })
                    }}
                  >
                    <option value="">Chọn địa chỉ</option>
                    {profile.addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.detail}, {a.area}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          {draft.method === 'delivery' && draft.area !== 'hcm' ? (
            <div className={ui.empty}>
              <Icon name="pin" size={26} />
              <h3>Chưa hỗ trợ giao hàng ở khu vực này</h3>
              <button
                type="button"
                className="soft-button"
                onClick={() => patch({ method: 'pickup' })}
              >
                Chuyển sang nhận tại quán
              </button>
            </div>
          ) : (
            <>
              <div className={styles.storeHeading}>
                <h3>Chọn cửa hàng</h3>
              </div>
              <div className={styles.stores}>
                {highlandsStores.map((s) => (
                  <button
                    type="button"
                    className={ui.choice}
                    key={s.id}
                    aria-pressed={draft.storeId === s.id}
                    disabled={draft.method === 'delivery' && !s.delivery}
                    onClick={() => patch({ storeId: s.id })}
                  >
                    <span className={styles.storeName}>
                      <Icon name="pin" size={17} />
                      <strong>{s.name}</strong>
                    </span>
                    <small>{s.area}</small>
                    {!s.delivery && draft.method === 'delivery' && (
                      <small>Không hỗ trợ giao hàng</small>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
          {error && (
            <p className={ui.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <span />{' '}
            <button type="submit" className="primary-button" disabled={!validReceive(draft)}>
              Chọn món
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </Form>
      )}
      {draft.step === 'menu' && (
        <>
          <div className={`${styles.menu} ${draft.lines.length ? styles.menuWithCart : ''}`}>
            {highlandsMenu.map((p) => (
              <article className={styles.product} key={p.id}>
                <div className={styles.productArt}>
                  <ProductArt kind={p.art} />
                </div>
                <div className={styles.productInfo}>
                  <h2>{p.title}</h2>
                  <span className={ui.note}>Size M · Đá</span>
                  <div className={styles.productBottom}>
                    <strong>{money(p.sizes.find((s) => s.id === 'M')!.price)}</strong>
                    <button
                      className="soft-button"
                      disabled={!store || store.unavailable.includes(p.id)}
                      onClick={() => openItem(p.id)}
                      aria-label={`Chọn ${p.title}`}
                    >
                      {store?.unavailable.includes(p.id) ? 'Tạm hết' : 'Chọn món'}
                      <Icon name="plus" size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div
            className={`${styles.footer} ${styles.basketFooter} ${draft.lines.length ? styles.mobileBasket : ''}`}
          >
            <div>
              <span>
                {totals.count ? `${totals.count} món trong giỏ` : 'Chưa có món trong giỏ'}
              </span>
              <strong>{money(totals.subtotal)}</strong>
            </div>
            <button className="primary-button" disabled={!draft.lines.length} onClick={showCart}>
              Xem giỏ hàng
              <Icon name="bag" size={17} />
            </button>
          </div>
          {draft.lines.length > 0 && <div className={styles.desktopCart}>{cartContent}</div>}
        </>
      )}
      {draft.step === 'review' && (
        <div className={review.layout}>
          <section className={review.card}>
            {summary}
            {onReadReview && (
              <button
                type="button"
                className={`soft-button ${review.readback}`}
                onClick={() =>
                  onReadReview(
                    `Đơn Highlands. ${receiptText}. ${draft.method === 'delivery' ? `Giao đến ${draft.address}.` : ''} ${draft.lines.map((line) => `${line.quantity} ${highlandsMenu.find((product) => product.id === line.productId)?.title ?? ''}, ${lineDescription(line)}, ${money(linePrice(line) * line.quantity)}`).join('. ')}. Tiền món ${money(totals.subtotal)}. ${draft.method === 'delivery' ? `Phí giao hàng ${money(totals.fee)}.` : ''} Tổng tiền ${money(totals.total)}. ${contact.name ? `Người nhận ${contact.name}.` : ''} ${contact.phone ? `Số điện thoại ${contact.phone}.` : ''} Bạn có thể sửa lựa chọn trước khi tiếp tục.`,
                  )
                }
              >
                <Icon name="volume" size={18} />
                Đọc lại thông tin
              </button>
            )}
          </section>
          {signedIn ? (
            <Form
              className={`${review.card} ${review.contact}`}
              onSubmit={(e) => {
                e.preventDefault()
                if (!validCart(draft)) {
                  setError('Món hoặc cách nhận đã thay đổi. Bạn kiểm tra lại nhé.')
                  return
                }
                submitted.current = false
                go('payment')
              }}
            >
              <h2>Thông tin nhận món</h2>
              <div className={review.fields}>
                <label>
                  Tên người nhận
                  <input
                    name="recipient"
                    aria-label="Tên người nhận"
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
                    aria-label="Số điện thoại nhận món"
                    type="tel"
                    required
                    pattern="0[0-9]{9}"
                    data-pattern-message="Nhập số điện thoại 10 chữ số, bắt đầu bằng 0."
                    value={contact.phone}
                    onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  />
                  <FieldError name="phone" />
                </label>
                {draft.method === 'delivery' && (
                  <label>
                    Ghi chú giao hàng
                    <input
                      name="instructions"
                      maxLength={200}
                      value={draft.instructions}
                      onChange={(e) => patch({ instructions: e.target.value })}
                    />
                  </label>
                )}
              </div>
              {error && (
                <p className={ui.error} role="alert">
                  {error}
                </p>
              )}
              <button className={`primary-button ${review.submit}`}>
                Tiếp tục thanh toán
                <Icon name="arrowRight" size={17} />
              </button>
            </Form>
          ) : (
            <section className={`${review.card} ${review.auth}`}>
              <h2>Thông tin nhận món</h2>
              <p>Đăng nhập để tiếp tục với thông tin tài khoản.</p>
              <button className={`primary-button ${review.submit}`} onClick={onLogin}>
                Đăng nhập để tiếp tục
                <Icon name="arrowRight" size={17} />
              </button>
            </section>
          )}
          <p className={review.disclaimer}>Chưa gửi đơn đến Highlands</p>
        </div>
      )}
      {draft.step === 'payment' && (
        <div className={`${ui.panel} ${ui.stack}`}>
          <h2>Lưu lựa chọn</h2>
          <div className={ui.spread}>
            <span>Ví tiện ích</span>
            <strong className={ui.price}>{money(totals.total)}</strong>
          </div>
          <p className={ui.note}>Lưu đơn vào Ví tiện ích. Bạn chưa bị tính phí.</p>
          {error && (
            <p className={ui.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button className="soft-button" onClick={() => go('review')}>
              Kiểm tra lại đơn
            </button>
            <button className="primary-button" onClick={save}>
              Lưu đơn
              <Icon name="check" size={17} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'saved' && (
        <BookingOutcome
          state="saved"
          title="Đơn Highlands của bạn"
          subtitle={receiptText}
          details={`${totals.count} món · ${draft.lines.map((l) => `${l.quantity} ${highlandsMenu.find((p) => p.id === l.productId)?.title} (${lineDescription(l)})`).join(', ')}`}
          amount={totals.total}
          description="Đã lưu lựa chọn. Đơn chưa gửi đến Highlands."
          primaryLabel="Xem trong Ví tiện ích"
          onPrimary={onTickets}
          secondaryLabel="Đặt món khác"
          onSecondary={() => {
            setDraft(emptyHighlandsDraft())
            setContact({ name: profile.name, phone: profile.phone })
          }}
        />
      )}
      {cartOpen && !editing && (
        <HighlandsOverlay title="Giỏ Highlands" onClose={() => setCartOpen(false)}>
          {cartContent}
        </HighlandsOverlay>
      )}
      {editing && (
        <HighlandsOverlay title="Tùy chỉnh món" onClose={() => setEditing(null)}>
          <HighlandsItemEditor
            key={editing.id}
            initial={editing}
            editing={!!editingId}
            onCancel={() => setEditing(null)}
            onSave={applyLine}
          />
        </HighlandsOverlay>
      )}
    </section>
  )
}
