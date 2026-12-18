import React, { useEffect, useState } from 'react';
import { reviewService } from '../services';
import { AdminApiError } from '../../core/api';
import { adminMessageForError } from '../../core/auth';
import { config } from '../../core/config';
import { resolveAdminAssetUrl } from '../../core/assets';
import { fileNameFromUrl } from '../../core/format';
import { isReviewSaveDisabled } from '../../core/reviews';
import ImageWithFallback from '../components/ImageWithFallback';

interface Banner {
  tone: 'success' | 'error';
  text: string;
}

export default function Reviews({ id }: { id?: string }) {
  const [eventId, setEventId] = useState(id || '');
  const [processText, setProcessText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [pptFiles, setPptFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setBanner(null);
    setLoadFailed(false);
    reviewService
      .getReview(id)
      .then((existing) => {
        if (cancelled) return;
        setProcessText(existing.processText || '');
        setPhotos(existing.photos || []);
        setPptFiles(existing.pptFiles || []);
        setDirty(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadFailed(true);
        setBanner({
          tone: 'error',
          text: adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED'),
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const markDirty = () => {
    setDirty(true);
    setBanner((prev) => (prev?.tone === 'success' ? null : prev));
  };

  const loadExisting = async () => {
    const trimmed = eventId.trim();
    if (!trimmed) {
      setBanner({ tone: 'error', text: '请先填写活动 ID' });
      return;
    }
    if (dirty && !window.confirm('加载已有回顾将覆盖当前编辑内容，是否继续？')) return;
    setLoading(true);
    setBanner(null);
    setLoadFailed(false);
    try {
      const existing = await reviewService.getReview(trimmed);
      setProcessText(existing.processText || '');
      setPhotos(existing.photos || []);
      setPptFiles(existing.pptFiles || []);
      setDirty(false);
    } catch (err) {
      setLoadFailed(true);
      setBanner({
        tone: 'error',
        text: adminMessageForError(err instanceof AdminApiError ? err.code : 'LOAD_FAILED'),
      });
    } finally {
      setLoading(false);
    }
  };

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'photo' | 'ppt') => {
    const input = e.currentTarget;
    const files = input.files;
    if (!files || files.length === 0) return;
    const selected = Array.from(files);
    setUploading(true);
    setBanner(null);
    try {
      const urls: string[] = [];
      for (const file of selected) urls.push(await reviewService.uploadFile(file));
      if (kind === 'photo') setPhotos((prev) => [...prev, ...urls]);
      else setPptFiles((prev) => [...prev, ...urls]);
      markDirty();
    } catch (err) {
      setBanner({
        tone: 'error',
        text: adminMessageForError(err instanceof AdminApiError ? err.code : 'UPLOAD_ERROR'),
      });
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    markDirty();
  };

  const removePpt = (index: number) => {
    setPptFiles((prev) => prev.filter((_, i) => i !== index));
    markDirty();
  };

  const save = async () => {
    const trimmed = eventId.trim();
    if (!trimmed) {
      setBanner({ tone: 'error', text: '请先填写活动 ID' });
      return;
    }
    if (loadFailed) {
      setBanner({ tone: 'error', text: '加载失败，请先重试加载后再保存' });
      return;
    }
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      await reviewService.saveReview(trimmed, { photos, pptFiles, processText });
      setBanner({ tone: 'success', text: '已保存' });
      setDirty(false);
    } catch (err) {
      setBanner({
        tone: 'error',
        text: adminMessageForError(err instanceof AdminApiError ? err.code : 'SAVE_FAILED'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>活动回顾</h2>
          <p className="page-sub">上传活动照片与资料，整理流程文字</p>
        </div>
      </div>

      <div className="card filter-card">
        <form
          className="filter-form"
          onSubmit={(e) => {
            e.preventDefault();
            void loadExisting();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="reviews-event-id">活动 ID</label>
            <input
              id="reviews-event-id"
              className="input"
              placeholder="输入活动 ID"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={loading || !eventId.trim()}>
            {loading ? '加载中…' : '加载已有回顾'}
          </button>
        </form>
      </div>

      {banner && (
        <div
          className={`banner banner-${banner.tone === 'error' ? 'error' : 'success'}`}
          role={banner.tone === 'error' ? 'alert' : 'status'}
        >
          <span>{banner.text}</span>
          {banner.tone === 'error' && loadFailed && (
            <button type="button" className="btn btn-secondary" onClick={() => void loadExisting()} disabled={loading}>
              重试
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="card" aria-busy="true">
          <div className="skeleton skeleton-lg" />
          <div className="skeleton skeleton-md" />
          <div className="skeleton skeleton-md" />
        </div>
      ) : (
        <div className="card">
          <div className="field">
            <label className="field-label" htmlFor="review-process-text">流程文字</label>
            <textarea
              id="review-process-text"
              className="textarea"
              rows={5}
              value={processText}
              placeholder="记录活动流程与亮点…"
              onChange={(e) => {
                setProcessText(e.target.value);
                markDirty();
              }}
            />
          </div>

          <div className="section">
            <h3>活动照片</h3>
            <input
              className="input file-input"
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              aria-label="上传活动照片"
              onChange={(e) => void onFiles(e, 'photo')}
            />
            {uploading && <p className="muted muted-block">上传中…</p>}
            {photos.length === 0 ? (
              <p className="muted muted-block">还没有照片</p>
            ) : (
              <div className="thumb-grid">
                {photos.map((url, index) => {
                  const resolved = resolveAdminAssetUrl(url, config.apiBaseUrl);
                  return (
                    <div className="thumb-item" key={`${url}-${index}`}>
                      <a href={resolved} target="_blank" rel="noreferrer">
                        <ImageWithFallback
                          key={resolved}
                          src={resolved}
                          alt="活动照片"
                          className="thumb-img"
                        />
                      </a>
                      <button type="button" className="thumb-remove" onClick={() => removePhoto(index)}>
                        移除
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="section">
            <h3>PPT 资料</h3>
            <input
              className="input file-input"
              type="file"
              accept=".ppt,.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              multiple
              disabled={uploading}
              aria-label="上传 PPT 资料"
              onChange={(e) => void onFiles(e, 'ppt')}
            />
            {uploading && <p className="muted muted-block">上传中…</p>}
            {pptFiles.length === 0 ? (
              <p className="muted muted-block">还没有资料</p>
            ) : (
              <ul className="ppt-list">
                {pptFiles.map((url, index) => (
                  <li key={`${url}-${index}`}>
                    <a href={resolveAdminAssetUrl(url, config.apiBaseUrl)} target="_blank" rel="noreferrer">
                      {fileNameFromUrl(url)}
                    </a>
                    <button type="button" className="text-btn text-danger" onClick={() => removePpt(index)}>
                      移除
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void save()}
              disabled={isReviewSaveDisabled({ eventId, saving, uploading, loadFailed })}
            >
              {saving ? '保存中…' : '保存回顾'}
            </button>
            {uploading && <span className="muted">文件上传中…</span>}
            {!eventId.trim() && <span className="muted">填写活动 ID 后可保存回顾</span>}
            {loadFailed && <span className="muted">加载失败，请先重试加载</span>}
          </div>
        </div>
      )}
    </div>
  );
}
