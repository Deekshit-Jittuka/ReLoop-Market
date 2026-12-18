import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { materialService } from '../../services/materialService.js';
import { errorMessage } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import QuantityMeter from '../../components/material/QuantityMeter.jsx';
import { formatDate, humanize, imageUrl, qtyWithUnit } from '../../utils/formatters.js';

export default function SupplierListings() {
  const base = useLocation().pathname.startsWith('/organization') ? '/organization' : '/supplier';
  const toast = useToast();
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useFetch(() => materialService.mine(page, 10), [page]);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const toggle = async (l) => {
    try {
      await materialService.setAvailability(l.id, l.status === 'UNAVAILABLE' || l.status === 'DRAFT');
      toast.success(l.status === 'ACTIVE' ? 'Listing marked unavailable' : 'Listing is now available');
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async () => {
    try {
      await materialService.remove(deleting.id);
      toast.success('Listing deleted');
      setDeleting(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader title="My Listings" subtitle="Everything you have listed for reuse.">
        <Link to={`${base}/listings/new`} className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Add Listing</Link>
      </PageHeader>
      {loading && !data && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.content.length === 0 && (
        <div className="rl-card">
          <EmptyState icon="bi-box-seam" title="You have no listings yet" text="Add your first reusable material so buyers can find it.">
            <Link to={`${base}/listings/new`} className="btn btn-primary">Add Listing</Link>
          </EmptyState>
        </div>
      )}
      {data && data.content.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Material</th><th>Category</th><th>Available / total</th><th>Condition</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {data.content.map((l) => (
                  <tr key={l.id}>
                    <td data-label="Material">
                      <div className="d-flex align-items-center gap-2">
                        {l.images?.[0] ? <img src={imageUrl(l.images[0].url)} alt="" className="thumb" /> : <div className="thumb d-grid" style={{ placeItems: 'center' }}><i className="bi bi-box-seam" /></div>}
                        <div><div className="fw-semibold">{l.name}</div><div className="small text-muted">{l.location}</div></div>
                      </div>
                    </td>
                    <td data-label="Category">{l.categoryName}</td>
                    <td data-label="Available / total">{qtyWithUnit(l.availableQuantity, l.unit)} / {qtyWithUnit(l.totalQuantity, l.unit)}</td>
                    <td data-label="Condition">{humanize(l.conditionGrade)}</td>
                    <td data-label="Status"><StatusBadge status={l.status} /></td>
                    <td data-label="Actions" className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setViewing(l)}>View</button>
                        <Link className="btn btn-sm btn-outline-primary" to={`${base}/listings/${l.id}/edit`}>Edit</Link>
                        {['ACTIVE', 'UNAVAILABLE', 'DRAFT'].includes(l.status) && (
                          <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(l)}>
                            {l.status === 'ACTIVE' ? 'Mark Unavailable' : 'Mark Available'}
                          </button>
                        )}
                        <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleting(l)}>Delete</button>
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

      {viewing && (
        <Modal title={viewing.name} large onClose={() => setViewing(null)} footer={<button className="btn btn-outline-secondary" onClick={() => setViewing(null)}>Close</button>}>
          {viewing.images?.length > 0 && (
            <div className="d-flex gap-2 flex-wrap mb-3">
              {viewing.images.map((i) => <img key={i.id} src={imageUrl(i.url)} alt="" className="gallery-thumb" />)}
            </div>
          )}
          <p style={{ whiteSpace: 'pre-line' }}>{viewing.description || 'No description provided.'}</p>
          <QuantityMeter total={viewing.totalQuantity} available={viewing.availableQuantity} unit={viewing.unit} />
          <dl className="row detail-list mt-3 mb-0">
            <dt className="col-sm-4">Category</dt><dd className="col-sm-8">{viewing.categoryName}</dd>
            <dt className="col-sm-4">Condition</dt><dd className="col-sm-8">{humanize(viewing.conditionGrade)}</dd>
            <dt className="col-sm-4">Composition</dt><dd className="col-sm-8">{viewing.composition || '-'}</dd>
            <dt className="col-sm-4">Dimensions</dt><dd className="col-sm-8">{viewing.dimensions || '-'}</dd>
            <dt className="col-sm-4">Location</dt><dd className="col-sm-8">{viewing.location}</dd>
            <dt className="col-sm-4">Pickup availability</dt><dd className="col-sm-8">{viewing.pickupAvailability || '-'}</dd>
            <dt className="col-sm-4">Status</dt><dd className="col-sm-8"><StatusBadge status={viewing.status} /></dd>
            <dt className="col-sm-4">Created</dt><dd className="col-sm-8">{formatDate(viewing.createdAt)}</dd>
          </dl>
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title="Delete listing" tone="danger" confirmLabel="Delete"
                       message={`Delete "${deleting.name}"? Listings with accepted requests or active exchanges cannot be deleted.`}
                       onConfirm={remove} onCancel={() => setDeleting(null)} />
      )}
    </>
  );
}
