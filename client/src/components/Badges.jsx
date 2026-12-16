import { useI18n } from '../i18n';
import {
  IconCheckCircle,
  IconXCircle,
  IconAlertTriangle,
  IconRefresh,
  IconSlash,
} from './Icons';

export const STATUS_STYLES = {
  New: {
    chip: 'bg-cobalt-50 text-cobalt-700 border-cobalt-600/20 dark:bg-cobalt-500/15 dark:text-blue-300 dark:border-cobalt-500/35',
    dot: 'bg-cobalt-600 dark:bg-blue-400',
  },
  'Up Running': {
    chip: 'bg-pine-50 text-pine-700 border-pine-600/20 dark:bg-pine-500/15 dark:text-emerald-300 dark:border-pine-500/35',
    dot: 'bg-pine-600 dark:bg-emerald-400',
  },
  Broken: {
    chip: 'bg-crimson-50 text-crimson-700 border-crimson-600/25 dark:bg-crimson-500/15 dark:text-red-300 dark:border-crimson-500/35',
    dot: 'bg-crimson-600 dark:bg-red-400',
  },
  Repaired: {
    chip: 'bg-teal-50 text-teal-800 border-teal-600/25 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/35',
    dot: 'bg-teal-600 dark:bg-teal-400',
  },
  Replaced: {
    chip: 'bg-surface-muted text-ink-secondary border-line-strong',
    dot: 'bg-ink-muted',
  },
  Open: {
    chip: 'bg-ochre-50 text-ochre-700 border-ochre-600/25 dark:bg-ochre-500/15 dark:text-amber-300 dark:border-ochre-500/35',
    dot: 'bg-ochre-600 dark:bg-amber-400',
  },
  Resolved: {
    chip: 'bg-pine-50 text-pine-700 border-pine-600/20 dark:bg-pine-500/15 dark:text-emerald-300 dark:border-pine-500/35',
    dot: 'bg-pine-600 dark:bg-emerald-400',
  },
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const conf = STATUS_STYLES[status] || {
    chip: 'bg-surface-muted text-ink-secondary border-line',
    dot: 'bg-ink-muted',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight whitespace-nowrap ${conf.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${conf.dot}`} aria-hidden="true" />
      <span>{t(`status.${status}`)}</span>
    </span>
  );
}

export const RESULT_STYLES = {
  MATCHED: {
    bg: 'bg-pine-600',
    chip: 'bg-pine-50 text-pine-700 border-pine-600/25 dark:bg-pine-500/15 dark:text-emerald-300 dark:border-pine-500/35',
    panel: 'bg-pine-50/90 text-pine-700 border-pine-600/50 dark:bg-pine-500/12 dark:text-emerald-200 dark:border-pine-500/50',
    border: 'border-pine-600',
    Icon: IconCheckCircle,
  },
  UNKNOWN: {
    bg: 'bg-crimson-600',
    chip: 'bg-crimson-50 text-crimson-700 border-crimson-600/25 dark:bg-crimson-500/15 dark:text-red-300 dark:border-crimson-500/35',
    panel: 'bg-crimson-50/90 text-crimson-700 border-crimson-600/50 dark:bg-crimson-500/12 dark:text-red-200 dark:border-crimson-500/50',
    border: 'border-crimson-600',
    Icon: IconXCircle,
  },
  MISMATCH_LOC: {
    bg: 'bg-ochre-600',
    chip: 'bg-ochre-50 text-ochre-700 border-ochre-600/25 dark:bg-ochre-500/15 dark:text-amber-300 dark:border-ochre-500/35',
    panel: 'bg-ochre-50/90 text-ochre-700 border-ochre-600/50 dark:bg-ochre-500/12 dark:text-amber-200 dark:border-ochre-500/50',
    border: 'border-ochre-600',
    Icon: IconAlertTriangle,
  },
  DUPLICATE: {
    bg: 'bg-cobalt-600',
    chip: 'bg-cobalt-50 text-cobalt-700 border-cobalt-600/25 dark:bg-cobalt-500/15 dark:text-blue-300 dark:border-cobalt-500/35',
    panel: 'bg-cobalt-50/90 text-cobalt-700 border-cobalt-600/50 dark:bg-cobalt-500/12 dark:text-blue-200 dark:border-cobalt-500/50',
    border: 'border-cobalt-600',
    Icon: IconRefresh,
  },
  MISSING: {
    bg: 'bg-ink-secondary',
    chip: 'bg-surface-muted text-ink-secondary border-line-strong',
    panel: 'bg-surface-muted text-ink border-line-strong',
    border: 'border-line-strong',
    Icon: IconSlash,
  },
};

export function ResultBadge({ result }) {
  const { t } = useI18n();
  const r = RESULT_STYLES[result] || RESULT_STYLES.MATCHED;
  const Icon = r.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${r.chip}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{t(`scan.results.${result}`)}</span>
    </span>
  );
}
