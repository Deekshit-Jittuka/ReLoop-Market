/**
 * Label + control + validation message.
 * Pass the control as children, or use `as` ('input' | 'select' | 'textarea') with the props below.
 */
export default function FormField({ label, name, error, required, hint, as = 'input', children, className = '', ...props }) {
  const invalid = error ? 'is-invalid' : '';
  let control = children;
  if (!children) {
    if (as === 'select') control = <select id={name} name={name} className={`form-select ${invalid}`} {...props} />;
    else if (as === 'textarea') control = <textarea id={name} name={name} rows={3} className={`form-control ${invalid}`} {...props} />;
    else control = <input id={name} name={name} className={`form-control ${invalid}`} {...props} />;
  }
  return (
    <div className={`mb-3 ${className}`}>
      {label && (
        <label htmlFor={name} className="form-label">
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      {control}
      {hint && !error && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
