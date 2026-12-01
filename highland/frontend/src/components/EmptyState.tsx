import type { ReactNode } from 'react';

type Kind = 'cup' | 'cart' | 'ticket' | 'receipt' | 'pin' | 'star' | 'search';

const PATHS: Record<Kind, ReactNode> = {
  cup: (
    <>
      <path d="M12 18h28v14a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12V18z" />
      <path d="M40 22h4a5 5 0 0 1 0 10h-4" />
      <path d="M20 8c0 3 3 3 3 6M28 8c0 3 3 3 3 6" />
    </>
  ),
  cart: (
    <>
      <path d="M6 10h6l5 22h22l4-16H14" />
      <circle cx="20" cy="40" r="3" />
      <circle cx="36" cy="40" r="3" />
    </>
  ),
  ticket: (
    <>
      <path d="M6 14h36v7a4 4 0 0 0 0 8v7H6v-7a4 4 0 0 0 0-8z" />
      <path d="M30 14v20" strokeDasharray="3 3" />
    </>
  ),
  receipt: (
    <>
      <path d="M12 6h24v36l-4-3-4 3-4-3-4 3-4-3-4 3z" />
      <path d="M18 16h12M18 23h12M18 30h7" />
    </>
  ),
  pin: (
    <>
      <path d="M24 44s14-12.5 14-24a14 14 0 0 0-28 0c0 11.5 14 24 14 24z" />
      <circle cx="24" cy="20" r="5" />
    </>
  ),
  star: <path d="M24 6l5.5 11.5L42 19l-9 8.8L35.2 41 24 35l-11.2 6L15 27.8 6 19l12.5-1.5z" />,
  search: (
    <>
      <circle cx="21" cy="21" r="12" />
      <path d="M30 30l12 12" />
    </>
  ),
};

interface Props {
  icon?: Kind;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
}

/** Trạng thái trống dùng chung: biểu tượng nét mảnh + một dòng gợi ý + (tùy chọn) nút hành động. */
export default function EmptyState({ icon = 'cup', title, hint, action }: Props) {
  return (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 48 48" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {PATHS[icon]}
      </svg>
      <p className="empty-state-title">{title}</p>
      {hint && <p className="empty-state-hint">{hint}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}