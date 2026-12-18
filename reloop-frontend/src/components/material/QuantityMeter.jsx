import { formatQty, unitShort } from '../../utils/formatters.js';

/** Shows how much of a listing is still available versus reserved for accepted requests. */
export default function QuantityMeter({ total, available, unit }) {
  const t = Number(total) || 0;
  const a = Number(available) || 0;
  const reservedPct = t > 0 ? Math.round(((t - a) / t) * 100) : 0;
  return (
    <div>
      <div className="d-flex justify-content-between small mb-1">
        <span><strong>{formatQty(a)}</strong> {unitShort(unit)} available</span>
        <span className="text-muted">of {formatQty(t)} {unitShort(unit)}</span>
      </div>
      <div className="qty-meter" role="img" aria-label={`${reservedPct}% reserved`}>
        <div className="available" style={{ width: `${100 - reservedPct}%` }} />
        <div className="reserved" style={{ width: `${reservedPct}%` }} />
      </div>
      <div className="small text-muted mt-1">{reservedPct}% reserved for accepted requests</div>
    </div>
  );
}
