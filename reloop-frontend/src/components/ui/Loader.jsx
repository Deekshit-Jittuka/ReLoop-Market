export default function Loader({ label = 'Loading...', small = false }) {
  return (
    <div className={`text-center text-muted ${small ? 'py-3' : 'py-5'}`} role="status">
      <div className={`spinner-border ${small ? 'spinner-border-sm' : ''}`} style={{ color: 'var(--rl-green)' }} />
      {!small && <div className="mt-2">{label}</div>}
    </div>
  );
}
