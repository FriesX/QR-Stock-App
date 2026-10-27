import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { Field, Modal, TableSkeleton } from '../components/ui';

const ROLES = ['ADMIN', 'TECHNICIAN', 'USER'];

export default function Users() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);

  const load = () => api.get('/users').then((r) => setRows(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit.id) await api.put(`/users/${edit.id}`, { full_name: edit.full_name, role: edit.role, password: edit.password || undefined });
      else await api.post('/users', edit);
      toast(t('common.saved'));
      setEdit(null);
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };
  const remove = async (u) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await api.delete(`/users/${u.id}`);
      toast(t('common.deleted'));
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1>{t('users.title')}</h1>
        <button className="btn-primary" onClick={() => setEdit({ username: '', password: '', full_name: '', role: 'USER' })}>+ {t('users.newUser')}</button>
      </div>
      <div className="card overflow-hidden">
        {!rows ? (
          <TableSkeleton cols={4} />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">{t('common.username')}</th>
                <th className="th">{t('common.fullName')}</th>
                <th className="th">{t('common.role')}</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((u) => (
                <tr key={u.id} className="tr-hover">
                  <td className="td font-semibold">{u.username}</td>
                  <td className="td">{u.full_name}</td>
                  <td className="td">{t(`users.roles.${u.role}`)}</td>
                  <td className="td space-x-2 text-right">
                    <button className="btn-ghost !px-3 !py-1" onClick={() => setEdit({ ...u, password: '' })}>{t('common.edit')}</button>
                    {u.id !== me.id && <button className="btn-danger !px-3 !py-1" onClick={() => remove(u)}>{t('common.delete')}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {edit && (
        <Modal title={edit.id ? t('users.editUser') : t('users.newUser')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            {!edit.id && (
              <Field label={t('common.username')}>
                <input className="input" required value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} />
              </Field>
            )}
            <Field label={t('common.fullName')}>
              <input className="input" required value={edit.full_name} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} />
            </Field>
            <Field label={t('common.role')}>
              <select className="input" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{t(`users.roles.${r}`)}</option>)}
              </select>
            </Field>
            <Field label={edit.id ? t('users.newPassword') : t('common.password')}>
              <input className="input" type="password" minLength={edit.id && !edit.password ? 0 : 6} required={!edit.id} value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </Field>
            <button className="btn-primary w-full">{t('common.save')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
