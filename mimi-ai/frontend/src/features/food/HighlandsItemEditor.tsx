import { useState } from 'react'
import { Form, FieldError } from '@/shared/ui/Form'
import { ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { RecipeIllustration } from '@/shared/ui/RecipeIllustration'
import { money } from '@/mocks/catalog'
import { highlandsMenu, linePrice, type FoodLine } from '@/mocks/highlandsBooking'
import ui from '@/shared/ui/BookingFlow.module.css'
import styles from './HighlandsBooking.module.css'

export function HighlandsItemEditor({
  initial,
  editing,
  onCancel,
  onSave,
}: {
  initial: FoodLine
  editing: boolean
  onCancel: () => void
  onSave: (line: FoodLine) => string | void
}) {
  const [line, setLine] = useState(initial)
  const [error, setError] = useState('')
  const product = highlandsMenu.find((p) => p.id === line.productId)!
  return (
    <Form
      className={`${ui.panel} ${styles.editor}`}
      onSubmit={(e) => {
        e.preventDefault()
        setError(onSave({ ...line, note: line.note.trim() }) || '')
      }}
    >
      <div className={styles.itemIdentity}>
        <ProductArt kind={product.art} />
        <div>
          <h2>{product.title}</h2>
          <strong>{money(linePrice(line))} / ly</strong>
        </div>
      </div>
      <fieldset className={styles.optionGroup}>
        <legend>Kích cỡ</legend>
        <div>
          {product.sizes.map((size) => (
            <label key={size.id}>
              <input
                type="radio"
                name="size"
                value={size.id}
                checked={line.size === size.id}
                onChange={() => setLine({ ...line, size: size.id })}
              />
              {size.id}
              <small>{money(size.price)}</small>
            </label>
          ))}
        </div>
      </fieldset>
      {(['ice', 'sugar'] as const).map((kind) => (
        <fieldset className={`${styles.optionGroup} ${styles.recipeGroup}`} key={kind}>
          <legend>{kind === 'ice' ? 'Lượng đá' : 'Độ ngọt'}</legend>
          <div>
            {product[kind].map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name={kind}
                  checked={line[kind] === option}
                  onChange={() => setLine({ ...line, [kind]: option })}
                />
                <RecipeIllustration kind={kind} light={option !== 'Bình thường'} className={styles.recipeArt} />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className={ui.field}>
        Ghi chú món
        <input
          name="itemNote"
          value={line.note}
          maxLength={200}
          onChange={(e) => setLine({ ...line, note: e.target.value })}
        />
        <FieldError name="itemNote" />
      </label>
      <div className={ui.spread}>
        <div className={styles.stepper}>
          <button
            type="button"
            aria-label="Giảm số lượng"
            disabled={line.quantity <= 1}
            onClick={() => setLine({ ...line, quantity: line.quantity - 1 })}
          >
            <Icon name="minus" size={16} />
          </button>
          <output aria-label="Số lượng">{line.quantity}</output>
          <button
            type="button"
            aria-label="Tăng số lượng"
            disabled={line.quantity >= 10}
            onClick={() => setLine({ ...line, quantity: line.quantity + 1 })}
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
        <strong className={ui.price}>{money(linePrice(line) * line.quantity)}</strong>
      </div>
      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className="soft-button" onClick={onCancel}>
          Hủy
        </button>
        <button className="primary-button" type="submit">
          {editing ? 'Lưu thay đổi' : 'Thêm vào giỏ'}
          <Icon name="bag" size={17} />
        </button>
      </div>
    </Form>
  )
}
