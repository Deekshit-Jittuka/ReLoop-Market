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
import Pagination from '../../components/ui/Pagination.jsx';
import Modal from '../../components/ui/Modal.jsx';
import FormField from '../../components/ui/FormField.jsx';
import { formatDate, humanize, imageUrl, qtyWithUnit } from '../../utils/formatters.js';

const ACTION_TEXT = {
  APPROVE: { title: 'Approve listing', button: 'Approve', cls: 'btn-primary', help: 'The listing goes back online.' },
  REJECT: { title: 'Reject listing', button: 'Reject', cls: 'btn-danger', help: 'The listing is removed from the marketplace.' },
  FLAG: { title: 'Flag listing', button: 'Flag for review', cls: 'btn-danger', help: 'The listing is taken offline until it is reviewed.' },
};

export default function FlaggedListings() {
  const toast = useToast();
  const [tab, setTab] = useState('FLAGGED');
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useFetch(() => verifierService.listings(tab, page, 10), [tab, page]);
  const [review, setReview] = useState(null); // { action, listing }
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const switchTab = (t) => { setTab(t); setPage(0); };

  const submit = async () => {
    setBusy(true);
    try {
      await verifierService.reviewListing(review.listing.id, review.action, notes);
      toast.success('Decision recorded');
      setReview(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const openReview = (action, listing) => { setNotes(''); setReview({ action, listing }); };

  return (
    <>
      <PageHeader title="Flagged Listings" subtitle="Check listings that need a second look." />
      <ul className="nav nav-pills mb-3">
        <li className="nav-item"><button className={`nav-link ${tab === 'FLAGGED' ? 'active' : ''}`} onClick={() => switchTab('FLAGGED')}>Awaiting review</button></li>
        <li className="nav-item"><button className={`nav-link ${tab === 'ACTIVE' ? 'active' : ''}`} onClick={() => switchTab('ACTIVE')}>Active listings</button></li>
      </ul>
      {loading && !data && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.content.length === 0 && (
        <div className="rl-card"><EmptyState icon="bi-flag" title={tab === 'FLAGGED' ? 'Nothing to review' : 'No active listings'} text={tab === 'FLAGGED' ? 'Flagged listings will appear here.' : ''} /></div>
      )}
      {data && data.content.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Material</th><th>Supplier</th><th>Quantity</th><th>Updated</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {data.content.map((l) => (
                  <tr key={l.id}>
                    <td data-label="Material">
                      <div className="d-flex align-items-center gap-2">
                        {l.images?.[0] ? <img src={imageUrl(l.images[0].url)} alt="" className="thumb" /> : <div className="thumb d-grid" style={{ placeItems: 'center' }}><i className="bi bi-box-seam" /></div>}
                        <div><div className="fw-semibold">{l.name}</div><div className="small text-muted">{l.categoryName} · {humanize(l.conditionGrade)}</div></div>
                      </div>
                    </td>
                    <td data-label="Supplier">{l.supplier.organizationName || l.supplier.fullName}</td>
                    <td data-label="Quantity">{qtyWithUnit(l.totalQuantity, l.unit)}</td>
                    <td data-label="Updated">{formatDate(l.updatedAt)}</td>
                    <td data-label="Status"><StatusBadge status={l.status} /></td>
                    <td data-label="Actions" className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        {tab === 'FLAGGED' ? (
                          <>
                            <button className="btn btn-sm btn-primary" onClick={() => openReview('APPROVE', l)}>Approve</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => openReview('REJECT', l)}>Reject</button>
                          </>
                        ) : (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => openReview('FLAG', l)}>Flag</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-3 pb-3"><Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} /></div>
        </div>
      )}

      {review && (
        <Modal title={ACTION_TEXT[review.action].title} onClose={() => setReview(null)}
               footer={<><button className="btn btn-outline-secondary" onClick={() => setReview(null)} disabled={busy}>Cancel</button>
                 <button className={`btn ${ACTION_TEXT[review.action].cls}`} onClick={submit} disabled={busy}>{ACTION_TEXT[review.action].button}</button></>}>
          <p><strong>{review.listing.name}</strong><br /><span className="text-muted">{ACTION_TEXT[review.action].help}</span></p>
          <FormField label="Review notes" name="notes" as="textarea" rows={3} placeholder="Explain your decision. This is saved in the audit trail." value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Modal>
      )}
    </>
  );
}
