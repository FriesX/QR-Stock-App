import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/Badges';
import { Field, Modal, TableSkeleton, EmptyState, Pagination } from '../components/ui';
import {
  IconSearch,
  IconPlus,
  IconEdit,
  IconTrash,
  IconDownload,
  IconUpload,
  IconClose,
  IconBox,
  IconWorkstation,
  IconLocation,
  IconArrowUpRight,
  IconCheckCircle,
} from '../components/Icons';

const TYPES = ['CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET'];
const PAGE_SIZE = 20;

/** Minimal CSV parser (header row, comma separated, optional double quotes). */
export function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const split = (line) => {
    const out = [];
    let cur = '';
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === ',' && !q) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const header = split(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((l) => Object.fromEntries(split(l).map((v, i) => [header[i], v])));
}

function useLoad(url, params) {
  const [data, setData] = useState(null);
  const key = JSON.stringify(params || {});
  const reload = useCallback(
    () => api.get(url, { params: JSON.parse(key) }).then((r) => setData(r.data)),
    [url, key]
  );
  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);
  return [data, reload];
}

// ------------------------------------------------------------------ Locations Tab
function LocationsTab({ isAdmin }) {
  const { t } = useI18n();
  const toast = useToast();
  const [rows, reload] = useLoad('/locations');
  const [edit, setEdit] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit.id) await api.put(`/locations/${edit.id}`, edit);
      else await api.post('/locations', edit);
      toast(t('common.saved'));
      setEdit(null);
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const remove = async (l) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await api.delete(`/locations/${l.id}`);
      toast(t('common.deleted'));
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section className="card overflow-hidden">
      <div className="surface-strip flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div>
          <h2>{t('master.locations')}</h2>
          <p className="num text-xs text-ink-muted">
            {rows ? `${rows.length} ${t('common.location').toLowerCase()}` : ''}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-primary !min-h-[34px] !px-3 !py-1.5 text-xs font-semibold"
            onClick={() => setEdit({ code: '', name: '' })}
          >
            <IconPlus className="h-4 w-4" />
            <span>{t('master.newLocation')}</span>
          </button>
        )}
      </div>

      {!rows ? (
        <TableSkeleton cols={4} rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState icon={IconLocation} title={t('common.noData')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">{t('common.code')}</th>
                <th className="th">{t('common.name')}</th>
                <th className="th">{t('master.workstationsCount')}</th>
                <th className="th text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id} className="tr-hover">
                  <td className="td">
                    <span className="tag-code">{l.code}</span>
                  </td>
                  <td className="td font-medium text-ink">{l.name}</td>
                  <td className="td num font-mono text-ink">{l.workstation_count}</td>
                  <td className="td text-right">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="btn-ghost !min-h-[32px] !p-1.5"
                          onClick={() => setEdit(l)}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !min-h-[32px] !p-1.5 text-ink-muted hover:text-crimson-600 dark:hover:text-red-400"
                          onClick={() => remove(l)}
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {edit && (
        <Modal title={edit.id ? t('common.edit') : t('master.newLocation')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label={t('common.code')}>
              <input
                className="input font-mono"
                required
                placeholder="LT1, LT2, STORAGE"
                value={edit.code}
                onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field label={t('common.name')}>
              <input
                className="input"
                required
                placeholder="Floor 2 / Server Room"
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEdit(null)}>
                {t('common.cancel')}
              </button>
              <button type="submit" className="btn-primary">
                {t('common.save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Workstations Tab
function WorkstationsTab({ isAdmin }) {
  const { t } = useI18n();
  const toast = useToast();
  const [locations] = useLoad('/locations');
  const [locationId, setLocationId] = useState('');
  const [rows, reload] = useLoad('/workstations', { location_id: locationId || undefined });
  const [edit, setEdit] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit.id) await api.put(`/workstations/${edit.id}`, edit);
      else await api.post('/workstations', edit);
      toast(t('common.saved'));
      setEdit(null);
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const remove = async (w) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await api.delete(`/workstations/${w.id}`);
      toast(t('common.deleted'));
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section className="card overflow-hidden">
      <div className="surface-strip flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <select
            aria-label={t('common.location')}
            className="input !w-auto !py-1.5 text-xs font-medium"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          >
            <option value="">
              {t('common.all')} – {t('common.location')}
            </option>
            {(locations || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} – {l.name}
              </option>
            ))}
          </select>
          {rows && (
            <span className="num font-mono text-xs text-ink-muted">
              {rows.length} {t('master.workstations').toLowerCase()}
            </span>
          )}
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-primary !min-h-[34px] !px-3 !py-1.5 text-xs font-semibold"
            onClick={() => setEdit({ code: '', location_id: locationId || locations?.[0]?.id || '' })}
          >
            <IconPlus className="h-4 w-4" />
            <span>{t('master.newWorkstation')}</span>
          </button>
        )}
      </div>

      {!rows ? (
        <TableSkeleton cols={5} rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState icon={IconWorkstation} title={t('common.noData')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">{t('common.workstation')}</th>
                <th className="th">{t('common.location')}</th>
                <th className="th">{t('master.assetsCount')}</th>
                <th className="th">{t('common.status')}</th>
                <th className="th text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id} className="tr-hover">
                  <td className="td font-mono font-semibold text-ink">{w.code}</td>
                  <td className="td">
                    <span className="tag-code">{w.location_code}</span>
                  </td>
                  <td className="td num font-mono text-ink">{w.asset_count}</td>
                  <td className="td">
                    {w.complete ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-pine-600/25 bg-pine-50 px-2 py-0.5 text-xs font-semibold text-pine-700 dark:border-pine-500/35 dark:bg-pine-500/15 dark:text-emerald-300">
                        <IconCheckCircle className="h-3.5 w-3.5" />
                        <span>{t('master.complete')}</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md border border-ochre-600/25 bg-ochre-50 px-2 py-0.5 text-xs font-semibold text-ochre-700 dark:border-ochre-500/35 dark:bg-ochre-500/15 dark:text-amber-300"
                        title={w.missing_types.join(', ')}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-ochre-600 dark:bg-amber-400" />
                        <span>
                          {t('master.incomplete')}: {w.missing_types.map((m) => t('types.' + m)).join(', ')}
                        </span>
                      </span>
                    )}
                  </td>
                  <td className="td text-right">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="btn-ghost !min-h-[32px] !p-1.5"
                          onClick={() => setEdit(w)}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !min-h-[32px] !p-1.5 text-ink-muted hover:text-crimson-600 dark:hover:text-red-400"
                          onClick={() => remove(w)}
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {edit && (
        <Modal
          title={edit.id ? t('common.edit') : t('master.newWorkstation')}
          onClose={() => setEdit(null)}
        >
          <form onSubmit={save} className="space-y-4">
            <Field label={t('common.location')}>
              <select
                className="input"
                required
                value={edit.location_id}
                onChange={(e) => setEdit({ ...edit, location_id: e.target.value })}
              >
                <option value="" disabled>
                  -- {t('common.selectLocation')} --
                </option>
                {(locations || []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code} – {l.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('common.code')}>
              <input
                className="input font-mono"
                required
                placeholder="LT2-N004"
                value={edit.code}
                onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEdit(null)}>
                {t('common.cancel')}
              </button>
              <button type="submit" className="btn-primary">
                {t('common.save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------- Asset Form Modal
function AssetForm({ asset, onClose, onSaved }) {
  const { t } = useI18n();
  const toast = useToast();
  const [locations] = useLoad('/locations');
  const [workstations] = useLoad('/workstations');
  const [f, setF] = useState(
    asset
      ? {
          serial_number: asset.serial_number,
          location_id: asset.location_id ? String(asset.location_id) : '',
          workstation_id: asset.workstation_id ? String(asset.workstation_id) : '',
          status: asset.status || 'Up Running',
        }
      : {
          asset_type: 'CPU',
          serial_number: '',
          location_id: '',
          workstation_id: '',
          asset_code: '',
          status: 'Up Running',
        }
  );

  const locId = f.location_id;
  const selectedLocation = (locations || []).find((l) => String(l.id) === String(locId));
  const isStorage = selectedLocation?.code === 'STORAGE';
  const wsOptions = (workstations || []).filter((w) => !locId || String(w.location_id) === String(locId));

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...f,
        location_id: f.location_id ? Number(f.location_id) : undefined,
        workstation_id: f.workstation_id ? Number(f.workstation_id) : null,
      };
      if (asset) await api.put(`/assets/${asset.id}`, payload);
      else await api.post('/assets', payload);
      toast(t('common.saved'));
      onSaved();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <Modal title={asset ? t('master.editAsset') : t('master.newAsset')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {!asset && (
          <Field label={t('common.type')}>
            <select
              className="input"
              value={f.asset_type}
              onChange={(e) => setF({ ...f, asset_type: e.target.value })}
            >
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {t('types.' + x)}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={t('common.location')}>
          <select
            className="input"
            required
            value={f.location_id}
            onChange={(e) => setF({ ...f, location_id: e.target.value, workstation_id: '' })}
          >
            <option value="">-- {t('common.selectLocation')} --</option>
            {(locations || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} – {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={`${t('common.workstation')} (${isStorage ? t('asset.inStorage') : t('common.optional')})`}
        >
          <select
            className="input font-mono"
            disabled={isStorage}
            value={f.workstation_id}
            onChange={(e) => setF({ ...f, workstation_id: e.target.value })}
          >
            <option value="">
              {isStorage ? `-- ${t('asset.inStorage')} --` : `-- ${t('common.noWorkstation')} --`}
            </option>
            {wsOptions.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('common.status')}>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((s) => (
              <option key={s} value={s}>
                {t('status.' + s)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('common.serial')}>
          <input
            className="input font-mono"
            required
            placeholder="SN-882947192"
            value={f.serial_number}
            onChange={(e) => setF({ ...f, serial_number: e.target.value })}
          />
        </Field>
        {!asset && (
          <Field label={`${t('common.assetId')} (${t('common.autoGenerated')})`} optional>
            <input
              className="input font-mono"
              placeholder="COM-DL-0528"
              value={f.asset_code}
              onChange={(e) => setF({ ...f, asset_code: e.target.value.toUpperCase() })}
            />
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn-primary">
            {t('common.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------- CSV Import Modal
function ImportModal({ onClose, onDone }) {
  const { t } = useI18n();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState(null);

  const onFile = async (e) => {
    const file = e.target.files[0];
    if (file) setRows(parseCsv(await file.text()));
  };

  const submit = async () => {
    try {
      const { data } = await api.post('/assets/import', { rows });
      setResult(data);
      toast(
        t('master.importDone', { created: data.created, errors: data.errors.length }),
        data.errors.length ? 'info' : 'success'
      );
      onDone();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const template =
    'asset_type,serial_number,location_code,workstation_code,asset_code\nCPU,SN12345,LT2,LT2-N001,\n';

  return (
    <Modal title={t('master.importCsv')} onClose={onClose} wide>
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-ink-muted">{t('master.importHint')}</p>
        <div className="flex items-center gap-2">
          <a
            className="btn-secondary !min-h-[34px] !px-3 !py-1.5 text-xs font-semibold"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}
            download="assets-template.csv"
          >
            <IconDownload className="h-4 w-4" />
            <span>{t('master.downloadTemplate')}</span>
          </a>
        </div>
        <div className="rounded-lg border border-dashed border-line-strong bg-surface-muted/40 p-5 text-center">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={onFile}
            className="w-full text-xs text-ink-secondary file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-line-strong file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-muted"
          />
        </div>
        {rows.length > 0 && !result && (
          <button type="button" className="btn-primary w-full" onClick={submit}>
            {t('master.importCsv')} ({rows.length} {t('common.rows')})
          </button>
        )}
        {result && result.errors.length > 0 && (
          <div className="rounded-lg border border-crimson-600/30 bg-crimson-50 p-4 dark:border-crimson-500/35 dark:bg-crimson-500/15">
            <div className="mb-2 text-xs font-bold text-crimson-700 dark:text-red-300">Import Errors:</div>
            <ul className="max-h-40 space-y-1 overflow-auto text-xs text-crimson-700 dark:text-red-200">
              {result.errors.map((er) => (
                <li key={er.row} className="font-mono">
                  Row #{er.row}: {er.error}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------- Assets Tab (Adaptive)
function AssetsTab({ isAdmin, initialFilters }) {
  const { t } = useI18n();
  const toast = useToast();
  const [locations] = useLoad('/locations');
  const [filters, setFilters] = useState(initialFilters);
  const [q, setQ] = useState(initialFilters.q || '');
  const [page, setPage] = useState(0);
  const searchInputRef = useRef(null);
  const params = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    [filters]
  );
  const [rows, reload] = useLoad('/assets', params);
  const [edit, setEdit] = useState(undefined);
  const [importing, setImporting] = useState(false);
  const timer = useRef();

  useEffect(() => setPage(0), [filters]);

  // Keyboard shortcut: press `/` to focus search input
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onSearch = (v) => {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFilters((f) => ({ ...f, q: v })), 250);
  };

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const clearFilters = () => {
    setQ('');
    setFilters({ location_id: '', type: '', status: '', q: '' });
  };

  const hasActiveFilters = Boolean(filters.location_id || filters.type || filters.status || filters.q);

  const remove = async (a) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await api.delete(`/assets/${a.id}`);
      toast(t('common.deleted'));
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const pages = rows ? Math.max(1, Math.ceil(rows.length / PAGE_SIZE)) : 1;
  const view = rows ? rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : [];

  return (
    <section className="card overflow-hidden">
      {/* Search and Filters Toolbar */}
      <div className="surface-strip space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            {/* Search Box with `/` shortcut hint */}
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <input
                ref={searchInputRef}
                className="input !py-1.5 !pl-9 !pr-10 text-xs font-medium"
                placeholder={t('common.search')}
                title={t('master.searchHint')}
                value={q}
                onChange={(e) => onSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && q) {
                    onSearch('');
                  }
                }}
              />
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              {q ? (
                <button
                  type="button"
                  onClick={() => onSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Clear search"
                >
                  <IconClose className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="kbd pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:inline-flex">
                  /
                </kbd>
              )}
            </div>

            <select
              aria-label={t('common.location')}
              className="input !w-auto !py-1.5 text-xs font-medium"
              value={filters.location_id}
              onChange={setFilter('location_id')}
            >
              <option value="">
                {t('common.location')}: {t('common.all')}
              </option>
              {(locations || []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>

            <select
              aria-label={t('common.type')}
              className="input !w-auto !py-1.5 text-xs font-medium"
              value={filters.type}
              onChange={setFilter('type')}
            >
              <option value="">
                {t('common.type')}: {t('common.all')}
              </option>
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {t('types.' + x)}
                </option>
              ))}
            </select>

            <select
              aria-label={t('common.status')}
              className="input !w-auto !py-1.5 text-xs font-medium"
              value={filters.status}
              onChange={setFilter('status')}
            >
              <option value="">
                {t('common.status')}: {t('common.all')}
              </option>
              {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((x) => (
                <option key={x} value={x}>
                  {t('status.' + x)}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-ghost !min-h-[32px] !px-2.5 !py-1 text-xs font-semibold text-crimson-600 hover:bg-crimson-50 dark:text-red-300 dark:hover:bg-crimson-500/15"
              >
                <IconClose className="h-3.5 w-3.5" />
                <span>{t('master.clearFilters')}</span>
              </button>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary !min-h-[34px] !px-3 !py-1.5 text-xs font-semibold"
                onClick={() => setImporting(true)}
              >
                <IconUpload className="h-4 w-4" />
                <span>{t('master.importCsv')}</span>
              </button>
              <button
                type="button"
                className="btn-primary !min-h-[34px] !px-3 !py-1.5 text-xs font-semibold"
                onClick={() => setEdit(null)}
              >
                <IconPlus className="h-4 w-4" />
                <span>{t('master.newAsset')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {!rows ? (
        <TableSkeleton rows={8} cols={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={IconBox}
          title={t('common.noData')}
          description={t('master.emptyFiltered')}
          action={
            hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary text-xs">
                {t('master.clearFilters')}
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('common.assetId')}</th>
                  <th className="th">{t('common.type')}</th>
                  <th className="th">{t('common.serial')}</th>
                  <th className="th">{t('common.workstation')}</th>
                  <th className="th">{t('common.status')}</th>
                  <th className="th text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {view.map((a) => (
                  <tr key={a.id} className="tr-hover">
                    <td className="td">
                      <Link
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-signal hover:underline"
                        to={`/assets/${a.id}`}
                      >
                        <span>{a.asset_code}</span>
                        <IconArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                    <td className="td font-medium text-ink">{t('types.' + a.asset_type)}</td>
                    <td className="td font-mono text-xs text-ink-secondary">{a.serial_number}</td>
                    <td className="td">
                      {a.workstation_code ? (
                        <span className="font-mono text-xs font-semibold text-ink">
                          {a.workstation_code}
                        </span>
                      ) : (
                        <span className="tag-code">{a.location_code}</span>
                      )}
                    </td>
                    <td className="td">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="td text-right">
                      {isAdmin && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            className="btn-ghost !min-h-[32px] !p-1.5"
                            onClick={() => setEdit(a)}
                            title={t('common.edit')}
                            aria-label={t('common.edit')}
                          >
                            <IconEdit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !min-h-[32px] !p-1.5 text-ink-muted hover:text-crimson-600 dark:hover:text-red-400"
                            onClick={() => remove(a)}
                            title={t('common.delete')}
                            aria-label={t('common.delete')}
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Adaptive Card List */}
          <div className="divide-y divide-line md:hidden">
            {view.map((a) => (
              <div key={a.id} className="p-4 transition-colors hover:bg-surface-muted/40">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/assets/${a.id}`}
                      className="inline-flex items-center gap-1 font-mono text-sm font-bold text-signal hover:underline"
                    >
                      <span>{a.asset_code}</span>
                      <IconArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <div className="mt-0.5 text-xs font-medium text-ink">
                      {t('types.' + a.asset_type)}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      {t('common.serial')}
                    </span>
                    <span className="font-mono text-ink">{a.serial_number}</span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      {t('common.workstation')}
                    </span>
                    <span className="font-mono font-medium text-ink">
                      {a.workstation_code || a.location_code}
                    </span>
                  </div>
                </div>

                {isAdmin && (
                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-line pt-2.5">
                    <button
                      type="button"
                      className="btn-secondary !min-h-[32px] !px-2.5 !py-1 text-xs"
                      onClick={() => setEdit(a)}
                    >
                      <IconEdit className="h-3.5 w-3.5" />
                      <span>{t('common.edit')}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-danger-soft !min-h-[32px] !px-2.5 !py-1 text-xs"
                      onClick={() => remove(a)}
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                      <span>{t('common.delete')}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <Pagination
            current={page + 1}
            totalPages={pages}
            totalItems={rows.length}
            onPageChange={(p) => setPage(p - 1)}
          />
        </>
      )}

      {edit !== undefined && (
        <AssetForm
          asset={edit}
          onClose={() => setEdit(undefined)}
          onSaved={() => {
            setEdit(undefined);
            reload();
          }}
        />
      )}
      {importing && <ImportModal onClose={() => setImporting(false)} onDone={reload} />}
    </section>
  );
}

// ---------------------------------------------------------------------- Master Data Page
export default function MasterData() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isAdmin = can(user, 'manageMaster');

  const initialTab = ['assets', 'workstations', 'locations'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'assets';
  const [tab, setTab] = useState(initialTab);

  const initialFilters = useMemo(
    () => ({
      location_id: searchParams.get('location_id') || '',
      type: searchParams.get('type') || '',
      status: searchParams.get('status') || '',
      q: searchParams.get('q') || '',
    }),
    [searchParams]
  );

  const tabs = [
    { id: 'assets', label: t('master.assets'), icon: IconBox },
    { id: 'workstations', label: t('master.workstations'), icon: IconWorkstation },
    { id: 'locations', label: t('master.locations'), icon: IconLocation },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>{t('master.title')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('master.subtitle')}</p>
        </div>
        {!isAdmin && (
          <span className="inline-flex w-fit items-center rounded-md border border-ochre-600/25 bg-ochre-50 px-3 py-1.5 text-xs font-semibold text-ochre-700 dark:border-ochre-500/35 dark:bg-ochre-500/15 dark:text-amber-300">
            {t('master.requiresAdmin')}
          </span>
        )}
      </div>

      {/* Segmented Tab Bar */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface-muted/75 p-1"
        role="tablist"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`flex cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-line-strong bg-surface text-ink'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-signal' : 'text-ink-muted'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'assets' && <AssetsTab isAdmin={isAdmin} initialFilters={initialFilters} />}
      {tab === 'workstations' && <WorkstationsTab isAdmin={isAdmin} />}
      {tab === 'locations' && <LocationsTab isAdmin={isAdmin} />}
    </div>
  );
}
