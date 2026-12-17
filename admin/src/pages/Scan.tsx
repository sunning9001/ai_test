import React, { useState } from 'react';
import qrcode from 'qrcode-generator';
import { ticketService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';

function qrDataUrl(text: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(6, 2);
}

export default function Scan({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState('');
  const [sceneImg, setSceneImg] = useState('');

  const verify = async () => {
    if (!token.trim()) return;
    try {
      const res = await ticketService.verify(token.trim());
      setMsg(res.status === 'already' ? '该票已核销' : '验票成功');
    } catch (e) {
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'VERIFY_FAILED'));
    }
  };

  const makeScene = async () => {
    if (!eventId) return;
    try {
      const res = await ticketService.sceneCode(eventId);
      setSceneImg(qrDataUrl(res.sceneToken));
      setMsg('现场码已生成,出示给书友扫码签到');
    } catch (e) {
      setMsg(adminMessageForError(e instanceof AdminApiError ? e.code : 'SCENE_FAILED'));
    }
  };

  return (
    <div className="card">
      <h2>现场验票</h2>
      <label>活动 ID<input value={eventId} onChange={(e) => setEventId(e.target.value)} /></label>
      <div className="section">
        <h3>扫书友报名码</h3>
        <input placeholder="书友出示的报名码 token" value={token} onChange={(e) => setToken(e.target.value)} />
        <button onClick={verify}>验票</button>
      </div>
      <div className="section">
        <h3>现场签到码</h3>
        <button onClick={makeScene}>生成现场码</button>
        {sceneImg && <img src={sceneImg} alt="现场签到二维码" className="scene-qr" />}
      </div>
      {msg && <p>{msg}</p>}
    </div>
  );
}
