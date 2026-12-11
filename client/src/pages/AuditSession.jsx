import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  IconTrash,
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
          if (text === last && now - lastAt < 2500) return;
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
    <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-xl border-2 border-signal bg-black">
      <div id="camera-reader" className="w-full" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative h-48 w-48 rounded-lg border border-white/30">
          <div className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-signal" />
          <div className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-signal" />
          <div className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-signal" />
          <div className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-signal" />
          <div className="animate-laser absolute left-2 right-2 h-0.5 bg-signal" />
        </div>
      </div>
    </div>
  );
}

export default function AuditSession() {
  const { id } = useParams();
  const navigate = useNavigate();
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

  const remove = async () => {
    if (!window.confirm(t('scan.deleteConfirm'))) return;
    try {
      await api.delete(`/audits/${id}`);
      setCamera(false);
      toast(t('common.deleted'));
      navigate('/scan', { replace: true });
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
  const LastIcon = style?.Icon;
  const matched = session.counts.MATCHED;
  const pct = session.expected ? Math.min(100, Math.round((matched / session.expected) * 100)) : 0;
  const scans = session.scans.filter((s) => !filter || s.result === filter);

  return (
    <div className="space-y-6">
      {/* Header & Session Controls */}
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/scan"
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            <span>{t('common.back')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1>
              {t('scan.session')} #{session.id} ·{' '}
              <span className="font-mono">{session.location_code}</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                inProgress
                  ? 'border-signal/35 bg-signal-soft text-signal-ink'
                  : 'border-line-strong bg-surface-muted text-ink-secondary'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${inProgress ? 'bg-signal' : 'bg-ink-muted'}`} />
              <span>{inProgress ? t('scan.inProgress') : t('scan.completed')}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!inProgress && (
            <button
              type="button"
              className="btn-secondary !py-2 !px-3.5 text-xs font-semibold"
              onClick={exportExcel}
            >
              <IconDownload className="h-4 w-4" />
              <span>{t('scan.exportExcel')}</span>
            </button>
          )}
          {inProgress && can(user, 'startAudit') && (
            <button
              type="button"
              className="btn-danger !py-2 !px-3.5 text-xs font-semibold"
              onClick={close}
            >
              <IconClose className="h-4 w-4" />
              <span>{t('scan.closeSession')}</span>
            </button>
          )}
          {can(user, 'delete') && (
            <button
              type="button"
              className="btn-danger-soft !py-2 !px-3.5 text-xs font-semibold"
              onClick={remove}
              title={t('scan.deleteSession')}
            >
              <IconTrash className="h-4 w-4" />
              <span>{t('scan.deleteSession')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress & Filter Matrix */}
      <section className="card p-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="text-ink-secondary">
            {t('scan.progress')}: <span className="num font-mono font-bold text-ink">{matched}</span> /{' '}
            <span className="num font-mono text-ink">{session.expected}</span> {t('scan.expected')}
          </span>
          <span className="num font-mono text-sm font-bold text-signal">{pct}%</span>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
          <div
            className="h-full rounded-full bg-pine-600 transition-all duration-300 dark:bg-emerald-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('')}
            className={`cursor-pointer rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
              filter === ''
                ? 'border-ink bg-ink text-surface'
                : 'border-line bg-surface-muted/70 text-ink-secondary hover:border-line-strong hover:text-ink'
            }`}
          >
            {t('scan.allResults')} · <span className="num font-mono">{session.scans.length}</span>
          </button>
          {RESULTS.map((r) => {
            const conf = RESULT_STYLES[r] || RESULT_STYLES.MATCHED;
            const Icon = conf.Icon;
            const count = session.counts[r] || 0;
            const active = filter === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setFilter(active ? '' : r)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-all ${
                  active ? 'ring-2 ring-ink ring-offset-1 ring-offset-surface' : 'opacity-85 hover:opacity-100'
                } ${conf.chip}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>
                  {t(`scan.results.${r}`)} · <span className="num font-mono">{count}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Scanner Cockpit */}
      {inProgress && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Scanner Input & Camera Trigger */}
          <section className="card flex flex-col justify-between space-y-5 p-6">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <h2>{t('scan.cockpitTitle')}</h2>
                <span className="rounded-md border border-line bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                  {camera ? t('scan.cameraMode') : t('scan.keyboardMode')}
                </span>
              </div>
              <p className="mb-4 text-xs text-ink-muted">{t('scan.pressEnter')}</p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(code);
                  setCode('');
                }}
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
                  <IconScan className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                </div>
                <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
              </form>
            </div>

            <div>
              <button
                type="button"
                className="btn-secondary w-full !min-h-[42px] text-xs font-semibold"
                onClick={() => setCamera(!camera)}
              >
                {camera ? <IconCameraOff className="h-4 w-4" /> : <IconCamera className="h-4 w-4" />}
                <span>{camera ? t('scan.stopCamera') : t('scan.camera')}</span>
              </button>
            </div>

            {camera && (
              <div className="border-t border-line pt-4">
                <Camera onCode={submit} onStop={() => setCamera(false)} />
              </div>
            )}
          </section>

          {/* Real-time Verification HUD */}
          <section
            key={last?.scan.id || 'idle'}
            data-testid="scan-result"
            data-result={last?.result || ''}
            className={`flex min-h-[210px] flex-col items-center justify-center rounded-xl border-2 p-6 text-center transition-colors ${
              style ? style.panel : 'border-dashed border-line-strong bg-surface-muted/40'
            }`}
          >
            {last ? (
              <div className="animate-fade space-y-2.5">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-current/20 bg-surface">
                  <LastIcon className="h-6 w-6" />
                </div>
                <div className="text-xl font-bold tracking-tight">
                  {t(`scan.results.${last.result}`)}
                </div>
                <div className="inline-block rounded-md border border-line-strong bg-surface px-3 py-1 font-mono text-sm font-semibold text-ink">
                  {last.code}
                </div>

                {last.asset && (
                  <div className="text-xs font-medium text-ink">
                    <span className="font-semibold">{last.asset.type_name}</span> ·{' '}
                    <span className="font-mono">{last.asset.workstation_code || t('asset.inStorage')}</span> ·{' '}
                    <span className="font-mono">{last.asset.location_code}</span>
                  </div>
                )}

                <p className="mx-auto max-w-xs text-xs opacity-90">
                  {t(`scan.messages.${last.result}`, { loc: last.asset?.location_code })}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-ink-muted">
                <IconScan className="mb-2.5 h-9 w-9 opacity-50" />
                <span className="text-xs font-medium">{t('scan.waiting')}</span>
              </div>
            )}
          </section>

          {/* Workstation Peripheral Bundle Strip */}
          {last?.bundle && last.bundle.length > 0 && (
            <section className="card col-span-full p-5">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  {t('scan.bundleTitle')}{' '}
                  <span className="tag-code ml-1">{last.asset?.workstation_code}</span>
                </h2>
                <span className="num font-mono text-xs text-ink-muted">
                  {t('scan.devicesCount', { n: last.bundle.length })}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {last.bundle.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-lg border p-3 text-xs transition-colors ${
                      b.asset_code === last.code
                        ? 'border-signal bg-signal-soft/60'
                        : 'border-line bg-surface-muted/40'
                    }`}
                  >
                    <div className="font-medium text-ink-secondary">{t('types.' + b.asset_type)}</div>
                    <div className="mt-0.5 font-mono font-semibold text-ink">{b.asset_code}</div>
                    <div className="mt-2">
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Scanned Assets Ledger */}
      <section className="card overflow-hidden">
        <div className="surface-strip flex items-center justify-between px-5 py-3.5">
          <div>
            <h2>{t('scan.scans')}</h2>
            <p className="num text-xs text-ink-muted">
              {scans.length} {t('scan.scannedAssets').toLowerCase()}
            </p>
          </div>
        </div>

        <div className="max-h-[500px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="th">{t('common.assetId')}</th>
                <th className="th">{t('common.type')}</th>
                <th className="th">{t('common.workstation')}</th>
                <th className="th">{t('scan.result')}</th>
                <th className="th text-right">{t('scan.time')}</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((s) => (
                <tr
                  key={s.id}
                  className={`tr-hover ${
                    s.id === flashId && s.result === 'MATCHED' ? 'animate-flashSuccess' : ''
                  }`}
                >
                  <td className="td">
                    <span className="font-mono font-semibold text-ink">{s.scanned_code}</span>
                  </td>
                  <td className="td font-medium text-ink-secondary">
                    {s.asset_type ? t('types.' + s.asset_type) : '-'}
                  </td>
                  <td className="td font-mono text-xs text-ink-secondary">{s.workstation_code || '-'}</td>
                  <td className="td">
                    <ResultBadge result={s.result} />
                  </td>
                  <td className="td num text-right font-mono text-xs text-ink-muted">
                    {s.result === 'MISSING' ? '-' : fmtDate(s.scanned_at)}
                  </td>
                </tr>
              ))}
              {!scans.length && (
                <tr>
                  <td className="td py-10 text-center text-ink-muted" colSpan={5}>
                    {t('common.noData')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
