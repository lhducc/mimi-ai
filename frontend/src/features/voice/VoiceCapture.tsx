import styles from './VoiceCapture.module.css'

export function VoiceCapture({
  listening,
  pending,
  draft,
}: {
  listening: boolean
  pending: boolean
  draft: string
}) {
  return (
    <section
      className={styles.capture}
      aria-label="Lời nói và trạng thái thu nhận"
      data-listening={listening && !pending}
    >
      <div className={styles.status}>
        <div className={styles.signal} aria-hidden="true">
          {Array.from({ length: 17 }, (_, i) => (
            <i key={i} style={{ height: 8 + ((i * 13) % 25), animationDelay: `${i * -0.09}s` }} />
          ))}
        </div>
        <div className={styles.label} role="status">
          {pending ? 'MiMi đang xử lý' : listening ? 'Chế độ giọng nói · Đang phát triển' : 'Sẵn sàng trò chuyện'}
        </div>
      </div>
      <p className={styles.words} aria-label="Nội dung thu nhận" tabIndex={0}>
        {draft ||
          (listening ? (
            'Giọng nói đang phát triển. Bạn có thể nhập điều mình cần.'
          ) : (
            <>
              <span className={styles.desktopPrompt}>Nhập điều bạn muốn, MiMi ở đây.</span>
              <span className={styles.mobilePrompt}>Bạn muốn MiMi giúp gì hôm nay?</span>
            </>
          ))}{' '}
      </p>
    </section>
  )
}
