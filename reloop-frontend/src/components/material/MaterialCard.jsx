import { Link } from 'react-router-dom';
import { humanize, imageUrl, qtyWithUnit } from '../../utils/formatters.js';

export default function MaterialCard({ listing, base = '/materials' }) {
  const img = listing.images?.[0]?.url;
  return (
    <article className="rl-card material-card">
      {img ? (
        <img src={imageUrl(img)} alt={listing.name} loading="lazy" />
      ) : (
        <div className="img-fallback"><i className="bi bi-box-seam" /></div>
      )}
      <div className="rl-card-body d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-start gap-2">
          <span className="status-badge st-blue">{listing.categoryName}</span>
          <span className="status-badge st-grey">{humanize(listing.conditionGrade)}</span>
        </div>
        <h6 className="mt-3 mb-1">{listing.name}</h6>
        <div className="small text-muted mb-2"><i className="bi bi-geo-alt me-1" />{listing.location}</div>
        <div className="fw-semibold">
          {qtyWithUnit(listing.availableQuantity, listing.unit)} <span className="text-muted fw-normal small">available</span>
        </div>
        <div className="small text-muted mb-3"><i className="bi bi-building me-1" />{listing.supplier?.organizationName || listing.supplier?.fullName}</div>
        <Link className="btn btn-outline-primary mt-auto" to={`${base}/${listing.id}`}>View Details</Link>
      </div>
    </article>
  );
}
