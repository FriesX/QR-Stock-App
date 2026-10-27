import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { CardsSkeleton, Skeleton, fmtDate } from '../components/ui';
import {
  IconBox,
  IconWorkstation,
  IconAlertTriangle,
  IconTickets,
  IconScan,
  IconLocation,
  IconArrowUpRight,
} from '../components/Icons';

function StatCard({ label, value, icon: IconComponent, to, accentColor, badgeText }) {
  const cardContent = (
    <div className="card-hover group relative overflow-hidden p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900 font-mono">
            {value !== undefined ? value : '-'}
          </div>
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${accentColor} text-white shadow-xs`}>
          <IconComponent className="w-5 h-5" />
        </div>
      </div>
      {badgeText && (
        <div className="mt-4 flex items-center text-xs font-medium text-slate-500 group-hover:text-slate-800 transition-colors">
          <span>{badgeText}</span>
          <IconArrowUpRight className="ml-1 w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      )}
    </div>
  );

  return to ? <Link to={to}>{cardContent}</Link> : cardContent;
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
  const statusItems = data
    ? [
        { key: 'New', count: data.new || 0, color: 'bg-sky-500', barColor: 'bg-sky-500', text: 'text-sky-700', bg: 'bg-sky-50' },
        { key: 'Up Running', count: data.up_running || 0, color: 'bg-emerald-500', barColor: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
        { key: 'Broken', count: data.broken || 0, color: 'bg-rose-500', barColor: 'bg-rose-500', text: 'text-rose-700', bg: 'bg-rose-50' },
        { key: 'Repaired', count: data.repaired || 0, color: 'bg-teal-500', barColor: 'bg-teal-500', text: 'text-teal-700', bg: 'bg-teal-50' },
        { key: 'Replaced', count: data.replaced || 0, color: 'bg-slate-400', barColor: 'bg-slate-400', text: 'text-slate-700', bg: 'bg-slate-100' },
      ]
    : [];

  const totalAssetsCount = data ? data.assets || 1 : 1;

  return (
    <div className="space-y-6">
      {/* Header & Location Filter Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="flex items-center gap-2">
            <span>{t('dashboard.title')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500">{t('dashboard.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              aria-label={t('dashboard.filterLocation')}
              className="input !py-2 !pl-9 !pr-8 text-xs font-medium cursor-pointer"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">{t('common.all')} – {t('common.location')}</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} – {l.name}
                </option>
              ))}
            </select>
            <IconLocation className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>

          <Link to="/scan" className="btn-primary !py-2 !px-3 text-xs flex items-center gap-1.5">
            <IconScan className="w-4 h-4" />
            <span>{t('dashboard.startAudit')}</span>
          </Link>
        </div>
      </div>

      {!data ? (
        <>
          <CardsSkeleton n={4} />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </>
      ) : (
        <>
          {/* Operations Overview Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={t('dashboard.totalAssets')}
              value={data.assets}
              icon={IconBox}
              accentColor="bg-slate-800"
              badgeText={t('common.view') + ' ' + t('master.assets')}
              to="/master"
            />
            <StatCard
              label={t('dashboard.workstations')}
              value={data.workstations}
              icon={IconWorkstation}
              accentColor="bg-brand-600"
              badgeText={t('common.view') + ' ' + t('master.workstations')}
              to="/master"
            />
            <StatCard
              label={t('dashboard.incomplete')}
              value={data.incomplete}
              icon={IconAlertTriangle}
              accentColor="bg-amber-500"
              badgeText={data.incomplete > 0 ? t('master.incomplete') : t('master.complete')}
              to="/master"
            />
            <StatCard
              label={t('dashboard.openTickets')}
              value={data.open_tickets}
              icon={IconTickets}
              accentColor="bg-rose-500"
              badgeText={t('tickets.openOnly')}
              to="/tickets"
            />
          </div>

          {/* Charts & Visual Analytics Section */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Status Distribution */}
            <div className="card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2>{t('dashboard.statusChart')}</h2>
                  <span className="text-xs text-slate-400 font-mono">
                    {data.assets} {t('master.assetsFound')}
                  </span>
                </div>

                {/* Segmented Distribution Bar */}
                <div className="mb-6 flex h-3.5 overflow-hidden rounded-full bg-slate-100 p-0.5 border border-slate-200">
                  {statusItems.map((s) => {
                    const pct = data.assets ? (s.count / totalAssetsCount) * 100 : 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={s.key}
                        className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-500 ${s.barColor}`}
                        style={{ width: `${pct}%` }}
                        title={`${t('status.' + s.key)}: ${s.count} (${pct.toFixed(1)}%)`}
                      />
                    );
                  })}
                </div>

                {/* Status Items Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {statusItems.map((s) => {
                    const pct = data.assets ? ((s.count / totalAssetsCount) * 100).toFixed(0) : 0;
                    return (
                      <Link
                        key={s.key}
                        to={`/master`}
                        className="rounded-lg border border-slate-100 p-3 hover:border-slate-300 hover:bg-slate-50/60 transition-all flex flex-col justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                          <span className="text-xs font-medium text-slate-600 truncate">{t('status.' + s.key)}</span>
                        </div>
                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="text-lg font-bold text-slate-900 font-mono">{s.count}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{pct}%</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3 text-right">
                <Link to="/master" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center justify-end gap-1">
                  <span>{t('dashboard.viewAll')}</span>
                  <IconArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Assets by Type */}
            <div className="card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2>{t('dashboard.byType')}</h2>
                  <span className="text-xs text-slate-400">{t('master.assetsCount')}</span>
                </div>

                <div className="space-y-3.5">
                  {data.by_type.map((x) => {
                    const pct = Math.round((x.count / maxType) * 100);
                    return (
                      <div key={x.type} className="flex items-center gap-3 text-sm">
                        <span className="w-24 text-xs font-medium text-slate-700 truncate">
                          {t('types.' + x.type)}
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 border border-slate-200/60">
                          <div
                            className="h-full rounded-full bg-brand-600 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono text-xs font-bold text-slate-800">
                          {x.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3 text-right">
                <Link to="/master" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center justify-end gap-1">
                  <span>{t('dashboard.viewAll')}</span>
                  <IconArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Locations & Audit Activity */}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 p-5 bg-slate-50/50">
              <div>
                <h2>{t('dashboard.byLocation')}</h2>
                <p className="text-xs text-slate-500">
                  {data.by_location.length} {t('common.location').toLowerCase()}
                </p>
              </div>

              {data.last_audit && (
                <div className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs border border-slate-200 text-slate-600 shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>
                    <strong className="text-slate-800">{t('dashboard.lastAudit')}:</strong> {data.last_audit.location_code} · {fmtDate(data.last_audit.closed_at)}
                  </span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">{t('common.location')}</th>
                    <th className="th">{t('dashboard.workstations')}</th>
                    <th className="th">{t('master.assets')}</th>
                    <th className="th">{t('dashboard.broken')}</th>
                    <th className="th text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.by_location.map((l) => (
                    <tr key={l.id} className="tr-hover">
                      <td className="td font-medium">
                        <span className="font-mono font-semibold text-slate-900">{l.code}</span>
                        <span className="ml-2 text-xs text-slate-500">{l.name}</span>
                      </td>
                      <td className="td font-mono">{l.workstations}</td>
                      <td className="td font-mono font-semibold">{l.assets}</td>
                      <td className="td">
                        {l.broken > 0 ? (
                          <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 border border-rose-200 font-mono">
                            {l.broken}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 font-mono">0</span>
                        )}
                      </td>
                      <td className="td text-right">
                        <Link
                          to={`/master`}
                          className="btn-ghost !py-1 !px-2.5 text-xs font-medium text-brand-600 hover:text-brand-700"
                        >
                          {t('common.view')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
