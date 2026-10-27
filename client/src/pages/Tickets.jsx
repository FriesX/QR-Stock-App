import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { StatusBadge } from '../components/Badges';
import { TableSkeleton, fmtDate } from '../components/ui';

export default function Tickets() {
  const { t } = useI18n();
  const [status, setStatus] = useState('Open');
  const [rows, setRows] = useState(null);

  useEffect(() => {
    setRows(null);
    api.get('/tickets', { params: { status: status || undefined } }).then((r) => setRows(r.data));
  }, [status]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t('tickets.title')}</h1>
        <select aria-label={t('common.status')} className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="Open">{t('tickets.openOnly')}</option>
          <option value="Resolved">{t('status.Resolved')}</option>
          <option value="">{t('tickets.all')}</option>
        </select>
      </div>
      <div className="card overflow-hidden">
        {!rows ? (
          <TableSkeleton cols={5} />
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
                  <th className="th">{t('common.date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="tr-hover">
                    <td className="td font-semibold">{r.id}</td>
                    <td className="td font-mono font-semibold">
                      <Link className="text-indigo-600 hover:underline" to={`/assets/${r.asset_id}`}>{r.asset_code}</Link>
                    </td>
                    <td className="td max-w-xs truncate">{r.issue_notes}</td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                    <td className="td">{r.created_by_name}</td>
                    <td className="td text-slate-500">{fmtDate(r.created_at)}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td className="td text-center text-slate-400" colSpan={6}>{t('common.noData')}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
