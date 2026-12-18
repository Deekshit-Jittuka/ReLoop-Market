import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { requestService } from '../../services/requestService.js';
import { errorMessage } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { formatDateTime, formatMoney, qtyWithUnit } from '../../utils/formatters.js';

/** The buyer's requests. With onlyAccepted it shows accepted requests only. */
export default function BuyerRequests({ onlyAccepted = false }) {
  const base = useLocation().pathname.startsWith('/organization') ? '/organization' : '/buyer';
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => requestService.mine(), []);
  const [view, setView] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind, request }

  const rows = (data || []).filter((r) => !onlyAccepted || r.status === 'ACCEPTED');

  const actions = {
    cancel: { title: 'Cancel request', label: 'Cancel request', tone: 'danger', run: (r) => requestService.cancel(r.id), done: 'Request cancelled',
      text: (r) => r.status === 'ACCEPTED'
        ? 'This request is accepted. Cancelling it releases the reserved quantity back to the supplier. You can only do this before collection is scheduled.'
        : 'Cancel this request?' },
    acceptCounter: { title: 'Accept counter-offer', label: 'Accept offer', tone: 'primary', run: (r) => requestService.acceptCounter(r.id), done: 'Counter-offer accepted',
      text: (r) => `Accept ${qtyWithUnit(r.counterQuantity, r.unit)}? The quantity will be reserved for you.` },
    rejectCounter: { title: 'Decline counter-offer', label: 'Decline offer', tone: 'danger', run: (r) => requestService.rejectCounter(r.id), done: 'Counter-offer declined',
      text: () => 'Decline the supplier\'s counter-offer? The request will be closed.' },
  };

  const doConfirm = async () => {
    const a = actions[confirm.kind];
    try {
      await a.run(confirm.request);
      toast.success(a.done);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
    setConfirm(null);
  };

  return (
    <>
      <PageHeader title={onlyAccepted ? 'Accepted Requests' : 'My Requests'} subtitle={onlyAccepted ? 'Requests a supplier has accepted. The quantity is reserved for you.' : 'Everything you have asked suppliers for.'}>
        <Link to={`${base}/browse`} className="btn btn-primary">Browse Materials</Link>
      </PageHeader>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && rows.length === 0 && (
        <div className="rl-card">
          <EmptyState icon="bi-send" title={onlyAccepted ? 'No accepted requests yet' : 'No requests yet'} text="Browse materials to send a request.">
            <Link to={`${base}/browse`} className="btn btn-primary">Browse Materials</Link>
          </EmptyState>
        </div>
      )}
      {rows.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Material</th><th>Supplier</th><th>Quantity</th><th>Quote</th><th>Sent</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td data-label="Material"><Link to={`${base}/browse/${r.materialId}`} className="fw-semibold">{r.materialName}</Link></td>
                    <td data-label="Supplier">{r.supplier.organizationName || r.supplier.fullName}</td>
                    <td data-label="Quantity">
                      {qtyWithUnit(r.requestedQuantity, r.unit)}
                      {r.status === 'COUNTERED' && <div className="small text-primary">Offered: {qtyWithUnit(r.counterQuantity, r.unit)}</div>}
                    </td>
                    <td data-label="Quote">{formatMoney(r.offeredQuote)}</td>
                    <td data-label="Sent">{formatDateTime(r.createdAt)}</td>
                    <td data-label="Status"><StatusBadge status={r.status} /></td>
                    <td data-label="Actions" className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setView(r)}>View</button>
                        {r.status === 'COUNTERED' && (
                          <>
                            <button className="btn btn-sm btn-primary" onClick={() => setConfirm({ kind: 'acceptCounter', request: r })}>Accept Offer</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => setConfirm({ kind: 'rejectCounter', request: r })}>Decline</button>
                          </>
                        )}
                        {['PENDING', 'COUNTERED', 'ACCEPTED'].includes(r.status) && (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => setConfirm({ kind: 'cancel', request: r })}>Cancel</button>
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
            <dt className="col-sm-5">Supplier</dt><dd className="col-sm-7">{view.supplier.organizationName || view.supplier.fullName}</dd>
            {view.status === 'ACCEPTED' && (<><dt className="col-sm-5">Supplier contact</dt><dd className="col-sm-7">{view.supplier.fullName}, {view.supplier.email}</dd></>)}
            <dt className="col-sm-5">Requested quantity</dt><dd className="col-sm-7">{qtyWithUnit(view.requestedQuantity, view.unit)}</dd>
            <dt className="col-sm-5">Offered quote</dt><dd className="col-sm-7">{formatMoney(view.offeredQuote)}</dd>
            <dt className="col-sm-5">Your message</dt><dd className="col-sm-7">{view.message || '-'}</dd>
            <dt className="col-sm-5">Collection preferences</dt><dd className="col-sm-7">{view.collectionPreferences || '-'}</dd>
            {view.counterQuantity != null && (<>
              <dt className="col-sm-5">Counter-offer</dt><dd className="col-sm-7">{qtyWithUnit(view.counterQuantity, view.unit)} at {formatMoney(view.counterQuote)}</dd>
              <dt className="col-sm-5">Supplier message</dt><dd className="col-sm-7">{view.counterMessage || '-'}</dd>
            </>)}
          </dl>
          {view.exchangeId && <div className="mt-3"><Link to={`${base}/exchanges`}>Go to exchange</Link></div>}
        </Modal>
      )}

      {confirm && (
        <ConfirmDialog title={actions[confirm.kind].title} confirmLabel={actions[confirm.kind].label} tone={actions[confirm.kind].tone}
                       message={actions[confirm.kind].text(confirm.request)} onConfirm={doConfirm} onCancel={() => setConfirm(null)} />
      )}
    </>
  );
}
