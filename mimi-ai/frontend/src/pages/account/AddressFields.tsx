import { FieldError } from '@/shared/ui/Form'
import { useEffect, useRef, useState } from 'react'
import { reverseGeocode } from '@/features/account/reverseGeocode'
import type { Address } from '@/features/account/types'
import { Icon } from '@/shared/ui/Icon'
import styles from './Account.module.css'

export function AddressFields({
  value,
  change,
}: {
  value: Address
  change: (address: Address) => void
}) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef(0)
  const lookup = useRef<AbortController | null>(null)
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
  }, [value])
  useEffect(
    () => () => {
      request.current++
      lookup.current?.abort()
    },
    [],
  )
  function locate() {
    if (!navigator.geolocation) {
      setStatus('Trình duyệt chưa hỗ trợ vị trí. Bạn nhập địa chỉ bên dưới nhé.')
      return
    }
    lookup.current?.abort()
    const id = ++request.current
    const initial = { ...latest.current }
    setBusy(true)
    setStatus('Đang lấy vị trí…')
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (id !== request.current) return
        const { latitude, longitude, accuracy } = position.coords
        const location = { latitude, longitude, accuracy }
        change({ ...latest.current, location })
        setStatus('Đang tìm địa chỉ…')
        const controller = new AbortController()
        lookup.current = controller
        const timeout = window.setTimeout(() => controller.abort(), 8000)
        try {
          const result = await reverseGeocode(location, controller.signal)
          if (id !== request.current) return
          const current = latest.current
          change({
            ...current,
            location,
            detail:
              current.detail === initial.detail ? result.detail || current.detail : current.detail,
            area: current.area === initial.area ? result.area || current.area : current.area,
          })
          setStatus(
            result.detail
              ? 'Đã tìm thấy địa chỉ gần bạn. Bạn kiểm tra lại tên đường và số nhà nhé.'
              : 'Mới tìm được khu vực gần bạn. Bạn bổ sung số nhà và tên đường nhé.',
          )
        } catch {
          if (id === request.current)
            setStatus(
              'Đã lấy vị trí nhưng chưa tìm được địa chỉ. Bạn có thể nhập tay hoặc thử lại.',
            )
        } finally {
          window.clearTimeout(timeout)
          if (id === request.current) setBusy(false)
        }
      },
      (error) => {
        if (id !== request.current) return
        setBusy(false)
        setStatus(
          error.code === 1
            ? 'Bạn chưa cho phép vị trí. Vẫn có thể nhập địa chỉ thủ công.'
            : error.code === 3
              ? 'Lấy vị trí quá lâu. Bạn thử lại hoặc nhập địa chỉ thủ công nhé.'
              : 'Chưa lấy được vị trí. Bạn thử lại hoặc nhập địa chỉ thủ công nhé.',
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
  }
  return (
    <div className={`${styles.fields} ${styles.addressFields}`}>
      <label>
        Tên địa chỉ
        <input
          name="addressLabel"
          aria-label="Tên địa chỉ"
          required
          maxLength={40}
          value={value.label}
          onChange={(e) => change({ ...value, label: e.target.value })}
          placeholder="Ví dụ: Nhà, Trường học, Trọ"
        />
        <FieldError name="addressLabel" />
      </label>
      <label>
        Địa chỉ chi tiết
        <input
          name="addressDetail"
          aria-label="Địa chỉ chi tiết"
          autoComplete="street-address"
          required
          maxLength={200}
          value={value.detail}
          onChange={(e) => change({ ...value, detail: e.target.value })}
          placeholder="Số nhà, đường, tòa nhà…"
        />
        <FieldError name="addressDetail" />
      </label>
      <label>
        Phường / xã, tỉnh / thành phố
        <input
          name="addressArea"
          aria-label="Phường / xã, tỉnh / thành phố"
          autoComplete="address-level1"
          required
          maxLength={160}
          value={value.area}
          onChange={(e) => change({ ...value, area: e.target.value })}
          placeholder="Phường / xã, tỉnh / thành phố"
        />
        <FieldError name="addressArea" />
      </label>
      <div className={styles.locationBox}>
        <button type="button" className="soft-button" disabled={busy} onClick={locate}>
          <Icon name="pin" size={18} />
          {busy ? 'Đang lấy vị trí…' : 'Lấy vị trí hiện tại'}
        </button>
        {status && (
          <p role="status" className={styles.note}>
            {status}
          </p>
        )}
        {value.location && (
          <div className={styles.coordinates}>
            <span>Đã ghim vị trí · sai số khoảng {Math.round(value.location.accuracy)} m</span>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                request.current++
                lookup.current?.abort()
                change({ ...value, location: undefined })
                setBusy(false)
                setStatus('Đã gỡ vị trí khỏi địa chỉ.')
              }}
            >
              Gỡ vị trí
            </button>
          </div>
        )}
      </div>
      {value.location && (
        <a
          className={styles.mapCredit}
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          Địa chỉ từ Photon · © OpenStreetMap
        </a>
      )}
    </div>
  )
}
