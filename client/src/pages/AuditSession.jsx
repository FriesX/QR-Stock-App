import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { RESULT_STYLES, ResultBadge, StatusBadge } from '../components/Badges';
import { Skeleton, fmtDate } from '../components/ui';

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
    // the scanner is started once on mount; callbacks are intentionally captured at that time
  }, []);
  return <div id="camera-reader" className="mx-auto w-full max-w-xs overflow-hidden rounded-xl" />;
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
    () => api.get(`/audits/${id}`).then((r) => { setSession(r.data); return r.data; }),
    [id]
  );
  useEffect(() => { load(); }, [load]);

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

  if (!session) return <Skeleton className="h-96 w-full rounded-2xl" />;

  const style = last && RESULT_STYLES[last.result];
  const matched = session.counts.MATCHED;
  const pct = session.expected ? Math.min(100, Math.round((matched / session.expected) * 100)) : 0;
  const scans = session.scans.filter((s) => !filter || s.result === filter);

  return (
    <div className="space-y-5">
      <Link to="/scan" className="text-sm font-semibold text-indigo-600 hover:underline">← {t('common.back')}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>
          {t('scan.session')} #{session.id} · {session.location_code}{' '}
          <span className={`ml-2 rounded-full px-3 py-1 align-middle text-xs font-semibold ${inProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {inProgress ? t('scan.inProgress') : t('scan.completed')}
          </span>
        </h1>
        <div className="flex gap-2">
          {!inProgress && <button className="btn-accent" onClick={exportExcel}>⬇ {t('scan.exportExcel')}</button>}
          {inProgress && can(user, 'startAudit') && <button className="btn-danger" onClick={close}>{t('scan.closeSession')}</button>}
        </div>
      </div>

      <div className="card p-5">
        <div className="mb-2 flex justify-between text-sm font-semibold">
          <span>{t('scan.progress')}: {matched} / {session.expected} {t('scan.expected')}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-600 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {RESULTS.map((r) => (
            <button key={r} onClick={() => setFilter(filter === r ? '' : r)} className={`rounded-full px-3 py-1 text-xs font-bold transition hover:-translate-y-0.5 ${RESULT_STYLES[r].chip} ${filter === r ? 'ring-2 ring-indigo-500' : ''}`}>
              {t(`scan.results.${r}`)} · {session.counts[r]}
            </button>
          ))}
        </div>
      </div>

      {inProgress && (
        <div className="grid gap-5 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(code);
              setCode('');
            }}
            className="card space-y-4 p-5"
          >
            <input
              ref={input}
              className="input !py-4 text-center font-mono text-lg"
              placeholder={t('scan.placeholder')}
              aria-label={t('scan.placeholder')}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoFocus
            />
            <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
            <button type="button" className="btn-ghost" onClick={() => setCamera(!camera)}>
              📷 {camera ? t('scan.stopCamera') : t('scan.camera')}
            </button>
            {camera && <Camera onCode={submit} onStop={() => setCamera(false)} />}
          </form>

          <div
            key={last?.scan.id || 'idle'}
            data-testid="scan-result"
            data-result={last?.result || ''}
            className={`animate-pop grid min-h-48 place-items-center rounded-2xl bg-gradient-to-br p-6 text-center shadow-soft ${style ? `${style.bg} ${last.result === 'DUPLICATE' ? 'text-slate-800' : 'text-white'}` : 'from-slate-100 to-slate-200 text-slate-400'}`}
          >
            {last ? (
              <div>
                <div className="text-5xl">{style.icon}</div>
                <div className="mt-2 text-3xl font-extrabold tracking-wide">{t(`scan.results.${last.result}`)}</div>
                <div className="mt-1 font-mono text-lg">{last.code}</div>
                {last.asset && (
                  <div className="mt-1 text-sm opacity-90">
                    {last.asset.type_name} · {last.asset.workstation_code || t('asset.inStorage')} · {last.asset.location_code}
                  </div>
                )}
                <div className="mt-2 text-sm opacity-90">
                  {t(`scan.messages.${last.result}`, { loc: last.asset?.location_code })}
                </div>
              </div>
            ) : (
              <div className="text-lg font-semibold">{t('scan.waiting')}</div>
            )}
          </div>

          {last?.bundle && last.bundle.length > 0 && (
            <div className="card col-span-full p-4 bg-white/80">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t('scan.bundleTitle')} ({last.asset?.workstation_code})
                </span>
                <span className="text-xs text-slate-400">{last.bundle.length} devices</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {last.bundle.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-lg border p-2 text-xs transition ${b.asset_code === last.code ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-200' : 'border-slate-200 bg-white'}`}
                  >
                    <div className="font-semibold text-slate-600">{t('types.' + b.asset_type)}</div>
                    <div className="font-mono font-bold text-slate-800">{b.asset_code}</div>
                    <div className="mt-1">
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <h2 className="p-5 pb-2">{t('scan.scans')}</h2>
        <div className="max-h-[480px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-white/90 backdrop-blur">
              <tr>
                <th className="th">{t('common.assetId')}</th>
                <th className="th">{t('common.type')}</th>
                <th className="th">{t('common.workstation')}</th>
                <th className="th">{t('scan.result')}</th>
                <th className="th">{t('scan.time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scans.map((s) => (
                <tr key={s.id} className={`tr-hover ${s.id === flashId && s.result === 'MATCHED' ? 'animate-flash' : ''}`}>
                  <td className="td font-mono font-semibold">{s.scanned_code}</td>
                  <td className="td">{s.asset_type ? t('types.' + s.asset_type) : '-'}</td>
                  <td className="td">{s.workstation_code || '-'}</td>
                  <td className="td"><ResultBadge result={s.result} /></td>
                  <td className="td text-slate-500">{s.result === 'MISSING' ? '-' : fmtDate(s.scanned_at)}</td>
                </tr>
              ))}
              {!scans.length && <tr><td className="td text-center text-slate-400" colSpan={5}>{t('common.noData')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
