import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';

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

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card animate-pop w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-indigo-600 text-xl font-black text-white shadow-glow">
            QR
          </div>
          <h1>{t('login.title')}</h1>
          <p className="text-sm text-slate-500">{t('login.subtitle')}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">{t('common.username')}</span>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
          </label>
          <label className="block">
            <span className="label">{t('common.password')}</span>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <button className="btn-primary w-full" disabled={busy || !username || !password}>
            {t('login.signIn')}
          </button>
        </form>
        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <span>
            {t('login.demo')}: admin / technician / user
          </span>
          <select aria-label="Language" className="rounded-lg border border-slate-200 bg-white/80 px-2 py-1" value={lang} onChange={(e) => setLang(e.target.value)}>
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
