import React, { useState } from 'react';
import { reviewService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';

export default function Reviews({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [processText, setProcessText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [pptFiles, setPptFiles] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  const onFiles = async (files: FileList | null, kind: 'photo' | 'ppt') => {
    if (!files) return;
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) urls.push(await reviewService.uploadFile(file));
      if (kind === 'photo') setPhotos([...photos, ...urls]);
      else setPptFiles([...pptFiles, ...urls]);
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
      <label>流程文字<textarea value={processText} onChange={(e) => setProcessText(e.target.value)} /></label>
      <label>上传照片<input type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files, 'photo')} /></label>
      <div>{photos.map((u) => <img key={u} src={u} alt="照片" className="thumb" />)}</div>
      <label>上传 PPT<input type="file" accept=".ppt,.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" multiple onChange={(e) => onFiles(e.target.files, 'ppt')} /></label>
      <div>{pptFiles.map((u) => <a key={u} href={u}>{u.split('/').pop()}</a>)}</div>
      <button onClick={save}>保存回顾</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
