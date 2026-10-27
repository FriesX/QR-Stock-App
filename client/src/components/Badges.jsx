import { useI18n } from '../i18n';

const STYLES = {
  New: 'bg-blue-100 text-blue-700 ring-blue-200',
  'Up Running': 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  Broken: 'bg-rose-100 text-rose-700 ring-rose-200',
  Repaired: 'bg-teal-100 text-teal-700 ring-teal-200',
  Replaced: 'bg-slate-200 text-slate-700 ring-slate-300',
  Open: 'bg-amber-100 text-amber-700 ring-amber-200',
  Resolved: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STYLES[status] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}

export const RESULT_STYLES = {
  MATCHED: { bg: 'from-emerald-400 to-teal-500', chip: 'bg-emerald-100 text-emerald-700', icon: '✔' },
  UNKNOWN: { bg: 'from-rose-500 to-red-600', chip: 'bg-rose-100 text-rose-700', icon: '✖' },
  MISMATCH_LOC: { bg: 'from-amber-400 to-yellow-500', chip: 'bg-amber-100 text-amber-700', icon: '⚠' },
  DUPLICATE: { bg: 'from-slate-300 to-slate-400', chip: 'bg-slate-100 text-slate-600 ring-1 ring-slate-300', icon: '↻' },
  MISSING: { bg: 'from-slate-700 to-slate-900', chip: 'bg-slate-800 text-slate-100', icon: '∅' },
};

export function ResultBadge({ result }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${RESULT_STYLES[result].chip}`}>
      {t(`scan.results.${result}`)}
    </span>
  );
}
