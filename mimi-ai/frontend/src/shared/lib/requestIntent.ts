// Match the backend's booking preference guard at the local demo boundary too.
export function isTimePreferenceOnly(raw: string) {
  const value = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  const availability =
    /\branh\b|\b(?:sau|truoc|tu|khoang|tam|som hon|muon hon)\s+(?:luc\s+)?(?:\d+(?:h\d*)?|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|buoi|sang|chieu|toi)\b/.test(
      value,
    ) || /\bbận\b/i.test(raw)
  if (!availability) return false
  if (
    /\b(khong|chua|dung)\s+(?:tu\s+)?chon\s+(?:suat|gio|thoi gian|voi|\d+)\b|\b(goi y|de xuat|nen chon|tu van|co suat|suat nao)\b/.test(
      value,
    )
  )
    return true
  const delegated = /\b(tu chon|chon ho|chon giup|chon suat phu hop|suat nao cung duoc)\b/.test(
    value,
  )
  const explicit =
    /\b(?:chon|lay|dat|doi|cho)\s+(?:(?:minh|toi|ban|giup|sang|thanh)\s+){0,4}suat\s+(?:luc\s+)?(?:\d|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)/.test(
      value,
    )
  return !(delegated || explicit)
}
