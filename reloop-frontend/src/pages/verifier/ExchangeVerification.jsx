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
import { formatDateTime, humanize, qtyWithUnit } from '../../utils/formatters.js';

export default function ExchangeVerification() {
  const toast = useToast();
  const pending = useFetch(() => verifierService.exchanges('COMPLETED'), []);
  const history = useFetch(() => verifierService.history(), []);
  const [decision, setDecision] = useState(null); // { approve, exchange }
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const open = (approve, exchange) => { setNotes(''); setDecision({ approve, exchange }); };

  const submit = async () => {
    setBusy(true);
    try {
      await verifierService.verify(decision.exchange.id, decision.approve, notes);
      toast.success(decision.approve ? 'Exchange verified' : 'Verification rejected and a dispute opened');
      setDecision(null);
      pending.reload();
      history.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Exchange Verification" subtitle="Approve completed exchanges after checking the records." />
      <h5 className="mb-3">Awaiting verification</h5>
      {pending.loading && <Loader small />}
      {pending.error && <ErrorState message={pending.error} onRetry={pending.reload} />}
      {pending.data && pending.data.length === 0 && <div className="rl-card mb-4"><EmptyState icon="bi-patch-check" title="Nothing waiting" text="Completed exchanges will appear here." /></div>}
      {pending.data && pending.data.length > 0 && (
        <div className="rl-card mb-4">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Material</th><th>Supplier</th><th>Buyer</th><th>Agreed</th><th>Final</th><th>Completed</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {pending.data.map((e) => (
                  <tr key={e.id}>
                    <td data-label="Material" className="fw-semibold">{e.materialName}</td>
                    <td data-label="Supplier">{e.supplier.organizationName || e.supplier.fullName}</td>
                    <td data-label="Buyer">{e.buyer.organizationName || e.buyer.fullName}</td>
                    <td data-label="Agreed">{qtyWithUnit(e.agreedQuantity, e.unit)}</td>
                    <td data-label="Final">{qtyWithUnit(e.finalQuantity, e.unit)}</td>
                    <td data-label="Completed">{formatDateTime(e.completedAt)}</td>
                    <td data-label="Actions" className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button className="btn btn-sm btn-primary" onClick={() => open(true, e)}>Approve</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => open(false, e)}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <h5 className="mb-3">Verification history</h5>
      {history.loading && <Loader small />}
      {history.data && history.data.length === 0 && <div className="rl-card"><EmptyState icon="bi-clock-history" title="No decisions recorded yet" /></div>}
      {history.data && history.data.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Subject</th><th>Decision</th><th>Verifier</th><th>Notes</th><th>When</th></tr></thead>
              <tbody>
                {history.data.map((v) => (
                  <tr key={v.id}>
                    <td data-label="Subject">{v.subject}</td>
                    <td data-label="Decision"><StatusBadge status={v.action === 'APPROVED' || v.action === 'VERIFIED' ? 'APPROVED' : v.action === 'REJECTED' ? 'REJECTED' : 'FLAGGED'} /> <span className="small text-muted">{humanize(v.action)}</span></td>
                    <td data-label="Verifier">{v.verifier}</td>
                    <td data-label="Notes">{v.notes || '-'}</td>
                    <td data-label="When">{formatDateTime(v.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {decision && (
        <Modal title={decision.approve ? 'Verify exchange' : 'Reject verification'} onClose={() => setDecision(null)}
               footer={<><button className="btn btn-outline-secondary" onClick={() => setDecision(null)} disabled={busy}>Cancel</button>
                 <button className={`btn ${decision.approve ? 'btn-primary' : 'btn-danger'}`} onClick={submit} disabled={busy}>{decision.approve ? 'Verify' : 'Reject'}</button></>}>
          <p><strong>{decision.exchange.materialName}</strong> · {qtyWithUnit(decision.exchange.finalQuantity, decision.exchange.unit)}</p>
          {!decision.approve && <p className="text-muted">Rejecting reopens the exchange as a dispute so the final quantity can be reviewed.</p>}
          <FormField label="Notes" name="notes" as="textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Modal>
      )}
    </>
  );
}
