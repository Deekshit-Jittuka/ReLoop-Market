import { useEffect } from 'react';

/** Simple accessible modal. Content goes in children, buttons in `footer`. */
export default function Modal({ title, onClose, children, footer, large = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="rl-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`rl-modal ${large ? 'lg' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="rl-modal-head">
          <h5>{title}</h5>
          <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
        </div>
        <div className="rl-modal-body">{children}</div>
        {footer && <div className="rl-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
