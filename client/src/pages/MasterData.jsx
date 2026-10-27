import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/Badges';
import { Field, Modal, TableSkeleton } from '../components/ui';

const TYPES = ['CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET'];
const PAGE_SIZE = 25;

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

// ------------------------------------------------------------------ Locations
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
      {isAdmin && (
        <div className="flex justify-end p-4 pb-0">
          <button className="btn-primary" onClick={() => setEdit({ code: '', name: '' })}>
            + {t('master.newLocation')}
          </button>
        </div>
      )}
      {!rows ? (
        <TableSkeleton cols={4} />
      ) : (
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">{t('common.code')}</th>
              <th className="th">{t('common.name')}</th>
              <th className="th">{t('master.workstationsCount')}</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((l) => (
              <tr key={l.id} className="tr-hover">
                <td className="td font-semibold">{l.code}</td>
                <td className="td">{l.name}</td>
                <td className="td">{l.workstation_count}</td>
                <td className="td space-x-2 text-right">
                  {isAdmin && (
                    <>
                      <button className="btn-ghost !px-3 !py-1" onClick={() => setEdit(l)}>{t('common.edit')}</button>
                      <button className="btn-danger !px-3 !py-1" onClick={() => remove(l)}>{t('common.delete')}</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {edit && (
        <Modal title={edit.id ? t('common.edit') : t('master.newLocation')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label={t('common.code')}>
              <input className="input" required value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
            </Field>
            <Field label={t('common.name')}>
              <input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <button className="btn-primary w-full">{t('common.save')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Workstations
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
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 pb-0">
        <select aria-label={t('common.location')} className="input !w-auto" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">{t('common.all')} – {t('common.location')}</option>
          {(locations || []).map((l) => (
            <option key={l.id} value={l.id}>{l.code}</option>
          ))}
        </select>
        {isAdmin && (
          <button className="btn-primary" onClick={() => setEdit({ code: '', location_id: locationId || locations?.[0]?.id || '' })}>
            + {t('master.newWorkstation')}
          </button>
        )}
      </div>
      {!rows ? (
        <TableSkeleton cols={5} />
      ) : (
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">{t('common.workstation')}</th>
              <th className="th">{t('common.location')}</th>
              <th className="th">{t('master.assetsCount')}</th>
              <th className="th">{t('common.status')}</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((w) => (
              <tr key={w.id} className="tr-hover">
                <td className="td font-semibold">{w.code}</td>
                <td className="td">{w.location_code}</td>
                <td className="td">{w.asset_count}</td>
                <td className="td">
                  {w.complete ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">{t('master.complete')}</span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700" title={w.missing_types.join(', ')}>
                      {t('master.incomplete')}: {w.missing_types.map((m) => t('types.' + m)).join(', ')}
                    </span>
                  )}
                </td>
                <td className="td space-x-2 text-right">
                  {isAdmin && (
                    <>
                      <button className="btn-ghost !px-3 !py-1" onClick={() => setEdit(w)}>{t('common.edit')}</button>
                      <button className="btn-danger !px-3 !py-1" onClick={() => remove(w)}>{t('common.delete')}</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {edit && (
        <Modal title={edit.id ? t('common.edit') : t('master.newWorkstation')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label={t('common.location')}>
              <select className="input" required value={edit.location_id} onChange={(e) => setEdit({ ...edit, location_id: e.target.value })}>
                <option value="" disabled />
                {(locations || []).map((l) => (
                  <option key={l.id} value={l.id}>{l.code}</option>
                ))}
              </select>
            </Field>
            <Field label={t('common.code')}>
              <input className="input" required placeholder="LT2-N004" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
            </Field>
            <button className="btn-primary w-full">{t('common.save')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------- Assets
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
            <select className="input" value={f.asset_type} onChange={(e) => setF({ ...f, asset_type: e.target.value })}>
              {TYPES.map((x) => <option key={x} value={x}>{t('types.' + x)}</option>)}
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
        <Field label={`${t('common.workstation')} (${isStorage ? t('asset.inStorage') : t('common.optional')})`}>
          <select
            className="input"
            disabled={isStorage}
            value={f.workstation_id}
            onChange={(e) => setF({ ...f, workstation_id: e.target.value })}
          >
            <option value="">{isStorage ? `-- ${t('asset.inStorage')} --` : `-- Tanpa Workstation / Gudang --`}</option>
            {wsOptions.map((w) => <option key={w.id} value={w.id}>{w.code}</option>)}
          </select>
        </Field>
        <Field label={t('common.status')}>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((s) => (
              <option key={s} value={s}>{t('status.' + s)}</option>
            ))}
          </select>
        </Field>
        <Field label={t('common.serial')}>
          <input className="input" required value={f.serial_number} onChange={(e) => setF({ ...f, serial_number: e.target.value })} />
        </Field>
        {!asset && (
          <Field label={`${t('common.assetId')} (${t('common.autoGenerated')})`}>
            <input className="input" placeholder="COM-DL-0528" value={f.asset_code} onChange={(e) => setF({ ...f, asset_code: e.target.value })} />
          </Field>
        )}
        <button className="btn-primary w-full">{t('common.save')}</button>
      </form>
    </Modal>
  );
}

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
      toast(t('master.importDone', { created: data.created, errors: data.errors.length }), data.errors.length ? 'info' : 'success');
      onDone();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };
  const template = 'asset_type,serial_number,location_code,workstation_code,asset_code\nCPU,SN12345,LT2,LT2-N001,\n';

  return (
    <Modal title={t('master.importCsv')} onClose={onClose} wide>
      <p className="mb-3 text-sm text-slate-500">{t('master.importHint')}</p>
      <a className="btn-ghost mb-3" href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`} download="assets-template.csv">
        {t('master.downloadTemplate')}
      </a>
      <input type="file" accept=".csv,text/csv" onChange={onFile} className="input mb-3" />
      {rows.length > 0 && !result && (
        <button className="btn-primary" onClick={submit}>
          {t('master.importCsv')} ({rows.length} {t('common.rows')})
        </button>
      )}
      {result && result.errors.length > 0 && (
        <ul className="mt-3 max-h-48 overflow-auto rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
          {result.errors.map((er) => (
            <li key={er.row}>#{er.row}: {er.error}</li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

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
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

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
      <div className="flex flex-wrap items-center gap-3 p-4 pb-0">
        <input className="input !w-56" placeholder={t('common.search')} value={q} onChange={(e) => onSearch(e.target.value)} />
        <select aria-label={t('common.location')} className="input !w-auto" value={filters.location_id} onChange={set('location_id')}>
          <option value="">{t('common.location')}: {t('common.all')}</option>
          {(locations || []).map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
        </select>
        <select aria-label={t('common.type')} className="input !w-auto" value={filters.type} onChange={set('type')}>
          <option value="">{t('common.type')}: {t('common.all')}</option>
          {TYPES.map((x) => <option key={x} value={x}>{t('types.' + x)}</option>)}
        </select>
        <select aria-label={t('common.status')} className="input !w-auto" value={filters.status} onChange={set('status')}>
          <option value="">{t('common.status')}: {t('common.all')}</option>
          {['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'].map((x) => <option key={x} value={x}>{t('status.' + x)}</option>)}
        </select>
        {isAdmin && (
          <div className="ml-auto flex gap-2">
            <button className="btn-ghost" onClick={() => setImporting(true)}>{t('master.importCsv')}</button>
            <button className="btn-primary" onClick={() => setEdit(null)}>+ {t('master.newAsset')}</button>
          </div>
        )}
      </div>
      {!rows ? (
        <TableSkeleton rows={8} cols={6} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('common.assetId')}</th>
                  <th className="th">{t('common.type')}</th>
                  <th className="th">{t('common.serial')}</th>
                  <th className="th">{t('common.workstation')}</th>
                  <th className="th">{t('common.status')}</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {view.map((a) => (
                  <tr key={a.id} className="tr-hover">
                    <td className="td font-mono font-semibold">
                      <Link className="text-indigo-600 hover:underline" to={`/assets/${a.id}`}>{a.asset_code}</Link>
                    </td>
                    <td className="td">{t('types.' + a.asset_type)}</td>
                    <td className="td font-mono text-xs">{a.serial_number}</td>
                    <td className="td">{a.workstation_code || <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500 font-medium">{a.location_code}</span>}</td>
                    <td className="td"><StatusBadge status={a.status} /></td>
                    <td className="td space-x-2 text-right">
                      {isAdmin && (
                        <>
                          <button className="btn-ghost !px-3 !py-1" onClick={() => setEdit(a)}>{t('common.edit')}</button>
                          <button className="btn-danger !px-3 !py-1" onClick={() => remove(a)}>{t('common.delete')}</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td className="td text-center text-slate-400" colSpan={6}>{t('common.noData')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between p-4 text-sm text-slate-500">
            <span>{rows.length} {t('common.rows')}</span>
            <div className="flex items-center gap-2">
              <button className="btn-ghost !px-3 !py-1" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>
              <span>{t('common.page')} {page + 1} / {pages}</span>
              <button className="btn-ghost !px-3 !py-1" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>›</button>
            </div>
          </div>
        </>
      )}
      {edit !== undefined && (
        <AssetForm asset={edit} onClose={() => setEdit(undefined)} onSaved={() => { setEdit(undefined); reload(); }} />
      )}
      {importing && <ImportModal onClose={() => setImporting(false)} onDone={reload} />}
    </div>
  );
}

export default function MasterData() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isAdmin = can(user, 'manageMaster');
  const [tab, setTab] = useState('assets');
  const tabs = [
    ['assets', t('master.assets')],
    ['workstations', t('master.workstations')],
    ['locations', t('master.locations')],
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t('master.title')}</h1>
        {!isAdmin && <span className="text-xs text-slate-500">{t('master.requiresAdmin')}</span>}
      </div>
      <div className="flex gap-2" role="tablist">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`btn ${tab === k ? 'bg-gradient-to-r from-indigo-600 to-violet-700 text-white shadow-glow' : 'bg-white/70 text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'assets' && <AssetsTab isAdmin={isAdmin} />}
      {tab === 'workstations' && <WorkstationsTab isAdmin={isAdmin} />}
      {tab === 'locations' && <LocationsTab isAdmin={isAdmin} />}
    </div>
  );
}
