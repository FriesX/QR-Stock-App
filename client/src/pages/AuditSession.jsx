import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { RESULT_STYLES, ResultBadge, StatusBadge } from '../components/Badges';
import { Skeleton, fmtDate } from '../components/ui';
import {
  IconScan,
  IconCamera,
  IconCameraOff,
  IconDownload,
  IconClose,
  IconChevronLeft,
} from '../components/Icons';

const RESULTS = ['MATCHED', 'UNKNOWN', 'MISMATCH_LOC', 'DUPLICATE', 'MISSING'];

function Camera({ onCode, onStop }) {
  useEffect(() => {
    const scanner = new Html5Qrcode('camera-reader');
    let last = '';
    let lastAt = 0;
    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text) => {
          const now = Date.now();
          if (text === last && now - lastAt < 2500) return; // ignore repeated reads of the same label
          last = text;
          lastAt = now;
          onCode(text);
        },
        () => {}
      )
      .catch(() => onStop());
    return () => {
      scanner.isScanning ? scanner.stop().then(() => scanner.clear()).catch(() => {}) : scanner.clear();
    };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-xl border-2 border-brand-500 bg-black shadow-md">
      <div id="camera-reader" className="w-full" />
      {/* Viewfinder Target Reticle Overlay */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative h-48 w-48 border-2 border-brand-400/80 rounded-xl">
          <div className="absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-brand-400" />
          <div className="absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 border-brand-400" />
          <div className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-brand-400" />
          <div className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-brand-400" />
          <div className="absolute left-2 right-2 h-0.5 bg-brand-400/80 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-laser" />
        </div>
      </div>
    </div>
  );
}

