import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { BrandIllustration, ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import { PageHeader } from '@/shared/ui/PageHeader'
export function TicketsPage() {
  const { orders, go, signedIn, requireLogin } = useApp()
  const [filter, setFilter] = useState('Tất cả')
  const filtered = orders.filter(
    (order) => filter === 'Tất cả' || order.kind === (filter === 'Vé phim' ? 'cinema' : 'food'),
  )
  return (
    <div className="page-stack library-page">
      <PageHeader
        title="Vé & đơn của tôi"
        icon="ticket"
        action={
          <button className="text-button header-link" onClick={() => go('cinema')}>
            Đặt vé <Icon name="plus" size={17} />
          </button>
        }
      />
      <div className="library-tabs" role="group" aria-label="Lọc vé và đơn">
        {['Tất cả', 'Vé phim', 'Đồ ăn & thức uống'].map((item) => (
          <button
            key={item}
            className={`library-tab ${filter === item ? 'active' : ''}`}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {filtered.length ? (
        [...filtered]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((order) => (
            <article
              key={order.id}
              className={`ticket-card glass ${order.kind === 'cinema' ? 'cinema-ticket' : ''}`}
            >
              <ProductArt kind={order.kind === 'cinema' ? 'popcorn' : 'coffee'} />
              <div>
                <span className="ticket-status">Lựa chọn đã lưu</span>
                <h2>{order.title}</h2>
                <p>{order.detail}</p>
                <p className="data-note">
                  {order.kind === 'cinema'
                    ? 'Chưa phát hành vé vào rạp.'
                    : 'Chưa gửi đơn tới cửa hàng.'}
                </p>
              </div>
              <div className="ticket-stub">
                <Icon name={order.kind === 'cinema' ? 'ticket' : 'bag'} size={24} />
                <strong>{money(order.amount)}</strong>
                <small>{order.id}</small>
                <span>Đã lưu</span>
              </div>
            </article>
          ))
      ) : (
        <div className="empty-state">
          <BrandIllustration kind={filter === 'Đồ ăn & thức uống' ? 'coffeeBreak' : 'cinema'} />
          <h2>
            {!signedIn
              ? 'Những chiếc hẹn, MiMi giữ giúp'
              : filter === 'Đồ ăn & thức uống'
                ? 'Chưa có đơn đồ uống'
                : 'Chiếc vé đầu tiên đang chờ bạn'}
          </h2>
          <p>
            {!signedIn
              ? 'Đăng nhập để xem lại những lựa chọn của bạn nhé.'
              : filter === 'Đồ ăn & thức uống'
                ? 'Chọn một món bạn thích, MiMi giữ giúp lựa chọn nhé.'
                : 'Cùng MiMi chọn một bộ phim cho buổi hẹn sắp tới nhé.'}
          </p>
          <button
            className="primary-button"
            onClick={() =>
              signedIn
                ? go(filter === 'Đồ ăn & thức uống' ? 'highlands' : 'cinema')
                : requireLogin('tickets')
            }
          >
            {signedIn
              ? filter === 'Đồ ăn & thức uống'
                ? 'Chọn đồ uống'
                : 'Chọn phim'
              : 'Đăng nhập'}{' '}
            <Icon name="arrowRight" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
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
          <p>Hôm nay bạn muốn xem phim hay uống gì? Kể MiMi nghe nhé.</p>
          <button className="primary-button" onClick={() => go('voice')}>
            Bắt đầu hội thoại <Icon name="mic" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
