import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { materialService } from '../../services/materialService.js';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import QuantityMeter from '../../components/material/QuantityMeter.jsx';
import { formatDate, humanize, imageUrl, qtyWithUnit } from '../../utils/formatters.js';

export default function MaterialDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data: l, loading, error, reload } = useFetch(() => materialService.details(id), [id]);
  const [active, setActive] = useState(0);

  const inDashboard = location.pathname.startsWith('/buyer') || location.pathname.startsWith('/organization');
  const dashboardBase = user && user.role !== 'VERIFIER' ? '/organization' : '/buyer';
  const backPath = inDashboard ? `${dashboardBase}/browse` : '/materials';

  const body = (() => {
    if (loading) return <Loader />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    const images = l.images || [];
    const canRequest = l.availableQuantity > 0;

    let action;
    if (!isAuthenticated) {
      action = (
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary btn-lg w-100">
          <i className="bi bi-box-arrow-in-right me-2" />Login to request this material
        </Link>
      );
    } else if (['BUYER', 'SUPPLIER', 'ORGANIZATION'].includes(user.role) && Number(user.id) !== Number(l.supplier?.id)) {
      action = canRequest ? (
        <Link to={`${dashboardBase}/request/${l.id}`} className="btn btn-primary btn-lg w-100">Request Material</Link>
      ) : (
        <button className="btn btn-primary btn-lg w-100" disabled>No quantity available</button>
      );
    } else {
      action = <div className="alert alert-light border mb-0 small">You cannot request your own listing. Another organization account is required.</div>;
    }

    return (
      <div className="row g-4">
        <div className="col-lg-7">
          {images.length > 0 ? (
            <>
              <img className="gallery-main" src={imageUrl(images[active]?.url)} alt={l.name} />
              {images.length > 1 && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {images.map((img, i) => (
                    <img key={img.id} src={imageUrl(img.url)} alt={`${l.name} photo ${i + 1}`}
                         className={`gallery-thumb ${i === active ? 'active' : ''}`} onClick={() => setActive(i)} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="gallery-main d-grid" style={{ placeItems: 'center' }}><i className="bi bi-box-seam fs-1 text-success" /></div>
          )}

          <div className="rl-card rl-card-body mt-4">
            <h5>Description</h5>
            <p style={{ whiteSpace: 'pre-line' }}>{l.description || 'No description provided.'}</p>
            <dl className="row detail-list mb-0">
              <dt className="col-sm-4">Composition</dt><dd className="col-sm-8">{l.composition || '-'}</dd>
              <dt className="col-sm-4">Dimensions</dt><dd className="col-sm-8">{l.dimensions || '-'}</dd>
              <dt className="col-sm-4">Pickup availability</dt><dd className="col-sm-8">{l.pickupAvailability || '-'}</dd>
              <dt className="col-sm-4">Listed on</dt><dd className="col-sm-8">{formatDate(l.createdAt)}</dd>
            </dl>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="rl-card rl-card-body">
            <div className="d-flex gap-2 flex-wrap mb-2">
              <span className="status-badge st-blue">{l.categoryName}</span>
              <span className="status-badge st-grey">Condition: {humanize(l.conditionGrade)}</span>
            </div>
            <h2 className="h3">{l.name}</h2>
            <div className="text-muted mb-3"><i className="bi bi-geo-alt me-1" />{l.location}</div>
            <div className="fs-4 fw-bold mb-3">{qtyWithUnit(l.availableQuantity, l.unit)} <span className="fs-6 fw-normal text-muted">available</span></div>
            <QuantityMeter total={l.totalQuantity} available={l.availableQuantity} unit={l.unit} />
            <div className="mt-4 d-grid gap-2">
              {action}
              <Link to={backPath} className="btn btn-outline-secondary">Back to Materials</Link>
            </div>
          </div>

          <div className="rl-card rl-card-body mt-4">
            <h6 className="mb-3">Supplier</h6>
            <div className="fw-semibold">{l.supplier.organizationName || l.supplier.fullName}</div>
            <div className="small text-muted">{l.supplier.organizationType}{l.supplier.city ? ` · ${l.supplier.city}` : ''}</div>
            <div className="small text-muted mt-2">Listed by {l.supplier.fullName}. Coordinate through the platform workflow; personal mobile numbers remain private.</div>
          </div>
        </div>
      </div>
    );
  })();

  return (
    <div className={inDashboard ? '' : 'container py-5'}>
      <nav className="small mb-3 text-muted">
        <Link to={backPath}>Materials</Link> / <span>{l ? l.name : 'Details'}</span>
      </nav>
      {body}
    </div>
  );
}
