import React, { useCallback, useEffect, useState } from 'react';
import { eventService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { validateEventWindow } from '../../core/events';

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface FormState {
  title: string;
  description: string;
  location: string;
  checkinStart: string;
  checkinEnd: string;
  eventDate: string;
  checkinDays: number;
  requireText: boolean;
  requireImage: boolean;
  maxImages: number;
}

const emptyForm: FormState = {
  title: '',
  description: '',
  location: '',
  checkinStart: '',
  checkinEnd: '',
  eventDate: '',
  checkinDays: 14,
  requireText: true,
  requireImage: false,
  maxImages: 9,
};

export default function EventForm({ id }: { id?: string }) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEvent = useCallback(() => {
    if (!id) {
      setLoading(false);
      setLoadError('');
      return;
    }
    setLoading(true);
    setLoadError('');
    setMsg('');
    eventService
      .get(id)
      .then((e) => {
        setForm({
          title: e.title,
          description: e.description,
          location: e.location,
          checkinStart: toLocalInput(e.checkinStart),
          checkinEnd: toLocalInput(e.checkinEnd),
          eventDate: toLocalInput(e.eventDate),
          checkinDays: e.checkinDays,
          requireText: e.requireText,
          requireImage: e.requireImage,
          maxImages: e.maxImages,
        });
      })
      .catch((err) => setLoadError(adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED')))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const checkinStart = new Date(form.checkinStart);
    const checkinEnd = new Date(form.checkinEnd);
    const eventDate = new Date(form.eventDate);
    const validation = validateEventWindow({
      checkinStart,
      checkinEnd,
      eventDate,
      checkinDays: form.checkinDays,
    });
    if (validation) {
      setMsg(adminMessageForError(validation));
      return;
    }
    const payload = {
      ...form,
      checkinStart: checkinStart.toISOString(),
      checkinEnd: checkinEnd.toISOString(),
      eventDate: eventDate.toISOString(),
    };
    setSaving(true);
    setMsg('');
    try {
      if (id) await eventService.update(id, payload);
      else await eventService.create(payload);
      window.location.hash = '#/events';
    } catch (err) {
      setMsg(adminMessageForError(err instanceof AdminApiError ? err.code : 'SAVE_FAILED'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>{id ? '编辑活动' : '新建活动'}</h2>
          <p className="page-sub">设置活动信息与共读打卡规则</p>
        </div>
        <a className="btn btn-secondary" href="#/events">返回列表</a>
      </div>

      {loading ? (
        <div className="card" aria-busy="true">
          <div className="skeleton skeleton-lg" />
          <div className="skeleton skeleton-md" />
          <div className="skeleton skeleton-md" />
        </div>
      ) : loadError ? (
        <div className="banner banner-error" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn btn-secondary" onClick={loadEvent}>重试</button>
        </div>
      ) : (
        <div className="card">
          {msg && <div className="banner banner-error" role="alert">{msg}</div>}
          <form onSubmit={submit}>
            <div className="form-grid">
              <section className="form-section" aria-labelledby="event-basic-heading">
                <h3 id="event-basic-heading" className="form-section-title">基础信息</h3>
                <div className="field">
                  <label className="field-label" htmlFor="event-title">
                    标题<span className="required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="event-title"
                    className="input"
                    value={form.title}
                    onChange={(e) => set('title', e.target.value)}
                    required
                    aria-required="true"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-location">地点</label>
                  <input
                    id="event-location"
                    className="input"
                    value={form.location}
                    onChange={(e) => set('location', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-description">描述</label>
                  <textarea
                    id="event-description"
                    className="textarea"
                    rows={4}
                    value={form.description}
                    placeholder="介绍本期共读主题与活动安排"
                    onChange={(e) => set('description', e.target.value)}
                  />
                </div>
              </section>
              <section className="form-section" aria-labelledby="event-rules-heading">
                <h3 id="event-rules-heading" className="form-section-title">共读与打卡规则</h3>
                <div className="field">
                  <label className="field-label" htmlFor="event-checkin-start">
                    共读开始<span className="required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="event-checkin-start"
                    className="input"
                    type="datetime-local"
                    value={form.checkinStart}
                    onChange={(e) => set('checkinStart', e.target.value)}
                    required
                    aria-required="true"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-checkin-end">
                    共读结束<span className="required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="event-checkin-end"
                    className="input"
                    type="datetime-local"
                    value={form.checkinEnd}
                    onChange={(e) => set('checkinEnd', e.target.value)}
                    required
                    aria-required="true"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-date">
                    线下活动日<span className="required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="event-date"
                    className="input"
                    type="datetime-local"
                    value={form.eventDate}
                    onChange={(e) => set('eventDate', e.target.value)}
                    required
                    aria-required="true"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-checkin-days">
                    共读天数<span className="required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="event-checkin-days"
                    className="input"
                    type="number"
                    min={1}
                    value={form.checkinDays}
                    onChange={(e) => set('checkinDays', Number(e.target.value))}
                    required
                    aria-required="true"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="event-max-images">图片上限</label>
                  <input
                    id="event-max-images"
                    className="input"
                    type="number"
                    min={1}
                    value={form.maxImages}
                    onChange={(e) => set('maxImages', Number(e.target.value))}
                  />
                </div>
                <label className="field-check">
                  <input
                    type="checkbox"
                    checked={form.requireText}
                    onChange={(e) => set('requireText', e.target.checked)}
                  />
                  <span>
                    文字必填
                    <small>提交打卡时必须填写读后感文字</small>
                  </span>
                </label>
                <label className="field-check">
                  <input
                    type="checkbox"
                    checked={form.requireImage}
                    onChange={(e) => set('requireImage', e.target.checked)}
                  />
                  <span>
                    图片必填
                    <small>提交打卡时至少上传一张图片</small>
                  </span>
                </label>
              </section>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? '保存中…' : '保存'}
              </button>
              <a className="btn btn-secondary" href="#/events">取消</a>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
