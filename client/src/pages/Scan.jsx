import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { TableSkeleton, fmtDate, EmptyState } from '../components/ui';
import { IconScan, IconLocation, IconChevronRight, IconTrash } from '../components/Icons';

export default function Scan() {
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(null);
  const [locations, setLocations] = useState([]);
  const [locationId, setLocationId] = useState('');

  useEffect(() => {
    api.get('/audits').then((r) => setSessions(r.data));
    api.get('/locations').then((r) => {
      setLocations(r.data);
      if (r.data[0]) setLocationId(String(r.data[0].id));
    });
  }, []);

  const start = async () => {
    try {
      const { data } = await api.post('/audits', { location_id: locationId });
      navigate(`/scan/${data.id}`);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const remove = async (s) => {
    if (!window.confirm(t('scan.deleteConfirm'))) return;
    try {
      await api.delete(`/audits/${s.id}`);
      toast(t('common.deleted'));
      setSessions((prev) => (prev ? prev.filter((item) => item.id !== s.id) : prev));
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-line pb-5">
        <h1>{t('scan.title')}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t('scan.subtitle')}</p>
      </div>

      {/* Start New Audit Session Panel */}
      {can(user, 'startAudit') && (
        <section className="card p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-lg flex-1">
              <h2 className="text-base font-semibold text-ink">{t('scan.newSession')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{t('scan.startHint')}</p>
              <div className="mt-4 max-w-sm">
                <label className="block">
                  <span className="label">{t('scan.selectLocation')}</span>
                  <div className="relative">
                    <select
                      className="input !pl-9 text-sm font-medium"
                      value={locationId}
                      onChange={(e) => setLocationId(e.target.value)}
                    >
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.code} – {l.name}
                        </option>
                      ))}
                    </select>
                    <IconLocation className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  </div>
                </label>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary !min-h-[42px] shrink-0 !px-5 text-sm font-semibold"
              onClick={start}
              disabled={!locationId}
            >
              <IconScan className="h-4 w-4" />
              <span>{t('scan.startAudit')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Audit Sessions Ledger */}
      <section className="card overflow-hidden">
        <div className="surface-strip flex items-center justify-between px-5 py-3.5">
          <h2>{t('scan.sessions')}</h2>
          <span className="num font-mono text-xs text-ink-muted">
            {sessions ? `${sessions.length} ${t('common.rows')}` : ''}
          </span>
        </div>

        {!sessions ? (
          <TableSkeleton cols={6} rows={5} />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={IconScan}
            title={t('common.noData')}
            description={t('scan.emptySessions')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">#</th>
                  <th className="th">{t('common.location')}</th>
                  <th className="th">{t('common.status')}</th>
                  <th className="th">{t('scan.startedBy')}</th>
                  <th className="th">{t('common.date')}</th>
                  <th className="th">MATCHED / MISSING</th>
                  <th className="th text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const matched = s.counts?.MATCHED || 0;
                  const missing = s.counts?.MISSING || 0;
                  const total = matched + missing || 1;
                  const pct = Math.round((matched / total) * 100);
                  const completed = s.status === 'Completed';

                  return (
                    <tr key={s.id} className="tr-hover">
                      <td className="td num font-mono font-semibold text-ink">#{s.id}</td>
                      <td className="td">
                        <span className="tag-code">{s.location_code}</span>
                      </td>
                      <td className="td">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
                            completed
                              ? 'border-pine-600/25 bg-pine-50 text-pine-700 dark:border-pine-500/35 dark:bg-pine-500/15 dark:text-emerald-300'
                              : 'border-signal/35 bg-signal-soft text-signal-ink'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              completed ? 'bg-pine-600 dark:bg-emerald-400' : 'bg-signal'
                            }`}
                          />
                          <span>{completed ? t('scan.completed') : t('scan.inProgress')}</span>
                        </span>
                      </td>
                      <td className="td font-medium text-ink">{s.started_by_name}</td>
                      <td className="td num font-mono text-xs text-ink-muted">{fmtDate(s.started_at)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-pine-600 dark:bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="num font-mono text-xs font-semibold text-ink">
                            {matched} / {missing}
                          </span>
                        </div>
                      </td>
                      <td className="td text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/scan/${s.id}`}
                            className="btn-secondary !min-h-[32px] !px-3 !py-1 text-xs font-semibold"
                          >
                            <span>{t('scan.open')}</span>
                            <IconChevronRight className="h-3.5 w-3.5" />
                          </Link>
                          {can(user, 'delete') && (
                            <button
                              type="button"
                              className="btn-ghost !min-h-[32px] !p-1.5 text-ink-muted hover:text-crimson-600 dark:hover:text-red-400"
                              onClick={() => remove(s)}
                              title={t('scan.deleteSession')}
                              aria-label={t('scan.deleteSession')}
                            >
                              <IconTrash className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
