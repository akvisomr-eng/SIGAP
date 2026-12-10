import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth, PROVINCE_ROLES } from '../lib/auth.jsx';
import { Toaster } from '../components/ui.jsx';
import { demoMode } from '../lib/supabase.js';

// Shell aplikasi mandiri untuk DPC / PAC — sidebar + topbar + <Outlet/>,
// tema dpc|pac, kunci wilayah (jika peran terkunci) ditampilkan di topbar.
export default function PortalShell({ theme, logoInitials = 'PPP', title, subtitle, items, scopeNode, outletContext, footerNote }) {
  const { signOut, role, demoMode: liveDemo } = useAuth();
  const { pathname } = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => { setNavOpen(false); }, [pathname]);
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') setNavOpen(false); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const current = useMemo(() => {
    const hit = items.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
    return hit || items[0];
  }, [items, pathname]);

  const canProvinsi = liveDemo || (role?.role && PROVINCE_ROLES.includes(role.role));

  return (
    <div className={'portal-shell theme-' + theme}>
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <aside className={'portal-side' + (navOpen ? ' open' : '')}>
        <div className="brand">
          <div className="logo">{logoInitials}</div>
          <div>
            <b>{title}</b>
            <small>{subtitle}</small>
          </div>
        </div>
        <nav aria-label="Menu utama">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
              onClick={() => setNavOpen(false)}>
              <span className="ico">{i.ico}</span>{i.label}
            </NavLink>
          ))}
        </nav>
        <div className="foot">
          {canProvinsi && <Link className="nav-item" to="/" style={{ fontSize: 12 }}><span className="ico">🏛️</span>Dashboard Provinsi</Link>}
          <button className="nav-item" onClick={signOut} style={{ fontSize: 12 }}><span className="ico">🚪</span>Keluar</button>
          {footerNote && <p className="mut small" style={{ margin: '4px 6px 0', lineHeight: 1.5 }}>{footerNote}</p>}
        </div>
      </aside>
      <div className="portal-maincol" style={{ flex: 1, minWidth: 0 }}>
        <div className="topbar portal-topbar">
          <button className="portal-hamburger" onClick={() => setNavOpen((v) => !v)} aria-label="Buka/tutup menu">☰</button>
          <h1>{current?.label || title}</h1>
          <div className="spacer" />
          <span className={'mode-badge' + (liveDemo ? '' : ' live')}>{liveDemo ? 'MODE DEMO' : 'LIVE — SUPABASE'}</span>
          {scopeNode}
          <button className="btn secondary small" onClick={signOut}>Keluar</button>
        </div>
        <div className="portal-body">
          <Outlet context={outletContext} />
        </div>
      </div>
      <Toaster />
    </div>
  );
}
