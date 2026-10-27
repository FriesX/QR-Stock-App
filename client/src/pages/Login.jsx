import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';
import { IconQrCode, IconAlertTriangle } from '../components/Icons';

export default function Login() {
  const { login } = useAuth();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(username, password);
      navigate('/', { replace: true });
    } catch {
      setError(t('login.invalid'));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (u) => {
    setUsername(u);
    setPassword(u === 'admin' ? 'admin123' : u === 'technician' ? 'tech123' : 'user123');
    setError('');
  };

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div className="card w-full max-w-sm p-8 shadow-md border border-slate-200/90 animate-slideDown">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white shadow-xs">
            <IconQrCode className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{t('login.title')}</h1>
          <p className="mt-1 text-xs text-slate-500">{t('login.subtitle')}</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">{t('common.username')}</span>
            <input
              className="input font-mono"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              autoComplete="username"
              placeholder="e.g. admin"
            />
          </label>
          <label className="block">
            <span className="label">{t('common.password')}</span>
            <input
              className="input font-mono"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 animate-fade"
            >
              <IconAlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary w-full !py-2.5 text-sm font-semibold"
            disabled={busy || !username || !password}
          >
            {t('login.signIn')}
          </button>
        </form>

        {/* Demo Fast Logins */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-2 text-center">
            {t('login.demo')}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {['admin', 'technician', 'user'].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => fillDemo(u)}
                className="btn-secondary !py-1 !px-2 font-mono text-[11px] truncate capitalize hover:border-brand-500 hover:text-brand-700"
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Language selector footer */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Language:</span>
          <select
            aria-label="Language"
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 font-medium"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            {Object.entries(LANGS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.lang}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
