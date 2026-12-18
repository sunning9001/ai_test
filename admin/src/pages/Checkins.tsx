import React, { useState } from 'react';
import { checkinService } from '../services';
import { Checkin } from '../../core/checkins';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { config } from '../../core/config';
import { resolveAdminAssetUrl } from '../../core/assets';

export default function Checkins({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [list, setList] = useState<Checkin[]>([]);
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!eventId) return;
    checkinService.listEvent(eventId).then(setList).catch((e) =>
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'LOAD_FAILED')));
  };

  return (
    <div>
      <h2>打卡查看</h2>
      <div className="row">
        <input placeholder="活动 ID" value={eventId} onChange={(e) => setEventId(e.target.value)} />
        <button onClick={load}>加载</button>
      </div>
      {msg && <p className="error">{msg}</p>}
      <div className="grid">
        {list.map((c) => (
          <div className="card" key={c.id}>
            <strong>第 {c.day} 天</strong>
            <p>{c.content}</p>
            {(() => { try { const imgs = JSON.parse(c.images) as string[]; return imgs.map((u) => <img key={u} src={resolveAdminAssetUrl(u, config.apiBaseUrl)} alt="打卡图片" />); } catch { return null; } })()}
          </div>
        ))}
      </div>
    </div>
  );
}
