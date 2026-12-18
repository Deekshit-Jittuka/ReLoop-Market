import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import StatCard from '../ui/StatCard.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import { formatDate, formatQty } from '../../utils/formatters.js';

// Four separate measures, four clearly different colours.
const SERIES = [
  { key: 'listed', name: 'Listed', color: '#94a3b8' },
  { key: 'requested', name: 'Requested', color: '#2563eb' },
  { key: 'exchanged', name: 'Exchanged', color: '#16a34a' },
  { key: 'verified', name: 'Verified', color: '#14532d' },
];

const toNumbers = (rows) =>
  rows.map((r) => ({ ...r, listed: Number(r.listed), requested: Number(r.requested), exchanged: Number(r.exchanged), verified: Number(r.verified) }));

export default function CircularityCharts({ report }) {
  const byCategory = toNumbers(report.byCategory || []);
  const byDate = toNumbers(report.byDate || []).map((d) => ({ ...d, label: formatDate(d.date) }));
  const empty = byCategory.length === 0 && byDate.length === 0;

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3"><StatCard icon="bi-boxes" tone="grey" label="Total quantity listed" value={formatQty(report.totalListed)} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-send" tone="blue" label="Total quantity requested" value={formatQty(report.totalRequested)} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-arrow-left-right" label="Total quantity exchanged" value={formatQty(report.totalExchanged)} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-patch-check" label="Total quantity verified" value={formatQty(report.totalVerified)} /></div>
      </div>
      <p className="small text-muted">
        Listed is the quantity suppliers published. Requested is what buyers asked for. Exchanged is the handover
        quantity both parties confirmed. Verified is the exchanged quantity a Network Verifier approved. Quantities
        are in each material's own unit and are counted from platform records only.
      </p>

      {empty ? (
        <div className="rl-card"><EmptyState icon="bi-bar-chart" title="No activity yet" text="Charts appear as soon as listings, requests and exchanges exist." /></div>
      ) : (
        <div className="row g-3 mb-4">
          <div className="col-lg-6">
            <div className="rl-card h-100">
              <div className="rl-card-header"><h6>Quantities by category</h6></div>
              <div className="rl-card-body" style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    {SERIES.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} />)}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="rl-card h-100">
              <div className="rl-card-header"><h6>Activity by date</h6></div>
              <div className="rl-card-body" style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={byDate} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    {SERIES.map((s) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} />)}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rl-card">
        <div className="rl-card-header"><h6>Status-wise summary</h6></div>
        {report.byStatus?.length ? (
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead><tr><th>Record type</th><th>Status</th><th>Count</th><th>Quantity</th></tr></thead>
              <tbody>
                {report.byStatus.map((s) => (
                  <tr key={`${s.group}-${s.status}`}>
                    <td data-label="Record type">{s.group === 'LISTING' ? 'Listings (total qty)' : s.group === 'REQUEST' ? 'Requests (requested qty)' : 'Exchanges (agreed qty)'}</td>
                    <td data-label="Status"><StatusBadge status={s.status} /></td>
                    <td data-label="Count">{s.count}</td>
                    <td data-label="Quantity">{formatQty(s.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="bi-table" title="No records yet" />
        )}
      </div>
    </>
  );
}
