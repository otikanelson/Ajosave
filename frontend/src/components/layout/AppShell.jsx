// frontend/src/components/layout/AppShell.jsx
// The frame around every signed-in page: sidebar on desktop, top bar and tab bar on phones.
// Used by the member Layout and the AdminLayout.

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import logo from '../../assets/images/logo.png';

// The logo file has a wide white margin, so it is cropped to the blue mark here.
const Brand = ({ to, suffix }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 rounded-lg">
    <span className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
      <img src={logo} alt="" className="w-full h-full scale-[2.24]" />
    </span>
    <span className="text-lg font-bold text-ink">
      AjoSave{suffix && <span className="font-normal text-ink-soft"> {suffix}</span>}
    </span>
  </Link>
);

const Avatar = ({ name }) => (
  <span className="w-9 h-9 rounded-full bg-primary-100 text-primary-800 font-bold text-sm flex items-center justify-center flex-shrink-0">
    {name?.[0]?.toUpperCase() ?? 'U'}
  </span>
);

// Account menu behind the avatar on phones
const AccountMenu = ({ account, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Your account"
        aria-expanded={open}
        className="rounded-full block"
      >
        <Avatar name={account.name} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl border border-line-strong shadow-lg shadow-ink/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <p className="font-semibold text-ink truncate">{account.name}</p>
            <p className="text-sm text-ink-soft truncate">{account.detail}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 h-12 text-[15px] font-semibold text-ink hover:bg-wash focus-visible:-outline-offset-2"
          >
            <LogOut className="w-[18px] h-[18px] text-ink-soft" aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * navigation: [{ path, icon, label }]
 * isActive: (item, pathname) => boolean
 * account: { name, detail }
 */
const AppShell = ({ navigation, isActive, account, onLogout, home, brandSuffix, showNav = true, children }) => {
  const { pathname } = useLocation();

  return (
    <div className="app-shell min-h-dvh bg-white text-ink text-[15px]">

      {/* Sidebar, desktop */}
      {showNav && (
        <aside className="hidden md:flex flex-col w-60 fixed inset-y-0 left-0 z-40 bg-wash border-r border-line">
          <div className="px-5 pt-7 pb-6"><Brand to={home} suffix={brandSuffix} /></div>

          <nav aria-label="Main" className="flex-1 px-3 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item, pathname);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 h-11 px-3 rounded-lg font-semibold transition-colors ${
                    active ? 'bg-white text-ink ring-1 ring-line' : 'text-ink-soft hover:text-ink hover:bg-line/50'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-primary-600' : ''}`} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-line">
            {account && (
              <div className="flex items-center gap-3 px-3 py-2">
                <Avatar name={account.name} />
                <div className="min-w-0">
                  <p className="font-semibold text-ink truncate leading-tight">{account.name}</p>
                  <p className="text-[13px] text-ink-soft truncate">{account.detail}</p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 h-11 px-3 rounded-lg font-semibold text-ink-soft hover:text-ink hover:bg-line/50 transition-colors"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              Log out
            </button>
          </div>
        </aside>
      )}

      <div className={showNav ? 'md:pl-60' : ''}>

        {/* Top bar, phones */}
        {showNav && (
          <header className="md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-white border-b border-line">
            <Brand to={home} suffix={brandSuffix} />
            {account && <AccountMenu account={account} onLogout={onLogout} />}
          </header>
        )}

        <main className={showNav ? 'pb-16 md:pb-0' : ''}>{children}</main>

        {/* Tab bar, phones */}
        {showNav && (
          <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 flex bg-white border-t border-line">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item, pathname);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`flex-1 flex flex-col items-center justify-center gap-1 text-xs font-semibold focus-visible:-outline-offset-2 ${
                    active ? 'text-primary-600' : 'text-ink-soft'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
};

export default AppShell;
