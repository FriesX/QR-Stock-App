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
      className="group relative block overflow-hidden rounded-lg border border-line bg-surface-muted transition-colors hover:border-signal"
    >
      <img
        src={url}
        alt={att.original_name}
        className="h-20 w-20 object-cover transition-transform duration-200 group-hover:scale-105"
      />
    </a>
  ) : (
    <Skeleton className="h-20 w-20 rounded-lg" />
  );
}

function TicketItem({ ticket, canEdit, onChanged }) {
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
    <div className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusBadge status={ticket.status} />
          <span className="num font-mono text-xs font-semibold text-ink-secondary">#{ticket.id}</span>
        </div>
        <span className="num text-xs text-ink-muted">
          {fmtDate(ticket.created_at)} · <span className="font-medium text-ink">{ticket.created_by_name}</span>
        </span>
      </div>

      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{ticket.issue_notes}</p>

      {ticket.attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {ticket.attachments.map((a) => (
            <Attachment key={a.id} att={a} />
          ))}
        </div>
      )}

      {ticket.resolution && ticket.status === 'Resolved' && (
        <div className="space-y-1 rounded-lg border border-pine-600/25 bg-pine-50/75 p-3 text-xs text-pine-700 dark:border-pine-500/35 dark:bg-pine-500/12 dark:text-emerald-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <IconCheckCircle className="h-4 w-4 shrink-0" />
            <span>{t('asset.resolution')}</span>
          </div>
          <p className="whitespace-pre-wrap pl-5">{ticket.resolution}</p>
        </div>
      )}

      {canEdit && ticket.status === 'Open' && (
        <div className="space-y-3 rounded-lg border border-line bg-surface-muted/45 p-3.5">
          <Field label={t('asset.resolution')}>
            <textarea
              className="input text-xs"
              rows={2}
              placeholder={t('asset.resolutionPlaceholder')}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
            />
          </Field>
          <input
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            className="input !py-1.5 text-xs"
            onChange={(e) => setFiles([...e.target.files])}
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line-strong accent-signal"
              checked={restore}
              onChange={(e) => setRestore(e.target.checked)}
            />
            <span>{t('asset.restoreUp')}</span>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              className="btn-secondary !min-h-[32px] !px-3 !py-1 text-xs"
              disabled={updating}
              onClick={() => send(false)}
            >
              {t('asset.update')}
            </button>
            <button
              type="button"
              className="btn-primary !min-h-[32px] !px-3 !py-1 text-xs"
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
            placeholder={t('asset.issuePlaceholder')}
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
        <p className="text-xs leading-relaxed text-ink-muted">{t('asset.selectReplacementPrompt')}</p>
        <Field label={t('asset.replacement')}>
          {loading ? (
            <Skeleton className="h-10 w-full" />
          ) : candidates.length === 0 ? (
            <p className="rounded-lg border border-ochre-600/30 bg-ochre-50 p-3 text-xs font-medium text-ochre-700 dark:border-ochre-500/35 dark:bg-ochre-500/15 dark:text-amber-300">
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

  if (missing) return <p className="card p-6 text-sm text-ink-muted">{t('common.noData')}</p>;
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
      {/* Back navigation */}
      <div>
        <Link
          to="/master"
          className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <IconChevronLeft className="h-3.5 w-3.5" />
          <span>{t('common.back')}</span>
        </Link>
      </div>

      {/* Asset Identity Hero: Physical QR Specimen + Specification Ledger */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* QR Specimen Panel */}
        <section className="card flex flex-col items-center justify-center space-y-4 p-6 text-center lg:col-span-4">
          {/* Always white background for optical QR scannability in dark mode */}
          <div className="rounded-xl border-2 border-ink/15 bg-white p-4">
            <QRCodeSVG value={asset.asset_code} size={156} bgColor="#ffffff" fgColor="#000000" />
          </div>
          <div>
            <h1 className="font-mono text-xl font-bold tracking-tight text-ink">
              {asset.asset_code}
            </h1>
            <div className="mt-1 text-xs font-medium text-ink-muted">
              {t('types.' + asset.asset_type)}
            </div>
          </div>
          <StatusBadge status={asset.status} />
        </section>

        {/* Technical Specification & Status Control */}
        <section className="card flex flex-col justify-between p-6 lg:col-span-8">
          <div>
            <div className="mb-5 border-b border-line pb-3">
              <h2>{t('asset.identity')}</h2>
            </div>

            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <dt className="label">{t('common.type')}</dt>
                <dd className="text-sm font-semibold text-ink">{t('types.' + asset.asset_type)}</dd>
              </div>
              <div>
                <dt className="label">{t('common.serial')}</dt>
                <dd className="font-mono text-sm font-semibold text-ink">{asset.serial_number}</dd>
              </div>
              <div>
                <dt className="label">{t('common.location')}</dt>
                <dd className="flex items-center gap-2 text-sm text-ink">
                  <span className="tag-code">{asset.location_code}</span>
                  <span>{asset.location_name}</span>
                </dd>
              </div>
              <div>
                <dt className="label">{t('common.workstation')}</dt>
                <dd className="font-mono text-sm font-medium text-ink">
                  {asset.workstation_code || t('asset.inStorage')}
                </dd>
              </div>
              <div>
                <dt className="label">{t('common.created')}</dt>
                <dd className="num font-mono text-xs text-ink-secondary">{fmtDate(asset.created_at)}</dd>
              </div>

              {asset.replaced_by && (
                <div>
                  <dt className="label">{t('asset.replacedBy')}</dt>
                  <dd>
                    <Link
                      className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-signal hover:underline"
                      to={`/assets/${asset.replaced_by.id}`}
                    >
                      <span>{asset.replaced_by.asset_code}</span>
                      <IconArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </dd>
                </div>
              )}

              {asset.replaces.length > 0 && (
                <div>
                  <dt className="label">{t('asset.replaces')}</dt>
                  <dd className="flex flex-wrap gap-2">
                    {asset.replaces.map((r) => (
                      <Link
                        key={r.id}
                        className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-signal hover:underline"
                        to={`/assets/${r.id}`}
                      >
                        <span>{r.asset_code}</span>
                        <IconArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {staff && (
            <div className="mt-6 border-t border-line pt-5">
              <span className="label">{t('asset.changeStatus')}</span>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <select
                  aria-label={t('common.status')}
                  className="input !w-auto !py-1.5 text-xs font-semibold"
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
                    className="input !w-auto !py-1.5 font-mono text-xs"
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
                  className="btn-primary !min-h-[34px] !px-3.5 !py-1.5 text-xs font-semibold"
                  onClick={changeStatus}
                  disabled={newStatus === asset.status || (newStatus === 'Replaced' && !replacementId)}
                >
                  {t('common.save')}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Workstation Bundle / Connected Peripherals (Hairline Matrix — No Nested Cards) */}
      {asset.peripherals && asset.peripherals.length > 0 && (
        <section className="card overflow-hidden">
          <div className="surface-strip flex flex-wrap items-center justify-between gap-2 px-6 py-4">
            <div>
              <h2>{t('asset.bundle')}</h2>
              <p className="mt-0.5 text-xs text-ink-muted">{t('asset.bundleDesc')}</p>
            </div>
            <span className="tag-code">
              {asset.workstation_code} · {asset.location_name}
            </span>
          </div>

          <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
            {asset.peripherals.map((p, idx) => (
              <div
                key={p.id}
                className={`flex flex-col justify-between p-5 ${
                  idx > 0 ? 'sm:border-l sm:border-line' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      {t('types.' + p.asset_type)}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <Link
                    to={`/assets/${p.id}`}
                    className="mt-1.5 block font-mono text-base font-bold text-ink transition-colors hover:text-signal hover:underline"
                  >
                    {p.asset_code}
                  </Link>
                  <div className="mt-0.5 font-mono text-xs text-ink-muted">{p.serial_number}</div>
                  {p.open_tickets_count > 0 && (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-crimson-600/25 bg-crimson-50 px-2 py-0.5 text-[11px] font-semibold text-crimson-700 dark:border-crimson-500/35 dark:bg-crimson-500/15 dark:text-red-300">
                      <IconAlertTriangle className="h-3.5 w-3.5" />
                      <span>{t('asset.openTicketsCount', { n: p.open_tickets_count })}</span>
                    </div>
                  )}
                </div>

                {staff && (
                  <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3">
                    <button
                      type="button"
                      className="btn-danger-soft !min-h-[32px] w-full !py-1 text-xs font-semibold"
                      onClick={() => setTicketModalAsset(p)}
                    >
                      {t('asset.quickTicket')}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary !min-h-[32px] w-full !py-1 text-xs font-semibold"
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
        </section>
      )}

      {/* Repair Tickets & Audit History */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Repair Tickets */}
        <section className="card flex flex-col overflow-hidden">
          <div className="surface-strip flex items-center justify-between px-6 py-4">
            <h2>{t('asset.tickets')}</h2>
            <span className="num font-mono text-xs text-ink-muted">
              {asset.tickets.length} {t('tickets.title').toLowerCase()}
            </span>
          </div>

          <div className="space-y-5 p-6">
            {staff && (
              <form
                onSubmit={openTicket}
                className="space-y-3 rounded-lg border border-dashed border-line-strong bg-surface-muted/40 p-4"
              >
                <span className="block text-xs font-semibold text-ink">{t('asset.openTicket')}</span>
                <Field label={t('asset.issueNotes')}>
                  <textarea
                    className="input text-xs"
                    rows={2}
                    required
                    placeholder={t('asset.issuePlaceholder')}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>
                <Field label={t('asset.attachments')}>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                    className="input !py-1.5 text-xs"
                    onChange={(e) => setFiles([...e.target.files])}
                  />
                </Field>
                <button type="submit" className="btn-danger !min-h-[36px] w-full !py-1.5 text-xs font-semibold">
                  {t('asset.openTicket')}
                </button>
              </form>
            )}

            {asset.tickets.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">{t('asset.noTickets')}</p>
            ) : (
              <div className="divide-y divide-line">
                {asset.tickets.map((tk) => (
                  <TicketItem key={tk.id} ticket={tk} canEdit={staff} onChanged={load} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* History Timeline */}
        <section className="card overflow-hidden">
          <div className="surface-strip px-6 py-4">
            <h2>{t('asset.history')}</h2>
          </div>

          <div className="p-6">
            {asset.history.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">{t('asset.noHistory')}</p>
            ) : (
              <ol className="relative ml-2 space-y-5 border-l border-line-strong pl-5">
                {asset.history.map((h) => (
                  <li key={h.id} className="group relative">
                    <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-ink-muted transition-colors group-hover:bg-signal" />
                    <div className="text-xs font-semibold text-ink">
                      {t(`asset.events.${h.event}`)}
                    </div>
                    {h.detail && (
                      <div className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{h.detail}</div>
                    )}
                    <div className="num mt-1 font-mono text-[11px] text-ink-muted">
                      {fmtDate(h.created_at)} · {h.user_name || '-'}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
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
