import React, { useCallback, useEffect, useState } from 'react';
import { eventService } from '../services';
import { EventDomain } from '../../core/dto';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { getEventStatus } from '../../core/event-status';
import { formatAdminDateTime } from '../../core/format';

export default function Events() {
  const [events, setEvents] = useState<EventDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    eventService
      .list()
      .then((list) => setEvents(list))
      .catch((err) => setError(adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const now = new Date();

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>活动</h2>
          <p className="page-sub">发布共读活动，查看报名、打卡与回顾</p>
        </div>
        <a className="btn btn-primary" href="#/event-form">新建活动</a>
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
              <div className="skeleton skeleton-md" />
              <div className="skeleton skeleton-sm" />
            </div>
          ))}
        </div>
      ) : error ? null : events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-badge">读</div>
          <div className="empty-title">还没有活动，先新建一个吧</div>
          <div className="empty-desc">发布第一期共读，邀请书友报名参加</div>
          <div className="empty-actions">
            <a className="btn btn-primary" href="#/event-form">新建活动</a>
          </div>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">标题</th>
                  <th scope="col">地点</th>
                  <th scope="col">共读时间</th>
                  <th scope="col">打卡天数</th>
                  <th scope="col">状态</th>
                  <th scope="col">操作</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => {
                  const status = getEventStatus(e, now);
                  return (
                    <tr key={e.id}>
                      <td>
                        <a className="title-link" href={`#/event-form?id=${e.id}`}>{e.title}</a>
                      </td>
                      <td>{e.location || '—'}</td>
                      <td>
                        {formatAdminDateTime(e.checkinStart)}
                        <span className="cell-sub">至 {formatAdminDateTime(e.checkinEnd)}</span>
                      </td>
                      <td>{e.checkinDays} 天</td>
                      <td>
                        <span className={`tag tag--${status.tone}`}>{status.label}</span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <a href={`#/event-form?id=${e.id}`}>编辑</a>
                          <a href={`#/registrations?id=${e.id}`}>报名</a>
                          <a href={`#/checkins?id=${e.id}`}>打卡</a>
                          <a href={`#/reviews?id=${e.id}`}>回顾</a>
                          <a href={`#/scan?id=${e.id}`}>验票</a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
