import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth, can } from '../AuthContext';
import { useI18n, LANGS } from '../i18n';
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
} from './Icons';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const location = useLocation();

  // Collapsed sidebar state (persisted)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('qr_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Mobile drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('qr_sidebar_collapsed', String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  // Close mobile drawer on route change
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

  // Bottom nav items for mobile (4-5 key destinations)
  const bottomNavItems = [
    { to: '/', label: t('nav.dashboard'), icon: IconDashboard, end: true },
    { to: '/master', label: t('nav.masterData'), icon: IconMaster },
    { to: '/scan', label: t('nav.scan'), icon: IconScan, isCenter: true },
    { to: '/tickets', label: t('nav.tickets'), icon: IconTickets },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* ============================================================== */}
      {/* DESKTOP SIDEBAR                                                */}
      {/* ============================================================== */}
      <aside
        className={`no-print sticky top-0 hidden h-screen shrink-0 border-r border-slate-200/80 bg-white transition-all duration-300 md:flex flex-col z-30 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand / Logo */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <Link to="/" className="flex items-center gap-3 overflow-hidden">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-xs">
              <IconQrCode className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 animate-fade">
                <div className="flex items-center gap-1.5 font-bold leading-tight text-slate-900 tracking-tight">
                  <span>QR Stock</span>
                  <span className="rounded bg-brand-50 px-1 py-0.2 text-[10px] font-semibold text-brand-700 border border-brand-200">
                    Pro
                  </span>
                </div>
                <div className="truncate text-xs text-slate-400">IT Asset Opname</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors hidden lg:flex"
            title={collapsed ? t('nav.expand') : t('nav.collapse')}
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          >
            {collapsed ? <IconChevronRight className="w-4 h-4" /> : <IconChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 shadow-xs border border-brand-200/80'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  } ${collapsed ? 'justify-center !px-2' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors ${
                        isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {item.highlight && !collapsed && (
                      <span className="ml-auto rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                        Scan
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Section: Language & User */}
        <div className="border-t border-slate-100 p-3 space-y-3 bg-slate-50/50">
          {!collapsed ? (
            <>
              {/* Language Selector */}
              <div className="flex items-center gap-2">
                <select
                  aria-label="Language"
                  className="input !py-1 text-xs bg-white"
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

              {/* User Profile Card */}
              <div className="flex items-center justify-between rounded-lg bg-white p-2.5 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 font-bold text-slate-700 text-xs border border-slate-200">
                    {user.full_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-slate-900">{user.full_name}</div>
                    <div className="truncate text-[10px] text-slate-500">{t(`users.roles.${user.role}`)}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition-colors"
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
                >
                  <IconLogout className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={logout}
                className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <IconLogout className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ============================================================== */}
      {/* MAIN CONTENT AREA & HEADER                                     */}
      {/* ============================================================== */}
      <div className="min-w-0 flex-1 flex flex-col pb-20 md:pb-6">
        {/* Top Header Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xs md:px-8">
          {/* Left: Mobile hamburger or Desktop Breadcrumbs */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition-colors md:hidden"
              aria-label={t('nav.menu')}
            >
              <IconMenu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white md:hidden">
                <IconQrCode className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900 tracking-tight md:hidden">QR Stock</span>
              {/* Desktop breadcrumb indicator */}
              <div className="hidden md:flex items-center gap-2 text-sm text-slate-500">
                <span className="font-semibold text-slate-800">QR Stock</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-600 capitalize">
                  {location.pathname === '/'
                    ? t('nav.dashboard')
                    : location.pathname.slice(1).split('/')[0]}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick Actions, Language, and Profile */}
          <div className="flex items-center gap-2.5">
            {can(user, 'scan') && (
              <Link
                to="/scan"
                className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
                title={t('nav.quickScan')}
              >
                <IconScan className="w-4 h-4" />
                <span className="hidden sm:inline">{t('nav.quickScan')}</span>
              </Link>
            )}

            {/* Language Picker on Mobile/Tablet */}
            <div className="md:hidden">
              <select
                aria-label="Language"
                className="input !py-1 !px-2 text-xs bg-slate-50 border-slate-200"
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

            {/* User Pill */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 text-xs">
              <div className="font-semibold text-slate-800">{user.full_name || user.username}</div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                {t(`users.roles.${user.role}`)}
              </span>
            </div>
          </div>
        </header>

        {/* Content Body with smooth page animation */}
        <main key={location.pathname} className="animate-page flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* ============================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR                                  */}
      {/* ============================================================== */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-md px-2 shadow-lg md:hidden"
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
                  `-mt-5 flex h-13 w-13 flex-col items-center justify-center rounded-full bg-brand-600 text-white shadow-md border-4 border-slate-50 transition-transform active:scale-95 ${
                    isActive ? 'ring-2 ring-brand-400 ring-offset-2' : ''
                  }`
                }
                title={item.label}
              >
                <Icon className="w-6 h-6" />
              </NavLink>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-1 px-3 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-brand-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Drawer button on mobile bottom nav */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1 py-1 px-3 text-[11px] font-medium text-slate-500 hover:text-slate-800"
          aria-label={t('nav.menu')}
        >
          <IconMenu className="w-5 h-5" />
          <span>{t('nav.menu')}</span>
        </button>
      </nav>

      {/* ============================================================== */}
      {/* MOBILE SLIDE-OVER DRAWER                                       */}
      {/* ============================================================== */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-slate-900/50 backdrop-blur-xs md:hidden animate-fade"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="animate-slideDown relative ml-auto flex h-full w-4/5 max-w-xs flex-col bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-xs">
                  <IconQrCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">QR Stock</div>
                  <div className="text-[11px] text-slate-400">IT Asset Opname</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={t('common.close')}
              >
                <IconClose className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Nav Items */}
            <nav className="flex-1 space-y-1.5 overflow-y-auto py-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-brand-50 text-brand-700 font-semibold border border-brand-200'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5 text-slate-400" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Drawer Footer with Profile & Logout */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/80">
                <div className="text-sm font-semibold text-slate-900">{user.full_name}</div>
                <div className="text-xs text-slate-500">{t(`users.roles.${user.role}`)}</div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="btn-secondary w-full text-red-600 border-red-200 hover:bg-red-50 flex items-center justify-center gap-2"
              >
                <IconLogout className="w-4 h-4" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
