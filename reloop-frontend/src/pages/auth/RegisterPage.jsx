import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { homePathFor, useAuth } from '../../context/AuthContext.jsx';
import { errorMessage, fieldErrors } from '../../services/api.js';
import { ORGANIZATION_TYPES } from '../../utils/constants.js';
import FormField from '../../components/ui/FormField.jsx';

const INITIAL = {
  fullName: '', email: '', password: '', confirmPassword: '', phone: '',
  organizationName: '', organizationType: '', role: 'ORGANIZATION',
};

function validate(f) {
  const e = {};
  if (!f.fullName.trim()) e.fullName = 'Full name is required';
  if (!f.email.trim()) e.email = 'Email is required';
  else if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
  if (!f.password) e.password = 'Password is required';
  else if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  if (!f.phone.trim()) e.phone = 'Phone number is required';
  else if (!/^[0-9+()\-\s]{7,20}$/.test(f.phone)) e.phone = 'Enter a valid phone number';
  if (!f.organizationName.trim()) e.organizationName = 'Organization name is required';
  if (!f.organizationType) e.organizationType = 'Select an organization type';
  return e;
}

export default function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate to={homePathFor(user.role)} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const u = await register({ ...form, email: form.email.trim() });
      navigate(homePathFor(u.role), { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="rl-card auth-card wide">
        <div className="text-center mb-4">
          <h2 className="h4">Create your account</h2>
          <p className="text-muted mb-0">Join the ReLoop Market organization network</p>
        </div>
        {serverError && <div className="alert alert-danger py-2" role="alert">{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <div className="alert alert-success py-2 small mb-3">Every organization can list its surplus materials and request materials from other organizations. Purchasing your own listings is not allowed.</div>
          <div className="row">
            <FormField className="col-md-6" label="Full Name" name="fullName" required placeholder="Anita Rao" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
            <FormField className="col-md-6" label="Email" name="email" type="email" required placeholder="you@company.com" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
            <FormField className="col-md-6" label="Password" name="password" type="password" required placeholder="At least 8 characters" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
            <FormField className="col-md-6" label="Confirm Password" name="confirmPassword" type="password" required placeholder="Repeat your password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
            <FormField className="col-md-6" label="Phone Number" name="phone" type="tel" required placeholder="+91 98765 43210" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
            <FormField className="col-md-6" label="Organization Name" name="organizationName" required placeholder="Your company or group" autoComplete="organization" value={form.organizationName} onChange={set('organizationName')} error={errors.organizationName} />
            <FormField className="col-12" label="Organization Type" name="organizationType" as="select" required value={form.organizationType} onChange={set('organizationType')} error={errors.organizationType}>
              <select id="organizationType" name="organizationType" className={`form-select ${errors.organizationType ? 'is-invalid' : ''}`} value={form.organizationType} onChange={set('organizationType')}>
                <option value="">Select organization type</option>
                {ORGANIZATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}Create Account
          </button>
        </form>
        <p className="text-center small mt-3 mb-0">Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </div>
  );
}
