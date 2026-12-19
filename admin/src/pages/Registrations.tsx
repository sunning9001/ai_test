import React, { useState } from 'react';
import { registrationService } from '../services';
import { Registration } from '../../core/registrations';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { formatAdminDateTime } from '../../core/format';

export default function Registrations({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [list, setList] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    const targetId = eventId.trim();
    if (!targetId || loading) return;
    setLoading(true);
    setError('');
    setHasLoaded(false);
    registrationService
      .list(targetId)
      .then((rows) => {
        setList(rows);
        setHasLoaded(true);
      })
      .catch((err) => {
        setList([]);
        setError(adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED'));
      })
      .finally(() => setLoading(false));
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>报名名单</h2>
          <p className="page-sub">按活动查看书友报名与现场签到状态</p>
        </div>
      </div>

      <div className="toolbar">
        <form
          className="filter-form"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="registrations-event-id">活动 ID</label>
            <input
              id="registrations-event-id"
              className="input"
              placeholder="输入活动 ID"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || !eventId.trim()}>
            {loading ? '加载中…' : '加载'}
          </button>
        </form>
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={load}>重试</button>
        </div>
      )}

      {loading ? (
        <div className="table-card" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <div className="skeleton-row" key={n}>
              <div className="skeleton skeleton-lg" />
            </div>
          ))}
        </div>
      ) : !hasLoaded ? (
        error ? null : (
          <div className="empty-state">
            <div className="empty-badge">读</div>
            <div className="empty-title">输入活动 ID 后点击加载</div>
            <div className="empty-desc">从活动列表的「报名」进入可自动填入活动 ID</div>
          </div>
        )
      ) : list.length === 0 ? (
        <div className="empty-state">
          <div className="empty-badge">读</div>
          <div className="empty-title">该活动还没有书友报名</div>
          <div className="empty-desc">把活动分享给书友，报名后会显示在这里</div>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">姓名</th>
                  <th scope="col">手机号</th>
                  <th scope="col">签到状态</th>
                  <th scope="col">签到时间</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.phone || '—'}</td>
                    <td>
                      <span className={`tag tag--${r.checkedIn ? 'mint' : 'neutral'}`}>
                        {r.checkedIn ? '已签到' : '未签到'}
                      </span>
                    </td>
                    <td>{r.checkedInAt ? formatAdminDateTime(new Date(r.checkedInAt)) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
