import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { StatusBadge } from '../components/Badges';
import { TableSkeleton, fmtDate, EmptyState } from '../components/ui';
import { IconTickets, IconArrowUpRight } from '../components/Icons';

export default function Tickets() {
  const { t } = useI18n();
  const [status, setStatus] = useState('Open');
  const [rows, setRows] = useState(null);

  useEffect(() => {
    setRows(null);
    api.get('/tickets', { params: { status: status || undefined } }).then((r) => setRows(r.data));
  }, [status]);

  const tabs = [
    { value: 'Open', label: t('tickets.openOnly') },
    { value: 'Resolved', label: t('status.Resolved') },
    { value: '', label: t('tickets.all') },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Segmented Status Filter */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>{t('tickets.title')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('tickets.subtitle')}</p>
        </div>

        <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-line bg-surface-muted/75 p-1">
          {tabs.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-surface text-ink border border-line-strong'
                    : 'border border-transparent text-ink-secondary hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tickets Surface */}
      <section className="card overflow-hidden">
        <div className="surface-strip flex items-center justify-between px-5 py-3.5">
          <h2>{t('tickets.title')}</h2>
          <span className="num font-mono text-xs text-ink-muted">
            {rows ? `${rows.length} ${t('common.rows')}` : ''}
          </span>
        </div>

        {!rows ? (
          <TableSkeleton cols={6} rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={IconTickets}
            title={t('common.noData')}
            description={t('tickets.emptyTickets')}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">#</th>
                    <th className="th">{t('tickets.asset')}</th>
                    <th className="th">{t('tickets.issue')}</th>
                    <th className="th">{t('common.status')}</th>
                    <th className="th">{t('tickets.createdBy')}</th>
                    <th className="th text-right">{t('common.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="tr-hover">
                      <td className="td num font-mono font-semibold text-ink">#{r.id}</td>
                      <td className="td">
                        <Link
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-signal hover:underline"
                          to={`/assets/${r.asset_id}`}
                        >
                          <span>{r.asset_code}</span>
                          <IconArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                      <td className="td max-w-md">
                        <div className="truncate text-ink" title={r.issue_notes}>
                          {r.issue_notes}
                        </div>
                      </td>
                      <td className="td">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="td font-medium text-ink-secondary">{r.created_by_name}</td>
                      <td className="td num text-right font-mono text-xs text-ink-muted">
                        {fmtDate(r.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="divide-y divide-line md:hidden">
              {rows.map((r) => (
                <Link
                  key={r.id}
                  to={`/assets/${r.asset_id}`}
                  className="block p-4 transition-colors hover:bg-surface-muted/45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="num font-mono text-xs font-semibold text-ink-muted">#{r.id}</span>
                      <span className="font-mono text-sm font-semibold text-signal">{r.asset_code}</span>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-ink">{r.issue_notes}</p>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-ink-muted">
                    <span>{r.created_by_name}</span>
                    <span className="num font-mono">{fmtDate(r.created_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
