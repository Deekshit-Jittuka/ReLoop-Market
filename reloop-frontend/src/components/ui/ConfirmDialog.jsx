import { useState } from 'react';
import Modal from './Modal.jsx';

/**
 * Confirmation before irreversible actions. onConfirm may be async; the button shows a spinner meanwhile.
 * tone: 'primary' | 'danger'
 */
export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', tone = 'primary', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);

  const handle = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={busy ? () => {} : onCancel}
      footer={
        <>
          <button className="btn btn-outline-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={handle} disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="mb-0">{message}</p>
    </Modal>
  );
}
