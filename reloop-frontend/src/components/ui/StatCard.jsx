export default function StatCard({ icon, label, value, tone = 'green' }) {
  const toneClass = tone === 'blue' ? 'blue' : tone === 'grey' ? 'grey' : '';
  return (
    <div className="rl-card stat-card">
      <div className={`stat-icon ${toneClass}`}>
        <i className={`bi ${icon}`} />
      </div>
      <div>
        <div className="stat-value">{value ?? '-'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
