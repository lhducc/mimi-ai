import { createContext } from 'react'

export const FormValidationContext = createContext({
  id: '',
  errors: {} as Record<string, string>,
})

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
export function isControl(element: EventTarget | Element | null): element is Control {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  )
}

export function fieldMessage(field: Control): string {
  if (!field.willValidate) return ''
  const label =
    field.getAttribute('aria-label') ||
    field.labels?.[0]?.textContent?.replace(/\*/g, '').trim() ||
    'thông tin này'
  const name = label.charAt(0).toLocaleLowerCase('vi') + label.slice(1)
  const validity = field.validity
  if (
    validity.valueMissing ||
    (field.required && field.type !== 'checkbox' && !field.value.trim())
  ) {
    if (field.type === 'checkbox')
      return field.dataset.requiredMessage || 'Bạn cần chọn mục này để tiếp tục.'
    return `Bạn nhập ${name} nhé.`
  }
  if (
    field.type === 'email' &&
    field.value &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())
  )
    return 'Email chưa đúng định dạng. Ví dụ: ban@gmail.com.'
  if (validity.typeMismatch) return `Bạn kiểm tra lại ${name} nhé.`
  if (validity.patternMismatch)
    return field.dataset.patternMessage || `Bạn kiểm tra lại ${name} nhé.`
  if (validity.tooShort) return `Nhập ít nhất ${field.getAttribute('minlength')} ký tự nhé.`
  if (validity.tooLong) return `Chỉ nhập tối đa ${field.getAttribute('maxlength')} ký tự nhé.`
  if (validity.rangeUnderflow) return `Chọn giá trị từ ${field.getAttribute('min')} trở lên nhé.`
  if (validity.rangeOverflow) return `Chọn giá trị không quá ${field.getAttribute('max')} nhé.`
  if (validity.badInput || validity.stepMismatch || validity.customError)
    return `Bạn kiểm tra lại ${name} nhé.`
  return ''
}
