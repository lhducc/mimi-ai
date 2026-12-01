import { useContext, useId, useState } from 'react'
import type { ComponentProps } from 'react'
import { FormValidationContext, fieldMessage, isControl } from './formValidation'
import styles from './Form.module.css'

export function Form({
  onSubmit,
  onChangeCapture,
  validate,
  children,
  ...props
}: Omit<ComponentProps<'form'>, 'noValidate'> & {
  validate?: (field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => string
}) {
  const id = useId()
  const [errors, setErrors] = useState<Record<string, string>>({})
  function updateField(
    field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    message: string,
  ) {
    const errorId = `${id}-${field.name}-error`
    const descriptions = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((value) => value && value !== errorId)
    if (message) {
      field.setAttribute('aria-invalid', 'true')
      descriptions.push(errorId)
    } else field.removeAttribute('aria-invalid')
    if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' '))
    else field.removeAttribute('aria-describedby')
  }
  function submit(event: Parameters<NonNullable<ComponentProps<'form'>['onSubmit']>>[0]) {
    const next: Record<string, string> = {}
    let first: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | undefined
    for (const field of Array.from(event.currentTarget.elements)) {
      if (!isControl(field) || !field.name) continue
      const message = fieldMessage(field) || validate?.(field) || ''
      updateField(field, message)
      if (message) {
        next[field.name] = message
        first ??= field
      }
    }
    setErrors(next)
    if (first) {
      event.preventDefault()
      requestAnimationFrame(() => first?.focus())
    } else onSubmit?.(event)
  }
  return (
    <FormValidationContext value={{ id, errors }}>
      <form
        {...props}
        noValidate
        onSubmit={submit}
        onChangeCapture={(event) => {
          onChangeCapture?.(event)
          for (const field of Array.from(event.currentTarget.elements)) {
            if (!isControl(field) || !errors[field.name]) continue
            const message = fieldMessage(field) || validate?.(field) || ''
            updateField(field, message)
            setErrors((previous) => {
              const next = { ...previous }
              if (message) next[field.name] = message
              else delete next[field.name]
              return next
            })
          }
        }}
      >
        {children}
      </form>
    </FormValidationContext>
  )
}

export function FieldError({ name }: { name: string }) {
  const { id, errors } = useContext(FormValidationContext)
  return errors[name] ? (
    <small id={`${id}-${name}-error`} className={styles.error} role="alert">
      {errors[name]}
    </small>
  ) : null
}
