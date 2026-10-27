import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 bg-slate-50/50">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">{t('master.locations')}</h2>
          <p className="text-xs text-slate-500">{rows ? `${rows.length} ${t('common.location').toLowerCase()}` : ''}</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
            onClick={() => setEdit({ code: '', name: '' })}
          >
            <IconPlus className="w-4 h-4" />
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
            <tbody className="divide-y divide-slate-100">
              {rows.map((l) => (
                <tr key={l.id} className="tr-hover">
                  <td className="td font-mono font-semibold text-slate-900">{l.code}</td>
                  <td className="td text-slate-700">{l.name}</td>
                  <td className="td font-mono">{l.workstation_count}</td>
                  <td className="td text-right">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn-ghost !p-1.5 text-slate-600 hover:text-slate-900"
                          onClick={() => setEdit(l)}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-1.5 text-slate-400 hover:text-red-600"
                          onClick={() => remove(l)}
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                        >
                          <IconTrash className="w-4 h-4" />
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
                className="input"
                required
                placeholder="LT1, LT2, GUDANG..."
                value={edit.code}
                onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field label={t('common.name')}>
              <input
                className="input"
                required
                placeholder="Lantai 1, Ruang Server..."
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <div className="pt-2">
              <button type="submit" className="btn-primary w-full">
                {t('common.save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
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
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 bg-slate-50/50">
        <div className="flex items-center gap-2.5">
          <select
            aria-label={t('common.location')}
            className="input !w-auto !py-1.5 text-xs font-medium bg-white"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          >
            <option value="">{t('common.all')} – {t('common.location')}</option>
            {(locations || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} – {l.name}
              </option>
            ))}
          </select>
          {rows && (
            <span className="text-xs text-slate-400">
              {rows.length} {t('master.workstations').toLowerCase()}
            </span>
          )}
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
            onClick={() => setEdit({ code: '', location_id: locationId || locations?.[0]?.id || '' })}
          >
            <IconPlus className="w-4 h-4" />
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
            <tbody className="divide-y divide-slate-100">
              {rows.map((w) => (
                <tr key={w.id} className="tr-hover">
                  <td className="td font-mono font-semibold text-slate-900">{w.code}</td>
                  <td className="td">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium text-slate-700 border border-slate-200">
                      {w.location_code}
                    </span>
                  </td>
                  <td className="td font-mono">{w.asset_count}</td>
                  <td className="td">
                    {w.complete ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t('master.complete')}</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200"
                        title={w.missing_types.join(', ')}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        <span>
                          {t('master.incomplete')}: {w.missing_types.map((m) => t('types.' + m)).join(', ')}
                        </span>
                      </span>
                    )}
                  </td>
                  <td className="td text-right">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn-ghost !p-1.5 text-slate-600 hover:text-slate-900"
                          onClick={() => setEdit(w)}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost !p-1.5 text-slate-400 hover:text-red-600"
                          onClick={() => remove(w)}
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                        >
                          <IconTrash className="w-4 h-4" />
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
        <Modal title={edit.id ? t('common.edit') : t('master.newWorkstation')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label={t('common.location')}>
              <select
                className="input"
                required
                value={edit.location_id}
                onChange={(e) => setEdit({ ...edit, location_id: e.target.value })}
              >
                <option value="" disabled>-- Pilih Lokasi --</option>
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
                placeholder="e.g. LT2-N004"
                value={edit.code}
                onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <div className="pt-2">
              <button type="submit" className="btn-primary w-full">
                {t('common.save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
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
            <option value="">-- Pilih Lokasi --</option>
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
              {isStorage ? `-- ${t('asset.inStorage')} --` : `-- Tanpa Workstation / Gudang --`}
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
            placeholder="e.g. SN-882947192"
            value={f.serial_number}
            onChange={(e) => setF({ ...f, serial_number: e.target.value })}
          />
        </Field>
        {!asset && (
          <Field label={`${t('common.assetId')} (${t('common.autoGenerated')})`} optional>
            <input
              className="input font-mono"
              placeholder="COM-DL-0528 (leave blank for auto)"
              value={f.asset_code}
              onChange={(e) => setF({ ...f, asset_code: e.target.value.toUpperCase() })}
            />
          </Field>
        )}
        <div className="pt-2">
          <button type="submit" className="btn-primary w-full">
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
        <p className="text-xs text-slate-500 leading-relaxed">{t('master.importHint')}</p>
        <div className="flex items-center gap-2">
          <a
            className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}
            download="assets-template.csv"
          >
            <IconDownload className="w-4 h-4" />
            <span>{t('master.downloadTemplate')}</span>
          </a>
        </div>
        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center hover:bg-slate-50/50 transition-colors">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={onFile}
            className="w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
          />
        </div>
        {rows.length > 0 && !result && (
          <button type="button" className="btn-primary w-full" onClick={submit}>
            {t('master.importCsv')} ({rows.length} {t('common.rows')})
          </button>
        )}
        {result && result.errors.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <div className="mb-2 text-xs font-bold text-rose-800">Import Errors:</div>
            <ul className="max-h-40 space-y-1 overflow-auto text-xs text-rose-700">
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
function AssetsTab({ isAdmin }) {
  const { t } = useI18n();
  const toast = useToast();
  const [locations] = useLoad('/locations');
  const [filters, setFilters] = useState({ location_id: '', type: '', status: '', q: '' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const params = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    [filters]
  );
  const [rows, reload] = useLoad('/assets', params);
  const [edit, setEdit] = useState(undefined);
  const [importing, setImporting] = useState(false);
  const timer = useRef();

  useEffect(() => setPage(0), [filters]);

  const onSearch = (v) => {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFilters((f) => ({ ...f, q: v })), 300);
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
    <div className="card overflow-hidden">
      {/* Search and Filters Toolbar */}
      <div className="border-b border-slate-100 p-4 bg-slate-50/50 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            {/* Search Box */}
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <input
                className="input !py-1.5 !pl-9 !pr-8 text-xs font-medium"
                placeholder={t('common.search')}
                value={q}
                onChange={(e) => onSearch(e.target.value)}
              />
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              {q && (
                <button
                  type="button"
                  onClick={() => onSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <IconClose className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Location filter */}
            <select
              aria-label={t('common.location')}
              className="input !w-auto !py-1.5 text-xs font-medium bg-white"
              value={filters.location_id}
              onChange={setFilter('location_id')}
            >
              <option value="">{t('common.location')}: {t('common.all')}</option>
              {(locations || []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>

            {/* Type filter */}
            <select
              aria-label={t('common.type')}
              className="input !w-auto !py-1.5 text-xs font-medium bg-white"
              value={filters.type}
              onChange={setFilter('type')}
            >
              <option value="">{t('common.type')}: {t('common.all')}</option>
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {t('types.' + x)}
                </option>
              ))}
            </select>

            {/* Status filter */}
            <select
              aria-label={t('common.status')}
              className="input !w-auto !py-1.5 text-xs font-medium bg-white"
              value={filters.status}
              onChange={setFilter('status')}
            >
              <option value="">{t('common.status')}: {t('common.all')}</option>
              {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((x) => (
                <option key={x} value={x}>
                  {t('status.' + x)}
                </option>
              ))}
            </select>

            {/* Clear filters button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-ghost !py-1.5 !px-2.5 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-1"
              >
                <IconClose className="w-3.5 h-3.5" />
                <span>{t('master.clearFilters')}</span>
              </button>
            )}
          </div>

          {/* Admin Action Buttons */}
          {isAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
                onClick={() => setImporting(true)}
              >
                <IconUpload className="w-4 h-4" />
                <span>{t('master.importCsv')}</span>
              </button>
              <button
                type="button"
                className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
                onClick={() => setEdit(null)}
              >
                <IconPlus className="w-4 h-4" />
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
          description="Tidak ditemukan data aset yang sesuai dengan kriteria filter pencarian."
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
          {/* ======================================================== */}
          {/* DESKTOP TABLE VIEW                                      */}
          {/* ======================================================== */}
          <div className="hidden md:block overflow-x-auto">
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
              <tbody className="divide-y divide-slate-100">
                {view.map((a) => (
                  <tr key={a.id} className="tr-hover">
                    <td className="td font-mono font-semibold">
                      <Link
                        className="inline-flex items-center gap-1 text-brand-700 hover:text-brand-800 hover:underline"
                        to={`/assets/${a.id}`}
                      >
                        <span>{a.asset_code}</span>
                        <IconArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                      </Link>
                    </td>
                    <td className="td font-medium text-slate-800">{t('types.' + a.asset_type)}</td>
                    <td className="td font-mono text-xs text-slate-600">{a.serial_number}</td>
                    <td className="td">
                      {a.workstation_code ? (
                        <span className="font-mono text-xs font-semibold text-slate-800">
                          {a.workstation_code}
                        </span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500 font-medium">
                          {a.location_code}
                        </span>
                      )}
                    </td>
                    <td className="td">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="td text-right">
                      {isAdmin && (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="btn-ghost !p-1.5 text-slate-600 hover:text-slate-900"
                            onClick={() => setEdit(a)}
                            title={t('common.edit')}
                            aria-label={t('common.edit')}
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !p-1.5 text-slate-400 hover:text-red-600"
                            onClick={() => remove(a)}
                            title={t('common.delete')}
                            aria-label={t('common.delete')}
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ======================================================== */}
          {/* MOBILE ADAPTIVE CARD LIST                                */}
          {/* ======================================================== */}
          <div className="divide-y divide-slate-100 md:hidden">
            {view.map((a) => (
              <div key={a.id} className="p-4 transition-colors hover:bg-slate-50/70">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/assets/${a.id}`}
                      className="font-mono text-sm font-bold text-brand-700 hover:underline flex items-center gap-1"
                    >
                      <span>{a.asset_code}</span>
                      <IconArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                    <div className="mt-0.5 text-xs font-medium text-slate-700">
                      {t('types.' + a.asset_type)}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      {t('common.serial')}
                    </span>
                    <span className="font-mono text-slate-800">{a.serial_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      {t('common.workstation')}
                    </span>
                    <span className="font-mono font-medium text-slate-800">
                      {a.workstation_code || a.location_code}
                    </span>
                  </div>
                </div>

                {isAdmin && (
                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      className="btn-secondary !py-1 !px-2.5 text-xs"
                      onClick={() => setEdit(a)}
                    >
                      <IconEdit className="w-3.5 h-3.5 mr-1" />
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost !py-1 !px-2.5 text-xs text-red-600 hover:bg-red-50"
                      onClick={() => remove(a)}
                    >
                      <IconTrash className="w-3.5 h-3.5 mr-1" />
                      {t('common.delete')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination Component */}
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
    </div>
  );
}

// ---------------------------------------------------------------------- Master Data Page
export default function MasterData() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isAdmin = can(user, 'manageMaster');
  const [tab, setTab] = useState('assets');

  const tabs = [
    { id: 'assets', label: t('master.assets'), icon: IconBox },
    { id: 'workstations', label: t('master.workstations'), icon: IconWorkstation },
    { id: 'locations', label: t('master.locations'), icon: IconLocation },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1>{t('master.title')}</h1>
          <p className="mt-1 text-xs text-slate-500">{t('master.subtitle')}</p>
        </div>
        {!isAdmin && (
          <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 border border-amber-200">
            {t('master.requiresAdmin')}
          </span>
        )}
      </div>

      {/* Segmented Tab Bar */}
      <div className="flex items-center gap-1.5 rounded-xl bg-slate-200/60 p-1 w-fit border border-slate-200/80" role="tablist">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-150 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {tab === 'assets' && <AssetsTab isAdmin={isAdmin} />}
      {tab === 'workstations' && <WorkstationsTab isAdmin={isAdmin} />}
      {tab === 'locations' && <LocationsTab isAdmin={isAdmin} />}
    </div>
  );
}
