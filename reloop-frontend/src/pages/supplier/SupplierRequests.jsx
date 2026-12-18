import { useState } from 'react';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { requestService } from '../../services/requestService.js';
import { errorMessage, fieldErrors } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import FormField from '../../components/ui/FormField.jsx';
import { formatDateTime, formatMoney, qtyWithUnit } from '../../utils/formatters.js';

export default function SupplierRequests() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => requestService.incoming(), []);
  const [view, setView] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind: 'accept'|'reject', request }
  const [counter, setCounter] = useState(null); // request
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const act = async (fn, message) => {
    try {
      await fn();
      toast.success(message);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
    setConfirm(null);
  };

  const openCounter = (r) => {
    setErrors({});
    setForm({ counterQuantity: '', counterQuote: r.offeredQuote ?? '', counterMessage: '' });
    setCounter(r);
  };

  const sendCounter = async () => {
    const q = Number(form.counterQuantity);
    if (!(q > 0)) return setErrors({ counterQuantity: 'Revised quantity must be greater than zero' });
    if (q > Number(counter.listingAvailableQuantity)) return setErrors({ counterQuantity: `Only ${qtyWithUnit(counter.listingAvailableQuantity, counter.unit)} is available` });
    setBusy(true);
    try {
      await requestService.counter(counter.id, {
        counterQuantity: q,
        counterQuote: form.counterQuote === '' ? null : Number(form.counterQuote),
        counterMessage: form.counterMessage,
      });
      toast.success('Counter-offer sent');
      setCounter(null);
      reload();
    } catch (e) {
      setErrors(fieldErrors(e));
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Incoming Requests" subtitle="Accept, reject or propose a different quantity." />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <div className="rl-card"><EmptyState icon="bi-inbox" title="No requests yet" text="Requests from buyers will appear here." /></div>}
      {data && data.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Material</th><th>Buyer</th><th>Requested</th><th>Quote</th><th>Received</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id}>
                    <td data-label="Material"><div className="fw-semibold">{r.materialName}</div><div className="small text-muted">{qtyWithUnit(r.listingAvailableQuantity, r.unit)} available</div></td>
                    <td data-label="Buyer">{r.buyer.organizationName || r.buyer.fullName}</td>
                    <td data-label="Requested">{qtyWithUnit(r.requestedQuantity, r.unit)}</td>
                    <td data-label="Quote">{formatMoney(r.offeredQuote)}</td>
                    <td data-label="Received">{formatDateTime(r.createdAt)}</td>
                    <td data-label="Status"><StatusBadge status={r.status} /></td>
                    <td data-label="Actions" className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setView(r)}>View</button>
                        {r.status === 'PENDING' && (
                          <>
                            <button className="btn btn-sm btn-primary" onClick={() => setConfirm({ kind: 'accept', request: r })}>Accept</button>
                            <button className="btn btn-sm btn-outline-primary" onClick={() => openCounter(r)}>Counter Offer</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => setConfirm({ kind: 'reject', request: r })}>Reject</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view && (
        <Modal title="Request details" onClose={() => setView(null)} footer={<button className="btn btn-outline-secondary" onClick={() => setView(null)}>Close</button>}>
          <div className="d-flex justify-content-between mb-3"><h5 className="mb-0">{view.materialName}</h5><StatusBadge status={view.status} /></div>
          <dl className="row detail-list mb-0">
            <dt className="col-sm-5">Buyer</dt><dd className="col-sm-7">{view.buyer.organizationName || view.buyer.fullName}</dd>
            <dt className="col-sm-5">Contact</dt><dd className="col-sm-7">{view.buyer.fullName}, {view.buyer.email}</dd>
            <dt className="col-sm-5">Requested quantity</dt><dd className="col-sm-7">{qtyWithUnit(view.requestedQuantity, view.unit)}</dd>
            <dt className="col-sm-5">Offered quote</dt><dd className="col-sm-7">{formatMoney(view.offeredQuote)}</dd>
            <dt className="col-sm-5">Message</dt><dd className="col-sm-7">{view.message || '-'}</dd>
            <dt className="col-sm-5">Collection preferences</dt><dd className="col-sm-7">{view.collectionPreferences || '-'}</dd>
            {view.counterQuantity != null && (<>
              <dt className="col-sm-5">Your counter-offer</dt><dd className="col-sm-7">{qtyWithUnit(view.counterQuantity, view.unit)} at {formatMoney(view.counterQuote)}</dd>
              <dt className="col-sm-5">Counter message</dt><dd className="col-sm-7">{view.counterMessage || '-'}</dd>
            </>)}
          </dl>
        </Modal>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === 'accept' ? 'Accept request' : 'Reject request'}
          tone={confirm.kind === 'accept' ? 'primary' : 'danger'}
          confirmLabel={confirm.kind === 'accept' ? 'Accept and reserve' : 'Reject'}
          message={confirm.kind === 'accept'
            ? `Accept ${qtyWithUnit(confirm.request.requestedQuantity, confirm.request.unit)} for ${confirm.request.buyer.organizationName || confirm.request.buyer.fullName}? This quantity will be reserved immediately.`
            : `Reject the request from ${confirm.request.buyer.organizationName || confirm.request.buyer.fullName}?`}
          onCancel={() => setConfirm(null)}
          onConfirm={() => confirm.kind === 'accept'
            ? act(() => requestService.accept(confirm.request.id), 'Request accepted and quantity reserved')
            : act(() => requestService.reject(confirm.request.id), 'Request rejected')}
        />
      )}

      {counter && (
        <Modal title="Counter offer" onClose={() => setCounter(null)}
               footer={<><button className="btn btn-outline-secondary" onClick={() => setCounter(null)} disabled={busy}>Cancel</button>
                 <button className="btn btn-primary" onClick={sendCounter} disabled={busy}>Send Counter Offer</button></>}>
          <p className="text-muted">{counter.buyer.organizationName || counter.buyer.fullName} asked for <strong>{qtyWithUnit(counter.requestedQuantity, counter.unit)}</strong>. Propose a quantity you can supply. Nothing is reserved until they accept.</p>
          <FormField label="Counter quantity" name="counterQuantity" type="number" min="0" step="0.01" required value={form.counterQuantity}
                     onChange={(e) => setForm({ ...form, counterQuantity: e.target.value })} error={errors.counterQuantity} />
          <FormField label="Counter quote (optional)" name="counterQuote" type="number" min="0" step="0.01" value={form.counterQuote}
                     onChange={(e) => setForm({ ...form, counterQuote: e.target.value })} error={errors.counterQuote} />
          <FormField label="Message" name="counterMessage" as="textarea" rows={3} value={form.counterMessage}
                     onChange={(e) => setForm({ ...form, counterMessage: e.target.value })} error={errors.counterMessage} />
        </Modal>
      )}
    </>
  );
}
