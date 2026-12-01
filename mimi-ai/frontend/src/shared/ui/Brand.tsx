import brand from '@/shared/assets/brand/mimi-brand-sheet.png'
import mascot from '@/shared/assets/mascot/mimi-welcome.png'
import listening from '@/shared/assets/mascot/mimi-listening.png'
import thinking from '@/shared/assets/mascot/mimi-thinking.png'
import companion from '@/shared/assets/mascot/mimi-companion.png'
import callIdle from '@/shared/assets/mascot/voice/mimi-call-idle-v3.png'
import callListening from '@/shared/assets/mascot/voice/mimi-call-listening-v3.png'
import callThinking from '@/shared/assets/mascot/voice/mimi-call-thinking-v3.png'
import callSuggesting from '@/shared/assets/mascot/voice/mimi-call-suggesting-v3.png'
import callWaiting from '@/shared/assets/mascot/voice/mimi-call-waiting-v3.png'
import cinema from '@/shared/assets/illustrations/cinema-evening.png'
import conversation from '@/shared/assets/illustrations/conversation-cloud.png'
import coffeeBreak from '@/shared/assets/illustrations/coffee-break.png'
import latte from '@/shared/assets/food/bac-xiu.png'
import jollibee from '@/shared/assets/partners/jollibee-module.png'
import highlands from '@/shared/assets/partners/highlands-module.png'

const mascotPoses = {
  welcome: { src: mascot, alt: 'MiMi chào bạn với nụ cười và đôi tay rộng mở' },
  listening: { src: listening, alt: 'MiMi nghiêng đầu, đưa tay lên tai nghe và lắng nghe bạn' },
  thinking: { src: thinking, alt: 'MiMi đặt tay lên cằm và suy nghĩ' },
  companion: { src: companion, alt: 'MiMi vui vẻ chỉ về các lựa chọn dành cho bạn' },
  callIdle: { src: callIdle, alt: 'MiMi nửa người, nghiêng đầu cười tươi và giơ tay chào bạn' },
  callListening: {
    src: callListening,
    alt: 'MiMi nghiêng đầu, cười thân thiện và đưa tay lên tai nghe',
  },
  callThinking: {
    src: callThinking,
    alt: 'MiMi tò mò nhìn lên, nghiêng người và chạm tay dưới cằm',
  },
  callSuggesting: {
    src: callSuggesting,
    alt: 'MiMi cười hào hứng, mở bàn tay về bên phải để gợi ý',
  },
  callWaiting: {
    src: callWaiting,
    alt: 'MiMi cười mong đợi, một tay ở ngực và tay còn lại mở tự nhiên',
  },
}
const illustrations = {
  cinema: { src: cinema, alt: 'Ghế rạp phim tím hồng cùng cặp vé và dải phim óng ánh' },
  conversation: { src: conversation, alt: 'Bong bóng hội thoại tím hồng với quỹ đạo ngọc trai' },
  coffeeBreak: { src: coffeeBreak, alt: 'Tách cà phê lavender bên bánh quy và hạt cà phê' },
}
const menuArtwork = {
  jollibee: { src: jollibee, alt: 'Biểu tượng Jollibee đỏ trắng, chất liệu 3D mềm' },
  highlands: { src: highlands, alt: 'Biểu tượng Highlands Coffee đỏ trắng, chất liệu 3D mềm' },
  latte: { src: latte, alt: 'Ly bạc xỉu với lớp sữa trắng và cà phê nâu' },
}

export function BrandIllustration({
  kind,
  className = '',
}: {
  kind: keyof typeof illustrations
  className?: string
}) {
  const artwork = illustrations[kind]
  return (
    <img
      className={`brand-illustration illustration-${kind} ${className}`}
      src={artwork.src}
      alt={artwork.alt}
      loading="lazy"
      decoding="async"
      width={1280}
      height={1280}
    />
  )
}
export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`brand-art ${className}`}>
      <img src={brand} alt="MiMi" />
    </span>
  )
}
export function Mascot({
  className = '',
  pose = 'welcome',
}: {
  className?: string
  pose?: keyof typeof mascotPoses
}) {
  const artwork = mascotPoses[pose]
  return (
    <img
      className={`mascot mascot-${pose} ${className}`}
      src={artwork.src}
      alt={artwork.alt}
      decoding="async"
    />
  )
}
export function Avatar({ className = '' }: { className?: string }) {
  return (
    <span className={`mimi-avatar ${className}`}>
      <img src="/icons/pwa-192x192.png" alt="MiMi" />
    </span>
  )
}
export function Wave({ active = false }: { active?: boolean }) {
  return (
    <span className={`wave ${active ? 'wave-active' : ''}`} aria-hidden="true">
      {[12, 24, 36, 19, 29, 13, 8].map((height, i) => (
        <i key={i} style={{ height, animationDelay: `${i * 0.11}s` }} />
      ))}
    </span>
  )
}
export function ProductArt({
  kind,
  className = '',
}: {
  kind: 'popcorn' | 'coffee' | 'wallet' | keyof typeof menuArtwork
  className?: string
}) {
  if (kind === 'latte' || kind === 'jollibee' || kind === 'highlands') {
    const artwork = menuArtwork[kind]
    return (
      <img
        src={artwork.src}
        alt={artwork.alt}
        className={`product-art product-art-image art-${kind} ${className}`}
        loading="lazy"
        decoding="async"
        width={1280}
        height={1280}
      />
    )
  }
  return (
    <span
      role="img"
      aria-label={
        {
          popcorn: 'Bắp nước và vé phim',
          coffee: 'Cà phê sữa đá',
          wallet: 'Ví và đồng xu',
        }[kind]
      }
      className={`product-art art-${kind} ${className}`}
    />
  )
}
