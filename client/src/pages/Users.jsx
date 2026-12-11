import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import { useI18n } from '../i18n';
import { useToast } from '../components/Toast';
import { Field, Modal, TableSkeleton, EmptyState } from '../components/ui';
import { IconUsers, IconPlus, IconEdit, IconTrash } from '../components/Icons';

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
      if (edit.id) {
        await api.put(`/users/${edit.id}`, {
          full_name: edit.full_name,
          role: edit.role,
          password: edit.password || undefined,
        });
      } else {
        await api.post('/users', edit);
      }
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
        <span className="inline-flex items-center rounded-md border border-signal/35 bg-signal-soft px-2 py-0.5 text-xs font-semibold text-signal-ink">
          {t(`users.roles.${role}`)}
        </span>
      );
    }
    if (role === 'TECHNICIAN') {
      return (
        <span className="inline-flex items-center rounded-md border border-pine-600/25 bg-pine-50 px-2 py-0.5 text-xs font-semibold text-pine-700 dark:border-pine-500/35 dark:bg-pine-500/15 dark:text-emerald-300">
          {t(`users.roles.${role}`)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-md border border-line-strong bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-secondary">
        {t(`users.roles.${role}`)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>{t('users.title')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('users.subtitle')}</p>
        </div>
        <button
          type="button"
          className="btn-primary !py-2 !px-3.5 text-xs font-semibold"
          onClick={() => setEdit({ username: '', password: '', full_name: '', role: 'USER' })}
        >
          <IconPlus className="h-4 w-4" />
          <span>{t('users.newUser')}</span>
        </button>
      </div>

      {/* Users Table */}
      <section className="card overflow-hidden">
        <div className="surface-strip flex items-center justify-between px-5 py-3.5">
          <h2>{t('users.title')}</h2>
          <span className="num font-mono text-xs text-ink-muted">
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
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} className="tr-hover">
                    <td className="td">
                      <span className="tag-code">{u.username}</span>
                    </td>
                    <td className="td font-medium text-ink">{u.full_name}</td>
                    <td className="td">{roleBadge(u.role)}</td>
                    <td className="td text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="btn-ghost !min-h-[32px] !p-1.5"
                          onClick={() => setEdit({ ...u, password: '' })}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                        >
                          <IconEdit className="h-4 w-4" />
                        </button>
                        {u.id !== me.id && (
                          <button
                            type="button"
                            className="btn-ghost !min-h-[32px] !p-1.5 text-ink-muted hover:text-crimson-600 dark:hover:text-red-400"
                            onClick={() => remove(u)}
                            title={t('common.delete')}
                            aria-label={t('common.delete')}
                          >
                            <IconTrash className="h-4 w-4" />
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
      </section>

      {edit && (
        <Modal title={edit.id ? t('users.editUser') : t('users.newUser')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            {!edit.id && (
              <Field label={t('common.username')}>
                <input
                  className="input font-mono"
                  required
                  placeholder="john.doe"
                  value={edit.username}
                  onChange={(e) => setEdit({ ...edit, username: e.target.value })}
                />
              </Field>
            )}
            <Field label={t('common.fullName')}>
              <input
                className="input"
                required
                placeholder="John Doe"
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
                placeholder="••••••••"
                value={edit.password}
                onChange={(e) => setEdit({ ...edit, password: e.target.value })}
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
    </div>
  );
}
