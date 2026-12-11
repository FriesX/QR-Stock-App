import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';
import { useI18n } from '../i18n';
import { TableSkeleton } from '../components/ui';
import { IconPrint, IconSearch, IconQrCode, IconClose } from '../components/Icons';

const TYPES = ['CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET'];

/** High-contrast physical asset sticker (always black ink on white stock for printing). */
export function AssetLabel({ asset }) {
  const { t } = useI18n();
  return (
    <div
      className="qr-label flex items-center gap-3 rounded-sm bg-white p-2.5 text-black"
      style={{
        border: '2.5px solid #000',
        width: '8.2cm',
        height: '3.8cm',
        boxSizing: 'border-box',
      }}
    >
      <div className="shrink-0 bg-white">
        <QRCodeSVG value={asset.asset_code} size={96} level="M" marginSize={0} bgColor="#ffffff" fgColor="#000000" />
      </div>
      <div className="min-w-0 flex-1 text-left leading-snug text-black" style={{ fontSize: '11px' }}>
        <div className="font-mono text-[15px] font-bold tracking-tight text-black">{asset.asset_code}</div>
        <div className="mt-1 text-neutral-800">
          {t('common.type')}: <b className="font-bold text-black">{t('types.' + asset.asset_type)}</b>
        </div>
        <div className="text-neutral-800">
          WS: <b className="font-mono font-bold text-black">{asset.workstation_code || '-'}</b>
        </div>
        <div className="truncate text-neutral-800">
          SN: <b className="font-mono text-black">{asset.serial_number}</b>
        </div>
        <div className="mt-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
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
      <div className="no-print flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>{t('labels.title')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('labels.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selected.size > 0 && (
            <button
              type="button"
              className="btn-secondary !py-2 !px-3 text-xs font-semibold"
              onClick={() => setSelected(new Set())}
            >
              <IconClose className="h-3.5 w-3.5" />
              <span>{t('labels.clearSelection')}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-primary !py-2 !px-4 text-xs font-semibold"
            disabled={!selected.size}
            onClick={() => window.print()}
          >
            <IconPrint className="h-4 w-4" />
            <span className="num">
              {t('labels.printSelected')} ({selected.size})
            </span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 print:block">
        {/* Asset Selection Workbench */}
        <section className="no-print card overflow-hidden">
          <div className="surface-strip flex flex-wrap items-center gap-2 p-4">
            <div className="relative min-w-[160px] flex-1">
              <input
                className="input !py-1.5 !pl-8 text-xs font-medium"
                placeholder={t('common.search')}
                value={filters.q}
                onChange={set('q')}
              />
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            </div>
            <select
              aria-label={t('common.location')}
              className="input !w-auto !py-1.5 text-xs font-medium"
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
              className="input !w-auto !py-1.5 text-xs font-medium"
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
            <div className="max-h-[540px] overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="th w-10">
                      <input
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer rounded border-line-strong accent-signal"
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
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id} className="tr-hover">
                      <td className="td">
                        <input
                          type="checkbox"
                          className="h-4 w-4 cursor-pointer rounded border-line-strong accent-signal"
                          aria-label={a.asset_code}
                          checked={selected.has(a.id)}
                          onChange={() => toggle(a.id)}
                        />
                      </td>
                      <td className="td font-mono text-xs font-semibold text-ink">{a.asset_code}</td>
                      <td className="td text-xs font-medium text-ink-secondary">
                        {t('types.' + a.asset_type)}
                      </td>
                      <td className="td font-mono text-xs text-ink-muted">
                        {a.workstation_code || '-'}
                      </td>
                      <td className="td text-right">
                        <button
                          type="button"
                          className="btn-ghost !min-h-[28px] !px-2.5 !py-1 text-xs font-semibold text-signal"
                          onClick={() => printOnly(a)}
                        >
                          {t('labels.single')}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td className="td py-10 text-center text-ink-muted" colSpan={5}>
                        {t('common.noData')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Live Sticker Sheet Preview (#print-area) */}
        <section
          id="print-area"
          className="card flex flex-col overflow-hidden print:w-full print:border-none print:bg-transparent print:p-0 print:shadow-none"
        >
          <div className="no-print surface-strip flex items-center justify-between px-5 py-3.5">
            <h2>{t('labels.preview')}</h2>
            <span className="num font-mono text-xs font-semibold text-signal">
              {t('labels.selected', { n: selected.size })}
            </span>
          </div>

          <div className="flex-1 p-5 print:p-0">
            {chosen.length === 0 ? (
              <div className="no-print flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface-muted/35 p-8 text-center text-ink-muted">
                <IconQrCode className="mb-3 h-10 w-10 opacity-45" />
                <p className="max-w-xs text-xs leading-relaxed">{t('labels.selectHint')}</p>
              </div>
            ) : (
              <div className="flex max-h-[500px] flex-wrap gap-3.5 overflow-y-auto rounded-lg bg-surface-muted/45 p-4 print:m-0 print:max-h-none print:gap-3 print:overflow-visible print:bg-transparent print:p-0">
                {chosen.map((a) => (
                  <AssetLabel key={a.id} asset={a} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
