import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { StatusBadge } from '../components/Badges';
import { TableSkeleton, fmtDate, EmptyState } from '../components/ui';
import {
  IconTickets,
  IconArrowUpRight,
} from '../components/Icons';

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
      {/* Header and status filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1>{t('tickets.title')}</h1>
          <p className="mt-1 text-xs text-slate-500">{t('tickets.subtitle')}</p>
        </div>

        {/* Segmented Filter Pills */}
        <div className="flex items-center gap-1 rounded-xl bg-slate-200/60 p-1 border border-slate-200">
          {tabs.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tickets Table Card */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
          <h2>{t('tickets.title')}</h2>
          <span className="text-xs text-slate-400 font-mono">
            {rows ? `${rows.length} ${t('common.rows')}` : ''}
          </span>
        </div>

        {!rows ? (
          <TableSkeleton cols={6} rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={IconTickets}
            title={t('common.noData')}
            description="Tidak ada tiket keluhan atau perbaikan perangkat yang ditemukan."
          />
        ) : (
          <div className="overflow-x-auto">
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
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="tr-hover">
                    <td className="td font-mono font-bold text-slate-900">#{r.id}</td>
                    <td className="td font-mono font-semibold">
                      <Link
                        className="inline-flex items-center gap-1 text-brand-700 hover:text-brand-800 hover:underline"
                        to={`/assets/${r.asset_id}`}
                      >
                        <span>{r.asset_code}</span>
                        <IconArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                      </Link>
                    </td>
                    <td className="td max-w-sm">
                      <div className="truncate text-slate-700" title={r.issue_notes}>
                        {r.issue_notes}
                      </div>
                    </td>
                    <td className="td">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="td text-slate-700 font-medium">{r.created_by_name}</td>
                    <td className="td text-right text-xs text-slate-500">{fmtDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
