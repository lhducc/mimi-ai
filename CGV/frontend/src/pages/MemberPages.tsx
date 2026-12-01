import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Membership, type Tier, type Voucher } from '../api/client';
import { useAuth } from '../auth/auth';
import { Empty, ErrorBox, Loading, PageTitle } from '../components/ui';
import { dateTime, vnd } from '../lib/format';

const DOW = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
const KIND_LABEL: Record<string, string> = { EARN: 'Tích điểm', REDEEM: 'Dùng điểm', REVERT: 'Hoàn / thu hồi', ADJUST: 'Điều chỉnh' };

function TierTable({ tiers, current }: { tiers: Tier[]; current?: string }) {
  return (
    <div tabIndex={0} className="card overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="text-left text-mute"><tr><th className="p-3">Hạng</th><th>Chi tiêu năm</th><th>Tích điểm vé</th><th>Tích điểm bắp nước</th><th>Quyền lợi</th></tr></thead>
        <tbody>
          {tiers.map((t) => (
            <tr key={t.code} className={`border-t border-fg/10 ${t.code === current ? 'bg-signal/10' : ''}`}>
              <td className="p-3 font-semibold">{t.name}{t.code === current && <span className="ml-2 text-xs text-signal">(hạng của bạn)</span>}</td>
              <td>{t.minAnnualSpend ? `từ ${vnd(t.minAnnualSpend)}` : 'Đăng ký'}</td>
              <td>{t.ticketPointPct}%</td><td>{t.fnbPointPct}%</td><td className="max-w-xs py-2 text-mute">{t.perks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MembershipPage() {
  const { user } = useAuth();
  const tiers = useQuery({ queryKey: ['tiers'], queryFn: () => api<Tier[]>('/api/membership/tiers') });
  const me = useQuery({ queryKey: ['membership'], queryFn: () => api<Membership>('/api/me/membership'), enabled: !!user });
  const m = me.data;
  const pct = m && m.nextTier ? Math.min(100, Math.round((m.annualSpend / m.nextTier.minAnnualSpend) * 100)) : 100;
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10">
      <PageTitle sub="1 điểm = 1.000đ, dùng trực tiếp khi thanh toán. Điểm được tính trên số tiền thực trả.">Thành viên CGV</PageTitle>
      {!user ? (
        <div className="card mb-8 flex flex-wrap items-center justify-between gap-3 p-5">
          <p>Đăng nhập để xem hạng, điểm và lịch sử tích điểm.</p>
          <div className="flex gap-2"><Link className="btn-signal" to="/login?next=/membership">Đăng nhập</Link><Link className="btn-ghost" to="/register">Đăng ký</Link></div>
        </div>
      ) : me.isLoading ? <Loading /> : me.error ? <ErrorBox error={me.error} /> : m && (
        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <div className="hero-gradient rounded-xl p-5" data-testid="member-card">
            <p className="text-xs uppercase tracking-widest text-fg/80">Thẻ thành viên</p>
            <p className="display mt-2 text-3xl">{m.tier.name}</p>
            <p className="mt-4 font-mono text-sm">{m.memberCode}</p>
            <p className="text-sm text-fg/80">{user.fullName}</p>
          </div>
          <div className="card p-5">
            <p className="label">Điểm hiện có</p>
            <p className="text-3xl font-bold text-signal" data-testid="points">{m.points}</p>
            <p className="text-sm text-mute">≈ {vnd(m.pointsValue)}</p>
          </div>
          <div className="card p-5">
            <p className="label">Chi tiêu năm nay</p>
            <p className="text-2xl font-bold">{vnd(m.annualSpend)}</p>
            {m.nextTier ? (
              <>
                <div className="mt-3 h-2 rounded bg-ink-700" role="progressbar" aria-label="Tiến độ nâng hạng thành viên" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded bg-signal" style={{ width: `${pct}%` }} /></div>
                <p className="mt-2 text-xs text-mute">Còn {vnd(m.spendToNext)} để lên {m.nextTier.name}</p>
              </>
            ) : <p className="mt-2 text-xs text-mute">Bạn đang ở hạng cao nhất.</p>}
          </div>
        </div>
      )}
      <h2 className="display mb-3 text-2xl">Cấp độ thành viên</h2>
      {tiers.isLoading ? <Loading /> : tiers.error ? <ErrorBox error={tiers.error} /> : <TierTable tiers={tiers.data!} current={m?.tier.code} />}
      {m && (
        <>
          <h2 className="display mb-3 mt-10 text-2xl">Lịch sử điểm</h2>
          {m.history.length === 0 ? <Empty title="Chưa có giao dịch điểm">Đặt vé để bắt đầu tích điểm.</Empty> : (
            <div tabIndex={0} className="card overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-mute"><tr><th className="p-3">Thời gian</th><th>Loại</th><th>Nội dung</th><th className="pr-3 text-right">Điểm</th></tr></thead>
                <tbody>{m.history.map((h) => (
                  <tr key={h.id} className="border-t border-fg/10">
                    <td className="p-3">{dateTime(h.at)}</td><td>{KIND_LABEL[h.kind]}</td><td className="text-mute">{h.note}</td>
                    <td className={`pr-3 text-right font-semibold ${h.points >= 0 ? 'text-ok' : 'text-bad'}`}>{h.points > 0 ? '+' : ''}{h.points}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function VoucherCard({ v }: { v: Voucher }) {
  const [copied, setCopied] = useState(false);
  return (
    <article className="card flex flex-col p-5">
      <p className="text-xs uppercase tracking-wider text-signal">{v.kind === 'PERCENT' ? `Giảm ${v.value}%` : `Giảm ${vnd(v.value)}`}</p>
      <h2 className="mt-1 text-lg font-semibold">{v.title}</h2>
      <p className="mt-1 flex-1 text-sm text-mute">{v.description}</p>
      <ul className="mt-3 space-y-0.5 text-xs text-mute">
        {v.minOrder > 0 && <li>Đơn tối thiểu {vnd(v.minOrder)}</li>}
        {v.maxDiscount && <li>Giảm tối đa {vnd(v.maxDiscount)}</li>}
        {v.weekdayOnly && <li>Chỉ suất chiếu {DOW[v.weekdayOnly]}</li>}
        {v.minTierRank > 1 && <li>Dành cho hạng thành viên cao</li>}
        <li>Hạn đến {dateTime(v.endsAt)}</li>
      </ul>
      <button className="btn-ghost mt-4 font-mono" onClick={async () => { try { await navigator.clipboard.writeText(v.code); setCopied(true); } catch { /* clipboard blocked */ } }}>
        {v.code} {copied ? '✓ đã sao chép' : ''}
      </button>
    </article>
  );
}

export function PromotionsPage() {
  const q = useQuery({ queryKey: ['promotions'], queryFn: () => api<Voucher[]>('/api/promotions') });
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <PageTitle sub="Nhập mã ở bước thanh toán. Điều kiện được kiểm tra trên máy chủ.">Khuyến mãi</PageTitle>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.length === 0 ? <Empty title="Chưa có chương trình khuyến mãi" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{q.data!.map((v) => <VoucherCard key={v.id} v={v} />)}</div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ admin vouchers

export function AdminVouchers() {
  const q = useQuery({ queryKey: ['admin-vouchers'], queryFn: () => api<Voucher[]>('/api/admin/vouchers') });
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const create = useMutation({
    mutationFn: (b: object) => api('/api/admin/vouchers', { method: 'POST', json: b }),
    onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey: ['admin-vouchers'] }); qc.invalidateQueries({ queryKey: ['promotions'] }); },
  });
  const err = create.error instanceof ApiError ? create.error : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const num = (k: string) => (f[k] ? Number(f[k]) : null);
    create.mutate({
      code: f.code, title: f.title, description: f.description, kind: f.kind, value: num('value'), maxDiscount: num('maxDiscount'),
      minOrder: num('minOrder') ?? 0, usageLimit: num('usageLimit'), perUserLimit: num('perUserLimit') ?? 1, minTierRank: num('minTierRank') ?? 1,
      weekdayOnly: num('weekdayOnly'), startsAt: new Date(f.startsAt).toISOString(), endsAt: new Date(f.endsAt).toISOString(),
      isPublic: f.isPublic === 'on', active: true,
    });
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-bold">Voucher</h1><button className="btn-signal" onClick={() => setOpen(true)}>+ Thêm voucher</button></div>
      {open && (
        <form className="card mb-6 grid gap-3 p-5 sm:grid-cols-3" onSubmit={submit}>
          {[['code', 'Mã', 'text'], ['title', 'Tiêu đề', 'text'], ['description', 'Mô tả', 'text'], ['value', 'Giá trị', 'number'], ['maxDiscount', 'Giảm tối đa (đ)', 'number'],
            ['minOrder', 'Đơn tối thiểu (đ)', 'number'], ['usageLimit', 'Tổng lượt', 'number'], ['perUserLimit', 'Lượt / người', 'number'], ['minTierRank', 'Hạng tối thiểu (1–4)', 'number'],
            ['weekdayOnly', 'Thứ (1=T2 … 7=CN)', 'number']].map(([n, l, t]) => (
            <div key={n}><label className="label" htmlFor={`v-${n}`}>{l}</label><input id={`v-${n}`} name={n} type={t} className="field" defaultValue={n === 'perUserLimit' || n === 'minTierRank' ? 1 : undefined} />{err?.fields?.[n] && <p className="text-xs text-bad">{err.fields[n]}</p>}</div>
          ))}
          <div><label className="label" htmlFor="v-kind">Kiểu</label><select id="v-kind" name="kind" className="field"><option value="PERCENT">Phần trăm</option><option value="FIXED">Số tiền</option></select></div>
          <div><label className="label" htmlFor="v-startsAt">Bắt đầu</label><input id="v-startsAt" name="startsAt" type="date" defaultValue={today} className="field" /></div>
          <div><label className="label" htmlFor="v-endsAt">Kết thúc</label><input id="v-endsAt" name="endsAt" type="date" className="field" required /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublic" defaultChecked /> Hiện trên trang khuyến mãi</label>
          {err && !err.fields && <p className="text-sm text-bad sm:col-span-3">{err.message}</p>}
          <div className="flex gap-2 sm:col-span-3"><button className="btn-signal" disabled={create.isPending}>Lưu</button><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Huỷ</button></div>
        </form>
      )}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Mã</th><th>Tiêu đề</th><th>Giá trị</th><th>Đã dùng</th><th>Hạn</th><th>Trạng thái</th></tr></thead>
            <tbody>{q.data!.map((v) => (
              <tr key={v.id} className="border-t border-fg/10">
                <td className="p-3 font-mono">{v.code}</td><td>{v.title}</td><td>{v.kind === 'PERCENT' ? `${v.value}%` : vnd(v.value)}</td>
                <td>{v.usedCount}{v.usageLimit ? ` / ${v.usageLimit}` : ''}</td><td>{dateTime(v.endsAt)}</td>
                <td className={new Date(v.endsAt) < new Date() ? 'text-mute' : 'text-ok'}>{new Date(v.endsAt) < new Date() ? 'Hết hạn' : v.isPublic ? 'Công khai' : 'Ẩn'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
