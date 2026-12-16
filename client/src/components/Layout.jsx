import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth, can } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';
import { useTheme } from '../ThemeContext';
import {
  IconDashboard,
  IconMaster,
  IconLabels,
  IconScan,
  IconTickets,
  IconUsers,
  IconLogout,
  IconMenu,
  IconClose,
  IconChevronLeft,
  IconChevronRight,
  IconQrCode,
  IconSun,
  IconMoon,
  IconGlobe,
} from './Icons';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('qr_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('qr_sidebar_collapsed', String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: t('nav.dashboard'), icon: IconDashboard, show: true, end: true },
    { to: '/master', label: t('nav.masterData'), icon: IconMaster, show: true },
    { to: '/scan', label: t('nav.scan'), icon: IconScan, show: can(user, 'scan'), highlight: true },
    { to: '/labels', label: t('nav.labels'), icon: IconLabels, show: true },
    { to: '/tickets', label: t('nav.tickets'), icon: IconTickets, show: true },
    { to: '/users', label: t('nav.users'), icon: IconUsers, show: can(user, 'manageUsers') },
  ].filter((i) => i.show);

  const bottomNavItems = [
    { to: '/', label: t('nav.dashboard'), icon: IconDashboard, end: true },
    { to: '/master', label: t('nav.masterData'), icon: IconMaster },
    ...(can(user, 'scan') ? [{ to: '/scan', label: t('nav.scan'), icon: IconScan, isCenter: true }] : []),
    { to: '/tickets', label: t('nav.tickets'), icon: IconTickets },
  ];

  const routeLabel = (() => {
    const seg = location.pathname.split('/')[1];
    if (!seg) return t('nav.dashboard');
    const map = {
      master: t('nav.masterData'),
      assets: t('master.assets'),
      scan: t('nav.scan'),
      labels: t('nav.labels'),
      tickets: t('nav.tickets'),
      users: t('nav.users'),
    };
    return map[seg] || seg;
  })();

  const userInitial = (user.full_name || user.username || 'U').charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* ============================================================== */}
      {/* DESKTOP COMMITTED GRAPHITE RAIL                                */}
      {/* ============================================================== */}
      <aside
        className={`no-print sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-rail-border bg-rail text-rail-ink transition-[width] duration-200 md:flex ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-rail-border px-4">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-signal text-white">
              <IconQrCode className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-rail-ink">
                  <span className="truncate">{t('login.title')}</span>
                </div>
                <div className="truncate font-mono text-[10px] uppercase tracking-[0.08em] text-rail-muted">
                  IT ASSET OPS
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-rail-muted transition-colors hover:bg-rail-surface hover:text-rail-ink lg:flex"
            title={collapsed ? t('nav.expand') : t('nav.collapse')}
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          >
            {collapsed ? <IconChevronRight className="h-4 w-4" /> : <IconChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group flex min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-signal text-white'
                      : 'text-rail-muted hover:bg-rail-surface hover:text-rail-ink'
                  } ${collapsed ? 'justify-center !px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                        isActive ? 'text-white' : 'text-rail-muted group-hover:text-rail-ink'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {item.highlight && !collapsed && !isActive && (
                      <span className="ml-auto rounded border border-rail-border bg-rail-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-rail-muted">
                        QR
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Rail Footer: User & Sign out */}
        <div className="border-t border-rail-border p-3">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-rail-border bg-rail-surface px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-rail-border bg-rail font-mono text-xs font-semibold text-rail-ink">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-rail-ink">
                    {user.full_name || user.username}
                  </div>
                  <div className="truncate text-[11px] text-rail-muted">
                    {t(`users.roles.${user.role}`)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-rail-muted transition-colors hover:bg-crimson-600/20 hover:text-red-300"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <IconLogout className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={logout}
                className="grid h-9 w-9 place-items-center rounded-lg text-rail-muted transition-colors hover:bg-crimson-600/20 hover:text-red-300"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <IconLogout className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ============================================================== */}
      {/* MAIN CONTENT SHELL & UTILITY BAR                               */}
      {/* ============================================================== */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-8">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-xs md:px-8">
          {/* Left: Mobile trigger + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted md:hidden"
              aria-label={t('nav.menu')}
            >
              <IconMenu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-signal text-white md:hidden">
                <IconQrCode className="h-4 w-4" />
              </div>
              <span className="truncate text-sm font-semibold tracking-tight text-ink md:hidden">
                {t('login.title')}
              </span>

              <div className="hidden items-center gap-2 text-xs md:flex">
                <span className="font-mono font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  {t('login.title')}
                </span>
                <span className="text-line-strong">/</span>
                <span className="font-semibold text-ink">{routeLabel}</span>
              </div>
            </div>
          </div>

          {/* Right: Quick Scan, Theme Toggle, Language, Role */}
          <div className="flex items-center gap-2">
            {can(user, 'scan') && (
              <Link
                to="/scan"
                className="btn-primary !min-h-[34px] !px-3 !py-1.5 text-xs"
                title={t('nav.quickScan')}
              >
                <IconScan className="h-4 w-4" />
                <span className="hidden sm:inline">{t('nav.quickScan')}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
              title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
              aria-label={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
            >
              {theme === 'dark' ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
            </button>

            <div className="relative flex items-center">
              <IconGlobe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
              <select
                aria-label="Language"
                className="h-9 cursor-pointer rounded-lg border border-line bg-surface pl-7 pr-2.5 text-xs font-medium text-ink transition-colors hover:border-line-strong focus:border-signal focus:outline-none"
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

            <div className="hidden items-center gap-2 border-l border-line pl-2.5 text-xs lg:flex">
              <span className="font-medium text-ink">{user.full_name || user.username}</span>
              <span className="rounded-md border border-line bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">
                {user.role}
              </span>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 md:px-8 md:py-7">
          <Outlet />
        </main>
      </div>

      {/* ============================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR                                   */}
      {/* ============================================================== */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-line bg-surface/95 px-2 backdrop-blur-md md:hidden"
        aria-label="Mobile Navigation"
      >
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          if (item.isCenter) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `-mt-5 flex h-12 w-12 items-center justify-center rounded-xl border-4 border-canvas bg-signal text-white transition-transform active:scale-95 ${
                    isActive ? 'ring-2 ring-signal/50' : ''
                  }`
                }
                title={item.label}
                aria-label={item.label}
              >
                <Icon className="h-5 w-5" />
              </NavLink>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium transition-colors ${
                  isActive ? 'font-semibold text-signal' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium text-ink-muted hover:text-ink"
          aria-label={t('nav.menu')}
        >
          <IconMenu className="h-5 w-5" />
          <span>{t('nav.menu')}</span>
        </button>
      </nav>

      {/* ============================================================== */}
      {/* MOBILE SLIDE-OVER DRAWER                                       */}
      {/* ============================================================== */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-black/60 backdrop-blur-[2px] animate-fade md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="animate-slideDown ml-auto flex h-full w-4/5 max-w-xs flex-col border-l border-rail-border bg-rail p-5 text-rail-ink shadow-overlay"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rail-border pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-signal text-white">
                  <IconQrCode className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-rail-ink">{t('login.title')}</div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-rail-muted">
                    IT ASSET OPS
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-rail-muted hover:bg-rail-surface hover:text-rail-ink"
                aria-label={t('common.close')}
              >
                <IconClose className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto py-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-signal text-white'
                          : 'text-rail-muted hover:bg-rail-surface hover:text-rail-ink'
                      }`
                    }
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="space-y-3 border-t border-rail-border pt-4">
              <div className="rounded-lg border border-rail-border bg-rail-surface p-3">
                <div className="text-sm font-semibold text-rail-ink">{user.full_name}</div>
                <div className="text-xs text-rail-muted">{t(`users.roles.${user.role}`)}</div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-crimson-500/40 bg-crimson-500/15 px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-crimson-500/25"
              >
                <IconLogout className="h-4 w-4" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
