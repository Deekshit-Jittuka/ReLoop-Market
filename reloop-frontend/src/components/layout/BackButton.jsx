import { useLocation, useNavigate } from 'react-router-dom';

/** Consistent in-app back navigation with a safe destination for direct page visits. */
export default function BackButton({ fallback = '/' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(fallback, { replace: true });
  };

  if (location.pathname.replace(/\/$/, '') === fallback.replace(/\/$/, '')) return null;

  return (
    <div className="container rl-back-wrap">
      <button type="button" className="btn btn-sm btn-outline-secondary rl-back-button" onClick={goBack}>
        <i className="bi bi-arrow-left me-2" aria-hidden="true" />Back
      </button>
    </div>
  );
}
