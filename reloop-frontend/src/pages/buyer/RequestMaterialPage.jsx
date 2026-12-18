import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { materialService } from '../../services/materialService.js';
import { requestService } from '../../services/requestService.js';
import { errorMessage, fieldErrors } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import QuantityMeter from '../../components/material/QuantityMeter.jsx';
import { humanize, imageUrl, qtyWithUnit, unitShort } from '../../utils/formatters.js';

export default function RequestMaterialPage() {
  const { materialId } = useParams();
  const navigate = useNavigate();
  const base = useLocation().pathname.startsWith('/organization') ? '/organization' : '/buyer';
  const toast = useToast();
  const { data: l, loading, error, reload } = useFetch(() => materialService.details(materialId), [materialId]);
  const [form, setForm] = useState({ requestedQuantity: '', offeredQuote: '', message: '', collectionPreferences: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const q = Number(form.requestedQuantity);
    const next = {};
    if (!(q > 0)) next.requestedQuantity = 'Requested quantity must be greater than zero';
    else if (q > Number(l.availableQuantity)) next.requestedQuantity = `Only ${qtyWithUnit(l.availableQuantity, l.unit)} is available`;
    if (form.offeredQuote !== '' && Number(form.offeredQuote) < 0) next.offeredQuote = 'Quote cannot be negative';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await requestService.create({
        materialId: l.id,
        requestedQuantity: q,
        offeredQuote: form.offeredQuote === '' ? null : Number(form.offeredQuote),
        message: form.message,
        collectionPreferences: form.collectionPreferences,
      });
      toast.success('Request sent to the supplier');
      navigate(`${base}/requests`);
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Request Material" subtitle="Tell the supplier how much you need." />
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="rl-card rl-card-body">
            {l.images?.[0] && <img src={imageUrl(l.images[0].url)} alt={l.name} className="gallery-main mb-3" />}
            <h5>{l.name}</h5>
            <div className="text-muted small mb-3"><i className="bi bi-geo-alt me-1" />{l.location} · Condition: {humanize(l.conditionGrade)}</div>
            <QuantityMeter total={l.totalQuantity} available={l.availableQuantity} unit={l.unit} />
            <hr />
            <div className="small text-muted">Supplier</div>
            <div className="fw-semibold">{l.supplier.organizationName || l.supplier.fullName}</div>
            <Link to={`${base}/browse/${l.id}`} className="small">View full listing</Link>
          </div>
        </div>
        <div className="col-lg-7">
          <form className="rl-card rl-card-body" onSubmit={submit} noValidate>
            <FormField label={`Requested quantity (${unitShort(l.unit)})`} name="requestedQuantity" type="number" min="0" step="0.01" required
                       value={form.requestedQuantity} onChange={set('requestedQuantity')} error={errors.requestedQuantity}
                       hint={`Up to ${qtyWithUnit(l.availableQuantity, l.unit)}`} />
            <FormField label="Offered quote (optional)" name="offeredQuote" type="number" min="0" step="0.01" value={form.offeredQuote}
                       onChange={set('offeredQuote')} error={errors.offeredQuote} hint="Your proposed price in INR. Payment is arranged directly with the supplier." />
            <FormField label="Message to supplier" name="message" as="textarea" rows={3} placeholder="Tell the supplier what you will use the material for." value={form.message} onChange={set('message')} error={errors.message} />
            <FormField label="Collection preferences" name="collectionPreferences" as="textarea" rows={2} placeholder="Preferred days and times, vehicle type, and so on." value={form.collectionPreferences} onChange={set('collectionPreferences')} error={errors.collectionPreferences} />
            <div className="d-flex gap-2">
              <button className="btn btn-primary" disabled={busy || l.availableQuantity <= 0}>
                {busy && <span className="spinner-border spinner-border-sm me-2" />}Send Request
              </button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)} disabled={busy}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
