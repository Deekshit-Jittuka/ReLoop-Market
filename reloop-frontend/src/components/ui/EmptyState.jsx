export default function EmptyState({ icon = 'bi-inbox', title, text, children }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} />
      <h6>{title}</h6>
      {text && <p className="mb-3">{text}</p>}
      {children}
    </div>
  );
}
