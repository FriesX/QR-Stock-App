import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/Badges';
import { Field, Modal, Skeleton, fmtDate } from '../components/ui';
import {
  IconChevronLeft,
  IconCheckCircle,
  IconAlertTriangle,
  IconArrowUpRight,
} from '../components/Icons';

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
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={att.original_name}
      className="group relative block overflow-hidden rounded-lg border border-slate-200 bg-slate-50 shadow-xs transition hover:border-brand-500"
    >
      <img
        src={url}
        alt={att.original_name}
        className="h-20 w-20 object-cover transition duration-200 group-hover:scale-105"
      />
    </a>
  ) : (
    <Skeleton className="h-20 w-20 rounded-lg" />
  );
}

function TicketCard({ ticket, canEdit, onChanged }) {
  const { t } = useI18n();
  const toast = useToast();
  const [resolution, setResolution] = useState(ticket.resolution || '');
  const [restore, setRestore] = useState(true);
  const [files, setFiles] = useState([]);
  const [updating, setUpdating] = useState(false);

  const send = async (resolve) => {
    const err = validateFiles(files, t);
    if (err) return toast(err, 'error');
    setUpdating(true);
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
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <StatusBadge status={ticket.status} />
          <span className="font-mono text-xs font-bold text-slate-700">#{ticket.id}</span>
        </div>
        <span className="text-xs text-slate-500">
          {fmtDate(ticket.created_at)} · <span className="font-medium text-slate-700">{ticket.created_by_name}</span>
        </span>
      </div>

      <p className="whitespace-pre-wrap text-sm text-slate-800 leading-relaxed">{ticket.issue_notes}</p>

      {ticket.attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {ticket.attachments.map((a) => (
            <Attachment key={a.id} att={a} />
          ))}
        </div>
      )}

      {ticket.resolution && ticket.status === 'Resolved' && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-emerald-800">
            <IconCheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{t('asset.resolution')}</span>
          </div>
          <p className="whitespace-pre-wrap pl-5">{ticket.resolution}</p>
        </div>
      )}

      {canEdit && ticket.status === 'Open' && (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <Field label={t('asset.resolution')}>
            <textarea
              className="input text-xs"
              rows={2}
              placeholder="Catatan tindakan perbaikan..."
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
            />
          </Field>
          <input
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            className="input !py-1 text-xs"
            onChange={(e) => setFiles([...e.target.files])}
          />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={restore}
              onChange={(e) => setRestore(e.target.checked)}
            />
            <span>{t('asset.restoreUp')}</span>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              className="btn-secondary !py-1.5 !px-3 text-xs"
              disabled={updating}
              onClick={() => send(false)}
            >
              {t('asset.update')}
            </button>
            <button
              type="button"
              className="btn-primary !py-1.5 !px-3 text-xs"
              disabled={updating}
              onClick={() => send(true)}
            >
              {t('asset.resolve')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuickTicketModal({ targetAsset, onClose, onSaved }) {
  const { t } = useI18n();
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const err = validateFiles(files, t);
    if (err) return toast(err, 'error');
    setSaving(true);
    const fd = new FormData();
    fd.append('issue_notes', notes);
    files.forEach((f) => fd.append('files', f));
    try {
      await api.post(`/assets/${targetAsset.id}/tickets`, fd);
      toast(t('asset.ticketOpened'));
      onSaved();
      onClose();
    } catch (er) {
      toast(errorMessage(er), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={t('asset.openTicketFor', { code: targetAsset.asset_code })} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t('asset.issueNotes')}>
          <textarea
            className="input"
            rows={3}
            required
            placeholder="Catatan masalah atau keluhan kerusakan..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <Field label={t('asset.attachments')}>
          <input
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            className="input text-xs"
            onChange={(e) => setFiles([...e.target.files])}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn-danger" disabled={saving || !notes.trim()}>
            {t('asset.openTicket')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function QuickReplaceModal({ targetAsset, onClose, onSaved }) {
  const { t } = useI18n();
  const toast = useToast();
  const [candidates, setCandidates] = useState([]);
  const [replacementId, setReplacementId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/assets', { params: { type: targetAsset.asset_type } })
      .then((r) => {
        setCandidates(r.data.filter((a) => a.id !== targetAsset.id && a.status !== 'Replaced'));
      })
      .finally(() => setLoading(false));
  }, [targetAsset]);

  const submit = async (e) => {
    e.preventDefault();
    if (!replacementId) return;
    setSaving(true);
    try {
      await api.patch(`/assets/${targetAsset.id}/status`, {
        status: 'Replaced',
        replaced_by_id: Number(replacementId),
      });
      toast(t('asset.statusUpdated'));
      onSaved();
      onClose();
    } catch (er) {
      toast(errorMessage(er), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={t('asset.replaceDeviceFor', { code: targetAsset.asset_code })} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-xs text-slate-600">{t('asset.selectReplacementPrompt')}</p>
        <Field label={t('asset.replacement')}>
          {loading ? (
            <Skeleton className="h-10 w-full" />
          ) : candidates.length === 0 ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-700">
              {t('asset.noCandidates')}
            </p>
          ) : (
            <select
              className="input font-mono text-xs"
              required
              value={replacementId}
              onChange={(e) => setReplacementId(e.target.value)}
            >
              <option value="">{t('asset.selectReplacement')}</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.asset_code} [{c.status}] ({c.workstation_code || c.location_name}) - SN: {c.serial_number}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={saving || !replacementId || candidates.length === 0}
          >
            {t('common.save')}
          </button>
        </div>
      </form>
    </Modal>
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
  const [ticketModalAsset, setTicketModalAsset] = useState(null);
  const [replaceModalAsset, setReplaceModalAsset] = useState(null);

  const load = useCallback(() => {
    api
      .get(`/assets/${id}`)
      .then((r) => {
        setAsset(r.data);
        setNewStatus(r.data.status);
      })
      .catch(() => setMissing(true));
  }, [id]);

  useEffect(() => {
    setAsset(null);
    load();
  }, [load]);

  useEffect(() => {
    if (asset && newStatus === 'Replaced') {
      api.get('/assets', { params: { type: asset.asset_type } }).then((r) =>
        setCandidates(r.data.filter((a) => a.id !== asset.id && a.status !== 'Replaced'))
      );
    }
  }, [asset, newStatus]);

  if (missing) return <p className="card p-6">{t('common.noData')}</p>;
  if (!asset) return <Skeleton className="h-96 w-full rounded-xl" />;

  const staff = can(user, 'changeStatus');

  const changeStatus = async () => {
    try {
      await api.patch(`/assets/${asset.id}/status`, {
        status: newStatus,
        replaced_by_id: newStatus === 'Replaced' ? Number(replacementId) : undefined,
      });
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
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          to="/master"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <IconChevronLeft className="w-3.5 h-3.5" />
          <span>{t('common.back')}</span>
        </Link>
      </div>

      {/* Asset Hero & Specification Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: QR Code Badge Card */}
        <div className="card p-6 flex flex-col items-center justify-center text-center space-y-4 lg:col-span-1">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <QRCodeSVG value={asset.asset_code} size={160} />
          </div>
          <div>
            <div className="font-mono text-xl font-bold tracking-tight text-slate-900">
              {asset.asset_code}
            </div>
            <div className="mt-1 text-xs font-semibold text-slate-500">{t('types.' + asset.asset_type)}</div>
          </div>
          <div>
            <StatusBadge status={asset.status} />
          </div>
        </div>

        {/* Right: Technical Specifications */}
        <div className="card p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="border-b border-slate-100 pb-3 mb-4">
              <h2>{t('asset.identity')}</h2>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="label">{t('common.type')}</dt>
                <dd className="font-semibold text-slate-800 text-sm">{t('types.' + asset.asset_type)}</dd>
              </div>
              <div>
                <dt className="label">{t('common.serial')}</dt>
                <dd className="font-mono font-semibold text-slate-800 text-sm">{asset.serial_number}</dd>
              </div>
              <div>
                <dt className="label">{t('common.location')}</dt>
                <dd className="font-medium text-slate-700">
                  {asset.location_code} – {asset.location_name}
                </dd>
              </div>
              <div>
                <dt className="label">{t('common.workstation')}</dt>
                <dd className="font-mono font-medium text-slate-700">
                  {asset.workstation_code || t('asset.inStorage')}
                </dd>
              </div>
              <div>
                <dt className="label">{t('common.created')}</dt>
                <dd className="text-slate-600">{fmtDate(asset.created_at)}</dd>
              </div>

              {asset.replaced_by && (
                <div>
                  <dt className="label">{t('asset.replacedBy')}</dt>
                  <dd>
                    <Link
                      className="font-mono font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                      to={`/assets/${asset.replaced_by.id}`}
                    >
                      <span>{asset.replaced_by.asset_code}</span>
                      <IconArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </dd>
                </div>
              )}

              {asset.replaces.length > 0 && (
                <div>
                  <dt className="label">{t('asset.replaces')}</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {asset.replaces.map((r) => (
                      <Link
                        key={r.id}
                        className="font-mono font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                        to={`/assets/${r.id}`}
                      >
                        <span>{r.asset_code}</span>
                        <IconArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Status Change Control Toolbar for Staff */}
          {staff && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <span className="label">{t('asset.changeStatus')}</span>
              <div className="flex flex-wrap items-center gap-2.5 mt-2">
                <select
                  aria-label={t('common.status')}
                  className="input !w-auto !py-1.5 text-xs font-semibold bg-white"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((s) => (
                    <option key={s} value={s}>
                      {t('status.' + s)}
                    </option>
                  ))}
                </select>

                {newStatus === 'Replaced' && (
                  <select
                    aria-label={t('asset.replacement')}
                    className="input !w-auto !py-1.5 text-xs font-mono bg-white"
                    value={replacementId}
                    onChange={(e) => setReplacementId(e.target.value)}
                  >
                    <option value="">{t('asset.selectReplacement')}</option>
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.asset_code} [{c.status}] ({c.workstation_code || c.location_name})
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  className="btn-primary !py-1.5 !px-3 text-xs"
                  onClick={changeStatus}
                  disabled={newStatus === asset.status || (newStatus === 'Replaced' && !replacementId)}
                >
                  {t('common.save')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Workstation Bundle / Connected Peripherals */}
      {asset.peripherals && asset.peripherals.length > 0 && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2>{t('asset.bundle')}</h2>
              <p className="text-xs text-slate-500">{t('asset.bundleDesc')}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700 border border-slate-200">
              {asset.workstation_code} · {asset.location_name}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {asset.peripherals.map((p) => (
              <div
                key={p.id}
                className="card flex flex-col justify-between p-4 border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('types.' + p.asset_type)}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <Link
                    to={`/assets/${p.id}`}
                    className="mt-1 block font-mono text-base font-bold text-slate-900 hover:text-brand-600 hover:underline"
                  >
                    {p.asset_code}
                  </Link>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">{p.serial_number}</div>
                  {p.open_tickets_count > 0 && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 border border-rose-200">
                      <IconAlertTriangle className="w-3.5 h-3.5" />
                      <span>{p.open_tickets_count} ticket open</span>
                    </div>
                  )}
                </div>

                {staff && (
                  <div className="mt-4 flex flex-col gap-1.5 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      className="btn-danger !py-1 !text-xs w-full"
                      onClick={() => setTicketModalAsset(p)}
                    >
                      {t('asset.quickTicket')}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary !py-1 !text-xs w-full"
                      onClick={() => setReplaceModalAsset(p)}
                      disabled={p.status === 'Replaced'}
                    >
                      {t('asset.quickReplace')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tickets and History Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Repair Tickets */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2>{t('asset.tickets')}</h2>
            <span className="text-xs text-slate-400 font-mono">
              {asset.tickets.length} {t('tickets.title').toLowerCase()}
            </span>
          </div>

          {staff && (
            <form onSubmit={openTicket} className="space-y-3 rounded-xl border border-dashed border-slate-300 p-4 bg-slate-50/50">
              <span className="text-xs font-bold text-slate-700 block">{t('asset.openTicket')}</span>
              <Field label={t('asset.issueNotes')}>
                <textarea
                  className="input text-xs"
                  rows={2}
                  required
                  placeholder="Deskripsikan masalah teknis..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <Field label={t('asset.attachments')}>
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                  className="input !py-1 text-xs"
                  onChange={(e) => setFiles([...e.target.files])}
                />
              </Field>
              <button type="submit" className="btn-danger !py-1.5 text-xs w-full">
                {t('asset.openTicket')}
              </button>
            </form>
          )}

          {asset.tickets.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">{t('asset.noTickets')}</p>
          )}

          <div className="space-y-3">
            {asset.tickets.map((tk) => (
              <TicketCard key={tk.id} ticket={tk} canEdit={staff} onChanged={load} />
            ))}
          </div>
        </div>

        {/* Right: History Timeline */}
        <div className="card p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2>{t('asset.history')}</h2>
          </div>

          <ol className="relative space-y-4 border-l-2 border-slate-200 pl-4 ml-2">
            {asset.history.map((h) => (
              <li key={h.id} className="relative group">
                <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-slate-400 group-hover:bg-brand-600 transition-colors shadow-xs" />
                <div className="text-xs font-bold text-slate-900">{t(`asset.events.${h.event}`)}</div>
                {h.detail && <div className="mt-0.5 text-xs text-slate-600">{h.detail}</div>}
                <div className="mt-1 text-[11px] text-slate-400">
                  {fmtDate(h.created_at)} · {h.user_name || '-'}
                </div>
              </li>
            ))}
            {asset.history.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-400">{t('asset.noHistory')}</p>
            )}
          </ol>
        </div>
      </div>

      {ticketModalAsset && (
        <QuickTicketModal
          targetAsset={ticketModalAsset}
          onClose={() => setTicketModalAsset(null)}
          onSaved={load}
        />
      )}

      {replaceModalAsset && (
        <QuickReplaceModal
          targetAsset={replaceModalAsset}
          onClose={() => setReplaceModalAsset(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
