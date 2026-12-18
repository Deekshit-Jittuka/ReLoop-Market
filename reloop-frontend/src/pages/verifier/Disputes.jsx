import { useState } from 'react';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { verifierService } from '../../services/verifierService.js';
import { errorMessage } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import FormField from '../../components/ui/FormField.jsx';
import { formatDateTime, formatQty, qtyWithUnit } from '../../utils/formatters.js';

export default function Disputes() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => verifierService.disputes(), []);
  const [resolving, setResolving] = useState(null);
  const [form, setForm] = useState({ finalQuantity: '', resolutionNotes: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const startReview = async (d) => {
    try {
      await verifierService.startReview(d.id);
      toast.success('Dispute is now in review');
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const openResolve = (d) => {
    setErrors({});
    setForm({ finalQuantity: d.agreedQuantity ?? '', resolutionNotes: '' });
    setResolving(d);
  };

  const resolve = async () => {
    const next = {};
    const q = Number(form.finalQuantity);
    if (!(q > 0)) next.finalQuantity = 'Final quantity must be greater than zero';
    if (!form.resolutionNotes.trim()) next.resolutionNotes = 'Resolution notes are required';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await verifierService.resolve(resolving.id, q, form.resolutionNotes.trim());
      toast.success('Dispute resolved');
      setResolving(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Disputes" subtitle="Quantity mismatches and problems reported by suppliers and buyers." />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <div className="rl-card"><EmptyState icon="bi-emoji-smile" title="No disputes" text="Reported problems will appear here." /></div>}
      {data && data.length > 0 && (
        <div className="row g-3">
          {data.map((d) => {
            const open = d.status === 'OPEN' || d.status === 'IN_REVIEW';
            return (
              <div className="col-lg-6" key={d.id}>
                <div className="rl-card h-100">
                  <div className="rl-card-header d-flex justify-content-between align-items-center">
                    <h6 className="mb-0">{d.materialName} <span className="text-muted fw-normal">· Exchange #{d.exchangeId}</span></h6>
                    <StatusBadge status={d.status} />
                  </div>
                  <div className="rl-card-body">
                    <p className="mb-2"><strong>Raised by:</strong> {d.raisedBy}<br /><span className="text-muted small">{formatDateTime(d.createdAt)}</span></p>
                    <p className="mb-3">{d.reason}</p>
                    <div className="row g-2 text-center mb-3">
                      <div className="col-4"><div className="small text-muted">Agreed</div><div className="fw-semibold">{qtyWithUnit(d.agreedQuantity, d.unit)}</div></div>
                      <div className="col-4"><div className="small text-muted">Supplier says</div><div className="fw-semibold">{d.supplierConfirmedQuantity != null ? qtyWithUnit(d.supplierConfirmedQuantity, d.unit) : '-'}</div></div>
                      <div className="col-4"><div className="small text-muted">Buyer says</div><div className="fw-semibold">{d.buyerConfirmedQuantity != null ? qtyWithUnit(d.buyerConfirmedQuantity, d.unit) : '-'}</div></div>
                    </div>
                    {d.resolutionNotes && <div className="alert alert-light border"><strong>Resolution by {d.resolvedBy}:</strong> {d.resolutionNotes}</div>}
                    {open && (
                      <div className="d-flex gap-2">
                        {d.status === 'OPEN' && <button className="btn btn-outline-primary btn-sm" onClick={() => startReview(d)}>Start Review</button>}
                        <button className="btn btn-primary btn-sm" onClick={() => openResolve(d)}>Resolve</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {resolving && (
        <Modal title="Resolve dispute" onClose={() => setResolving(null)}
               footer={<><button className="btn btn-outline-secondary" onClick={() => setResolving(null)} disabled={busy}>Cancel</button>
                 <button className="btn btn-primary" onClick={resolve} disabled={busy}>Resolve and complete exchange</button></>}>
          <p className="text-muted">Decide how much material actually changed hands. Any difference from the agreed {formatQty(resolving.agreedQuantity)} {resolving.unit?.toLowerCase()} is returned to the listing.</p>
          <FormField label="Final quantity" name="finalQuantity" type="number" min="0" step="0.01" required value={form.finalQuantity}
                     onChange={(e) => setForm({ ...form, finalQuantity: e.target.value })} error={errors.finalQuantity} />
          <FormField label="Resolution notes" name="resolutionNotes" as="textarea" rows={3} required value={form.resolutionNotes}
                     onChange={(e) => setForm({ ...form, resolutionNotes: e.target.value })} error={errors.resolutionNotes} />
        </Modal>
      )}
    </>
  );
}
