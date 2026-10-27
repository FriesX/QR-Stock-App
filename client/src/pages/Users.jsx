import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { Field, Modal, TableSkeleton, EmptyState } from '../components/ui';
import {
  IconUsers,
  IconPlus,
  IconEdit,
  IconTrash,
} from '../components/Icons';

const ROLES = ['ADMIN', 'TECHNICIAN', 'USER'];

export default function Users() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);

  const load = () => api.get('/users').then((r) => setRows(r.data));
  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit.id)
        await api.put(`/users/${edit.id}`, {
          full_name: edit.full_name,
          role: edit.role,
          password: edit.password || undefined,
        });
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

  const roleBadge = (role) => {
    if (role === 'ADMIN') {
      return (
        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
          {t(`users.roles.${role}`)}
        </span>
      );
    }
    if (role === 'TECHNICIAN') {
      return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
          {t(`users.roles.${role}`)}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
        {t(`users.roles.${role}`)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <h1>{t('users.title')}</h1>
          <p className="mt-1 text-xs text-slate-500">{t('users.subtitle')}</p>
        </div>
        <button
          type="button"
          className="btn-primary !py-2 !px-3.5 text-xs font-semibold flex items-center gap-1.5"
          onClick={() => setEdit({ username: '', password: '', full_name: '', role: 'USER' })}
        >
          <IconPlus className="w-4 h-4" />
          <span>{t('users.newUser')}</span>
        </button>
      </div>

      {/* Users Table Card */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
          <h2>{t('users.title')}</h2>
          <span className="text-xs text-slate-400 font-mono">
            {rows ? `${rows.length} ${t('common.user').toLowerCase()}` : ''}
          </span>
        </div>

        {!rows ? (
          <TableSkeleton cols={4} rows={5} />
        ) : rows.length === 0 ? (
          <EmptyState icon={IconUsers} title={t('common.noData')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('common.username')}</th>
                  <th className="th">{t('common.fullName')}</th>
                  <th className="th">{t('common.role')}</th>
                  <th className="th text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((u) => (
                  <tr key={u.id} className="tr-hover">
                    <td className="td font-mono font-semibold text-slate-900">{u.username}</td>
                    <td className="td font-medium text-slate-800">{u.full_name}</td>
                    <td className="td">{roleBadge(u.role)}</td>
                    <td className="td text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn-ghost !p-1.5 text-slate-600 hover:text-slate-900"
                          onClick={() => setEdit({ ...u, password: '' })}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        {u.id !== me.id && (
                          <button
                            type="button"
                            className="btn-ghost !p-1.5 text-slate-400 hover:text-red-600"
                            onClick={() => remove(u)}
                            title={t('common.delete')}
                            aria-label={t('common.delete')}
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {edit && (
        <Modal title={edit.id ? t('users.editUser') : t('users.newUser')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            {!edit.id && (
              <Field label={t('common.username')}>
                <input
                  className="input font-mono"
                  required
                  placeholder="e.g. john.doe"
                  value={edit.username}
                  onChange={(e) => setEdit({ ...edit, username: e.target.value })}
                />
              </Field>
            )}
            <Field label={t('common.fullName')}>
              <input
                className="input"
                required
                placeholder="e.g. John Doe"
                value={edit.full_name}
                onChange={(e) => setEdit({ ...edit, full_name: e.target.value })}
              />
            </Field>
            <Field label={t('common.role')}>
              <select
                className="input"
                value={edit.role}
                onChange={(e) => setEdit({ ...edit, role: e.target.value })}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`users.roles.${r}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={edit.id ? t('users.newPassword') : t('common.password')}>
              <input
                className="input font-mono"
                type="password"
                minLength={edit.id && !edit.password ? 0 : 6}
                required={!edit.id}
                placeholder={edit.id ? '•••••••• (leave blank to keep)' : 'Minimum 6 characters'}
                value={edit.password}
                onChange={(e) => setEdit({ ...edit, password: e.target.value })}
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
