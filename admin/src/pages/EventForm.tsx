import React, { useEffect, useState } from 'react';
import { eventService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { validateEventWindow } from '../../core/events';

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventForm({ id }: { id?: string }) {
  const [form, setForm] = useState({
    title: '', description: '', location: '',
    checkinStart: '', checkinEnd: '', eventDate: '',
    checkinDays: 14, requireText: true, requireImage: false, maxImages: 9,
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (id) {
      eventService.get(id).then((e) => {
        setForm({
          title: e.title, description: e.description, location: e.location,
          checkinStart: toLocalInput(e.checkinStart),
          checkinEnd: toLocalInput(e.checkinEnd),
          eventDate: toLocalInput(e.eventDate),
          checkinDays: e.checkinDays, requireText: e.requireText,
          requireImage: e.requireImage, maxImages: e.maxImages,
        });
      }).catch((err) => setMsg(adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED')));
    }
  }, [id]);

  const set = (key: string, value: unknown) => setForm({ ...form, [key]: value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checkinStart = new Date(form.checkinStart);
    const checkinEnd = new Date(form.checkinEnd);
    const eventDate = new Date(form.eventDate);
    const validation = validateEventWindow({
      checkinStart, checkinEnd, eventDate, checkinDays: form.checkinDays,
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
    try {
      if (id) await eventService.update(id, payload);
      else await eventService.create(payload);
      window.location.hash = '#/events';
    } catch (err) {
      setMsg(adminMessageForError(err instanceof AdminApiError ? err.code : 'SAVE_FAILED'));
    }
  };

  return (
    <div className="card">
      <h2>{id ? '编辑活动' : '新建活动'}</h2>
      <form onSubmit={submit}>
        <label>标题<input value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
        <label>地点<input value={form.location} onChange={(e) => set('location', e.target.value)} /></label>
        <label>描述<textarea value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label>共读开始<input type="datetime-local" value={form.checkinStart} onChange={(e) => set('checkinStart', e.target.value)} /></label>
        <label>共读结束<input type="datetime-local" value={form.checkinEnd} onChange={(e) => set('checkinEnd', e.target.value)} /></label>
        <label>线下活动日<input type="datetime-local" value={form.eventDate} onChange={(e) => set('eventDate', e.target.value)} /></label>
        <label>共读天数<input type="number" value={form.checkinDays} onChange={(e) => set('checkinDays', Number(e.target.value))} /></label>
        <label>图片上限<input type="number" value={form.maxImages} onChange={(e) => set('maxImages', Number(e.target.value))} /></label>
        <label><input type="checkbox" checked={form.requireText} onChange={(e) => set('requireText', e.target.checked)} /> 文字必填</label>
        <label><input type="checkbox" checked={form.requireImage} onChange={(e) => set('requireImage', e.target.checked)} /> 图片必填</label>
        <button type="submit">保存</button>
      </form>
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
