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
          {pending ? 'MiMi đang xử lý' : listening ? 'Đang nghe · mô phỏng' : 'Sẵn sàng lắng nghe'}
        </div>
      </div>
      <p className={styles.words} aria-label="Nội dung thu nhận" tabIndex={0}>
        {draft ||
          (listening ? (
            'Bạn cứ nói, mình đang ở đây…'
          ) : (
            <>
              <span className={styles.desktopPrompt}>Bật mic demo hoặc nhập điều bạn muốn.</span>
              <span className={styles.mobilePrompt}>Bạn muốn MiMi giúp gì hôm nay?</span>
            </>
          ))}{' '}
      </p>
    </section>
  )
}
