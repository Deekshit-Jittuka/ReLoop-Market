import { Link } from 'react-router-dom';
import EmptyState from '../../components/ui/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <div className="container py-5">
      <div className="rl-card">
        <EmptyState icon="bi-compass" title="Page not found" text="The page you are looking for does not exist or has moved.">
          <Link to="/" className="btn btn-primary">Back to home</Link>
        </EmptyState>
      </div>
    </div>
  );
}
