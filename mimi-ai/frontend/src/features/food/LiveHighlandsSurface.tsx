import { useEffect, useRef, useState } from 'react'
import type { HighlandsSurfaceProps } from './HighlandsTaskSurface'
import {
  errorText,
  partnerImage,
  partnerRequest,
  partnerSession,
  type PartnerOrder,
} from '@/shared/lib/partnerApi'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import { Form, FieldError } from '@/shared/ui/Form'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { PartnerOrderPanel } from '@/shared/ui/PartnerOrderPanel'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import { HighlandsOverlay } from './HighlandsOverlay'
import { HighlandsLiveEditor } from './HighlandsLiveEditor'
import {
  defaultLine,
  validOptions,
  cartLines,
  type HighlandsCatalog,
  type HighlandsProduct,
  type CartReply,
  type LiveFoodLine,
} from './highlandsPartnerApi'
import ui from '@/shared/ui/BookingFlow.module.css'
import review from '@/shared/ui/BookingReview.module.css'
import styles from './HighlandsBooking.module.css'
import {
  highlandsContext,
  numberedFoodLines,
  foodUnitTarget,
  replaceFoodUnit,
} from './highlandsContext'
import contextStyles from '@/shared/ui/PartnerContext.module.css'

type Receipt = {
  storeId: string
  method: 'pickup' | 'delivery'
  address: string
  latitude: number | null
  longitude: number | null
}
type Step = 'receive' | 'menu' | 'review' | 'payment' | 'saved'
const steps: Step[] = ['receive', 'menu', 'review']
const titles: Record<Step, string> = {
  receive: 'Highlands Coffee',
  menu: 'Chọn món Highlands',
  review: 'Kiểm tra đơn Highlands',
  payment: 'Xác nhận đơn Highlands',
  saved: 'Đơn Highlands của bạn',
}

