import {
  ArrowLeft,
  ArrowLeftRight,
  CircleDot,
  BusFront,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Coffee,
  Film,
  Headphones,
  Heart,
  History,
  House,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Minus,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  UserRound,
  Volume2,
  Wallet,
  X,
} from 'lucide-react'
function SteeringWheel({ size = 22, ...props }: import('lucide-react').LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2" />
      <path d="M4 9h5l3 1 3-1h5M12 14v7M10 13l-5 5M14 13l5 5" />
    </svg>
  )
}
const icons = {
  steeringWheel: SteeringWheel,
  arrowLeft: ArrowLeft,
  swap: ArrowLeftRight,
  origin: CircleDot,
  bus: BusFront,
  arrowRight: ArrowRight,
  bell: Bell,
  calendar: CalendarDays,
  check: Check,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  clock: Clock3,
  coffee: Coffee,
  film: Film,
  headphones: Headphones,
  heart: Heart,
  history: History,
  home: House,
  grid: LayoutGrid,
  logout: LogOut,
  pin: MapPin,
  chat: MessageCircle,
  mic: Mic,
  micOff: MicOff,
  minus: Minus,
  plus: Plus,
  search: Search,
  settings: Settings2,
  shield: ShieldCheck,
  bag: ShoppingBag,
  sparkles: Sparkles,
  ticket: Ticket,
  user: UserRound,
  volume: Volume2,
  wallet: Wallet,
  close: X,
}
export type IconName = keyof typeof icons
export function Icon({
  name,
  size = 22,
  className = '',
}: {
  name: IconName
  size?: number
  className?: string
}) {
  const Component = icons[name]
  return <Component size={size} strokeWidth={1.8} aria-hidden="true" className={className} />
}
