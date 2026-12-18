export default function ErrorState({ message, onRetry }) {
  return (
    <div className="empty-state">
      <i className="bi bi-exclamation-triangle text-danger" />
      <h6>Something went wrong</h6>
      <p className="mb-3">{message}</p>
      {onRetry && (
        <button className="btn btn-outline-primary btn-sm" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise me-1" /> Try again
        </button>
      )}
    </div>
  );
}
