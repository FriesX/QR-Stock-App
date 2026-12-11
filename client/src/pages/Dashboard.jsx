import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useI18n } from '../i18n';
import { useAuth, can } from '../AuthContext';
import { CardsSkeleton, Skeleton, fmtDate } from '../components/ui';
import {
  IconBox,
  IconWorkstation,
  IconAlertTriangle,
  IconTickets,
  IconScan,
  IconLocation,
  IconArrowUpRight,
  IconClock,
} from '../components/Icons';

export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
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
  const totalAssetsCount = data ? data.assets || 1 : 1;

  const statusItems = data
    ? [
        {
          key: 'Up Running',
          count: data.up_running || 0,
          bar: 'bg-pine-600 dark:bg-emerald-500',
          dot: 'bg-pine-600 dark:bg-emerald-400',
        },
        {
          key: 'New',
          count: data.new || 0,
          bar: 'bg-cobalt-600 dark:bg-blue-500',
          dot: 'bg-cobalt-600 dark:bg-blue-400',
        },
        {
          key: 'Repaired',
          count: data.repaired || 0,
          bar: 'bg-teal-600 dark:bg-teal-400',
          dot: 'bg-teal-600 dark:bg-teal-400',
        },
        {
          key: 'Broken',
          count: data.broken || 0,
          bar: 'bg-crimson-600 dark:bg-red-500',
          dot: 'bg-crimson-600 dark:bg-red-400',
        },
        {
          key: 'Replaced',
          count: data.replaced || 0,
          bar: 'bg-ink-muted',
          dot: 'bg-ink-muted',
        },
      ]
    : [];

  const operationalRate =
    data && data.assets > 0
      ? Math.round((((data.up_running || 0) + (data.new || 0) + (data.repaired || 0)) / data.assets) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header & Scope Controls */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>{t('dashboard.title')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('dashboard.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              aria-label={t('dashboard.filterLocation')}
              className="input !w-auto !py-2 !pl-9 !pr-8 text-xs font-medium cursor-pointer"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">
                {t('common.all')} – {t('common.location')}
              </option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} – {l.name}
                </option>
              ))}
            </select>
            <IconLocation className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          </div>

          {can(user, 'scan') && (
            <Link to="/scan" className="btn-primary !py-2 !px-3.5 text-xs font-semibold">
              <IconScan className="h-4 w-4" />
              <span>{t('dashboard.startAudit')}</span>
            </Link>
          )}
        </div>
      </div>

      {!data ? (
        <>
          <CardsSkeleton n={4} />
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-7" />
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-5" />
          </div>
        </>
      ) : (
        <>
          {/* Unified Operations Ledger Strip (Single band divided by crisp hairlines) */}
          <div className="card grid grid-cols-1 divide-y divide-line overflow-hidden sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <Link
              to={locationId ? `/master?location_id=${locationId}` : '/master'}
              className="group flex flex-col justify-between p-5 transition-colors hover:bg-surface-muted/45 sm:border-b sm:border-r sm:border-line lg:border-b-0 lg:border-r-0"
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-xs font-medium text-ink-secondary">{t('dashboard.totalAssets')}</span>
                <IconBox className="h-4 w-4" />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="num font-mono text-3xl font-semibold tracking-tight text-ink">
                  {data.assets}
                </span>
                <span className="num font-mono text-xs font-medium text-pine-700 dark:text-emerald-400">
                  {operationalRate}% OK
                </span>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-signal">
                <span>
                  {t('common.view')} {t('master.assets')}
                </span>
                <IconArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>

            <Link
              to="/master?tab=workstations"
              className="group flex flex-col justify-between p-5 transition-colors hover:bg-surface-muted/45 sm:border-b sm:border-line lg:border-b-0"
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-xs font-medium text-ink-secondary">{t('dashboard.workstations')}</span>
                <IconWorkstation className="h-4 w-4" />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="num font-mono text-3xl font-semibold tracking-tight text-ink">
                  {data.workstations}
                </span>
                <span className="num font-mono text-xs text-ink-muted">
                  {Math.max(0, data.workstations - data.incomplete)} {t('master.complete')}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-signal">
                <span>
                  {t('common.view')} {t('master.workstations')}
                </span>
                <IconArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>

            <Link
              to="/master?tab=workstations"
              className="group flex flex-col justify-between p-5 transition-colors hover:bg-surface-muted/45 sm:border-r sm:border-line lg:border-r-0"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">{t('dashboard.incomplete')}</span>
                <IconAlertTriangle
                  className={`h-4 w-4 ${
                    data.incomplete > 0 ? 'text-ochre-600 dark:text-amber-400' : 'text-ink-muted'
                  }`}
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span
                  className={`num font-mono text-3xl font-semibold tracking-tight ${
                    data.incomplete > 0 ? 'text-ochre-700 dark:text-amber-300' : 'text-ink'
                  }`}
                >
                  {data.incomplete}
                </span>
                {data.incomplete > 0 && (
                  <span className="rounded-md border border-ochre-600/25 bg-ochre-50 px-2 py-0.5 text-[11px] font-medium text-ochre-700 dark:border-ochre-500/35 dark:bg-ochre-500/15 dark:text-amber-300">
                    {t('master.incomplete')}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-signal">
                <span>{data.incomplete > 0 ? t('master.incomplete') : t('master.complete')}</span>
                <IconArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>

            <Link
              to="/tickets"
              className="group flex flex-col justify-between p-5 transition-colors hover:bg-surface-muted/45"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">{t('dashboard.openTickets')}</span>
                <IconTickets
                  className={`h-4 w-4 ${
                    data.open_tickets > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-ink-muted'
                  }`}
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span
                  className={`num font-mono text-3xl font-semibold tracking-tight ${
                    data.open_tickets > 0 ? 'text-crimson-700 dark:text-red-300' : 'text-ink'
                  }`}
                >
                  {data.open_tickets}
                </span>
                {data.open_tickets > 0 && (
                  <span className="rounded-md border border-crimson-600/25 bg-crimson-50 px-2 py-0.5 text-[11px] font-medium text-crimson-700 dark:border-crimson-500/35 dark:bg-crimson-500/15 dark:text-red-300">
                    {t('tickets.openOnly')}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-signal">
                <span>{t('nav.tickets')}</span>
                <IconArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>
          </div>

          {/* Asymmetric Telemetry Row: Status Distribution (7 cols) + Hardware Type Breakdown (5 cols) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Status Telemetry */}
            <section className="card flex flex-col justify-between p-6 lg:col-span-7">
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2>{t('dashboard.statusChart')}</h2>
                  <span className="num font-mono text-xs text-ink-muted">
                    {data.assets} {t('master.assetsFound')}
                  </span>
                </div>

                {/* Proportional Health Meter */}
                <div className="mb-6 flex h-3 overflow-hidden rounded-full bg-surface-muted">
                  {statusItems.map((s) => {
                    const pct = data.assets ? (s.count / totalAssetsCount) * 100 : 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={s.key}
                        className={`h-full transition-all duration-300 ${s.bar}`}
                        style={{ width: `${pct}%` }}
                        title={`${t('status.' + s.key)}: ${s.count} (${pct.toFixed(1)}%)`}
                      />
                    );
                  })}
                </div>

                {/* Interactive Status Ledger Rows */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {statusItems.map((s) => {
                    const pct = data.assets ? Math.round((s.count / totalAssetsCount) * 100) : 0;
                    const qs = new URLSearchParams();
                    qs.set('status', s.key);
                    if (locationId) qs.set('location_id', locationId);
                    return (
                      <Link
                        key={s.key}
                        to={`/master?${qs.toString()}`}
                        className="group flex flex-col justify-between rounded-lg border border-line bg-surface-muted/35 p-3 transition-colors hover:border-line-strong hover:bg-surface-muted/75"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full shrink-0 ${s.dot}`} />
                          <span className="truncate text-xs font-medium text-ink-secondary group-hover:text-ink">
                            {t('status.' + s.key)}
                          </span>
                        </div>
                        <div className="num mt-2.5 flex items-baseline justify-between font-mono">
                          <span className="text-lg font-semibold text-ink">{s.count}</span>
                          <span className="text-[11px] text-ink-muted">{pct}%</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex justify-end border-t border-line pt-3.5">
                <Link
                  to={locationId ? `/master?location_id=${locationId}` : '/master'}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-signal hover:underline"
                >
                  <span>{t('dashboard.viewAll')}</span>
                  <IconArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* Assets by Hardware Type */}
            <section className="card flex flex-col justify-between p-6 lg:col-span-5">
              <div>
                <div className="mb-5 flex items-center justify-between gap-2">
                  <h2>{t('dashboard.byType')}</h2>
                  <span className="text-xs text-ink-muted">{t('master.assetsCount')}</span>
                </div>

                <div className="space-y-4">
                  {data.by_type.map((x) => {
                    const pct = Math.round((x.count / maxType) * 100);
                    const qs = new URLSearchParams();
                    qs.set('type', x.type);
                    if (locationId) qs.set('location_id', locationId);
                    return (
                      <Link
                        key={x.type}
                        to={`/master?${qs.toString()}`}
                        className="group block space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink-secondary group-hover:text-ink">
                            {t('types.' + x.type)}
                          </span>
                          <span className="num font-mono font-semibold text-ink">{x.count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className="h-full rounded-full bg-ink transition-all duration-300 group-hover:bg-signal"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex justify-end border-t border-line pt-3.5">
                <Link
                  to={locationId ? `/master?location_id=${locationId}` : '/master'}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-signal hover:underline"
                >
                  <span>{t('dashboard.viewAll')}</span>
                  <IconArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          </div>

          {/* Floor & Storage Inventory Ledger */}
          <section className="card overflow-hidden">
            <div className="surface-strip flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2>{t('dashboard.byLocation')}</h2>
                <p className="num mt-0.5 text-xs text-ink-muted">
                  {data.by_location.length} {t('common.location').toLowerCase()}
                </p>
              </div>

              {data.last_audit && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink-secondary">
                  <IconClock className="h-3.5 w-3.5 text-pine-600 dark:text-emerald-400" />
                  <span>
                    <strong className="font-semibold text-ink">{t('dashboard.lastAudit')}:</strong>{' '}
                    <span className="font-mono font-semibold">{data.last_audit.location_code}</span> ·{' '}
                    {fmtDate(data.last_audit.closed_at)}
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
                <tbody>
                  {data.by_location.map((l) => (
                    <tr key={l.id} className="tr-hover">
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <span className="tag-code">{l.code}</span>
                          <span className="font-medium text-ink">{l.name}</span>
                        </div>
                      </td>
                      <td className="td num font-mono text-ink">{l.workstations}</td>
                      <td className="td num font-mono font-semibold text-ink">{l.assets}</td>
                      <td className="td">
                        {l.broken > 0 ? (
                          <span className="num inline-flex items-center rounded-md border border-crimson-600/25 bg-crimson-50 px-2 py-0.5 font-mono text-xs font-semibold text-crimson-700 dark:border-crimson-500/35 dark:bg-crimson-500/15 dark:text-red-300">
                            {l.broken}
                          </span>
                        ) : (
                          <span className="num font-mono text-xs text-ink-muted">0</span>
                        )}
                      </td>
                      <td className="td text-right">
                        <Link
                          to={`/master?location_id=${l.id}`}
                          className="btn-ghost !min-h-[30px] !px-2.5 !py-1 text-xs font-semibold text-signal hover:text-signal-hover"
                        >
                          <span>{t('common.view')}</span>
                          <IconArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
