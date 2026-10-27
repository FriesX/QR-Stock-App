import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { IconClose, IconChevronLeft, IconChevronRight } from './Icons';

export function Skeleton({ className = 'h-5 w-full' }) {
  return <div className={`animate-skeleton rounded-lg bg-slate-200/80 ${className}`} />;
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-3 p-4" aria-busy="true">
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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs transition-opacity animate-fade"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`card animate-slideDown max-h-[90vh] w-full overflow-hidden p-0 shadow-xl border border-slate-200 flex flex-col ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-6 max-h-[calc(90vh-70px)]">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, optional, hint }) {
  return (
    <label className="block mb-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label !mb-0">{label}</span>
        {optional && <span className="text-[11px] font-normal text-slate-400">Optional</span>}
      </div>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </label>
  );
}

export function EmptyState({ title, description, action, icon: IconComponent }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center sm:p-12">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
        {IconComponent ? <IconComponent className="w-6 h-6" /> : <div className="text-2xl font-mono">∅</div>}
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title || t('common.noData')}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ current, totalPages, totalItems, onPageChange }) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 bg-slate-50/50">
      <div className="text-xs text-slate-500">
        {t('common.page')} <span className="font-semibold text-slate-700">{current}</span> of{' '}
        <span className="font-semibold text-slate-700">{totalPages}</span>
        {totalItems !== undefined && (
          <span className="ml-2 border-l border-slate-200 pl-2">
            <span className="font-semibold text-slate-700">{totalItems}</span> {t('common.rows')}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1}
          className="btn-secondary !px-2.5 !py-1 text-xs disabled:opacity-40"
          aria-label="Previous page"
        >
          <IconChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs font-semibold text-slate-600">
          {current} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(current + 1)}
          disabled={current >= totalPages}
          className="btn-secondary !px-2.5 !py-1 text-xs disabled:opacity-40"
          aria-label="Next page"
        >
          <IconChevronRight className="w-4 h-4" />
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
