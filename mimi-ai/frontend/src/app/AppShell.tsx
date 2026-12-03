import { ReminderNotice } from '@/shared/ui/ReminderNotice'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useApp } from './AppContext'
import type { Page } from './AppContext'
import { Icon } from '@/shared/ui/Icon'
import type { IconName } from '@/shared/ui/Icon'
import { Brand, Wave } from '@/shared/ui/Brand'
const navigation: { page: Page; label: string; icon: IconName }[] = [
  { page: 'home', label: 'Trang chủ', icon: 'home' },
  { page: 'tickets', label: 'Tiện ích', icon: 'grid' },
  { page: 'voice', label: 'Gọi MiMi', icon: 'mic' },
  { page: 'history', label: 'Lịch sử', icon: 'history' },
  { page: 'profile', label: 'Cá nhân', icon: 'user' },
]
export function AppShell({
  children,
  assistant,
  assistantActive,
  assistantAvailable,
}: {
  children: ReactNode
  assistant: ReactNode
  assistantActive: boolean
  assistantAvailable: boolean
}) {
  const { page, go, signedIn, profile, requireLogin, ai, setAccessibilityMode, reminders } =
    useApp()
  const [notifications, setNotifications] = useState(false)
  const active = ['cinema', 'bus', 'seats', 'checkout', 'food', 'highlands', 'jollibee'].includes(
    page,
  )
    ? 'home'
    : page
  return (
    <div
      data-assistant-active={assistantActive}
      className={`app-shell page-${page} ${page === 'voice' ? 'voice-layout' : ''}`}
    >
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          const content = document.getElementById('main-content')
          content?.setAttribute('data-skip-focus', '')
          content?.focus()
        }}
      >
        Đến nội dung chính
      </a>
      <aside className="sidebar">
        <button className="brand-button" onClick={() => go('home')} aria-label="MiMi — Trang chủ">
          <Brand />
        </button>
        <p className="sidebar-caption">Trợ lý nhỏ, giúp thật nhiều.</p>
        <nav aria-label="Điều hướng chính">
          {navigation.map((item) => (
            <button
              key={item.page}
              className={`nav-item ${active === item.page ? 'active' : ''} ${item.page === 'voice' ? 'nav-voice' : ''}`}
              aria-current={active === item.page ? 'page' : undefined}
              onClick={() => go(item.page)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.page === 'voice' && <span className="nav-dot" />}
            </button>
          ))}
          <button
            className="nav-item"
            onClick={() => go('calendar')}
            aria-current={page === 'calendar' ? 'page' : undefined}
          >
            <Icon name="calendar" />
            <span>Lịch cá nhân</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            className="nav-item sidebar-accessibility"
            onClick={() => setAccessibilityMode(true)}
          >
            <Icon name="headphones" />
            <span>Chế độ trợ năng</span>
          </button>
          <button
            className="account-button"
            onClick={() => (signedIn ? go('profile') : requireLogin('home'))}
          >
            <span className="user-avatar">
              <Icon name="user" />
            </span>
            <span>
              <strong>{signedIn ? profile.name || 'Bạn của MiMi' : 'Chào bạn mới!'}</strong>
              <small>{signedIn ? 'Hồ sơ của bạn' : 'Đăng nhập để làm quen'}</small>
            </span>
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="desktop-location">
            <Icon name="pin" size={18} />
            <span>{profile.area || 'TP. Hồ Chí Minh'}</span>
            <Icon name="chevronDown" size={14} />
          </div>
          <button
            className="mobile-logo brand-button"
            onClick={() => go('home')}
            aria-label="MiMi — Trang chủ"
          >
            <Brand />
          </button>
          <div className="topbar-actions">
            <span className="assistant-label">
              <span /> MiMi AI
            </span>
            {assistantAvailable && (
              <button
                className="icon-button"
                aria-label={ai.conversationActive ? 'Tắt micro' : 'Bật micro'}
                aria-pressed={ai.conversationActive}
                disabled={
                  !ai.conversationActive &&
                  (!ai.enabled || !ai.connected || !ai.capabilities.stt || !ai.capabilities.llm)
                }
                onClick={ai.toggleRecording}
              >
                <Icon name={ai.conversationActive ? 'mic' : 'micOff'} size={21} />
              </button>
            )}
            <button
              className="icon-button"
              aria-label="Bật chế độ trợ năng"
              onClick={() => setAccessibilityMode(true)}
            >
              <Icon name="headphones" size={21} />
            </button>
            <div className="notifications">
              <button
                className="icon-button notification-button"
                aria-label="Thông báo"
                aria-expanded={notifications}
                onClick={() => setNotifications(!notifications)}
              >
                <Icon name="bell" />
                <i />
              </button>
              {notifications && (
                <div className="notification-popover glass">
                  <strong>Thông báo</strong>
                  <button
                    className="text-button"
                    onClick={() => {
                      setNotifications(false)
                      go('calendar')
                    }}
                  >
                    Mở lịch cá nhân
                  </button>
                  <ReminderNotice items={reminders} />
                  <button className="text-button" onClick={() => setNotifications(false)}>
                    Đã hiểu <Icon name="check" size={16} />
                  </button>
                </div>
              )}
            </div>
            <button className="user-avatar" aria-label="Mở hồ sơ" onClick={() => go('profile')}>
              <Icon name="user" size={20} />
            </button>
          </div>
        </header>
        <div className="workspace-columns" data-assistant-available={assistantAvailable}>
          <main
            id="main-content"
            tabIndex={-1}
            className="main-content"
            key={page}
            onBlur={(event) => event.currentTarget.removeAttribute('data-skip-focus')}
          >
            {children}
          </main>
          {assistantAvailable && page !== 'voice' && assistant}
        </div>
        <footer className="desktop-footer">
          <button className="text-button" onClick={() => go('landing')}>
            Giới thiệu MiMi <Icon name="arrowRight" size={12} />
          </button>
          <span>Được tạo cho MoMo TechContest</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Điều hướng điện thoại">
        {navigation.map((item) => (
          <button
            key={item.page}
            className={`${active === item.page ? 'active' : ''} ${item.page === 'voice' ? 'bottom-voice' : ''}`}
            aria-current={active === item.page ? 'page' : undefined}
            onClick={() => go(item.page)}
          >
            {item.page === 'voice' ? (
              <span className="voice-nav-orb">
                <Wave />
              </span>
            ) : (
              <Icon name={item.icon} size={23} />
            )}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