export function LiveHighlandsSurface(props: HighlandsSurfaceProps) {
  const {
    profile,
    onSave,
    onTickets,
    onBack,
    onStepChange,
    onReadReview,
    embedded,
    aiController,
    headerAction,
  } = props
  const [catalog, setCatalog] = useState<HighlandsCatalog | null>(null)
  const [receipt, setReceipt] = useState<Receipt>({
    storeId: '',
    method: 'pickup',
    address: '',
    latitude: null,
    longitude: null,
  })
  const [lines, setLines] = useState<LiveFoodLine[]>([])
  const [cartReply, setCartReply] = useState<CartReply>({ cart: null, revision: 0 })
  const [step, setStep] = useState<Step>('receive')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<{
    product: HighlandsProduct
    line: LiveFoodLine
    index: number
  } | null>(null)
  const [contact, setContact] = useState({ name: profile.name, phone: profile.phone })
  const [order, setOrder] = useState<{ requestId: string; value: PartnerOrder } | null>(null)
  const attempt = useRef<{ id: string; revision: number } | null>(null)
  const [details, setDetails] = useState<Record<string, HighlandsProduct>>({})
  const [focusProduct, setFocusProduct] = useState<string | null>(null)
  const [focusLine, setFocusLine] = useState<number | null>(null)
  const operation = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const pending = useRef(false)
  useEffect(() => {
    onStepChange?.(step)
    heading.current?.focus({ preventScroll: true })
  }, [step, onStepChange])
  useEffect(() => {
    const abort = new AbortController()
    void Promise.all([
      partnerRequest<HighlandsCatalog>('/highlands/catalog', 'GET', undefined, abort.signal),
      partnerSession(),
    ])
      .then(async ([data]) => {
        const current = await partnerRequest<CartReply>(
          '/highlands/cart',
          'GET',
          undefined,
          abort.signal,
        )
        if (abort.signal.aborted) return
        setCatalog(data)
        const cart = current.cart
        if (cart && data.stores.some((s) => s.id === cart.store.id)) {
          setCartReply(current)
          setLines(cartLines(current))
          setReceipt({
            storeId: cart.store.id,
            method: cart.fulfillment_type === 'DELIVERY' ? 'delivery' : 'pickup',
            address: cart.delivery_address?.address_line ?? '',
            latitude: cart.delivery_address?.latitude ?? null,
            longitude: cart.delivery_address?.longitude ?? null,
          })
          setStep('menu')
        } else setCartReply({ cart: null, revision: current.revision })
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(errorText(e))
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy(false)
      })
    return () => {
      abort.abort()
      operation.current += 1
    }
  }, [])
  function stateFor(
    nextReceipt = receipt,
    nextLines = lines,
    nextStep = step,
    nextCart = cartReply.cart,
  ) {
    return {
      source: 'partner-sandbox',
      catalogReady: !!catalog && !busy,
      step: nextStep,
      storeId: nextReceipt.storeId,
      fulfillment: nextReceipt.method,
      receiptReady:
        !!nextReceipt.storeId &&
        (nextReceipt.method === 'pickup' ||
          (nextReceipt.latitude !== null &&
            nextReceipt.longitude !== null &&
            nextReceipt.address.trim().length >= 8)),
      availableStores:
        catalog?.stores.map((s) => ({
          id: s.id,
          name: s.name,
          delivery: s.supports_delivery,
          pickup: s.supports_pickup,
          open: s.is_open_now,
        })) ?? [],
      menuOptions:
        catalog?.products.map((p) => ({
          id: p.id,
          title: p.name,
          sizes: p.sizes,
          optionGroups: details[p.id]?.option_groups ?? [],
          available: p.available,
        })) ?? [],
      lines: numberedFoodLines(nextLines),
      pricing: nextCart?.pricing,
      readyToCheckout: nextCart?.ready_to_checkout ?? false,
      issues: nextCart?.issues.map((issue) => ({ code: issue.code })) ?? [],
      partnerContext: highlandsContext(
        focusProduct ? details[focusProduct] : undefined,
        nextLines,
        focusLine,
      ),
    }
  }
  function receiptValid(value: Receipt) {
    const store = catalog?.stores.find((s) => s.id === value.storeId)
    return (
      !!store &&
      (value.method === 'pickup'
        ? store.supports_pickup
        : store.supports_delivery &&
          value.address.trim().length >= 8 &&
          value.latitude !== null &&
          value.longitude !== null)
    )
  }
  async function productDetail(id: string) {
    const cached = details[id]
    if (cached) return cached
    const p = await partnerRequest<HighlandsProduct>(
      `/highlands/products/${encodeURIComponent(id)}`,
    )
    setDetails((previous) => ({ ...previous, [id]: p }))
    return p
  }
  async function sync(nextReceipt: Receipt, nextLines: LiveFoodLine[]) {
    if (!receiptValid(nextReceipt))
      throw new Error('Bạn chọn cửa hàng và kiểm tra cách nhận món nhé.')
    return partnerRequest<CartReply>('/highlands/cart', 'PUT', {
      revision: cartReply.revision,
      storeId: nextReceipt.storeId,
      method: nextReceipt.method,
      lines: nextLines,
      ...(nextReceipt.method === 'delivery'
        ? {
            address: {
              address_line: nextReceipt.address,
              latitude: nextReceipt.latitude,
              longitude: nextReceipt.longitude,
            },
          }
        : {}),
    })
  }
  async function act(task: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (e) {
      setError(errorText(e))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  function editReceipt(next: Partial<Receipt>) {
    operation.current += 1
    setReceipt({ ...receipt, ...next })
    setCartReply({ cart: null, revision: cartReply.revision })
    setError('')
  }
  async function updateLines(next: LiveFoodLine[]) {
    const result = await sync(receipt, next)
    setLines(cartLines(result))
    setCartReply(result)
    setFocusLine(null)
  }
  useAiSurface(aiController, 'highlands', stateFor(), async (incoming, isCurrent) => {
    if (pending.current || busy || !catalog) return { ok: false, error: 'CATALOG_NOT_READY' }
    if (editing || step === 'payment' || step === 'saved')
      return { ok: false, error: 'TASK_NOT_EDITABLE' }
    if (incoming.partnerView) {
      if (incoming.partnerView === 'clear') {
        setFocusProduct(null)
        setFocusLine(null)
        return {
          ok: true,
          state: { ...stateFor(), partnerContext: highlandsContext(undefined, lines, null) },
        }
      }
      const index = incoming.lineIndex ? incoming.lineIndex - 1 : null
      if (index !== null && !lines[index]) return { ok: false, error: 'LINE_REFERENCE_EXPIRED' }
      const id = incoming.focusProductId ?? (index !== null ? lines[index]?.productId : undefined)
      if (incoming.partnerView === 'sizes' && !id) return { ok: false, error: 'PRODUCT_REQUIRED' }
      if (id && !catalog.products.some((p) => p.id === id))
        return { ok: false, error: 'UNKNOWN_PRODUCT' }
      const p = id ? await productDetail(id) : undefined
      if (!(isCurrent?.() ?? true)) return { ok: false, error: 'STALE_ACTION' }
      setFocusProduct(id ?? null)
      setFocusLine(index !== null ? index + 1 : null)
      if (id && step === 'menu') {
        setCategory('')
        setPage(Math.max(0, Math.floor(catalog.products.findIndex((p) => p.id === id) / 8)))
      }
      return {
        ok: true,
        state: {
          ...stateFor(),
          partnerContext: highlandsContext(p, lines, index !== null ? index + 1 : null),
        },
      }
    }
    pending.current = true
    setBusy(true)
    const serial = ++operation.current
    const current = () => serial === operation.current && (isCurrent?.() ?? true)
    try {
      const nextReceipt = {
        ...receipt,
        storeId: incoming.storeId ?? receipt.storeId,
        method: incoming.fulfillment ?? receipt.method,
      }
      if (nextReceipt.storeId && !catalog.stores.some((s) => s.id === nextReceipt.storeId))
        return { ok: false, error: 'UNKNOWN_STORE' }
      let nextLines = [...lines]
      let nextStep = step
      if (incoming.productId || incoming.lineIndex || incoming.unitIndex) {
        if (!receiptValid(nextReceipt)) return { ok: false, error: 'RECEIPT_REQUIRED' }
        const linePosition = incoming.unitIndex
          ? foodUnitTarget(lines, incoming.unitIndex)
          : incoming.lineIndex
            ? incoming.lineIndex - 1
            : null
        const targeted = linePosition !== null ? lines[linePosition] : undefined
        if (linePosition !== null && !targeted)
          return { ok: false, error: 'LINE_REFERENCE_EXPIRED' }
        if (targeted && incoming.productId && incoming.productId !== targeted.productId)
          return { ok: false, error: 'LINE_PRODUCT_MISMATCH' }
        const p = await productDetail(incoming.productId ?? targeted!.productId)
        if (!current()) return { ok: false, error: 'STALE_ACTION' }
        const matching = lines.filter((l) => l.productId === p.id)
        if (linePosition === null && matching.length > 1)
          return { ok: false, error: 'AMBIGUOUS_ITEM_VARIANT' }
        const existing = targeted ?? matching[0]
        const line = {
          ...(existing ?? defaultLine(p)),
          quantity: incoming.quantity ?? (incoming.unitIndex ? 1 : existing?.quantity) ?? 1,
        }
        if (incoming.size) line.size = incoming.size
        if (incoming.options) line.options = incoming.options
        for (const kind of ['ice', 'sugar'] as const) {
          if (!incoming[kind]) continue
          const group = p.option_groups?.find((g) => g.id === kind)
          const option = group?.options.find(
            (o) => o.id === incoming[kind] || o.name === incoming[kind],
          )
          if (!group || !option) return { ok: false, error: 'INVALID_ITEM_OPTIONS' }
          line.options = [
            ...line.options.filter((id) => !group.options.some((o) => o.id === id)),
            option.id,
          ]
        }
        if (line.quantity && !validOptions(p, line))
          return { ok: false, error: 'INVALID_ITEM_OPTIONS' }
        const targetIndex = linePosition ?? lines.findIndex((l) => l.productId === p.id)
        if (incoming.unitIndex) {
          const result = replaceFoodUnit(lines, incoming.unitIndex, line)
          if (!result) return { ok: false, error: 'INVALID_UNIT_QUANTITY' }
          nextLines = result
        } else
          nextLines =
            targetIndex < 0
              ? [...lines, line]
              : lines.flatMap((l, i) => (i !== targetIndex ? [l] : line.quantity ? [line] : []))
        nextStep = 'menu'
      }
      if (incoming.step === 'receive') nextStep = 'receive'
      if (incoming.step === 'menu') nextStep = receiptValid(nextReceipt) ? 'menu' : 'receive'
      if (!current()) return { ok: false, error: 'STALE_ACTION' }
      let reply = cartReply
      if (receiptValid(nextReceipt)) reply = await sync(nextReceipt, nextLines)
      if (!current()) {
        if (reply !== cartReply) {
          const restored = await partnerRequest<CartReply>('/highlands/cart/restore', 'POST', {
            revision: reply.revision,
          })
          setCartReply(restored)
        }
        return { ok: false, error: 'STALE_ACTION' }
      }
      if (incoming.step === 'review') {
        if (!reply.cart?.ready_to_checkout) {
          if (reply !== cartReply) {
            const restored = await partnerRequest<CartReply>('/highlands/cart/restore', 'POST', {
              revision: reply.revision,
            })
            setCartReply(restored)
          }
          return { ok: false, error: 'CART_NOT_READY' }
        }
        nextStep = 'review'
      }
      const appliedLines = reply.cart ? cartLines(reply) : nextLines
      setReceipt(nextReceipt)
      setLines(appliedLines)
      setCartReply(reply)
      setStep(nextStep)
      setFocusLine(null)
      return { ok: true, state: stateFor(nextReceipt, appliedLines, nextStep, reply.cart) }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'PARTNER_UNAVAILABLE' }
    } finally {
      pending.current = false
      setBusy(false)
    }
  })
  async function confirm() {
    if (!cartReply.cart?.ready_to_checkout) return
    if (!attempt.current || attempt.current.revision !== cartReply.revision)
      attempt.current = { id: crypto.randomUUID(), revision: cartReply.revision }
    const requestId = attempt.current.id
    const value = await partnerRequest<PartnerOrder>('/highlands/orders', 'POST', {
      requestId,
      revision: cartReply.revision,
      expectedTotal: cartReply.cart.pricing.total,
      contact,
      confirmed: true,
      cartId: cartReply.cart.id,
    })
    setOrder({ requestId, value })
    setStep('saved')
    onSave({
      id: `HIGHLANDS-${value.code}`,
      kind: 'food',
      title: 'Đơn Highlands của bạn',
      detail: cartReply.cart.items
        .map((l) => `${l.quantity} × ${l.product_name} (${l.size})`)
        .join('; '),
      amount: value.total,
      status: 'saved',
      createdAt: new Date().toISOString(),
      fulfillment: receipt.method,
      location:
        receipt.method === 'delivery'
          ? receipt.address
          : catalog?.stores.find((s) => s.id === receipt.storeId)?.name,
      partner: { service: 'highlands', requestId, remoteId: value.id, code: value.code },
    })
  }
  const filtered = catalog?.products.filter((p) => !category || p.category_id === category) ?? []
  const cart = cartReply.cart
  const store = catalog?.stores.find((s) => s.id === receipt.storeId)
  const summary = cart && (
    <>
      <h2>{store?.name}</h2>
      {cart.items.map((l) => (
        <div key={l.id} className={review.item}>
          <span>
            <b>
              {l.quantity} × {l.product_name}
            </b>
            <small className={styles.lineDetails}>
              {l.size} · {l.options.map((o) => o.name).join(' · ')}
            </small>
          </span>
          <strong>{money(l.line_total)}</strong>
        </div>
      ))}
      <dl className={review.amounts}>
        <div>
          <dt>Tiền món</dt>
          <dd>{money(cart.pricing.subtotal)}</dd>
        </div>
        <div>
          <dt>Phí giao hàng</dt>
          <dd>{money(cart.pricing.delivery_fee)}</dd>
        </div>
        <div className={review.total}>
          <dt>Tổng tiền</dt>
          <dd>{money(cart.pricing.total)}</dd>
        </div>
      </dl>
      {cart.issues.map((issue, i) => (
        <p className={ui.error} role="status" key={`${issue.code}-${i}`}>
          {issue.message}
        </p>
      ))}
    </>
  )
  return (
    <section className={ui.flow} aria-label="Đặt Highlands" data-food-step={step} aria-busy={busy}>
      <ServiceHeader
        title={titles[step]}
        level={embedded ? 2 : 1}
        headingRef={heading}
        action={headerAction}
        onBack={() => {
          if (busy) return
          operation.current += 1
          if (step === 'receive' || step === 'saved') onBack?.()
          else setStep(step === 'menu' ? 'receive' : step === 'payment' ? 'review' : 'menu')
        }}
      />
      {!['payment', 'saved'].includes(step) && (
        <BookingSteps
          labels={['Nhận món', 'Chọn món', 'Kiểm tra']}
          current={steps.indexOf(step)}
          onSelect={(i) => {
            if (!busy) setStep(steps[i]!)
          }}
        />
      )}
      {busy && <p role="status">Đang xử lý…</p>}
      {(focusProduct || focusLine) && !['payment', 'saved'].includes(step) && (
        <aside className={contextStyles.panel} aria-label="Góc nhìn món của MiMi">
          <div className={contextStyles.header}>
            <h2>
              {focusLine
                ? `Dòng ${focusLine} trong giỏ`
                : (details[focusProduct ?? '']?.name ?? 'Món đang xem')}
            </h2>
            <button
              className="text-button"
              onClick={() => {
                setFocusProduct(null)
                setFocusLine(null)
              }}
            >
              Đóng so sánh
            </button>
          </div>
          {focusProduct && (
            <>
              <div className={contextStyles.options}>
                {details[focusProduct]?.sizes.map((size) => (
                  <div key={size.code}>
                    <strong>
                      {size.label} ({size.code})
                    </strong>
                    <span>{money(size.price)}</span>
                  </div>
                ))}
              </div>
              <p className={ui.note}>
                Giá món theo kích cỡ, chưa gồm tùy chọn thêm. Giỏ hàng giữ nguyên.
              </p>
            </>
          )}
        </aside>
      )}
      {error && (
        <div className={ui.panel}>
          <p role="alert" className={ui.error}>
            {error}
          </p>
          {!catalog && (
            <button className="soft-button" onClick={() => window.location.reload()}>
              Thử lại
            </button>
          )}
        </div>
      )}
      {step === 'receive' && catalog && (
        <Form
          className={ui.panel}
          onSubmit={(e) => {
            e.preventDefault()
            void act(async () => {
              const result = await sync(receipt, lines)
              setCartReply(result)
              setStep('menu')
            })
          }}
        >
          <h2>Bạn muốn nhận món thế nào?</h2>
          <fieldset disabled={busy} className={ui.fieldset}>
            <div className={styles.methods}>
              {(['pickup', 'delivery'] as const).map((method) => (
                <button
                  type="button"
                  key={method}
                  aria-pressed={receipt.method === method}
                  onClick={() => editReceipt({ method })}
                >
                  {method === 'pickup' ? 'Nhận tại quán' : 'Giao hàng'}
                </button>
              ))}
            </div>
            {receipt.method === 'delivery' && (
              <>
                <label className={ui.field}>
                  Địa chỉ đã lưu
                  <select
                    name="savedAddress"
                    defaultValue=""
                    onChange={(e) => {
                      const a = profile.addresses?.find((address) => address.id === e.target.value)
                      if (a)
                        editReceipt({
                          address: `${a.detail}, ${a.area}`,
                          latitude: a.location?.latitude ?? null,
                          longitude: a.location?.longitude ?? null,
                        })
                    }}
                  >
                    <option value="">Chọn địa chỉ</option>
                    {profile.addresses?.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.detail}, {a.area}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={ui.field}>
                  Địa chỉ nhận món
                  <input
                    name="address"
                    required
                    minLength={8}
                    maxLength={500}
                    value={receipt.address}
                    onChange={(e) =>
                      editReceipt({ address: e.target.value, latitude: null, longitude: null })
                    }
                  />
                  <FieldError name="address" />
                </label>
                <button
                  className="soft-button"
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      setError(
                        'Thiết bị chưa hỗ trợ vị trí. Bạn dùng địa chỉ đã lưu có vị trí hoặc nhận tại quán nhé.',
                      )
                      return
                    }
                    const serial = ++operation.current
                    navigator.geolocation.getCurrentPosition(
                      (position) => {
                        if (serial !== operation.current) return
                        editReceipt({
                          latitude: position.coords.latitude,
                          longitude: position.coords.longitude,
                        })
                      },
                      () => {
                        if (serial === operation.current)
                          setError('Chưa lấy được vị trí. Bạn kiểm tra quyền vị trí nhé.')
                      },
                    )
                  }}
                >
                  Dùng vị trí hiện tại cho địa chỉ này
                </button>
                {receipt.latitude !== null ? (
                  <p role="status">Đã chọn vị trí giao hàng. Bạn kiểm tra địa chỉ phía trên nhé.</p>
                ) : (
                  <p className={ui.note}>
                    Chọn địa chỉ đã lưu có vị trí hoặc dùng vị trí hiện tại để kiểm tra vùng giao.
                  </p>
                )}
              </>
            )}
            <h3>Chọn cửa hàng</h3>
            <div className={styles.stores}>
              {catalog.stores.map((s) => (
                <button
                  type="button"
                  className={ui.choice}
                  key={s.id}
                  aria-pressed={receipt.storeId === s.id}
                  disabled={
                    receipt.method === 'delivery' ? !s.supports_delivery : !s.supports_pickup
                  }
                  onClick={() => editReceipt({ storeId: s.id })}
                >
                  <strong>{s.name}</strong>
                  <small>{s.address}</small>
                  <small>{s.is_open_now ? 'Đang mở cửa' : 'Đang đóng cửa'}</small>
                </button>
              ))}
            </div>
            <div className={styles.actions}>
              <span />
              <button className="primary-button" type="submit" disabled={!receiptValid(receipt)}>
                Chọn món <Icon name="arrowRight" size={17} />
              </button>
            </div>
          </fieldset>
        </Form>
      )}
      {step === 'menu' && catalog && (
        <>
          <div className={ui.context}>
            <button onClick={() => setStep('receive')} disabled={busy}>
              {store?.name} · {receipt.method === 'pickup' ? 'Nhận tại quán' : 'Giao hàng'}
            </button>
          </div>
          <label className={ui.field}>
            Danh mục
            <select
              name="category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(0)
              }}
            >
              <option value="">Tất cả</option>
              {catalog.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.menu}>
            {filtered.slice(page * 8, (page + 1) * 8).map((p) => (
              <article
                className={`${styles.product} ${focusProduct === p.id ? contextStyles.highlight : ''}`}
                key={p.id}
              >
                <div className={styles.productArt}>
                  <img
                    src={partnerImage('highlands', p.image_url)}
                    alt=""
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
                <div className={styles.productInfo}>
                  <h2>{p.name}</h2>
                  <div className={styles.productBottom}>
                    <strong>Từ {money(p.price_from)}</strong>
                    <button
                      className="soft-button"
                      disabled={busy || !p.available}
                      aria-label={`Chọn ${p.name}`}
                      onClick={() =>
                        void act(async () => {
                          const product = await productDetail(p.id)
                          setEditing({ product, line: defaultLine(product), index: -1 })
                        })
                      }
                    >
                      {p.available ? 'Chọn món' : 'Tạm hết'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <nav className={styles.actions} aria-label="Trang thực đơn">
            <button className="soft-button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Trước
            </button>
            <span>
              Trang {page + 1} / {Math.max(1, Math.ceil(filtered.length / 8))}
            </span>
            <button
              className="soft-button"
              disabled={(page + 1) * 8 >= filtered.length}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </button>
          </nav>
          {cart && (
            <div className={ui.panel}>
              <h2>Giỏ Highlands</h2>
              {cart.items.map((item, i) => (
                <div
                  className={`${review.item} ${focusLine === i + 1 ? contextStyles.highlight : ''}`}
                  key={item.id}
                >
                  <span>
                    <b>
                      Dòng {i + 1} · {item.quantity} × {item.product_name}
                    </b>
                    <small className={styles.lineDetails}>
                      Ly {numberedFoodLines(lines)[i]?.firstUnit}
                      {item.quantity > 1 ? `–${numberedFoodLines(lines)[i]?.lastUnit}` : ''}
                    </small>
                    <small className={styles.lineDetails}>
                      {item.size} · {item.options.map((o) => o.name).join(' · ')}
                    </small>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() =>
                        void act(async () => {
                          const line = lines[i]
                          if (line)
                            setEditing({
                              product: await productDetail(line.productId),
                              line,
                              index: i,
                            })
                        })
                      }
                    >
                      Sửa món
                    </button>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() =>
                        void act(() => updateLines(lines.filter((_, index) => index !== i)))
                      }
                    >
                      Xóa món
                    </button>
                  </span>
                  <strong>{money(item.line_total)}</strong>
                </div>
              ))}
              {cart.issues.map((issue, i) => (
                <p key={i} role="status" className={ui.error}>
                  {issue.message}
                </p>
              ))}
              <div className={styles.footer}>
                <strong>{money(cart.pricing.total)}</strong>
                <button
                  className="primary-button"
                  disabled={busy || !cart.ready_to_checkout}
                  onClick={() =>
                    void act(async () => {
                      const result = await sync(receipt, lines)
                      setCartReply(result)
                      if (result.cart?.ready_to_checkout) setStep('review')
                    })
                  }
                >
                  Kiểm tra đơn
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {step === 'review' && cart && (
        <div className={review.layout}>
          <section className={review.card}>
            {summary}
            {onReadReview && (
              <button
                className="soft-button"
                onClick={() =>
                  onReadReview(
                    `Đơn Highlands tại ${store?.name}. ${cart.items.map((i) => `${i.quantity} ${i.product_name}, ${i.size}`).join('. ')}. Tổng tiền ${money(cart.pricing.total)}. Chưa gửi đơn.`,
                  )
                }
              >
                Đọc lại thông tin
              </button>
            )}
          </section>
          <Form
            className={review.card}
            onSubmit={(e) => {
              e.preventDefault()
              setStep('payment')
            }}
          >
            <h2>Thông tin nhận món</h2>
            <label className={ui.field}>
              Tên người nhận
              <input
                name="recipient"
                required
                maxLength={100}
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
              <FieldError name="recipient" />
            </label>
            <label className={ui.field}>
              Số điện thoại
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
            <button
              className={`primary-button ${review.submit}`}
              disabled={busy || !cart.ready_to_checkout}
            >
              Tiếp tục
            </button>
          </Form>
        </div>
      )}
      {step === 'payment' && cart && (
        <div className={ui.panel}>
          {summary}
          <p>Gửi đơn đến Highlands với tổng tiền {money(cart.pricing.total)}?</p>
          <div className={styles.actions}>
            <button
              className="soft-button"
              disabled={busy}
              onClick={() => {
                attempt.current = null
                setStep('review')
              }}
            >
              Kiểm tra lại
            </button>
            <button className="primary-button" disabled={busy} onClick={() => void act(confirm)}>
              Xác nhận gửi đơn
            </button>
          </div>
        </div>
      )}
      {step === 'saved' && order && (
        <div className={ui.panel}>
          <PartnerOrderPanel requestId={order.requestId} initial={order.value} />
          <div className={styles.actions}>
            <button className="soft-button" onClick={onTickets}>
              Xem trong Ví tiện ích
            </button>
            <button
              className="primary-button"
              onClick={() => {
                setLines([])
                setCartReply({ cart: null, revision: cartReply.revision })
                setOrder(null)
                attempt.current = null
                setStep('receive')
              }}
            >
              Đặt món khác
            </button>
          </div>
        </div>
      )}
      {editing && (
        <HighlandsOverlay
          title="Tùy chỉnh món"
          onClose={() => {
            if (!pending.current) setEditing(null)
          }}
        >
          <HighlandsLiveEditor
            key={`${editing.line.productId}-${editing.index}`}
            product={editing.product}
            initial={editing.line}
            onCancel={() => setEditing(null)}
            onSave={async (line) => {
              if (pending.current) return
              pending.current = true
              setBusy(true)
              try {
                await updateLines(
                  editing.index < 0
                    ? [...lines, line]
                    : lines.map((old, i) => (i === editing.index ? line : old)),
                )
                setEditing(null)
              } finally {
                pending.current = false
                setBusy(false)
              }
            }}
          />
        </HighlandsOverlay>
      )}
    </section>
  )
}
