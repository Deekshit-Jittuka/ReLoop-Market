import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { dashboardService } from '../../services/dashboardService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatDateTime, formatQty } from '../../utils/formatters.js';

export default function SupplierOverview() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => dashboardService.summary(), []);
  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.split(' ')[0]}`} subtitle="Supply materials to the network and purchase materials from other organizations.">
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/organization/browse" className="btn btn-outline-primary"><i className="bi bi-search me-1" />Browse Materials</Link>
          <Link to="/organization/listings/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Add Listing</Link>
        </div>
      </PageHeader>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-boxes" label="Total listings" value={data.totalListings} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-send" label="My material requests" value={data.totalRequests ?? 0} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-inbox" label="Incoming requests" value={data.incomingRequests ?? data.pendingRequests ?? 0} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-broadcast" label="Active listings" value={data.activeListings} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-hourglass-split" tone="blue" label="Pending requests" value={data.pendingRequests} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-check2-circle" tone="blue" label="Accepted requests" value={data.acceptedRequests} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-arrow-left-right" label="Completed exchanges" value={data.completedExchanges} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-bar-chart" tone="grey" label="Total quantity listed" value={formatQty(data.totalQuantityListed)} /></div>
          </div>
          <div className="rl-card">
            <div className="rl-card-header"><h6>Recent activity</h6></div>
            {data.recentActivity?.length ? (
              <ul className="list-group list-group-flush">
                {data.recentActivity.map((n) => (
                  <li className="list-group-item d-flex justify-content-between gap-3" key={n.id}>
                    <span>{n.link ? <Link to={n.link}>{n.message}</Link> : n.message}</span>
                    <span className="text-muted small text-nowrap">{formatDateTime(n.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="bi-activity" title="No activity yet" text="New requests and exchange updates will show up here." />
            )}
          </div>
        </>
      )}
    </>
  );
}
