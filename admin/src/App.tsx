import React, { useEffect, useState } from 'react';
import { tokenStore } from './api';
import Login from './pages/Login';
import Events from './pages/Events';
import EventForm from './pages/EventForm';
import Registrations from './pages/Registrations';
import Checkins from './pages/Checkins';
import Reviews from './pages/Reviews';
import Scan from './pages/Scan';

const routes: Record<string, React.ComponentType<{ id?: string }>> = {
  events: Events,
  'event-form': EventForm,
  registrations: Registrations,
  checkins: Checkins,
  reviews: Reviews,
  scan: Scan,
};

const navItems = [
  { key: 'events', label: '活动', href: '#/events' },
  { key: 'registrations', label: '报名名单', href: '#/registrations' },
  { key: 'checkins', label: '打卡', href: '#/checkins' },
  { key: 'reviews', label: '回顾', href: '#/reviews' },
  { key: 'scan', label: '验票', href: '#/scan' },
];

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const path = hash.replace(/^#\/?/, '');
  const [page, query = ''] = path.split('?');
  const params = new URLSearchParams(query);

  if (!tokenStore.isLoggedIn() && page !== 'login') {
    window.location.hash = '#/login';
    return <Login />;
  }
  if (page === 'login' || page === '') return <Login />;

  const Component = routes[page] || Events;
  const isScan = page === 'scan';
  const activeKey = page === 'event-form' ? 'events' : page;
  const logout = () => {
    tokenStore.clear();
    window.location.hash = '#/login';
  };

  const focusMain = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('main-content')?.focus();
  };

  if (isScan) {
    return (
      <main id="main-content" className="scan-main">
        <Scan id={params.get('id') || undefined} />
      </main>
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={focusMain}>跳到主要内容</a>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-mark" aria-hidden="true" />
            读书会管理
          </div>
          <nav className="sidebar-nav" aria-label="主导航">
            {navItems.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className={activeKey === item.key ? 'active' : undefined}
                aria-current={activeKey === item.key ? 'page' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="sidebar-foot">
            <button type="button" className="btn btn-ghost sidebar-logout" onClick={logout}>
              退出
            </button>
          </div>
        </aside>
        <main id="main-content" className="main" tabIndex={-1}>
          <div className="main-inner">
            <Component id={params.get('id') || undefined} />
          </div>
        </main>
      </div>
    </>
  );
}
