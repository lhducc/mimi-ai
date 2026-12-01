import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '@/app/AppContext'
import { Brand } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import styles from './Accessibility.module.css'

export function AccessibilityShell({ children }: { children: ReactNode }) {
  const app = useApp()
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    main.current?.focus({ preventScroll: true })
  }, [app.page])
  const [settings, setSettings] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (settings) dialog.current?.showModal()
    else if (dialog.current?.open) {
      dialog.current.close()
      settingsButton.current?.focus()
    }
  }, [settings])
  function switchToStandardMode() {
    window.speechSynthesis?.cancel()
    app.setAccessibilityMode(false)
  }
  return (
    <div className={styles.shell}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Đến nội dung chính
      </a>
      <header className={styles.header}>
        <button
          className={styles.brand}
          aria-label="MiMi — Trang trợ năng"
          onClick={() => app.go('accessibility')}
        >
          <Brand />
        </button>
        <button
          className={styles.mode}
          aria-label="Chế độ trợ năng — Chuyển về chế độ thường"
          onClick={switchToStandardMode}
        >
          <Icon name="headphones" size={18} />
          Chế độ trợ năng
          <Icon name="swap" size={16} />
        </button>
        <nav aria-label="Điều hướng trợ năng">
          <button
            aria-current={app.page === 'accessibility' ? 'page' : undefined}
            onClick={() => {
              app.ai.cancel()
              app.go('accessibility')
            }}
          >
            <Icon name="mic" size={20} />
            Gọi MiMi
          </button>
          <button
            aria-current={app.page === 'tickets' ? 'page' : undefined}
            onClick={() => {
              app.ai.cancel()
              app.go('tickets')
            }}
          >
            <Icon name="ticket" size={20} />
            Vé & đơn
          </button>
          <button
            ref={settingsButton}
            aria-haspopup="dialog"
            onClick={() => {
              app.ai.cancel()
              window.speechSynthesis?.cancel()
              setSettings(true)
            }}
          >
            <Icon name="settings" size={20} />
            Cài đặt
          </button>
        </nav>
      </header>
      <main ref={main} id="main-content" tabIndex={-1} className={styles.main} key={app.page}>
        {children}
      </main>
      <dialog
        className={styles.dialog}
        ref={dialog}
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return
          const controls = [
            ...event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]',
            ),
          ]
          const first = controls[0],
            last = controls.at(-1)
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
        aria-labelledby="access-settings-title"
        onCancel={(e) => {
          e.preventDefault()
          setSettings(false)
        }}
      >
        <div className={styles.dialogHeader}>
          <h2 id="access-settings-title">Cài đặt trợ năng</h2>
          <button aria-label="Đóng cài đặt" onClick={() => setSettings(false)}>
            <Icon name="close" />
          </button>
        </div>
        <label className={styles.voiceToggle}>
          <span>Giọng trả lời của MiMi</span>
          <input
            type="checkbox"
            role="switch"
            name="mimiVoice"
            aria-describedby="mimi-voice-help"
            checked={app.accessibilityPreferences.output === 'mimi'}
            onChange={(event) =>
              app.setAccessibilityPreferences({
                ...app.accessibilityPreferences,
                output: event.target.checked ? 'mimi' : 'reader',
              })
            }
          />
          <span aria-hidden="true">
            {app.accessibilityPreferences.output === 'mimi' ? 'Bật' : 'Tắt'}
          </span>
        </label>
        <p id="mimi-voice-help">
          Khi tắt giọng MiMi, bạn vẫn có thể đọc phản hồi bằng trình đọc màn hình của thiết bị.
        </p>
        {app.accessibilityPreferences.output === 'reader' && (
          <p>Bấm Bắt đầu trò chuyện cho từng lượt để micro không thu lại lời đọc.</p>
        )}
        <label className={styles.check}>
          <input
            type="checkbox"
            name="autoStart"
            checked={app.accessibilityPreferences.autoStart}
            onChange={(e) =>
              app.setAccessibilityPreferences({
                ...app.accessibilityPreferences,
                autoStart: e.target.checked,
              })
            }
          />
          Tự bắt đầu khi micro đã được cấp quyền
        </label>
        <button className={styles.secondary} onClick={switchToStandardMode}>
          Chuyển về chế độ thông thường
          <Icon name="arrowRight" size={19} />
        </button>
      </dialog>
    </div>
  )
}
