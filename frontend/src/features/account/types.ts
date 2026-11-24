export type SavedLocation = { latitude: number; longitude: number; accuracy: number }
export type Address = {
  id: string
  label: string
  detail: string
  area: string
  location?: SavedLocation
}
export type Profile = {
  name: string
  email: string
  phone: string
  area: string
  ready: boolean
  addresses?: Address[]
  defaultAddressId?: string
  consent?: { version: string; acceptedAt: string }
}
export const POLICY_VERSION = '2026-11-23'
export const emptyProfile: Profile = {
  name: '',
  email: '',
  phone: '',
  area: '',
  ready: false,
  addresses: [],
}
export function normalizePhone(value: string) {
  return value.replace(/[\s().-]/g, '').replace(/^\+84/, '0')
}
export function validPhone(value: string) {
  return /^0[35789]\d{8}$/.test(value)
}
export function isOnboarded(profile: Profile) {
  return Boolean(
    profile.ready &&
    profile.name.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim()) &&
    profile.addresses?.length &&
    profile.consent?.version === POLICY_VERSION,
  )
}
