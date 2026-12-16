import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { IconClose, IconChevronLeft, IconChevronRight, IconInbox } from './Icons';

export function Skeleton({ className = 'h-5 w-full' }) {
  return <div className={`animate-skeleton rounded-lg bg-surface-muted ${className}`} />;
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-3 p-5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          {Array.from({ length: cols }).map((__, j) => (
            <Skeleton key={j} className="h-5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ n = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px] animate-fade"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`animate-slideDown flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-line-strong bg-surface-elevated shadow-overlay ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line bg-surface-muted/60 px-6 py-4">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <button
            type="button"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[calc(90vh-72px)] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, optional, hint }) {
  const { t } = useI18n();
  return (
    <label className="mb-3 block">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="label !mb-0">{label}</span>
        {optional && (
          <span className="text-[11px] font-normal text-ink-muted">{t('common.optional')}</span>
        )}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
    </label>
  );
}

export function EmptyState({ title, description, action, icon: IconComponent }) {
  const { t } = useI18n();
  const Icon = IconComponent || IconInbox;
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3.5 grid h-12 w-12 place-items-center rounded-xl border border-line bg-surface-muted/70 text-ink-muted">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-ink">{title || t('common.noData')}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ current, totalPages, totalItems, onPageChange }) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-muted/45 px-4 py-3">
      <div className="num text-xs text-ink-muted">
        {t('common.page')} <span className="font-semibold text-ink">{current}</span> /{' '}
        <span className="font-semibold text-ink">{totalPages}</span>
        {totalItems !== undefined && (
          <span className="ml-2.5 border-l border-line-strong pl-2.5">
            <span className="font-semibold text-ink">{totalItems}</span> {t('common.rows')}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1}
          className="btn-secondary !min-h-[32px] !px-2.5 !py-1 text-xs"
          aria-label="Previous page"
        >
          <IconChevronLeft className="h-4 w-4" />
        </button>
        <span className="num px-2 font-mono text-xs font-semibold text-ink-secondary">
          {current} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(current + 1)}
          disabled={current >= totalPages}
          className="btn-secondary !min-h-[32px] !px-2.5 !py-1 text-xs"
          aria-label="Next page"
        >
          <IconChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export const fmtDate = (d) => {
  if (!d) return '-';
  try {
    const date = new Date(d);
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return String(d);
  }
};
