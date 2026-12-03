import { useState } from 'react'
import { Form, FieldError } from '@/shared/ui/Form'
import { money } from '@/mocks/catalog'
import { partnerImage } from '@/shared/lib/partnerApi'
import { validOptions, type HighlandsProduct, type LiveFoodLine } from './highlandsPartnerApi'
import ui from '@/shared/ui/BookingFlow.module.css'
import styles from './HighlandsBooking.module.css'

export function HighlandsLiveEditor({
  product,
  initial,
  onSave,
  onCancel,
}: {
  product: HighlandsProduct
  initial: LiveFoodLine
  onSave: (line: LiveFoodLine) => Promise<void>
  onCancel: () => void
}) {
  const [line, setLine] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <Form
      className={`${ui.panel} ${styles.editor} ${styles.liveEditor}`}
      onSubmit={(e) => {
        e.preventDefault()
        if (!validOptions(product, line)) {
          setError('Bạn kiểm tra lại các tùy chọn nhé.')
          return
        }
        setBusy(true)
        void onSave(line).catch((err: unknown) => {
          setError(err instanceof Error ? err.message : 'Chưa lưu được món.')
          setBusy(false)
        })
      }}
    >
      <div className={styles.itemIdentity}>
        <img src={partnerImage('highlands', product.image_url)} alt="" width={80} height={80} />
        <h2>{product.name}</h2>
      </div>
      <fieldset className={styles.optionGroup} disabled={busy}>
        <legend>Kích cỡ</legend>
        <div>
          {product.sizes.map((s) => (
            <label key={s.code}>
              <input
                type="radio"
                name="size"
                value={s.code}
                checked={line.size === s.code}
                onChange={() => setLine({ ...line, size: s.code })}
              />
              {s.label} <small>{money(s.price)}</small>
            </label>
          ))}
        </div>
      </fieldset>
      {(product.option_groups ?? []).map((g) => (
        <fieldset
          key={g.id}
          className={`${styles.optionGroup} ${styles.liveOptions}`}
          disabled={busy}
        >
          <legend>
            {g.name}
            {g.required ? ' *' : ''}
          </legend>
          <div>
            {g.options.map((o) => (
              <label key={o.id}>
                <input
                  type={g.max_select === 1 ? 'radio' : 'checkbox'}
                  name={`option-${g.id}`}
                  value={o.id}
                  disabled={!o.available}
                  checked={line.options.includes(o.id)}
                  onChange={() => {
                    const others = line.options.filter(
                      (id) => g.max_select !== 1 || !g.options.some((option) => option.id === id),
                    )
                    setLine({
                      ...line,
                      options: line.options.includes(o.id)
                        ? line.options.filter((id) => id !== o.id)
                        : [...others, o.id],
                    })
                  }}
                />
                {o.name}
                {o.price ? ` +${money(o.price)}` : ''}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className={ui.field}>
        Số lượng
        <input
          type="number"
          name="quantity"
          min={1}
          max={20}
          required
          value={line.quantity}
          disabled={busy}
          onChange={(e) => setLine({ ...line, quantity: Number(e.target.value) })}
        />
        <FieldError name="quantity" />
      </label>
      <label className={ui.field}>
        Ghi chú món
        <input
          name="note"
          maxLength={200}
          value={line.note}
          disabled={busy}
          onChange={(e) => setLine({ ...line, note: e.target.value })}
        />
      </label>
      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className="soft-button" disabled={busy} onClick={onCancel}>
          Hủy
        </button>
        <button type="submit" className="primary-button" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu vào giỏ'}
        </button>
      </div>
    </Form>
  )
}
