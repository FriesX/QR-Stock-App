import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth, can } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition duration-200 hover:translate-x-1 ${
    isActive
      ? 'bg-gradient-to-r from-indigo-600 to-violet-700 text-white shadow-glow'
      : 'text-slate-600 hover:bg-white/80'
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const location = useLocation();

  const items = [
    { to: '/', label: t('nav.dashboard'), icon: '▦', show: true, end: true },
    { to: '/master', label: t('nav.masterData'), icon: '🗂', show: true },
    { to: '/labels', label: t('nav.labels'), icon: '🏷', show: true },
    { to: '/scan', label: t('nav.scan'), icon: '⌖', show: can(user, 'scan') },
    { to: '/tickets', label: t('nav.tickets'), icon: '🛠', show: true },
    { to: '/users', label: t('nav.users'), icon: '👥', show: can(user, 'manageUsers') },
  ].filter((i) => i.show);

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col p-4 md:flex">
        <div className="card flex h-full flex-col p-4">
          <div className="mb-6 flex items-center gap-3 px-1">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-indigo-600 text-lg font-black text-white shadow-glow">
              QR
            </div>
            <div>
              <div className="font-bold leading-tight text-slate-900">QR Stock</div>
              <div className="text-xs text-slate-500">IT Asset Management</div>
            </div>
          </div>
          <nav className="flex flex-1 flex-col gap-1">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={linkCls}>
                <span aria-hidden>{i.icon}</span>
                {i.label}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-3 border-t border-slate-200/70 pt-4">
            <select
              aria-label="Language"
              className="input !py-1.5"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              {Object.entries(LANGS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.lang}
                </option>
              ))}
            </select>
            <div className="px-1 text-sm">
              <div className="font-semibold text-slate-800">{user.full_name}</div>
              <div className="text-xs text-slate-500">{t(`users.roles.${user.role}`)}</div>
            </div>
            <button className="btn-ghost w-full" onClick={logout}>
              {t('nav.logout')}
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* mobile top bar */}
        <header className="no-print card m-3 flex items-center justify-between gap-2 p-3 md:hidden">
          <span className="font-bold">QR Stock</span>
          <nav className="flex gap-1 overflow-x-auto">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={linkCls} title={i.label}>
                <span aria-hidden>{i.icon}</span>
              </NavLink>
            ))}
          </nav>
          <button className="btn-ghost !px-2 !py-1 text-xs" onClick={logout}>
            {t('nav.logout')}
          </button>
        </header>
        <main key={location.pathname} className="animate-page p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
