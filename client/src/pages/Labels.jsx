import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';
import { useI18n } from '../i18n';
import { TableSkeleton } from '../components/ui';

const TYPES = ['CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET'];

/** Professional label: 4px black frame, precise QR, left-aligned text. */
export function AssetLabel({ asset }) {
  const { t } = useI18n();
  return (
    <div
      className="qr-label flex items-center gap-3 bg-white p-2 text-black"
      style={{ border: '4px solid #000', width: '8cm', height: '3.6cm', boxSizing: 'border-box' }}
    >
      <QRCodeSVG value={asset.asset_code} size={100} level="M" marginSize={0} />
      <div className="min-w-0 flex-1 text-left leading-tight" style={{ fontSize: '11px' }}>
        <div className="font-mono text-[14px] font-extrabold">{asset.asset_code}</div>
        <div>{t('common.type')}: <b>{t('types.' + asset.asset_type)}</b></div>
        <div>WS: <b>{asset.workstation_code}</b></div>
        <div className="truncate">SN: <b>{asset.serial_number}</b></div>
      </div>
    </div>
  );
}

export default function Labels() {
  const { t } = useI18n();
  const [locations, setLocations] = useState([]);
  const [filters, setFilters] = useState({ location_id: '', type: '', q: '' });
  const [rows, setRows] = useState(null);
  const [selected, setSelected] = useState(new Set());

  useEffect(() => { api.get('/locations').then((r) => setLocations(r.data)); }, []);
  useEffect(() => {
    setRows(null);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get('/assets', { params }).then((r) => setRows(r.data));
  }, [filters]);

  const toggle = (id) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };
  const allShown = rows && rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggleAll = () => {
    const s = new Set(selected);
    rows.forEach((r) => (allShown ? s.delete(r.id) : s.add(r.id)));
    setSelected(s);
  };
  const chosen = useMemo(() => (rows || []).filter((r) => selected.has(r.id)), [rows, selected]);
  const printOnly = (asset) => {
    setSelected(new Set([asset.id]));
    setTimeout(() => window.print(), 100);
  };
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1>{t('labels.title')}</h1>
        <button className="btn-primary" disabled={!selected.size} onClick={() => window.print()}>
          🖨 {t('labels.printSelected')} ({selected.size})
        </button>
      </div>

      <div className="no-print grid gap-5 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex flex-wrap gap-3 p-4">
            <input className="input !w-48" placeholder={t('common.search')} value={filters.q} onChange={set('q')} />
            <select aria-label={t('common.location')} className="input !w-auto" value={filters.location_id} onChange={set('location_id')}>
              <option value="">{t('common.location')}: {t('common.all')}</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
            </select>
            <select aria-label={t('common.type')} className="input !w-auto" value={filters.type} onChange={set('type')}>
              <option value="">{t('common.type')}: {t('common.all')}</option>
              {TYPES.map((x) => <option key={x} value={x}>{t('types.' + x)}</option>)}
            </select>
          </div>
          {!rows ? (
            <TableSkeleton cols={4} />
          ) : (
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-white/90 backdrop-blur">
                  <tr>
                    <th className="th w-10"><input type="checkbox" aria-label={t('labels.selectAll')} checked={!!allShown} onChange={toggleAll} /></th>
                    <th className="th">{t('common.assetId')}</th>
                    <th className="th">{t('common.type')}</th>
                    <th className="th">{t('common.workstation')}</th>
                    <th className="th" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((a) => (
                    <tr key={a.id} className="tr-hover">
                      <td className="td"><input type="checkbox" aria-label={a.asset_code} checked={selected.has(a.id)} onChange={() => toggle(a.id)} /></td>
                      <td className="td font-mono font-semibold">{a.asset_code}</td>
                      <td className="td">{t('types.' + a.asset_type)}</td>
                      <td className="td">{a.workstation_code}</td>
                      <td className="td text-right"><button className="btn-ghost !px-3 !py-1" onClick={() => printOnly(a)}>{t('labels.single')}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="text-sm text-slate-500 xl:hidden">{t('labels.selected', { n: selected.size })}</div>
      </div>

      <div id="print-area" className="card p-5">
        <h2 className="no-print mb-4">{t('labels.preview')}</h2>
        {chosen.length === 0 ? (
          <p className="no-print text-sm text-slate-400">{t('labels.selectHint')}</p>
        ) : (
          <div className="flex flex-wrap gap-4 print:gap-2">
            {chosen.map((a) => <AssetLabel key={a.id} asset={a} />)}
          </div>
        )}
      </div>
    </div>
  );
}
