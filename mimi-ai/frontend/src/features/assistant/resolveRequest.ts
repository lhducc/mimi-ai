import type { DemoOrder, Reminder, Service } from '@/shared/types/services'
import { orderStatus } from '@/shared/lib/orderProgress'
export const normalizeRequest = (value: string) =>
  value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
type Context = {
  profile: { name: string; email: string; phone: string; area: string }
  orders: DemoOrder[]
  reminders: Reminder[]
  signedIn: boolean
}
export type RequestResult =
  | { kind: 'service'; service: Service }
  | { kind: 'answer'; text: string; addReminder?: boolean; unrecognized?: boolean }
export function resolveRequest(raw: string, context: Context): RequestResult {
  const text = normalizeRequest(raw)
  const answer = (text: string): RequestResult => ({ kind: 'answer', text })
  // A quoted brand/title is the text to pronounce, not a request to open its service.
  if (/\b(doc (?:tu|chu|cau|ten|giup|cho|lai)|phat am|danh van|noi lai|nhac lai)\b/.test(text))
    return {
      kind: 'answer',
      unrecognized: true,
      text: 'Bạn bật giọng MiMi để nghe nội dung nhé.',
    }
  const service: Service | undefined = /\b(ve xe|xe khach|di da lat|di vung tau|di can tho)\b/.test(
    text,
  )
    ? 'bus'
    : /highland|ca phe|bac xiu|do uong|phin sua/.test(text)
      ? 'highlands'
      : /\b(phim|rap|ghe|suat chieu|muon xem|dune|deadpool|wolverine|manh ghep cam xuc)\b/.test(
            text,
          )
        ? 'cinema'
        : undefined
  // A new booking may mention the saved address; it must not become a profile lookup.
  if (
    service &&
    /\b(dat|mua|chon|tim|muon xem|muon di|muon uong)\b/.test(text) &&
    !/da dat|da luu|trang thai|lich trinh|don cua|don hang|ve cua|nhac (toi|minh|nho)|them viec/.test(
      text,
    )
  )
    return { kind: 'service', service }
  if (/jollibee/.test(text))
    return answer(
      'Jollibee đang sắp mở trên MiMi. Bạn có thể thử vé phim, vé xe hoặc Highlands trước nhé.',
    )
  if (/\bga (ran|chien)\b/.test(text))
    return {
      kind: 'answer',
      unrecognized: true,
      text: 'Jollibee sắp ra mắt. Bạn có thể chọn vé phim, vé xe hoặc Highlands nhé.',
    }
  if (/may bay|khach san|ve tau|metro/.test(text))
    return answer('Dịch vụ này sắp ra mắt. Bạn có thể chọn vé phim, vé xe hoặc Highlands nhé.')
  if (/^(xin chao|chao|hello|hi|alo)\b/.test(text))
    return answer(
      `Chào ${context.signedIn ? context.profile.name.trim().split(/\s+/).at(-1) || 'bạn' : 'bạn'}! MiMi ở đây. Bạn cứ hỏi, mình cùng xem nhé.`,
    )
  if (/cam on|thank/.test(text)) return answer('Có MiMi đây! Khi nào cần, bạn cứ gọi mình nhé.')
  if (/bay gio.*may gio|may gio roi|gio hien tai/.test(text))
    return answer(
      `Bây giờ là ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} theo giờ trên thiết bị của bạn.`,
    )
  if (/highlands? la gi/.test(text))
    return answer(
      'Bạn có thể chọn đồ uống Highlands, tùy chỉnh theo ý mình và lưu vào Ví tiện ích.',
    )
  if (/hom nay.*(met|buon)|minh (met|buon)|toi (met|buon)/.test(text))
    return answer('MiMi ở đây với bạn. Mình nghỉ một chút rồi cùng làm từng việc nhỏ nhé.')
  if (/nhac (toi|minh|nho)|them viec|cong viec|viec can|lich hen/.test(text)) {
    if (!context.signedIn)
      return answer('Đăng nhập để mình giữ danh sách công việc riêng cho bạn nhé.')
    if (/nhac (toi|minh|nho)|them viec/.test(text))
      return {
        kind: 'answer',
        text: 'Mình giúp bạn lưu việc nhé. Bạn kiểm tra nội dung và chọn thời gian ở bên dưới. Nhắc việc hiện chỉ lưu trên thiết bị, chưa có thông báo nền.',
        addReminder: true,
      }
    const pending = context.reminders
      .filter((item) => !item.done)
      .sort((a, b) => a.at.localeCompare(b.at))
    return answer(
      pending.length
        ? `Bạn còn ${pending.length} việc: ${pending.map((item) => `${item.text} (${new Date(item.at).toLocaleString('vi-VN')})`).join('; ')}. Các việc được lưu local, chưa có thông báo nền.`
        : 'Danh sách việc của bạn đang trống. Thêm một việc nhỏ để MiMi giữ giúp nhé.',
    )
  }
  if (/dia chi|ho so|email|so dien thoai|ten toi|thong tin ca nhan/.test(text)) {
    if (!context.signedIn)
      return answer('Bạn đăng nhập trước để mình xem thông tin cá nhân đã lưu nhé.')
    return answer(
      /dia chi/.test(text)
        ? `Khu vực đã lưu của bạn: ${context.profile.area || 'chưa có'}. Bạn có thể sửa địa chỉ ở mục Cá nhân.`
        : `${context.profile.name} · ${context.profile.phone} · ${context.profile.email}. Đây là thông tin hồ sơ đã lưu của bạn.`,
    )
  }
  if (
    /cua toi|da dat|da luu|sap toi|lich trinh|khi nao|may gio|trang thai|don hang|don cua|ve cua|hom nay co gi|ke hoach/.test(
      text,
    )
  ) {
    if (!context.signedIn)
      return answer('Đăng nhập để mình xem vé, đơn và lịch trình đã lưu của bạn nhé.')
    const kind = /xe|chuyen di/.test(text)
      ? 'bus'
      : /phim|rap/.test(text)
        ? 'cinema'
        : /highland|ca phe|do uong|don/.test(text)
          ? 'food'
          : undefined
    const relevant = context.orders.filter((order) => !kind || order.kind === kind)
    const sorted = [...relevant].sort((a, b) =>
      (a.scheduledAt ?? a.createdAt).localeCompare(b.scheduledAt ?? b.createdAt),
    )
    const upcoming = sorted.filter(
      (order) =>
        order.status !== 'cancelled' &&
        order.status !== 'completed' &&
        order.scheduledAt &&
        new Date(order.scheduledAt).getTime() >= Date.now(),
    )
    const list = /sap toi|lich trinh|khi nao|may gio/.test(text) ? upcoming : sorted
    const lines = list.map((order) => `${order.title}: ${order.detail}. ${orderStatus(order)}.`)
    if (!kind && /sap toi|lich trinh|ke hoach/.test(text))
      lines.push(
        ...context.reminders
          .filter((item) => !item.done && new Date(item.at).getTime() >= Date.now())
          .sort((a, b) => a.at.localeCompare(b.at))
          .map(
            (item) => `Việc cần nhớ: ${item.text} · ${new Date(item.at).toLocaleString('vi-VN')}.`,
          ),
      )
    return answer(
      lines.length
        ? lines.join('\n') + '\nCác lựa chọn đã lưu chưa phải vé hoặc đơn đã xác nhận.'
        : 'Chưa có lựa chọn phù hợp được lưu. Bạn có thể đặt thử dịch vụ hoặc xem toàn bộ ở Ví tiện ích nhé.',
    )
  }
  if (service) return { kind: 'service', service }
  return {
    kind: 'answer',
    unrecognized: true,
    text: 'Mình giúp bạn chọn vé phim, vé xe, đồ uống Highlands hoặc xem lại các lựa chọn đã lưu. Bạn muốn bắt đầu từ đâu?',
  }
}
