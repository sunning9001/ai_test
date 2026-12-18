import React, { useState } from 'react';
import { api, tokenStore } from '../api';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMsg('');
    try {
      const res = (await api.post('/api/auth/admin/login', { username, password })) as { token: string };
      tokenStore.set(res.token);
      window.location.hash = '#/events';
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        setMsg('账号或密码错误');
      } else {
        setMsg(adminMessageForError(err instanceof AdminApiError ? err.code : 'LOGIN_FAILED'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true" />
          读书会管理
        </div>
        <h1>主理人登录</h1>
        <p className="auth-sub">登录后管理活动、报名、打卡与现场验票</p>
        {msg && (
          <div className="banner banner-error" role="alert">
            {msg}
          </div>
        )}
        <form onSubmit={submit}>
          <div className="field">
            <label className="field-label" htmlFor="login-username">用户名</label>
            <input
              id="login-username"
              className="input"
              value={username}
              autoComplete="username"
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="login-password">密码</label>
            <input
              id="login-password"
              className="input"
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? '登录中…' : '登录'}
          </button>
        </form>
      </div>
    </div>
  );
}
