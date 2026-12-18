import { useEffect, useMemo, useRef, useState } from 'react';
import { imageUrl } from '../../utils/formatters.js';

const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Multi-image picker with previews before upload.
 * files: File[] chosen now. existing: images already saved on the listing ({id, url}).
 */
export default function ImageUploader({ files, onChange, existing = [], onRemoveExisting, max = 6, error }) {
  const inputRef = useRef(null);
  const [problem, setProblem] = useState('');
  const previews = useMemo(() => files.map((f) => ({ file: f, url: URL.createObjectURL(f) })), [files]);

  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  const addFiles = (list) => {
    const incoming = Array.from(list);
    const valid = [];
    let message = '';
    for (const f of incoming) {
      if (!TYPES.includes(f.type)) message = 'Only JPG, PNG or WebP images are allowed.';
      else if (f.size > MAX_SIZE) message = 'Each image must be 5 MB or smaller.';
      else valid.push(f);
    }
    const room = max - existing.length - files.length;
    if (valid.length > room) message = `You can add up to ${max} photographs.`;
    setProblem(message);
    if (valid.length) onChange([...files, ...valid.slice(0, Math.max(room, 0))]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <div
        className="drop-zone"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
      >
        <i className="bi bi-cloud-arrow-up fs-2 text-success" />
        <div className="fw-semibold">Click to choose photographs or drag them here</div>
        <div className="small text-muted">JPG, PNG or WebP, up to 5 MB each. The first photo is the cover image.</div>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} />
      </div>
      {(problem || error) && <div className="invalid-feedback">{problem || error}</div>}
      {(existing.length > 0 || previews.length > 0) && (
        <div className="preview-grid">
          {existing.map((img) => (
            <div key={img.id} className="preview-item">
              <img src={imageUrl(img.url)} alt="Saved photograph" />
              <button type="button" aria-label="Remove photograph" onClick={() => onRemoveExisting(img.id)}>×</button>
            </div>
          ))}
          {previews.map((p, i) => (
            <div key={p.url} className="preview-item">
              <img src={p.url} alt={`Preview ${i + 1}`} />
              <button type="button" aria-label="Remove photograph" onClick={() => onChange(files.filter((_, idx) => idx !== i))}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
