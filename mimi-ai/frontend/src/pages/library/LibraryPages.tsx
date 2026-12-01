import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { BrandIllustration } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { PageHeader } from '@/shared/ui/PageHeader'
export function HistoryPage() {
  const { messages, go } = useApp()
  const [query, setQuery] = useState('')
  const matches = messages.some((message) =>
    message.text.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')),
  )
  return (
    <div className="page-stack library-page">
      <PageHeader
        title="Hội thoại"
        icon="chat"
        action={
          <button className="text-button header-link" onClick={() => go('voice')}>
            <Icon name="mic" size={17} /> Gọi MiMi
          </button>
        }
      />
      {messages.length > 0 && (
        <label className="history-search">
          <Icon name="search" size={19} />
          <input
            type="search"
            aria-label="Tìm trong hội thoại"
            placeholder="Tìm trong hội thoại…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      )}
      {messages.length && matches ? (
        <section className="history-group" aria-labelledby="history-today">
          <h2 id="history-today" className="library-group-label">
            Phiên hiện tại
          </h2>
          <button className="history-card glass" onClick={() => go('voice')}>
            <span className="history-icon">
              <Icon name="chat" size={28} />
            </span>
            <div>
              <h2>Cuộc trò chuyện hôm nay</h2>
              <p>{messages.find((item) => item.role === 'user')?.text}</p>
              <small>{messages.length} tin nhắn · Hội thoại với MiMi</small>
            </div>
            <Icon name="chevronRight" />
          </button>
        </section>
      ) : messages.length > 0 ? (
        <div className="search-empty" role="status">
          <Icon name="search" size={25} />
          <h2>Chưa tìm thấy hội thoại</h2>
          <p>Thử một từ khóa khác nhé.</p>
          <button className="text-button" onClick={() => setQuery('')}>
            Xóa tìm kiếm
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <BrandIllustration kind="conversation" />
          <h2>Mình chưa có câu chuyện nào</h2>
          <p>Hôm nay bạn cần MiMi giúp gì? Một chuyến đi, một ly cà phê hay lịch hẹn nhé.</p>
          <button className="primary-button" onClick={() => go('voice')}>
            Bắt đầu hội thoại <Icon name="mic" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
