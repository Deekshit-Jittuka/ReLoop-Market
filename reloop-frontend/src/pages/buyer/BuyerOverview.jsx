import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { dashboardService } from '../../services/dashboardService.js';
import { materialService } from '../../services/materialService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import MaterialCard from '../../components/material/MaterialCard.jsx';
import { formatDate, qtyWithUnit } from '../../utils/formatters.js';

export default function BuyerOverview() {
  const { user } = useAuth();
  const summary = useFetch(() => dashboardService.summary(), []);
  const available = useFetch(() => materialService.browse({ availableOnly: true, sort: 'newest', page: 0, size: 4 }), []);
  const data = summary.data;

  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.split(' ')[0]}`} subtitle="Track your requests and find new materials.">
        <Link to="/buyer/browse" className="btn btn-primary"><i className="bi bi-search me-1" />Browse Materials</Link>
      </PageHeader>
      {summary.loading && <Loader />}
      {summary.error && <ErrorState message={summary.error} onRetry={summary.reload} />}
      {data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3"><StatCard icon="bi-send" label="Total requests" value={data.totalRequests} /></div>
            <div className="col-sm-6 col-xl-3"><StatCard icon="bi-hourglass-split" tone="blue" label="Pending requests" value={data.pendingRequests} /></div>
            <div className="col-sm-6 col-xl-3"><StatCard icon="bi-check2-circle" tone="blue" label="Accepted requests" value={data.acceptedRequests} /></div>
            <div className="col-sm-6 col-xl-3"><StatCard icon="bi-arrow-left-right" label="Completed exchanges" value={data.completedExchanges} /></div>
          </div>
          <div className="rl-card mb-4">
            <div className="rl-card-header d-flex justify-content-between align-items-center">
              <h6>Recent requests</h6><Link to="/buyer/requests" className="small">View all</Link>
            </div>
            {data.recentRequests?.length ? (
              <div className="table-responsive">
                <table className="table rl-table table-stack">
                  <thead><tr><th>Material</th><th>Supplier</th><th>Quantity</th><th>Date</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.recentRequests.map((r) => (
                      <tr key={r.id}>
                        <td data-label="Material">{r.materialName}</td>
                        <td data-label="Supplier">{r.supplier.organizationName || r.supplier.fullName}</td>
                        <td data-label="Quantity">{qtyWithUnit(r.requestedQuantity, r.unit)}</td>
                        <td data-label="Date">{formatDate(r.createdAt)}</td>
                        <td data-label="Status"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="bi-send" title="You have not requested anything yet" text="Browse materials and send your first request." />
            )}
          </div>
        </>
      )}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">Available materials</h5>
        <Link to="/buyer/browse" className="small">See all</Link>
      </div>
      {available.loading && <Loader small />}
      {available.data && available.data.content.length === 0 && <div className="rl-card"><EmptyState icon="bi-box-seam" title="No materials available right now" /></div>}
      {available.data && (
        <div className="row g-4">
          {available.data.content.map((l) => <div className="col-sm-6 col-xl-3" key={l.id}><MaterialCard listing={l} base="/buyer/browse" /></div>)}
        </div>
      )}
    </>
  );
}
