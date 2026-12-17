import React, { useEffect, useState } from 'react';
import { registrationService } from '../services';
import { Registration } from '../../core/registrations';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';

export default function Registrations({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [list, setList] = useState<Registration[]>([]);
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!eventId) return;
    registrationService.list(eventId).then(setList).catch((e) =>
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'LOAD_FAILED')));
  };

  return (
    <div>
      <h2>报名名单</h2>
      <div className="row">
        <input placeholder="活动 ID" value={eventId} onChange={(e) => setEventId(e.target.value)} />
        <button onClick={load}>加载</button>
      </div>
      {msg && <p className="error">{msg}</p>}
      <table>
        <thead><tr><th>姓名</th><th>手机号</th><th>签到</th></tr></thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td><td>{r.phone}</td>
              <td>{r.checkedIn ? '已签到' : '未签到'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
