import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/Badges';
import { Field, Skeleton, fmtDate } from '../components/ui';

const MAX_BYTES = 10 * 1024 * 1024;
const OK_EXT = /\.(png|jpe?g)$/i;

/** Validate files client-side (server enforces the same rules). */
export function validateFiles(files, t) {
  for (const f of files) {
    if (!OK_EXT.test(f.name)) return t('asset.fileType');
    if (f.size > MAX_BYTES) return t('asset.fileTooBig');
  }
  return null;
}

function Attachment({ att }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let href;
    api.get(`/attachments/${att.id}`, { responseType: 'blob' }).then((r) => {
      href = URL.createObjectURL(r.data);
      setUrl(href);
    });
    return () => href && URL.revokeObjectURL(href);
  }, [att.id]);
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" title={att.original_name}>
      <img src={url} alt={att.original_name} className="h-20 w-20 rounded-lg object-cover shadow transition hover:scale-105" />
    </a>
  ) : (
    <Skeleton className="h-20 w-20" />
  );
}

function TicketCard({ ticket, canEdit, onChanged }) {
  const { t } = useI18n();
  const toast = useToast();
  const [resolution, setResolution] = useState(ticket.resolution || '');
  const [restore, setRestore] = useState(true);
  const [files, setFiles] = useState([]);

  const send = async (resolve) => {
    const err = validateFiles(files, t);
    if (err) return toast(err, 'error');
    const fd = new FormData();
    fd.append('resolution', resolution);
    if (resolve) {
      fd.append('status', 'Resolved');
      fd.append('restore', String(restore));
    }
    files.forEach((f) => fd.append('files', f));
    try {
      await api.patch(`/tickets/${ticket.id}`, fd);
      toast(t('common.saved'));
      setFiles([]);
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white/60 p-4">
      <div className="mb-2 flex items-center justify-between">
        <StatusBadge status={ticket.status} />
        <span className="text-xs text-slate-500">
          #{ticket.id} · {fmtDate(ticket.created_at)} · {ticket.created_by_name}
        </span>
      </div>
      <p className="whitespace-pre-wrap text-sm">{ticket.issue_notes}</p>
      {ticket.attachments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {ticket.attachments.map((a) => <Attachment key={a.id} att={a} />)}
        </div>
      )}
      {ticket.resolution && ticket.status === 'Resolved' && (
        <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">{ticket.resolution}</p>
      )}
      {canEdit && ticket.status === 'Open' && (
        <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
          <Field label={t('asset.resolution')}>
            <textarea className="input" rows={2} value={resolution} onChange={(e) => setResolution(e.target.value)} />
          </Field>
          <input type="file" multiple accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="input" onChange={(e) => setFiles([...e.target.files])} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={restore} onChange={(e) => setRestore(e.target.checked)} />
            {t('asset.restoreUp')}
          </label>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => send(false)}>{t('asset.update')}</button>
            <button className="btn-accent" onClick={() => send(true)}>{t('asset.resolve')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AssetDetail() {
  const { id } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const [asset, setAsset] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [newStatus, setNewStatus] = useState('');
  const [replacementId, setReplacementId] = useState('');
  const [missing, setMissing] = useState(false);

  const load = useCallback(() => {
    api.get(`/assets/${id}`).then((r) => { setAsset(r.data); setNewStatus(r.data.status); }).catch(() => setMissing(true));
  }, [id]);
  useEffect(() => { setAsset(null); load(); }, [load]);

  useEffect(() => {
    if (asset && newStatus === 'Replaced') {
      api.get('/assets', { params: { type: asset.asset_type } }).then((r) =>
        setCandidates(r.data.filter((a) => a.id !== asset.id && a.status !== 'Replaced'))
      );
    }
  }, [asset, newStatus]);

  if (missing) return <p className="card p-6">{t('common.noData')}</p>;
  if (!asset) return <Skeleton className="h-96 w-full rounded-2xl" />;

  const staff = can(user, 'changeStatus');

  const changeStatus = async () => {
    try {
      await api.patch(`/assets/${asset.id}/status`, { status: newStatus, replaced_by_id: newStatus === 'Replaced' ? replacementId : undefined });
      toast(t('asset.statusUpdated'));
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const openTicket = async (e) => {
    e.preventDefault();
    const err = validateFiles(files, t);
    if (err) return toast(err, 'error');
    const fd = new FormData();
    fd.append('issue_notes', notes);
    files.forEach((f) => fd.append('files', f));
    try {
      await api.post(`/assets/${asset.id}/tickets`, fd);
      toast(t('asset.ticketOpened'));
      setNotes('');
      setFiles([]);
      e.target.reset();
      load();
    } catch (er) {
      toast(errorMessage(er), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Link to="/master" className="text-sm font-semibold text-indigo-600 hover:underline">← {t('common.back')}</Link>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card flex flex-col items-center gap-4 p-6 lg:col-span-1">
          <div className="rounded-xl bg-white p-3 shadow-soft"><QRCodeSVG value={asset.asset_code} size={150} /></div>
          <div className="font-mono text-xl font-bold">{asset.asset_code}</div>
          <StatusBadge status={asset.status} />
        </div>
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4">{t('asset.identity')}</h2>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              [t('common.type'), t('types.' + asset.asset_type)],
              [t('common.serial'), asset.serial_number],
              [t('common.location'), `${asset.location_code} – ${asset.location_name}`],
              [t('common.workstation'), asset.workstation_code],
              [t('common.created'), fmtDate(asset.created_at)],
            ].map(([k, v]) => (
              <div key={k}><dt className="label">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
            {asset.replaced_by && (
              <div><dt className="label">{t('asset.replacedBy')}</dt><dd><Link className="font-mono font-semibold text-indigo-600" to={`/assets/${asset.replaced_by.id}`}>{asset.replaced_by.asset_code}</Link></dd></div>
            )}
            {asset.replaces.length > 0 && (
              <div><dt className="label">{t('asset.replaces')}</dt><dd>{asset.replaces.map((r) => <Link key={r.id} className="mr-2 font-mono font-semibold text-indigo-600" to={`/assets/${r.id}`}>{r.asset_code}</Link>)}</dd></div>
            )}
          </dl>

          {staff && (
            <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
              <h2 className="text-base">{t('asset.changeStatus')}</h2>
              <div className="flex flex-wrap items-end gap-3">
                <select aria-label={t('common.status')} className="input !w-auto" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                  {['Up Running', 'Broken', 'Replaced'].map((s) => <option key={s} value={s}>{t('status.' + s)}</option>)}
                </select>
                {newStatus === 'Replaced' && (
                  <select aria-label={t('asset.replacement')} className="input !w-auto" value={replacementId} onChange={(e) => setReplacementId(e.target.value)}>
                    <option value="">{t('asset.selectReplacement')}</option>
                    {candidates.map((c) => <option key={c.id} value={c.id}>{c.asset_code} ({c.workstation_code})</option>)}
                  </select>
                )}
                <button className="btn-primary" onClick={changeStatus} disabled={newStatus === asset.status || (newStatus === 'Replaced' && !replacementId)}>
                  {t('common.save')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card space-y-4 p-6">
          <h2>{t('asset.tickets')}</h2>
          {staff && (
            <form onSubmit={openTicket} className="space-y-2 rounded-xl border border-dashed border-slate-300 p-3">
              <Field label={t('asset.issueNotes')}>
                <textarea className="input" rows={2} required value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
              <Field label={t('asset.attachments')}>
                <input type="file" multiple accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="input" onChange={(e) => setFiles([...e.target.files])} />
              </Field>
              <button className="btn-danger">{t('asset.openTicket')}</button>
            </form>
          )}
          {asset.tickets.length === 0 && <p className="text-sm text-slate-400">{t('asset.noTickets')}</p>}
          {asset.tickets.map((tk) => <TicketCard key={tk.id} ticket={tk} canEdit={staff} onChanged={load} />)}
        </div>

        <div className="card p-6">
          <h2 className="mb-4">{t('asset.history')}</h2>
          <ol className="relative space-y-4 border-l-2 border-indigo-100 pl-5">
            {asset.history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600" />
                <div className="text-sm font-semibold">{t(`asset.events.${h.event}`)}</div>
                {h.detail && <div className="text-sm text-slate-600">{h.detail}</div>}
                <div className="text-xs text-slate-400">{fmtDate(h.created_at)} · {h.user_name || '-'}</div>
              </li>
            ))}
            {asset.history.length === 0 && <p className="text-sm text-slate-400">{t('asset.noHistory')}</p>}
          </ol>
        </div>
      </div>
    </div>
  );
}
