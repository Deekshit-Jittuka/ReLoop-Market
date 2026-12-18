import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { homePathFor, useAuth } from '../../context/AuthContext.jsx';
import { errorMessage } from '../../services/api.js';
import FormField from '../../components/ui/FormField.jsx';
import Modal from '../../components/ui/Modal.jsx';

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  if (isAuthenticated) return <Navigate to={homePathFor(user.role)} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      const from = location.state?.from;
      navigate(from && !from.startsWith('/login') ? from : homePathFor(u.role), { replace: true });
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="rl-card auth-card">
        <div className="text-center mb-4">
          <div className="rl-brand-mark mx-auto mb-3" style={{ width: 48, height: 48, fontSize: '1.4rem' }}><i className="bi bi-arrow-repeat" /></div>
          <h2 className="h4">Welcome back</h2>
          <p className="text-muted mb-0">Log in to your ReLoop Market account</p>
        </div>
        {serverError && <div className="alert alert-danger py-2" role="alert">{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <FormField label="Email" name="email" type="email" required placeholder="you@company.com" autoComplete="email"
                     value={form.email} onChange={set('email')} error={errors.email} />
          <FormField label="Password" name="password" type="password" required placeholder="Your password" autoComplete="current-password"
                     value={form.password} onChange={set('password')} error={errors.password} />
          <button className="btn btn-primary w-100" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}Login
          </button>
        </form>
        <div className="d-flex justify-content-between mt-3 small">
          <button className="btn btn-link p-0 small" type="button" onClick={() => setShowForgot(true)}>Forgot Password</button>
          <Link to="/register">Create Account</Link>
        </div>
      </div>
      {showForgot && (
        <Modal title="Forgot your password?" onClose={() => setShowForgot(false)}
               footer={<button className="btn btn-primary" onClick={() => setShowForgot(false)}>Got it</button>}>
          <p className="mb-2">Automatic password reset by email is not part of this version of ReLoop Market.</p>
          <p className="mb-0 text-muted">Please contact your platform administrator to have your password reset.</p>
        </Modal>
      )}
    </div>
  );
}
