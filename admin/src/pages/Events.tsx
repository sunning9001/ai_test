import React, { useEffect, useState } from 'react';
import { eventService } from '../services';
import { EventDomain } from '../../core/dto';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';

export default function Events() {
  const [events, setEvents] = useState<EventDomain[]>([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    eventService.list().then(setEvents).catch((e) => {
      const code = e instanceof AdminApiError ? e.code : 'LOAD_FAILED';
      setMsg(adminMessageForError(code));
    });
  }, []);

  return (
    <div>
      <div className="header"><h2>活动</h2><a className="button" href="#/event-form">新建活动</a></div>
      {msg && <p className="error">{msg}</p>}
      <table>
        <thead><tr><th>标题</th><th>地点</th><th>共读开始</th><th>操作</th></tr></thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id}>
              <td>{e.title}</td>
              <td>{e.location}</td>
              <td>{e.checkinStart.toLocaleString()}</td>
              <td>
                <a href={`#/event-form?id=${e.id}`}>编辑</a> ·
                <a href={`#/registrations?id=${e.id}`}>报名</a> ·
                <a href={`#/checkins?id=${e.id}`}>打卡</a> ·
                <a href={`#/reviews?id=${e.id}`}>回顾</a> ·
                <a href={`#/scan?id=${e.id}`}>验票</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
