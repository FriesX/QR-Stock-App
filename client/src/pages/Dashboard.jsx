import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { CardsSkeleton, Skeleton, fmtDate } from '../components/ui';

function StatCard({ label, value, gradient, to }) {
  const body = (
    <div className={`card group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-1 hover:shadow-glow`}>
      <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-30 blur-xl transition group-hover:opacity-60 ${gradient}`} />
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-2 bg-gradient-to-r bg-clip-text text-4xl font-extrabold text-transparent ${gradient}`}>{value}</div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export default function Dashboard() {
  const { t } = useI18n();
  const [locations, setLocations] = useState([]);
  const [locationId, setLocationId] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/locations').then((r) => setLocations(r.data));
  }, []);

  useEffect(() => {
    setData(null);
    api.get('/dashboard', { params: { location_id: locationId || undefined } }).then((r) => setData(r.data));
  }, [locationId]);

  const maxType = data ? Math.max(1, ...data.by_type.map((x) => x.count)) : 1;
  const status = data
    ? [
        ['New', data.new || 0, 'from-blue-400 to-indigo-500'],
        ['Up Running', data.up_running, 'from-emerald-400 to-teal-500'],
        ['Broken', data.broken, 'from-rose-400 to-red-500'],
        ['Repaired', data.repaired || 0, 'from-teal-400 to-emerald-500'],
        ['Replaced', data.replaced, 'from-slate-300 to-slate-500'],
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t('dashboard.title')}</h1>
        <select aria-label={t('dashboard.filterLocation')} className="input !w-auto" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">{t('common.all')} – {t('common.location')}</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} – {l.name}
            </option>
          ))}
        </select>
      </div>

      {!data ? (
        <>
          <CardsSkeleton n={4} />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label={t('dashboard.totalAssets')} value={data.assets} gradient="from-indigo-600 to-violet-700" to="/master" />
            <StatCard label={t('dashboard.workstations')} value={data.workstations} gradient="from-teal-500 to-emerald-600" to="/master" />
            <StatCard label={t('dashboard.incomplete')} value={data.incomplete} gradient="from-amber-500 to-orange-600" to="/master" />
            <StatCard label={t('dashboard.openTickets')} value={data.open_tickets} gradient="from-rose-500 to-red-600" to="/tickets" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-4">{t('dashboard.statusChart')}</h2>
              <div className="mb-4 flex h-4 overflow-hidden rounded-full bg-slate-100">
                {status.map(([k, v, g]) => (
                  <div key={k} className={`bg-gradient-to-r transition-all duration-700 ${g}`} style={{ width: `${data.assets ? (v / data.assets) * 100 : 0}%` }} title={`${t('status.' + k)}: ${v}`} />
                ))}
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                {status.map(([k, v, g]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className={`h-3 w-3 rounded-full bg-gradient-to-r ${g}`} />
                    {t('status.' + k)} <b>{v}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-4">{t('dashboard.byType')}</h2>
              <div className="space-y-3">
                {data.by_type.map((x) => (
                  <div key={x.type} className="flex items-center gap-3 text-sm">
                    <span className="w-20 text-slate-600">{t('types.' + x.type)}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-700" style={{ width: `${(x.count / maxType) * 100}%` }} />
                    </div>
                    <b className="w-10 text-right">{x.count}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3">
              <h2>{t('dashboard.byLocation')}</h2>
              <span className="text-sm text-slate-500">
                {t('dashboard.lastAudit')}:{' '}
                {data.last_audit ? `${data.last_audit.location_code} · ${data.last_audit.status} · ${fmtDate(data.last_audit.closed_at)}` : t('dashboard.noAudit')}
              </span>
            </div>
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('common.location')}</th>
                  <th className="th">{t('dashboard.workstations')}</th>
                  <th className="th">{t('master.assets')}</th>
                  <th className="th">{t('dashboard.broken')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.by_location.map((l) => (
                  <tr key={l.id} className="tr-hover">
                    <td className="td font-semibold">
                      {l.code} <span className="font-normal text-slate-500">{l.name}</span>
                    </td>
                    <td className="td">{l.workstations}</td>
                    <td className="td">{l.assets}</td>
                    <td className="td">{l.broken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
