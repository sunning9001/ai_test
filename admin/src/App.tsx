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
  const nav = (
    <nav className="nav">
      <a href="#/events">活动</a>
      <a href="#/registrations">报名名单</a>
      <a href="#/checkins">打卡</a>
      <a href="#/reviews">回顾</a>
      <a href="#/scan">验票</a>
      <button onClick={() => { tokenStore.clear(); window.location.hash = '#/login'; }}>退出</button>
    </nav>
  );

  return (
    <div>
      {nav}
      <main className="main">
        <Component id={params.get('id') || undefined} />
      </main>
    </div>
  );
}
