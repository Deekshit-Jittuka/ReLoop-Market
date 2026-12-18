import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { dashboardService } from '../../services/dashboardService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';

export default function VerifierOverview() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.summary(), []);
  return (
    <>
      <PageHeader title="Verifier Overview" subtitle="Keep the network trustworthy: review listings, resolve disputes and verify exchanges." />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-flag" tone="grey" label="Total flagged listings (all time)" value={data.totalFlaggedListings} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-search" tone="blue" label="Listings awaiting review" value={data.pendingReviews} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-exclamation-octagon" label="Open disputes" value={data.openDisputes} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-hourglass-split" tone="blue" label="Exchanges awaiting verification" value={data.awaitingVerification} /></div>
            <div className="col-sm-6 col-xl-4"><StatCard icon="bi-patch-check" label="Verified exchanges" value={data.verifiedExchanges} /></div>
          </div>
          <div className="row g-3">
            {[['/verifier/flagged', 'Review flagged listings', 'bi-flag'], ['/verifier/disputes', 'Resolve disputes', 'bi-exclamation-octagon'], ['/verifier/verification', 'Verify exchanges', 'bi-patch-check']].map(([to, label, icon]) => (
              <div className="col-md-4" key={to}>
                <Link to={to} className="rl-card category-tile"><div className="stat-icon"><i className={`bi ${icon}`} /></div><div className="fw-semibold">{label}</div></Link>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
