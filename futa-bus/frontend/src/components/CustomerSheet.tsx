import { useEffect, type ReactNode } from 'react';
import Icon from './CustomerIcons';

/** Bảng trượt từ dưới lên (trên máy tính thì căn giữa). Đóng bằng nút X, nền mờ hoặc phím Esc. */
export default function CustomerSheet({
  title,
  onClose,
  children,
  footer,
  testid,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  testid?: string;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="c-sheet-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="c-sheet" role="dialog" aria-modal="true" aria-label={title} data-testid={testid}>
        <header className="c-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="c-sheet-x" onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </header>
        <div className="c-sheet-body">{children}</div>
        {footer && <footer className="c-sheet-foot">{footer}</footer>}
      </div>
    </div>
  );
}
