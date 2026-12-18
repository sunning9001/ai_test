import React, { useCallback, useEffect, useState } from 'react';
import { reviewService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { config } from '../../core/config';
import { resolveAdminAssetUrl } from '../../core/assets';

export default function Reviews({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [processText, setProcessText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [pptFiles, setPptFiles] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  const load = useCallback(async (targetId: string) => {
    if (!targetId) return;
    try {
      const existing = await reviewService.getReview(targetId);
      setProcessText(existing.processText || '');
      setPhotos(existing.photos || []);
      setPptFiles(existing.pptFiles || []);
      setMsg('');
    } catch (e) {
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'LOAD_FAILED'));
    }
  }, []);

  useEffect(() => {
    if (id) void load(id);
  }, [id, load]);

  const onFiles = async (files: FileList | null, kind: 'photo' | 'ppt') => {
    if (!files) return;
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) urls.push(await reviewService.uploadFile(file));
      if (kind === 'photo') setPhotos((prev) => [...prev, ...urls]);
      else setPptFiles((prev) => [...prev, ...urls]);
    } catch (e) {
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'UPLOAD_ERROR'));
    }
  };

  const save = async () => {
    if (!eventId) return;
    try {
      await reviewService.saveReview(eventId, { photos, pptFiles, processText });
      setMsg('已保存');
    } catch (e) {
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'SAVE_FAILED'));
    }
  };

  return (
    <div className="card">
      <h2>活动回顾</h2>
      <label>活动 ID<input value={eventId} onChange={(e) => setEventId(e.target.value)} /></label>
      <button type="button" onClick={() => void load(eventId)}>加载已有回顾</button>
      <label>流程文字<textarea value={processText} onChange={(e) => setProcessText(e.target.value)} /></label>
      <label>上传照片<input type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files, 'photo')} /></label>
      <div>{photos.map((u) => <img key={u} src={resolveAdminAssetUrl(u, config.apiBaseUrl)} alt="照片" className="thumb" />)}</div>
      <label>上传 PPT<input type="file" accept=".ppt,.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" multiple onChange={(e) => onFiles(e.target.files, 'ppt')} /></label>
      <div>{pptFiles.map((u) => <a key={u} href={resolveAdminAssetUrl(u, config.apiBaseUrl)} target="_blank" rel="noreferrer">{u.split('/').pop()}</a>)}</div>
      <button onClick={save}>保存回顾</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
