import { useI18n } from '../i18n';

const STATUS_STYLES = {
  New: {
    chip: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
  },
  'Up Running': {
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  Broken: {
    chip: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
  Repaired: {
    chip: 'bg-teal-50 text-teal-700 border-teal-200',
    dot: 'bg-teal-500',
  },
  Replaced: {
    chip: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-400',
  },
  Open: {
    chip: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  Resolved: {
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const conf = STATUS_STYLES[status] || {
    chip: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${conf.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${conf.dot}`} aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}

export const RESULT_STYLES = {
  MATCHED: {
    bg: 'bg-emerald-500',
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: '✔',
    border: 'border-emerald-500',
  },
  UNKNOWN: {
    bg: 'bg-rose-500',
    chip: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: '✖',
    border: 'border-rose-500',
  },
  MISMATCH_LOC: {
    bg: 'bg-amber-500',
    chip: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: '⚠',
    border: 'border-amber-500',
  },
  DUPLICATE: {
    bg: 'bg-blue-500',
    chip: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: '↻',
    border: 'border-blue-500',
  },
  MISSING: {
    bg: 'bg-slate-600',
    chip: 'bg-slate-100 text-slate-800 border-slate-300',
    icon: '∅',
    border: 'border-slate-500',
  },
};

export function ResultBadge({ result }) {
  const { t } = useI18n();
  const r = RESULT_STYLES[result] || RESULT_STYLES.MATCHED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${r.chip}`}
    >
      <span className="font-mono text-[10px]">{r.icon}</span>
      {t(`scan.results.${result}`)}
    </span>
  );
}
