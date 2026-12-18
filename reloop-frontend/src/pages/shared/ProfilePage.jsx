import { useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService } from '../../services/authService.js';
import { errorMessage, fieldErrors } from '../../services/api.js';
import { ORGANIZATION_TYPES } from '../../utils/constants.js';
import { humanize } from '../../utils/formatters.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import FormField from '../../components/ui/FormField.jsx';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => authService.getProfile(), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        fullName: data.fullName || '', phone: data.phone || '', organizationName: data.organizationName || '',
        organizationType: data.organizationType || '', address: data.address || '', city: data.city || '', about: data.about || '',
      });
    }
  }, [data]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) return setErrors({ fullName: 'Full name is required' });
    setBusy(true);
    setErrors({});
    try {
      const saved = await authService.updateProfile(form);
      const next = { ...user, fullName: saved.fullName, organizationName: saved.organizationName };
      localStorage.setItem('reloop_user', JSON.stringify(next));
      setUser(next);
      toast.success('Profile updated');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Your account and organization details." />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && form && (
        <form onSubmit={submit} noValidate>
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="rl-card rl-card-body">
                <div className="fw-semibold fs-5">{data.fullName}</div>
                <div className="text-muted">{data.email}</div>
                <span className="status-badge st-blue mt-2">{humanize(data.role)}</span>
                <p className="small text-muted mt-3 mb-0">Your email address and role cannot be changed here.</p>
              </div>
            </div>
            <div className="col-lg-8">
              <div className="rl-card rl-card-body">
                <div className="row">
                  <FormField className="col-md-6" label="Full Name" name="fullName" required value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
                  <FormField className="col-md-6" label="Phone" name="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
                  <FormField className="col-md-6" label="Organization Name" name="organizationName" value={form.organizationName} onChange={set('organizationName')} error={errors.organizationName} />
                  <FormField className="col-md-6" label="Organization Type" name="organizationType" error={errors.organizationType}>
                    <select id="organizationType" className="form-select" value={form.organizationType} onChange={set('organizationType')}>
                      <option value="">Select organization type</option>
                      {[...new Set([...(form.organizationType ? [form.organizationType] : []), ...ORGANIZATION_TYPES])].map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </FormField>
                  <FormField className="col-md-8" label="Address" name="address" value={form.address} onChange={set('address')} error={errors.address} />
                  <FormField className="col-md-4" label="City" name="city" value={form.city} onChange={set('city')} error={errors.city} />
                  <FormField className="col-12" label="About" name="about" as="textarea" rows={4} placeholder="Tell others what your organization does." value={form.about} onChange={set('about')} error={errors.about} />
                </div>
                <button className="btn btn-primary" disabled={busy}>
                  {busy && <span className="spinner-border spinner-border-sm me-2" />}Save Changes
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
