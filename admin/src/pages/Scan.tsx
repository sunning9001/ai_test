import React, { useCallback, useEffect, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { ticketService } from '../services';
import { tokenStore } from '../api';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { formatAdminTime } from '../../core/format';
import { isSceneExpired } from '../../core/tickets';
import { activeSceneForEvent, isActiveRun } from '../../core/scan';

function qrDataUrl(text: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(6, 2);
}

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

function getBarcodeDetector(): BarcodeDetectorCtor | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & { BarcodeDetector?: BarcodeDetectorCtor };
  return typeof nav.BarcodeDetector === 'function' ? nav.BarcodeDetector : undefined;
}

const DURATIONS = [5, 10, 15, 30];

type ResultTone = 'success' | 'warn' | 'error' | 'info';

interface VerifyResult {
  tone: ResultTone;
  title: string;
}

interface SceneState {
  eventId: string;
  img: string;
  expiresAt: string;
}

export default function Scan({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [token, setToken] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [minutes, setMinutes] = useState(15);
  const [generating, setGenerating] = useState(false);
  const [scene, setScene] = useState<SceneState | null>(null);
  const [sceneError, setSceneError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const scanRunRef = useRef(0);
  const verifyRunRef = useRef(0);
  const eventIdRef = useRef(eventId);

  const stopScan = useCallback(() => {
    scanRunRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) video.srcObject = null;
    setScanning(false);
  }, []);

  useEffect(
    () => () => {
      verifyRunRef.current += 1;
      stopScan();
    },
    [stopScan],
  );

  const activeScene = activeSceneForEvent(scene, eventId);

  useEffect(() => {
    if (!activeScene) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeScene]);

  const verifyToken = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (!value) return;
      const runId = verifyRunRef.current + 1;
      verifyRunRef.current = runId;
      stopScan();
      setToken(value);
      setVerifying(true);
      setResult(null);
      try {
        const res = await ticketService.verify(value);
        if (!isActiveRun(runId, verifyRunRef.current)) return;
        setResult(
          res.status === 'already'
            ? { tone: 'warn', title: '该报名码已核销' }
            : { tone: 'success', title: '验票成功' },
        );
      } catch (err) {
        if (!isActiveRun(runId, verifyRunRef.current)) return;
        setResult({
          tone: 'error',
          title: adminMessageForError(err instanceof AdminApiError ? err.code : 'VERIFY_FAILED'),
        });
      } finally {
        if (isActiveRun(runId, verifyRunRef.current)) setVerifying(false);
      }
    },
    [stopScan],
  );

  const startScan = useCallback(async () => {
    if (scanning) {
      stopScan();
      return;
    }
    if (verifying) return;
    const Detector = getBarcodeDetector();
    const mediaDevices = navigator.mediaDevices;
    if (!Detector || !mediaDevices?.getUserMedia) {
      setResult({ tone: 'error', title: '当前浏览器不支持摄像头扫码，请手动粘贴报名码' });
      return;
    }
    setResult(null);
    setScanning(true);
    const runId = scanRunRef.current + 1;
    scanRunRef.current = runId;
    try {
      const stream = await mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (!isActiveRun(runId, scanRunRef.current)) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopScan();
        setResult({ tone: 'error', title: '无法预览摄像头画面，请手动粘贴报名码' });
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (!isActiveRun(runId, scanRunRef.current)) return;
      let detector: BarcodeDetectorLike;
      try {
        detector = new Detector({ formats: ['qr_code'] });
      } catch {
        detector = new Detector();
      }
      const tick = async () => {
        if (!isActiveRun(runId, scanRunRef.current)) return;
        try {
          const codes = await detector.detect(video);
          if (!isActiveRun(runId, scanRunRef.current)) return;
          const raw = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim() !== '')?.rawValue;
          if (raw) {
            void verifyToken(raw);
            return;
          }
        } catch {
          // 单帧识别失败时继续下一帧
        }
        if (!isActiveRun(runId, scanRunRef.current)) return;
        timerRef.current = window.setTimeout(() => {
          void tick();
        }, 250);
      };
      void tick();
    } catch (err) {
      if (!isActiveRun(runId, scanRunRef.current)) return;
      stopScan();
      const name = err instanceof Error ? err.name : '';
      const title =
        name === 'NotAllowedError' || name === 'SecurityError'
          ? '摄像头权限被拒绝或环境不支持，请手动粘贴报名码'
          : '无法开启摄像头，请手动粘贴报名码';
      setResult({ tone: 'error', title });
    }
  }, [scanning, stopScan, verifying, verifyToken]);

  const generateScene = async () => {
    const trimmed = eventId.trim();
    if (!trimmed || generating) return;
    setGenerating(true);
    setSceneError('');
    setScene(null);
    try {
      const res = await ticketService.sceneCode(trimmed, minutes);
      if (eventIdRef.current.trim() !== trimmed) return;
      setScene({ eventId: trimmed, img: qrDataUrl(res.sceneToken), expiresAt: res.expiresAt });
      setNowMs(Date.now());
    } catch (err) {
      if (eventIdRef.current.trim() !== trimmed) return;
      setSceneError(adminMessageForError(err instanceof AdminApiError ? err.code : 'SCENE_FAILED'));
    } finally {
      setGenerating(false);
    }
  };

  const logout = () => {
    tokenStore.clear();
    window.location.hash = '#/login';
  };

  const expired = activeScene ? isSceneExpired(activeScene.expiresAt, nowMs) : false;
  const hasEventId = eventId.trim() !== '';

  return (
    <div className="scan-root">
      <div className="scan-wrap">
        <div className="scan-topbar">
          <span className="scan-topbar-title">现场验票</span>
          <div className="scan-topbar-actions">
            <a className="scan-topbar-link" href="#/events">返回管理</a>
            <button type="button" className="scan-exit-btn" onClick={logout}>退出</button>
          </div>
        </div>

        <header className="scan-head">
          <h1>现场验票</h1>
          <p>扫描或粘贴书友报名码验票，或生成现场签到码供书友扫码签到</p>
        </header>

        <section className="scan-card">
          <label className="scan-label" htmlFor="scan-event-id">活动 ID</label>
          <input
            id="scan-event-id"
            className="scan-input"
            value={eventId}
            placeholder="输入活动 ID"
            onChange={(e) => {
              const next = e.target.value;
              eventIdRef.current = next;
              setEventId(next);
              setScene(null);
              setSceneError('');
            }}
          />
          {!hasEventId && (
            <p className="scan-hint">填写活动 ID 后可生成现场签到码；验证报名码无需活动 ID。</p>
          )}
        </section>

        <section className="scan-card">
          <h3>验证报名码</h3>
          <p className="scan-desc">扫描书友出示的报名二维码，或粘贴报名码</p>
          <button
            type="button"
            className={`scan-btn ${scanning ? 'scan-btn-secondary' : 'scan-btn-primary'}`}
            disabled={verifying}
            onClick={() => void startScan()}
          >
            {scanning ? '停止扫码' : '扫码验票'}
          </button>
          <video
            ref={videoRef}
            className={scanning ? 'scan-video' : 'scan-video scan-video--idle'}
            muted
            playsInline
          />
          <p className="scan-hint">若浏览器不支持摄像头扫码，请直接粘贴报名码手动验票。</p>

          <div className="scan-manual">
            <label className="scan-label" htmlFor="verify-token">书友报名码</label>
            <input
              id="verify-token"
              className="scan-input"
              value={token}
              placeholder="粘贴 / 输入书友报名码"
              autoComplete="off"
              onChange={(e) => setToken(e.target.value)}
            />
            <div className="scan-actions">
              <button
                type="button"
                className="scan-btn scan-btn-primary"
                disabled={!token.trim() || verifying || scanning}
                onClick={() => void verifyToken(token)}
              >
                {verifying ? '提交中…' : '验票'}
              </button>
            </div>
          </div>

          {result && (
            <div className={`result-card result-card--${result.tone}`} role="status" aria-live="polite">
              <span aria-hidden="true">
                {result.tone === 'success' ? '✓' : result.tone === 'info' ? 'i' : '!'}
              </span>
              <span>{result.title}</span>
            </div>
          )}
        </section>

        <section className="scan-card">
          <h3>现场签到码</h3>
          <p className="scan-desc">书友用小程序扫码自助签到</p>
          <div className="pill-row" role="group" aria-label="现场码有效时长">
            {DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                className={`pill ${minutes === m ? 'is-active' : ''}`}
                aria-pressed={minutes === m}
                onClick={() => setMinutes(m)}
              >
                {m} 分钟
              </button>
            ))}
          </div>
          <button
            type="button"
            className="scan-btn scan-btn-primary"
            disabled={!hasEventId || generating}
            onClick={() => void generateScene()}
          >
            {generating ? '生成中…' : '生成现场码'}
          </button>
          {!hasEventId && <p className="scan-hint">先填写活动 ID，或从活动列表进入。</p>}
          {sceneError && (
            <div className="result-card result-card--error" role="alert">
              {sceneError}
            </div>
          )}
          {activeScene && (
            <>
              <div className="scan-qr-card">
                <img
                  className={`scan-qr ${expired ? 'is-expired' : ''}`}
                  src={activeScene.img}
                  alt="现场签到二维码"
                />
              </div>
              {expired ? (
                <div className="result-card result-card--error" role="status">
                  已过期，请重新生成
                </div>
              ) : (
                <p className="scan-caption">
                  书友用小程序扫码自助签到 · 有效至 {formatAdminTime(activeScene.expiresAt)}
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
