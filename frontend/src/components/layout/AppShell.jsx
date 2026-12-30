// frontend/src/components/layout/AppShell.jsx
// The frame around every signed-in page: sidebar on desktop, top bar and tab bar on phones.
// Used by the member Layout and the AdminLayout.

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import logo from '../../assets/images/logo.png';

// The logo file has a wide white margin, so it is cropped to the blue mark here.
const Brand = ({ to, suffix }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 rounded-[10px]">
    <span className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
      <img src={logo} alt="" className="w-full h-full scale-[2.24]" />
    </span>
    <span className="text-xl font-semibold text-primary-600">
      AjoSave{suffix && <span className="font-normal text-ink-soft"> {suffix}</span>}
    </span>
  </Link>
);

const Avatar = ({ name }) => (
  <span className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 font-semibold text-sm flex items-center justify-center flex-shrink-0">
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
        <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-[14px] border border-line-strong shadow-lg shadow-ink/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <p className="font-medium text-ink truncate">{account.name}</p>
            <p className="text-sm text-ink-soft truncate">{account.detail}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 h-12 text-sm font-medium text-ink hover:bg-wash focus-visible:-outline-offset-2"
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
    <div className="app-shell font-brand min-h-dvh bg-white text-ink text-sm">

      {/* Sidebar, desktop */}
      {showNav && (
        <aside className="hidden md:flex flex-col w-60 fixed inset-y-0 left-0 z-40 bg-white border-r border-line">
          <div className="px-5 pt-7 pb-6"><Brand to={home} suffix={brandSuffix} /></div>

          <nav aria-label="Main" className="flex-1 px-4 pt-0.5 space-y-2 overflow-y-auto">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item, pathname);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 h-12 px-3.5 rounded-[10px] font-medium transition-colors ${
                    active ? 'bg-primary-600 text-white' : 'bg-wash text-ink hover:bg-primary-100'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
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
                  <p className="font-medium text-ink truncate leading-tight">{account.name}</p>
                  <p className="text-[13px] text-ink-soft truncate">{account.detail}</p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 h-11 px-3 rounded-[10px] font-medium text-ink-soft hover:text-ink hover:bg-wash transition-colors"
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
          <header className="md:hidden sticky top-0 z-30 h-14 px-5 flex items-center justify-between bg-white">
            <Brand to={home} suffix={brandSuffix} />
            {account && <AccountMenu account={account} onLogout={onLogout} />}
          </header>
        )}

        <main className={showNav ? 'pb-[72px] md:pb-0' : ''}>{children}</main>

        {/* Tab bar, phones */}
        {showNav && (
          <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-40 flex gap-2 px-4 py-2 bg-white border-t border-line">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item, pathname);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`flex-1 min-w-0 h-[54px] rounded-[10px] flex flex-col items-center justify-center gap-0.5 text-[11.5px] leading-4 font-medium transition-colors ${
                    active ? 'bg-primary-600 text-white' : 'bg-wash text-ink'
                  }`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={1.9} aria-hidden="true" />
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
