import React, { useState } from 'react';
import { api } from '../api';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { tokenStore } from '../api';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = (await api.post('/api/auth/admin/login', { username, password })) as { token: string };
      tokenStore.set(res.token);
      window.location.hash = '#/events';
    } catch (err) {
      const code = err instanceof AdminApiError ? err.code : 'LOGIN_FAILED';
      setMsg(adminMessageForError(code));
    }
  };

  return (
    <div className="card login">
      <h1>读书会管理后台</h1>
      <form onSubmit={submit}>
        <label>用户名<input value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label>密码<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit">登录</button>
      </form>
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
