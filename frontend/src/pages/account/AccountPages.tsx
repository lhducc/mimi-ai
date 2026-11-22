import { useState } from 'react'
import type { FormEvent } from 'react'
import { useApp } from '@/app/AppContext'
import { Brand, Mascot, Avatar } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { PageHeader } from '@/shared/ui/PageHeader'

export function LoginPage() {
  const { signIn, go } = useApp()
  return (
    <div className="auth-screen">
      <button className="auth-back text-button" onClick={() => go('home')}>
        <Icon name="arrowLeft" size={18} /> Về trang chủ
      </button>
      <div className="auth-visual">
        <Brand />
        <Mascot />
        <h1>
          Bạn cứ nói,
          <br />
          MiMi lo!
        </h1>
        <p>
          Một trợ lý nhỏ cho những điều
          <br />
          bạn muốn làm mỗi ngày.
        </p>
        <span className="auth-star">✦</span>
      </div>
      <section className="auth-form-panel glass">
        <Avatar />
        <span className="eyebrow">MÌNH LÀM QUEN NHÉ</span>
        <h2>Chào bạn đến với MiMi</h2>
        <p>
          Đăng nhập để lưu sở thích và tìm lại
          <br />
          những chiếc hẹn, món ngon của bạn.
        </p>
        <div className="demo-notice">
          <Icon name="shield" />
          <span>Đây là bản UI trải nghiệm. Chưa có đăng nhập thật và không yêu cầu mật khẩu.</span>
        </div>
        <button className="primary-button full" onClick={signIn}>
          Tiếp tục bằng tài khoản demo <Icon name="arrowRight" size={19} />
        </button>
        <span className="auth-note">Hồ sơ demo chỉ lưu trên trình duyệt này.</span>
      </section>
    </div>
  )
}
export function ProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const { profile, saveProfile, go, signOut, signedIn, requireLogin, notify } = useApp()
  const [draft, setDraft] = useState(profile)
  const [error, setError] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!draft.name.trim()) {
      setError('Bạn cho MiMi biết tên muốn được gọi nhé.')
      return
    }
    if (draft.phone && !/^0\d{9}$/.test(draft.phone.replaceAll(' ', ''))) {
      setError('Số điện thoại cần có 10 chữ số và bắt đầu bằng 0.')
      return
    }
    setError('')
    saveProfile({ ...draft, name: draft.name.trim(), ready: true })
    notify('MiMi đã lưu thông tin trên trình duyệt này.')
    if (!onboarding) go('profile')
  }
  if (!signedIn)
    return (
      <div className="empty-state">
        <Mascot pose="thinking" />
        <h1>Mình làm quen nhé?</h1>
        <p>Đăng nhập demo để lưu thông tin và sở thích của bạn.</p>
        <button className="primary-button" onClick={() => requireLogin('profile')}>
          Đăng nhập demo <Icon name="arrowRight" size={18} />
        </button>
      </div>
    )
  return (
    <div className="page-stack account-page">
      {onboarding ? (
        <div className="page-heading">
          <span className="eyebrow">{onboarding ? 'CHÀO NGƯỜI BẠN MỚI' : 'GÓC NHỎ CỦA BẠN'}</span>
          <h1>{onboarding ? 'Cho MiMi hiểu bạn hơn nhé' : 'Thông tin của bạn'}</h1>
          <p>
            {onboarding
              ? 'Một chút thông tin để mỗi gợi ý đều hợp ý bạn.'
              : 'Bạn có thể thay đổi bất cứ khi nào muốn.'}
          </p>
        </div>
      ) : (
        <PageHeader
          title={profile.name || 'Hồ sơ của bạn'}
          identity={profile.name || 'Bạn'}
          icon="user"
          detail="Thông tin cá nhân"
        />
      )}
      {onboarding && (
        <div className="assistant-message">
          <Avatar />
          <p>
            Thông tin này giúp mình điền sẵn khi bạn đặt vé. Bạn vẫn xem và sửa lại trước khi xác
            nhận nha.
          </p>
        </div>
      )}
      <form className="profile-form glass" onSubmit={submit}>
        <div className="profile-section-heading">
          <h2>Thông tin liên hệ</h2>
          <p>MiMi điền sẵn khi đặt vé. Bạn luôn có thể sửa trước khi xác nhận.</p>
        </div>
        <label>
          Tên MiMi gọi bạn <span>*</span>
          <input
            name="name"
            autoComplete="given-name"
            maxLength={30}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="Ví dụ: An"
            required
          />
        </label>
        <div className="form-grid">
          <label>
            Email nhận vé
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              placeholder="ban@example.com"
            />
          </label>
          <label>
            Số điện thoại
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder="Số điện thoại nhận vé"
            />
          </label>
        </div>
        <div className="profile-section-heading profile-preferences-heading">
          <h2>Sở thích của bạn</h2>
        </div>
        <label>
          Khu vực thường ghé
          <select value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })}>
            <option>TP. Hồ Chí Minh</option>
            <option>Hà Nội</option>
            <option>Đà Nẵng</option>
            <option>Khu vực khác</option>
          </select>
        </label>
        <fieldset>
          <legend>
            Bạn thích xem thể loại nào? <small>Không bắt buộc</small>
          </legend>
          <div className="filter-row">
            {['Hành động', 'Hoạt hình', 'Tình cảm', 'Hài', 'Khoa học viễn tưởng'].map((genre) => (
              <button
                type="button"
                key={genre}
                className={`chip ${draft.genres.includes(genre) ? 'active' : ''}`}
                aria-pressed={draft.genres.includes(genre)}
                onClick={() =>
                  setDraft({
                    ...draft,
                    genres: draft.genres.includes(genre)
                      ? draft.genres.filter((item) => item !== genre)
                      : [...draft.genres, genre],
                  })
                }
              >
                {genre}
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <p className="privacy-note">
          <Icon name="shield" size={17} />
          Chỉ nên nhập thông tin thử nghiệm. Dữ liệu lưu tại trình duyệt; chưa gửi đến MoMo hoặc
          rạp.
        </p>
        <button type="submit" className="primary-button full">
          {onboarding ? 'Bắt đầu cùng MiMi' : 'Lưu thông tin'} <Icon name="arrowRight" size={19} />
        </button>
      </form>
      {!onboarding && (
        <button className="text-button logout-button" onClick={signOut}>
          <Icon name="logout" size={18} /> Đăng xuất và xóa dữ liệu demo trên máy
        </button>
      )}
    </div>
  )
}
