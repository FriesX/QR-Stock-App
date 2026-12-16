import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';
import { useTheme } from '../ThemeContext';
import {
  IconQrCode,
  IconAlertTriangle,
  IconSun,
  IconMoon,
  IconGlobe,
  IconShield,
  IconScan,
  IconBox,
  IconTickets,
} from '../components/Icons';

export default function Login() {
  const { login } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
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
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Committed Graphite Specimen Panel (Desktop) */}
      <div className="hidden flex-col justify-between border-r border-rail-border bg-rail p-10 text-rail-ink lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-signal text-white">
            <IconQrCode className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight text-rail-ink">
              {t('login.title')}
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-rail-muted">
              IT ASSET OPS · QR LEDGER
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold leading-tight tracking-[-0.03em] text-rail-ink">
              {t('login.subtitle')}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-rail-muted">
              {t('dashboard.subtitle')}
            </p>
          </div>

          {/* Physical Asset Tag Schematic Specimen */}
          <div className="max-w-sm rounded-xl border border-rail-border bg-rail-surface p-5">
            <div className="flex items-center justify-between border-b border-rail-border pb-3">
              <span className="font-mono text-sm font-semibold tracking-tight text-rail-ink">
                COM-DL-0001
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-pine-500/35 bg-pine-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                UP RUNNING
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-3 font-mono text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-rail-muted">FLOOR</div>
                <div className="mt-0.5 font-semibold text-rail-ink">LT2</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-rail-muted">DESK</div>
                <div className="mt-0.5 font-semibold text-rail-ink">LT2-N001</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-rail-muted">BUNDLE</div>
                <div className="mt-0.5 font-semibold text-rail-ink">5 / 5</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-rail-border pt-3 text-center font-mono text-[10px] font-semibold">
              {['CPU', 'MON', 'KBD', 'MOU', 'HDS'].map((slot) => (
                <div
                  key={slot}
                  className="rounded border border-rail-border bg-rail px-1.5 py-1 text-rail-muted"
                >
                  {slot}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-rail-border pt-6 text-xs text-rail-muted">
            <div className="flex items-center gap-2">
              <IconBox className="h-4 w-4 text-signal" />
              <span>{t('nav.masterData')}</span>
            </div>
            <div className="flex items-center gap-2">
              <IconScan className="h-4 w-4 text-signal" />
              <span>{t('nav.scan')}</span>
            </div>
            <div className="flex items-center gap-2">
              <IconTickets className="h-4 w-4 text-signal" />
              <span>{t('nav.tickets')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-rail-muted">
          <IconShield className="h-4 w-4 shrink-0 text-rail-muted" />
          <span>{t('login.securityNote')}</span>
        </div>
      </div>

      {/* Right Authentication Surface */}
      <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
        {/* Top Utility Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-signal text-white">
              <IconQrCode className="h-5 w-5" />
            </div>
            <span className="text-sm font-semibold text-ink">{t('login.title')}</span>
          </div>
          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
              title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
              aria-label={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
            >
              {theme === 'dark' ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
            </button>
            <div className="relative flex items-center">
              <IconGlobe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
              <select
                aria-label="Language"
                className="h-9 cursor-pointer rounded-lg border border-line bg-surface pl-7 pr-2.5 text-xs font-medium text-ink transition-colors hover:border-line-strong"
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

        {/* Sign-in Card */}
        <div className="mx-auto my-8 w-full max-w-[380px]">
          <div className="card p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-[-0.025em] text-ink">
                {t('login.title')}
              </h1>
              <p className="mt-1.5 text-sm text-ink-muted">{t('login.subtitle')}</p>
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
                  placeholder="admin"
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
                  className="animate-fade flex items-center gap-2 rounded-lg border border-crimson-600/35 bg-crimson-50 px-3 py-2.5 text-xs font-medium text-crimson-700 dark:border-crimson-500/40 dark:bg-crimson-500/15 dark:text-red-300"
                >
                  <IconAlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary mt-2 w-full !min-h-[42px] text-sm font-semibold"
                disabled={busy || !username || !password}
              >
                {t('login.signIn')}
              </button>
            </form>
          </div>
        </div>

        <div className="text-center text-xs text-ink-muted lg:text-left">
          <span className="lg:hidden">{t('login.securityNote')}</span>
        </div>
      </div>
    </div>
  );
}