export default function AuditSession() {
  const { id } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const [session, setSession] = useState(null);
  const [last, setLast] = useState(null);
  const [code, setCode] = useState('');
  const [camera, setCamera] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const [filter, setFilter] = useState('');
  const input = useRef(null);
  const inProgress = session?.status === 'In Progress';

  const load = useCallback(
    () =>
      api.get(`/audits/${id}`).then((r) => {
        setSession(r.data);
        return r.data;
      }),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Keep the cursor in the scan field for keyboard-wedge scanners.
  useEffect(() => {
    if (!inProgress) return;
    input.current?.focus();
    const iv = setInterval(() => {
      const tag = document.activeElement?.tagName;
      if (!['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)) input.current?.focus();
    }, 800);
    return () => clearInterval(iv);
  }, [inProgress]);

  const submit = useCallback(
    async (raw) => {
      const value = String(raw).trim();
      if (!value) return;
      try {
        const { data } = await api.post(`/audits/${id}/scan`, { code: value });
        setLast({ ...data, code: value });
        setFlashId(data.scan.id);
        await load();
      } catch (err) {
        toast(errorMessage(err), 'error');
      }
    },
    [id, load, toast]
  );

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit(code);
      setCode('');
    }
  };

  const close = async () => {
    if (!window.confirm(t('scan.closeConfirm'))) return;
    try {
      const { data } = await api.post(`/audits/${id}/close`);
      setCamera(false);
      toast(t('scan.closed', { n: data.missing }));
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const exportExcel = async () => {
    try {
      const r = await api.get(`/audits/${id}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-${session.location_code}-${session.id}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  if (!session) return <Skeleton className="h-96 w-full rounded-xl" />;

  const style = last && (RESULT_STYLES[last.result] || RESULT_STYLES.MATCHED);
  const matched = session.counts.MATCHED;
  const pct = session.expected ? Math.min(100, Math.round((matched / session.expected) * 100)) : 0;
  const scans = session.scans.filter((s) => !filter || s.result === filter);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Status Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
        <div>
          <Link
            to="/scan"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-2"
          >
            <IconChevronLeft className="w-3.5 h-3.5" />
            <span>{t('common.back')}</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-lg md:text-xl">
              {t('scan.session')} #{session.id} · <span className="font-mono">{session.location_code}</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                inProgress
                  ? 'bg-brand-50 text-brand-700 border border-brand-200'
                  : 'bg-slate-100 text-slate-700 border border-slate-300'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${inProgress ? 'bg-brand-500' : 'bg-slate-500'}`} />
              {inProgress ? t('scan.inProgress') : t('scan.completed')}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {!inProgress && (
            <button
              type="button"
              className="btn-secondary !py-2 !px-3 text-xs flex items-center gap-1.5"
              onClick={exportExcel}
            >
              <IconDownload className="w-4 h-4" />
              <span>{t('scan.exportExcel')}</span>
            </button>
          )}
          {inProgress && can(user, 'startAudit') && (
            <button
              type="button"
              className="btn-danger !py-2 !px-3 text-xs flex items-center gap-1.5"
              onClick={close}
            >
              <IconClose className="w-4 h-4" />
              <span>{t('scan.closeSession')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Audit Progress HUD */}
      <div className="card p-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between text-xs font-semibold">
          <span className="text-slate-700">
            {t('scan.progress')}: <span className="font-mono text-slate-900 font-bold">{matched}</span> /{' '}
            <span className="font-mono text-slate-900">{session.expected}</span> {t('scan.expected')}
          </span>
          <span className="font-mono font-bold text-brand-700">{pct}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 border border-slate-200/80">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Result Category Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
              filter === ''
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('scan.allResults')} · {session.scans.length}
          </button>
          {RESULTS.map((r) => {
            const conf = RESULT_STYLES[r] || RESULT_STYLES.MATCHED;
            const count = session.counts[r] || 0;
            const active = filter === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setFilter(active ? '' : r)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'ring-2 ring-slate-900 shadow-xs'
                    : 'opacity-85 hover:opacity-100'
                } ${conf.chip}`}
              >
                <span>{conf.icon}</span>
                <span>
                  {t(`scan.results.${r}`)} · {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Scanner Cockpit */}
      {inProgress && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Scanner Input & Camera Controls */}
          <div className="card p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="label !mb-0">{t('scan.cockpitTitle')}</span>
                <span className="text-[11px] text-slate-400">
                  {camera ? t('scan.cameraMode') : t('scan.keyboardMode')}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">{t('scan.pressEnter')}</p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(code);
                  setCode('');
                }}
                className="space-y-4"
              >
                <div className="relative">
                  <input
                    ref={input}
                    className="input !py-3.5 !pl-11 font-mono text-base font-semibold tracking-wide"
                    placeholder={t('scan.placeholder')}
                    aria-label={t('scan.placeholder')}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={onKeyDown}
                    autoComplete="off"
                    autoFocus
                  />
                  <IconScan className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                </div>
                <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
              </form>
            </div>

            <div className="pt-2">
              <button
                type="button"
                className={`btn-secondary w-full flex items-center justify-center gap-2 !py-2.5 text-xs font-semibold ${
                  camera ? 'bg-slate-100 text-slate-800' : ''
                }`}
                onClick={() => setCamera(!camera)}
              >
                {camera ? <IconCameraOff className="w-4 h-4" /> : <IconCamera className="w-4 h-4" />}
                <span>{camera ? t('scan.stopCamera') : t('scan.camera')}</span>
              </button>
            </div>

            {camera && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <Camera onCode={submit} onStop={() => setCamera(false)} />
              </div>
            )}
          </div>

          {/* Real-time Scan Feedback Cockpit Card */}
          <div
            key={last?.scan.id || 'idle'}
            data-testid="scan-result"
            data-result={last?.result || ''}
            className={`card flex min-h-[200px] flex-col items-center justify-center p-6 text-center border-2 transition-all ${
              style ? `${style.chip} ${style.border}` : 'bg-slate-50/70 border-dashed border-slate-300'
            }`}
          >
            {last ? (
              <div className="animate-fade">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white shadow-xs text-xl mb-3">
                  {style.icon}
                </div>
                <div className="text-xl font-bold tracking-tight">
                  {t(`scan.results.${last.result}`)}
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-900 bg-white/70 px-3 py-1 rounded-md inline-block border border-slate-200">
                  {last.code}
                </div>

                {last.asset && (
                  <div className="mt-2 text-xs font-medium text-slate-700">
                    <span className="font-semibold">{last.asset.type_name}</span> ·{' '}
                    <span>{last.asset.workstation_code || t('asset.inStorage')}</span> ·{' '}
                    <span>{last.asset.location_code}</span>
                  </div>
                )}

                <div className="mt-2 text-xs text-slate-600 max-w-xs mx-auto">
                  {t(`scan.messages.${last.result}`, { loc: last.asset?.location_code })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400">
                <IconScan className="w-10 h-10 mb-2 opacity-50" />
                <span className="text-xs font-medium">{t('scan.waiting')}</span>
              </div>
            )}
          </div>

          {/* Connected Workstation Peripherals Bundle */}
          {last?.bundle && last.bundle.length > 0 && (
            <div className="card col-span-full p-5 border-slate-200 bg-slate-50/50">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t('scan.bundleTitle')} ({last.asset?.workstation_code})
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {last.bundle.length} devices
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {last.bundle.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-lg border p-3 text-xs transition-all ${
                      b.asset_code === last.code
                        ? 'border-brand-500 bg-white ring-2 ring-brand-200 shadow-xs'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="font-semibold text-slate-700">{t('types.' + b.asset_type)}</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">{b.asset_code}</div>
                    <div className="mt-2">
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Scanned Assets Log Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h2>{t('scan.scans')}</h2>
            <p className="text-xs text-slate-500">
              {scans.length} {t('scan.scannedAssets').toLowerCase()}
            </p>
          </div>
        </div>

        <div className="max-h-[500px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10 border-b border-slate-200">
              <tr>
                <th className="th">{t('common.assetId')}</th>
                <th className="th">{t('common.type')}</th>
                <th className="th">{t('common.workstation')}</th>
                <th className="th">{t('scan.result')}</th>
                <th className="th text-right">{t('scan.time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scans.map((s) => (
                <tr
                  key={s.id}
                  className={`tr-hover ${
                    s.id === flashId && s.result === 'MATCHED' ? 'animate-flashSuccess' : ''
                  }`}
                >
                  <td className="td font-mono font-bold text-slate-900">{s.scanned_code}</td>
                  <td className="td font-medium text-slate-700">
                    {s.asset_type ? t('types.' + s.asset_type) : '-'}
                  </td>
                  <td className="td font-mono text-xs">{s.workstation_code || '-'}</td>
                  <td className="td">
                    <ResultBadge result={s.result} />
                  </td>
                  <td className="td text-right text-xs text-slate-500">
                    {s.result === 'MISSING' ? '-' : fmtDate(s.scanned_at)}
                  </td>
                </tr>
              ))}
              {!scans.length && (
                <tr>
                  <td className="td text-center text-slate-400 py-8" colSpan={5}>
                    {t('common.noData')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
