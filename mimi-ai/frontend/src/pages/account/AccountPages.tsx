import { Form, FieldError } from '@/shared/ui/Form'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useApp } from '@/app/AppContext'
import { Brand, Mascot, ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { PageHeader } from '@/shared/ui/PageHeader'
import { normalizePhone, validPhone, POLICY_VERSION } from '@/features/account/types'
import type { Address } from '@/features/account/types'
import { AddressFields } from './AddressFields'
import { AccountDialog, PrivacyPolicy } from './PrivacyPolicy'
import styles from './Account.module.css'

function newAddress(): Address {
  return { id: crypto.randomUUID(), label: 'Nhà', detail: '', area: '' }
}
function cleanAddress(value: Address) {
  return {
    ...value,
    label: value.label.trim(),
    detail: value.detail.trim(),
    area: value.area.trim(),
  }
}
function validAddress(value: Address) {
  return Boolean(value.label.trim() && value.detail.trim() && value.area.trim())
}
function AccountVisual() {
  return (
    <aside className={styles.visual}>
      <Brand />
      <div className={styles.welcomeCopy}>
        <h2>
          Chào bạn,
          <br />
          <span>MiMi đây!</span>
        </h2>
        <p>
          Hẹn nhau ở rạp, hay một ly cà phê?
          <br />
          Cùng MiMi bắt đầu nhé.
        </p>
      </div>
      <div className={styles.mascotHalo}>
        <span className={styles.welcomeOrbit} aria-hidden="true" />
        <span className={styles.welcomeFilm} aria-hidden="true">
          <ProductArt kind="popcorn" />
        </span>
        <Mascot pose="welcome" />
        <span className={styles.welcomeCoffee} aria-hidden="true">
          <ProductArt kind="coffee" />
        </span>
        <span className={styles.welcomeStar} aria-hidden="true">
          ✦
        </span>
      </div>
    </aside>
  )
}
export function LoginPage() {
  const { signIn, go } = useApp()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [policy, setPolicy] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending) return
    setError('')
    setPending(true)
    try {
      if (!(await signIn(normalizePhone(phone), password, mode === 'register'))) {
        setError('Mật khẩu chưa đúng. Bạn kiểm tra lại nhé.')
        requestAnimationFrame(() => passwordRef.current?.focus())
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Chưa thể đăng nhập. Bạn thử lại nhé.')
    } finally {
      setPending(false)
    }
  }
  return (
    <main className={`${styles.auth} ${styles.loginScreen}`}>
      <button className={`text-button ${styles.back}`} onClick={() => go('landing')}>
        <Icon name="arrowLeft" size={18} /> Về trang giới thiệu
      </button>
      <AccountVisual />
      <section className={`${styles.authCard} glass`}>
        <h1>{mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}</h1>
        <p className={styles.loginIntro}>Một tài khoản, những lựa chọn của riêng bạn.</p>
        <div className={styles.tabs} aria-label="Chọn đăng nhập hoặc đăng ký">
          {(['login', 'register'] as const).map((value) => (
            <button
              key={value}
              type="button"
              disabled={pending}
              aria-pressed={mode === value}
              className={mode === value ? styles.active : ''}
              onClick={() => {
                setMode(value)
                setPassword('')
                setConfirmation('')
                setError('')
              }}
            >
              {value === 'login' ? 'Đăng nhập' : 'Đăng ký'}
            </button>
          ))}
        </div>
        <Form
          key={mode}
          className={styles.fields}
          onSubmit={submit}
          onChangeCapture={() => setError('')}
          validate={(field) => {
            if (field.name === 'phone') {
              const normalized = normalizePhone(field.value)
              if (!validPhone(normalized))
                return 'Nhập số điện thoại Việt Nam hợp lệ gồm 10 chữ số.'
            }
            if (field.name === 'confirmation') {
              const original = field.form?.elements.namedItem('password') as HTMLInputElement
              if (field.value !== original.value)
                return 'Mật khẩu xác nhận chưa khớp. Bạn nhập lại nhé.'
            }
            return ''
          }}
        >
          <label>
            Số điện thoại
            <input
              name="phone"
              aria-label="Số điện thoại"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={20}
              value={phone}
              disabled={pending}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại của bạn"
            />
            <FieldError name="phone" />
          </label>
          <label>
            Mật khẩu
            <input
              ref={passwordRef}
              name="password"
              aria-label="Mật khẩu"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={mode === 'register' ? 6 : undefined}
              value={password}
              disabled={pending}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Ít nhất 6 ký tự' : 'Mật khẩu của bạn'}
            />
            <FieldError name="password" />
          </label>
          {mode === 'register' && (
            <label>
              Xác nhận mật khẩu
              <input
                name="confirmation"
                aria-label="Xác nhận mật khẩu"
                type="password"
                autoComplete="new-password"
                required
                value={confirmation}
                disabled={pending}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="Nhập lại mật khẩu"
              />
              <FieldError name="confirmation" />
            </label>
          )}
          {error && (
            <p id="login-error" className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button full" type="submit" disabled={pending}>
            {pending ? 'Đang tiếp tục…' : mode === 'register' ? 'Tạo tài khoản' : 'Đăng nhập'}
            <Icon name="arrowRight" size={18} />
          </button>
        </Form>
        <button type="button" className={styles.loginPolicy} onClick={() => setPolicy(true)}>
          <Icon name="shield" size={15} /> Chính sách dữ liệu
        </button>
      </section>
      {policy && <PrivacyPolicy close={() => setPolicy(false)} />}
    </main>
  )
}
export function ProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const { profile, saveProfile, signOut, signedIn, requireLogin, notify, deleteAccount, go } =
    useApp()
  const [draft, setDraft] = useState(profile)
  const [step, setStep] = useState(1)
  const onboardingRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (onboarding) onboardingRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [step, onboarding])
  const [editing, setEditing] = useState(false)
  const [address, setAddress] = useState<Address>(() => profile.addresses?.[0] ?? newAddress())
  const [addressEditor, setAddressEditor] = useState<Address | null>(null)
  const [error, setError] = useState('')
  const [consent, setConsent] = useState(false)
  const [policy, setPolicy] = useState(false)
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null)
  const [deletePassword, setDeletePassword] = useState('')
  const addresses = profile.addresses ?? []
  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!draft.name.trim()) {
      setError('Bạn cho MiMi biết tên muốn được gọi nhé.')
      return
    }
    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setError('Bạn kiểm tra lại email nhé.')
      return
    }
    if (onboarding && step === 1) {
      try {
        await saveProfile({ ...draft, ready: false })
      } catch {
        setError('Chưa lưu được hồ sơ. Bạn thử lại nhé.')
        return
      }
      setStep(2)
      return
    }
    if (onboarding && (!validAddress(address) || !consent)) {
      setError('Điền địa chỉ và đồng ý chính sách để hoàn tất nhé.')
      return
    }
    const first = cleanAddress(address)
    try {
      await saveProfile({
        ...draft,
        phone: profile.phone,
        name: draft.name.trim(),
        email: draft.email.trim(),
        ready: true,
        ...(onboarding
          ? {
              addresses: [first],
              defaultAddressId: first.id,
              area: first.area,
              consent: { version: POLICY_VERSION, acceptedAt: new Date().toISOString() },
            }
          : {}),
      })
    } catch {
      setError('Chưa lưu được hồ sơ. Bạn thử lại nhé.')
      return
    }
    setEditing(false)
    notify(onboarding ? 'Đã thiết lập tài khoản.' : 'Đã lưu thông tin của bạn.')
  }
  async function saveAddress(e: FormEvent) {
    e.preventDefault()
    if (!addressEditor || !validAddress(addressEditor)) {
      setError('Điền đủ tên và địa chỉ, không chỉ khoảng trắng nhé.')
      return
    }
    const next = cleanAddress(addressEditor)
    const items = addresses.some((a) => a.id === next.id)
      ? addresses.map((a) => (a.id === next.id ? next : a))
      : [...addresses, next]
    try {
      await saveProfile({
        ...profile,
        addresses: items,
        area: profile.defaultAddressId === next.id ? next.area : profile.area,
      })
    } catch {
      setError('Chưa lưu được địa chỉ. Bạn thử lại nhé.')
      return
    }
    setAddressEditor(null)
    setError('')
    notify('Đã lưu địa chỉ.')
  }
  async function removeAddress(id: string) {
    const items = addresses.filter((a) => a.id !== id)
    if (!items.length) {
      notify('Giữ ít nhất một địa chỉ cho tài khoản. Bạn có thể chỉnh sửa địa chỉ này.')
      return
    }
    const defaultId = profile.defaultAddressId === id ? items[0]!.id : profile.defaultAddressId
    try {
      await saveProfile({
        ...profile,
        addresses: items,
        defaultAddressId: defaultId,
        area: items.find((a) => a.id === defaultId)?.area ?? profile.area,
      })
    } catch {
      notify('Chưa xóa được địa chỉ. Bạn thử lại nhé.')
    }
  }
  const basicFields = (
    <>
      <label>
        <span>
          Tên MiMi gọi bạn{' '}
          <b className={styles.required} aria-hidden="true">
            *
          </b>
        </span>
        <input
          aria-label="Tên MiMi gọi bạn"
          name="name"
          autoComplete="given-name"
          required
          maxLength={40}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="Ví dụ: An"
        />
        <FieldError name="name" />
      </label>
      <label>
        <span>
          Số điện thoại{' '}
          <b className={styles.required} aria-hidden="true">
            *
          </b>
        </span>
        <input
          aria-label="Số điện thoại"
          name="phone"
          type="tel"
          value={profile.phone}
          required
          aria-required="true"
          readOnly
        />
      </label>
      <label>
        <span>
          Email{' '}
          <b className={styles.required} aria-hidden="true">
            *
          </b>
        </span>
        <input
          aria-label="Email"
          name="email"
          required
          type="email"
          autoComplete="email"
          maxLength={120}
          value={draft.email}
          onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          placeholder="ban@example.com"
        />
        <FieldError name="email" />
      </label>
    </>
  )
  if (!signedIn)
    return (
      <div className="empty-state">
        <Mascot pose="thinking" />
        <h1>Tài khoản</h1>
        <p>Đăng nhập để quản lý hồ sơ và địa chỉ.</p>
        <button className="primary-button" onClick={() => requireLogin('profile')}>
          Đăng nhập / Đăng ký
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
    )
  if (onboarding)
    return (
      <main
        ref={onboardingRef}
        className={`${styles.auth} ${styles.onboarding} ${step === 1 ? styles.basicSetup : ''}`}
      >
        <header className={styles.setupHeader}>
          <Brand />
          <div className={styles.setupHeaderActions}>
            <button className="text-button" onClick={() => go('landing')}>
              <Icon name="arrowLeft" size={17} /> Về trang giới thiệu
            </button>
          </div>
        </header>
        <aside className={styles.setupStory}>
          <h2>
            Chào {draft.name || 'bạn'},<br />
            mình làm quen nhé.
          </h2>
          <p>{step === 1 ? 'Rất vui được gặp bạn.' : 'Thêm một nơi thân quen.'}</p>
          <div className={styles.setupMascot}>
            <Mascot pose={step === 1 ? 'callIdle' : 'callListening'} />
          </div>
          <div className={styles.identityPreview}>
            <span>{draft.name.trim().charAt(0).toLocaleUpperCase('vi') || 'M'}</span>
            <div>
              <strong>{draft.name || 'Người bạn mới'}</strong>
              <small>
                {step === 1
                  ? draft.email || profile.phone
                  : address.detail || address.area || `Địa chỉ: ${address.label || 'Nhà'}`}
              </small>
            </div>
            <Icon name={step === 1 ? 'user' : 'pin'} size={22} />
          </div>
        </aside>
        <section className={`${styles.authCard} glass`} aria-label="Thiết lập tài khoản">
          <div className={styles.setupProgress}>
            <span>BƯỚC {step} / 2</span>
            <span>{step === 1 ? 'Thông tin cơ bản' : 'Địa chỉ'}</span>
          </div>
          <div className={styles.progressTrack}>
            <span style={{ width: step === 1 ? '50%' : '100%' }} />
          </div>
          <h1>{step === 1 ? 'Thông tin của bạn' : 'Địa chỉ đầu tiên'}</h1>
          <Form className={styles.fields} onSubmit={submit} key={step}>
            {step === 1 ? (
              <div className={styles.basicGrid}>{basicFields}</div>
            ) : (
              <>
                <AddressFields value={address} change={setAddress} />
                <div className={styles.consentBox}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      name="consent"
                      data-required-message="Bạn cần đồng ý chính sách dữ liệu để bắt đầu cùng MiMi."
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required
                    />
                    <span>
                      Tôi đồng ý lưu và sử dụng thông tin theo{' '}
                      <button
                        aria-label="Đọc chính sách dữ liệu"
                        className={styles.policyLink}
                        type="button"
                        onClick={() => setPolicy(true)}
                      >
                        chính sách dữ liệu
                      </button>
                      .
                    </span>
                  </label>
                  <FieldError name="consent" />
                </div>
              </>
            )}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className={styles.setupActions}>
              {step === 2 && (
                <button
                  className={styles.backStep}
                  aria-label="Quay lại thông tin"
                  type="button"
                  onClick={() => {
                    setStep(1)
                    setError('')
                  }}
                >
                  <Icon name="arrowLeft" size={18} />
                  Quay lại
                </button>
              )}
              <button className="primary-button full" type="submit">
                {step === 1 ? 'Tiếp tục đến địa chỉ' : 'Bắt đầu cùng MiMi'}
                {step === 1 ? (
                  <Icon name="arrowRight" size={18} />
                ) : (
                  <span className={styles.actionArrow}>
                    <Icon name="arrowRight" size={18} />
                  </span>
                )}
              </button>
            </div>
          </Form>
        </section>
        {policy && <PrivacyPolicy close={() => setPolicy(false)} />}
      </main>
    )
  return (
    <div className={`page-stack ${styles.profile}`}>
      <PageHeader
        title={profile.name || 'Hồ sơ của bạn'}
        identity={profile.name || 'Bạn'}
        icon="user"
        detail="Tài khoản & địa chỉ của bạn"
      />
      <section className={`${styles.card} glass`}>
        <div className={styles.cardHeading}>
          <div>
            <h2>Thông tin cá nhân</h2>
          </div>
          {!editing && (
            <button
              className="soft-button"
              onClick={() => {
                setDraft(profile)
                setEditing(true)
                setError('')
              }}
            >
              Chỉnh sửa
            </button>
          )}
        </div>
        {editing ? (
          <Form className={styles.fields} onSubmit={submit}>
            {basicFields}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className={styles.actions}>
              <button className="primary-button" type="submit">
                Lưu thông tin
              </button>
              <button
                className="soft-button"
                type="button"
                onClick={() => {
                  setEditing(false)
                  setError('')
                }}
              >
                Hủy chỉnh sửa
              </button>
            </div>
          </Form>
        ) : (
          <dl className={styles.details}>
            <div>
              <dt>Tên MiMi gọi bạn</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{profile.phone}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{profile.email || 'Chưa thêm email'}</dd>
            </div>
          </dl>
        )}
      </section>
      <section className={`${styles.card} glass`}>
        <div className={styles.cardHeading}>
          <div>
            <h2>Địa chỉ của bạn</h2>
            <p>Chọn một địa chỉ mặc định để MiMi điền sẵn.</p>
          </div>
          <button
            className="soft-button"
            disabled={addresses.length >= 20}
            onClick={() => {
              setAddressEditor(newAddress())
              setError('')
            }}
          >
            <Icon name="plus" size={17} />
            Thêm địa chỉ
          </button>
        </div>
        <div className={styles.addressList}>
          {addresses.map((item) => (
            <article className={styles.address} key={item.id}>
              <div className={styles.addressTitle}>
                <span className={styles.addressIcon}>
                  <Icon name="pin" size={20} />
                </span>
                <h3>{item.label}</h3>
                {profile.defaultAddressId === item.id && (
                  <span className={styles.badge}>Mặc định</span>
                )}
              </div>
              <p>
                {item.detail}
                <br />
                {item.area}
              </p>
              {item.location && <small className={styles.note}>Đã ghim vị trí GPS</small>}
              <div className={styles.addressActions}>
                <button
                  className="text-button"
                  onClick={() => {
                    setAddressEditor(item)
                    setError('')
                  }}
                  aria-label={`Sửa địa chỉ ${item.label}`}
                >
                  Chỉnh sửa
                </button>
                {profile.defaultAddressId !== item.id && (
                  <button
                    className="text-button"
                    onClick={() =>
                      void saveProfile({
                        ...profile,
                        defaultAddressId: item.id,
                        area: item.area,
                      }).catch(() => notify('Chưa lưu được địa chỉ mặc định.'))
                    }
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  className="text-button"
                  onClick={() => removeAddress(item.id)}
                  aria-label={`Xóa địa chỉ ${item.label}`}
                >
                  Xóa
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={`${styles.card} ${styles.session}`}>
        <div>
          <h2>Quản lý tài khoản</h2>
          <p>Đăng xuất vẫn giữ tài khoản trên thiết bị này.</p>
        </div>
        <button className={styles.logout} onClick={() => setConfirm('logout')}>
          <Icon name="logout" size={20} />
          Đăng xuất
        </button>
      </section>
      <div className={styles.privacyActions}>
        <button className="text-button" onClick={() => setPolicy(true)}>
          <Icon name="shield" size={16} />
          Chính sách dữ liệu
        </button>
        <button className="text-button" onClick={() => setConfirm('delete')}>
          Xóa tài khoản / rút đồng ý
        </button>
      </div>
      {policy && <PrivacyPolicy close={() => setPolicy(false)} />}
      {addressEditor && (
        <AccountDialog
          title={
            addresses.some((a) => a.id === addressEditor.id) ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ'
          }
          close={() => setAddressEditor(null)}
        >
          <Form className={styles.fields} onSubmit={saveAddress}>
            <AddressFields value={addressEditor} change={setAddressEditor} />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button full" type="submit">
              Lưu địa chỉ
            </button>
          </Form>
        </AccountDialog>
      )}
      {confirm && (
        <AccountDialog
          title={confirm === 'logout' ? 'Đăng xuất khỏi MiMi?' : 'Xóa tài khoản?'}
          close={() => setConfirm(null)}
        >
          <p className={styles.intro}>
            {confirm === 'logout'
              ? 'Bạn có thể đăng nhập lại để xem lịch và hồ sơ đã lưu.'
              : 'Hồ sơ, địa chỉ và lịch cá nhân của tài khoản sẽ bị xóa. Nhập mật khẩu để xác nhận.'}
          </p>
          {confirm === 'delete' && (
            <label>
              Mật khẩu xác nhận
              <input
                name="deletePassword"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <button className="soft-button" onClick={() => setConfirm(null)}>
              Ở lại
            </button>
            <button
              className={styles.logout}
              onClick={async () => {
                if (confirm === 'logout') signOut()
                else {
                  try {
                    await deleteAccount(deletePassword)
                  } catch {
                    setError('Mật khẩu chưa đúng hoặc chưa kết nối được.')
                  }
                }
              }}
            >
              {confirm === 'logout' ? 'Xác nhận đăng xuất' : 'Xóa & rút đồng ý'}
            </button>
          </div>
        </AccountDialog>
      )}
    </div>
  )
}
