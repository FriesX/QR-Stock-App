import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth, can } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { TableSkeleton, fmtDate } from '../components/ui';

export default function Scan() {
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(null);
  const [locations, setLocations] = useState([]);
  const [locationId, setLocationId] = useState('');

  useEffect(() => {
    api.get('/audits').then((r) => setSessions(r.data));
    api.get('/locations').then((r) => {
      setLocations(r.data);
      if (r.data[0]) setLocationId(String(r.data[0].id));
    });
  }, []);

  const start = async () => {
    try {
      const { data } = await api.post('/audits', { location_id: locationId });
      navigate(`/scan/${data.id}`);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <h1>{t('scan.title')}</h1>
      {can(user, 'startAudit') && (
        <div className="card flex flex-wrap items-end gap-3 p-5">
          <label className="block">
            <span className="label">{t('scan.selectLocation')}</span>
            <select className="input" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.code} – {l.name}</option>)}
            </select>
          </label>
          <button className="btn-primary" onClick={start} disabled={!locationId}>⌖ {t('scan.startAudit')}</button>
        </div>
      )}

      <div className="card overflow-hidden">
        <h2 className="p-5 pb-2">{t('scan.sessions')}</h2>
        {!sessions ? (
          <TableSkeleton cols={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">#</th>
                  <th className="th">{t('common.location')}</th>
                  <th className="th">{t('common.status')}</th>
                  <th className="th">{t('scan.startedBy')}</th>
                  <th className="th">{t('common.date')}</th>
                  <th className="th">MATCHED / MISSING</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="tr-hover">
                    <td className="td font-semibold">{s.id}</td>
                    <td className="td">{s.location_code}</td>
                    <td className="td">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>
                        {s.status === 'Completed' ? t('scan.completed') : t('scan.inProgress')}
                      </span>
                    </td>
                    <td className="td">{s.started_by_name}</td>
                    <td className="td">{fmtDate(s.started_at)}</td>
                    <td className="td">{s.counts.MATCHED || 0} / {s.counts.MISSING || 0}</td>
                    <td className="td text-right"><Link className="btn-ghost !px-3 !py-1" to={`/scan/${s.id}`}>{t('scan.open')}</Link></td>
                  </tr>
                ))}
                {!sessions.length && <tr><td className="td text-center text-slate-400" colSpan={7}>{t('common.noData')}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
