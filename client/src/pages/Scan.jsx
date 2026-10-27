import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { TableSkeleton, fmtDate, EmptyState } from '../components/ui';
import {
  IconScan,
  IconLocation,
  IconChevronRight,
} from '../components/Icons';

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-5">
        <h1>{t('scan.title')}</h1>
        <p className="mt-1 text-xs text-slate-500">{t('scan.subtitle')}</p>
      </div>

      {/* Start Audit Card for Technicians / Admins */}
      {can(user, 'startAudit') && (
        <div className="card p-5 border-brand-200/80 bg-brand-50/20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-md">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                {t('scan.startAudit')}
              </span>
              <p className="mt-1 text-xs text-slate-600">
                Pilih lokasi atau lantai gedung untuk memulai sesi stock opname baru.
              </p>
              <div className="mt-3">
                <label className="block">
                  <span className="label">{t('scan.selectLocation')}</span>
                  <div className="relative">
                    <select
                      className="input !pl-9 text-xs font-semibold"
                      value={locationId}
                      onChange={(e) => setLocationId(e.target.value)}
                    >
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.code} – {l.name}
                        </option>
                      ))}
                    </select>
                    <IconLocation className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                </label>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary !py-2.5 !px-5 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shrink-0"
              onClick={start}
              disabled={!locationId}
            >
              <IconScan className="w-4 h-4" />
              <span>{t('scan.startAudit')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Audit Sessions Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h2>{t('scan.sessions')}</h2>
            <p className="text-xs text-slate-500">
              {sessions ? `${sessions.length} ${t('scan.sessions').toLowerCase()}` : ''}
            </p>
          </div>
        </div>

        {!sessions ? (
          <TableSkeleton cols={6} rows={5} />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={IconScan}
            title={t('common.noData')}
            description="Belum ada sesi audit stock opname yang tercatat."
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
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => {
                  const matched = s.counts?.MATCHED || 0;
                  const missing = s.counts?.MISSING || 0;
                  const total = matched + missing || 1;
                  const pct = Math.round((matched / total) * 100);

                  return (
                    <tr key={s.id} className="tr-hover">
                      <td className="td font-mono font-bold text-slate-900">#{s.id}</td>
                      <td className="td font-semibold text-slate-800">
                        <span className="font-mono">{s.location_code}</span>
                      </td>
                      <td className="td">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            s.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-brand-50 text-brand-700 border border-brand-200 animate-pulse'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              s.status === 'Completed' ? 'bg-emerald-500' : 'bg-brand-500'
                            }`}
                          />
                          {s.status === 'Completed' ? t('scan.completed') : t('scan.inProgress')}
                        </span>
                      </td>
                      <td className="td text-slate-700 font-medium">{s.started_by_name}</td>
                      <td className="td text-xs text-slate-500">{fmtDate(s.started_at)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100 border border-slate-200">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            {matched} / {missing}
                          </span>
                        </div>
                      </td>
                      <td className="td text-right">
                        <Link
                          to={`/scan/${s.id}`}
                          className="btn-secondary !py-1.5 !px-3 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <span>{t('scan.open')}</span>
                          <IconChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
