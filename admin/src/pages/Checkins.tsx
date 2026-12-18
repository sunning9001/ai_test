import React, { useState } from 'react';
import { checkinService } from '../services';
import { Checkin, parseCheckinImages } from '../../core/checkins';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { config } from '../../core/config';
import { resolveAdminAssetUrl } from '../../core/assets';
import ImageWithFallback from '../components/ImageWithFallback';

export default function Checkins({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [list, setList] = useState<Checkin[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    const targetId = eventId.trim();
    if (!targetId || loading) return;
    setLoading(true);
    setError('');
    setHasLoaded(false);
    checkinService
      .listEvent(targetId)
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
          <h2>打卡查看</h2>
          <p className="page-sub">查看本期书友提交的读后感与打卡图片</p>
        </div>
      </div>

      <div className="card filter-card">
        <form
          className="filter-form"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="checkins-event-id">活动 ID</label>
            <input
              id="checkins-event-id"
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
        <div className="checkin-list" aria-busy="true">
          {[0, 1].map((n) => (
            <div className="card checkin-card" key={n}>
              <div className="skeleton skeleton-sm" />
              <div className="skeleton skeleton-md" />
              <div className="skeleton skeleton-md" />
            </div>
          ))}
        </div>
      ) : !hasLoaded ? (
        error ? null : (
          <div className="empty-state">
            <div className="empty-badge">读</div>
            <div className="empty-title">输入活动 ID 后点击加载</div>
            <div className="empty-desc">从活动列表的「打卡」进入可自动填入活动 ID</div>
          </div>
        )
      ) : list.length === 0 ? (
        <div className="empty-state">
          <div className="empty-badge">读</div>
          <div className="empty-title">该活动还没有打卡</div>
          <div className="empty-desc">书友提交打卡后会显示在这里</div>
        </div>
      ) : (
        <div className="checkin-list">
          {list.map((c) => {
            const images = parseCheckinImages(c.images)
              .map((u) => resolveAdminAssetUrl(u, config.apiBaseUrl))
              .filter(Boolean);
            return (
              <article className="card checkin-card" key={c.id}>
                <span className="tag tag--primary">第 {c.day} 天</span>
                {c.content ? (
                  <p className="checkin-content">{c.content}</p>
                ) : (
                  <p className="muted muted-block">（无文字内容）</p>
                )}
                {images.length > 0 && (
                  <div className="thumb-grid">
                    {images.map((src) => (
                      <a key={src} href={src} target="_blank" rel="noreferrer">
                        <ImageWithFallback
                          key={src}
                          src={src}
                          alt={`第 ${c.day} 天打卡图片`}
                          className="thumb-img"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
