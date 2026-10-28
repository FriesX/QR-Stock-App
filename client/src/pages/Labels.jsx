import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';
import { useI18n } from '../i18n';
import { TableSkeleton } from '../components/ui';
import { IconPrint, IconSearch, IconQrCode } from '../components/Icons';

const TYPES = ['CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET'];

/** Professional label: crisp border, precise QR, left-aligned text. */
export function AssetLabel({ asset }) {
  const { t } = useI18n();
  return (
    <div
      className="qr-label flex items-center gap-3 bg-white p-2.5 text-black rounded-sm"
      style={{
        border: '3px solid #000',
        width: '8.2cm',
        height: '3.8cm',
        boxSizing: 'border-box',
      }}
    >
      <div className="shrink-0">
        <QRCodeSVG value={asset.asset_code} size={96} level="M" marginSize={0} />
      </div>
      <div className="min-w-0 flex-1 text-left leading-snug" style={{ fontSize: '11px' }}>
        <div className="font-mono text-[15px] font-black tracking-tight">{asset.asset_code}</div>
        <div className="mt-1 text-slate-800">
          {t('common.type')}: <b className="font-bold">{t('types.' + asset.asset_type)}</b>
        </div>
        <div className="text-slate-800">
          WS: <b className="font-mono font-bold">{asset.workstation_code || '-'}</b>
        </div>
        <div className="truncate text-slate-800">
          SN: <b className="font-mono">{asset.serial_number}</b>
        </div>
        <div className="text-[9px] text-slate-500 uppercase mt-0.5 font-semibold">
          {asset.location_code || ''}
        </div>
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

  useEffect(() => {
    api.get('/locations').then((r) => setLocations(r.data));
  }, []);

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
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1>{t('labels.title')}</h1>
          <p className="mt-1 text-xs text-slate-500">{t('labels.subtitle')}</p>
        </div>
        <button
          type="button"
          className="btn-primary !py-2 !px-4 text-xs font-semibold flex items-center gap-2"
          disabled={!selected.size}
          onClick={() => window.print()}
        >
          <IconPrint className="w-4 h-4" />
          <span>
            {t('labels.printSelected')} ({selected.size})
          </span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 print:block">
        {/* Asset Selection Table */}
        <div className="no-print card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-100 p-4 bg-slate-50/50">
            <div className="relative min-w-[160px] flex-1">
              <input
                className="input !py-1.5 !pl-8 text-xs font-medium"
                placeholder={t('common.search')}
                value={filters.q}
                onChange={set('q')}
              />
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            </div>
            <select
              aria-label={t('common.location')}
              className="input !w-auto !py-1.5 text-xs font-medium bg-white"
              value={filters.location_id}
              onChange={set('location_id')}
            >
              <option value="">
                {t('common.location')}: {t('common.all')}
              </option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>
            <select
              aria-label={t('common.type')}
              className="input !w-auto !py-1.5 text-xs font-medium bg-white"
              value={filters.type}
              onChange={set('type')}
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
          </div>

          {!rows ? (
            <TableSkeleton cols={4} rows={6} />
          ) : (
            <div className="max-h-[500px] overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10 border-b border-slate-200">
                  <tr>
                    <th className="th w-10">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        aria-label={t('labels.selectAll')}
                        checked={!!allShown}
                        onChange={toggleAll}
                      />
                    </th>
                    <th className="th">{t('common.assetId')}</th>
                    <th className="th">{t('common.type')}</th>
                    <th className="th">{t('common.workstation')}</th>
                    <th className="th text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((a) => (
                    <tr key={a.id} className="tr-hover">
                      <td className="td">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                          aria-label={a.asset_code}
                          checked={selected.has(a.id)}
                          onChange={() => toggle(a.id)}
                        />
                      </td>
                      <td className="td font-mono font-semibold text-slate-900">{a.asset_code}</td>
                      <td className="td font-medium text-slate-700">
                        {t('types.' + a.asset_type)}
                      </td>
                      <td className="td font-mono text-xs text-slate-600">
                        {a.workstation_code || '-'}
                      </td>
                      <td className="td text-right">
                        <button
                          type="button"
                          className="btn-ghost !py-1 !px-2.5 text-xs font-semibold"
                          onClick={() => printOnly(a)}
                        >
                          {t('labels.single')}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td className="td text-center text-slate-400 py-6" colSpan={5}>
                        {t('common.noData')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Label Sheet Preview */}
        <div
          id="print-area"
          className="card p-6 flex flex-col justify-between print:border-none print:shadow-none print:p-0 print:bg-transparent print:w-full"
        >
          <div>
            <div className="no-print flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2>{t('labels.preview')}</h2>
              <span className="text-xs font-mono font-semibold text-brand-700">
                {t('labels.selected', { n: selected.size })}
              </span>
            </div>

            {chosen.length === 0 ? (
              <div className="no-print flex flex-col items-center justify-center p-12 text-center text-slate-400">
                <IconQrCode className="w-12 h-12 mb-2 opacity-40" />
                <p className="text-xs max-w-xs">{t('labels.selectHint')}</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-4 overflow-y-auto max-h-[500px] p-2 print:p-0 print:m-0 print:max-h-none print:overflow-visible print:gap-3">
                {chosen.map((a) => (
                  <AssetLabel key={a.id} asset={a} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
