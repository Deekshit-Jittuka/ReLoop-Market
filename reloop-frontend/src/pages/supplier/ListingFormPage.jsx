import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { materialService } from '../../services/materialService.js';
import { errorMessage, fieldErrors } from '../../services/api.js';
import { CONDITIONS, UNITS } from '../../utils/constants.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import ImageUploader from '../../components/material/ImageUploader.jsx';

const EMPTY = {
  name: '', categoryId: '', description: '', composition: '', dimensions: '', quantity: '',
  unit: 'KG', conditionGrade: 'GOOD', location: '', pickupAvailability: '',
};

/** One form for both creating and editing a listing. */
export default function ListingFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const base = useLocation().pathname.startsWith('/organization') ? '/organization' : '/supplier';
  const toast = useToast();
  const categories = useFetch(() => materialService.categories(), []);
  const existing = useFetch(() => (editing ? materialService.managed(id) : Promise.resolve(null)), [id]);

  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [savedImages, setSavedImages] = useState([]);
  const [removeIds, setRemoveIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const l = existing.data;
    if (l) {
      setForm({
        name: l.name, categoryId: String(l.categoryId), description: l.description || '', composition: l.composition || '',
        dimensions: l.dimensions || '', quantity: String(l.totalQuantity), unit: l.unit, conditionGrade: l.conditionGrade,
        location: l.location, pickupAvailability: l.pickupAvailability || '',
      });
      setSavedImages(l.images || []);
    }
  }, [existing.data]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Material name is required';
    if (!form.categoryId) e.categoryId = 'Select a category';
    const q = Number(form.quantity);
    if (!form.quantity || !(q > 0)) e.quantity = 'Quantity must be greater than zero';
    if (!form.location.trim()) e.location = 'Location is required';
    return e;
  };

  const save = async (saveAsDraft) => {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const payload = {
      ...form, categoryId: Number(form.categoryId), quantity: Number(form.quantity), saveAsDraft, removeImageIds: removeIds,
    };
    try {
      if (editing) await materialService.update(id, payload, files);
      else await materialService.create(payload, files);
      toast.success(saveAsDraft ? 'Draft saved' : editing ? 'Listing updated' : 'Listing published');
      navigate(`${base}/listings`);
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removeSaved = (imageId) => {
    setRemoveIds([...removeIds, imageId]);
    setSavedImages(savedImages.filter((i) => i.id !== imageId));
  };

  if (editing && existing.loading) return <Loader />;
  if (editing && existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  return (
    <>
      <PageHeader title={editing ? 'Edit Listing' : 'Add Listing'} subtitle="Describe the material clearly so buyers know what they are requesting." />
      <form onSubmit={(e) => { e.preventDefault(); save(false); }} noValidate>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="rl-card rl-card-body">
              <div className="row">
                <FormField className="col-md-8" label="Material Name" name="name" required placeholder="Pine wood offcuts" value={form.name} onChange={set('name')} error={errors.name} />
                <FormField className="col-md-4" label="Category" name="categoryId" error={errors.categoryId} required>
                  <select id="categoryId" className={`form-select ${errors.categoryId ? 'is-invalid' : ''}`} value={form.categoryId} onChange={set('categoryId')}>
                    <option value="">Select category</option>
                    {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </FormField>
                <FormField className="col-12" label="Description" name="description" as="textarea" rows={4} placeholder="What is it, where did it come from, and how could it be reused?" value={form.description} onChange={set('description')} error={errors.description} />
                <FormField className="col-md-6" label="Composition" name="composition" placeholder="Solid pine, untreated" value={form.composition} onChange={set('composition')} error={errors.composition} />
                <FormField className="col-md-6" label="Dimensions" name="dimensions" placeholder="Lengths 40 to 120 cm" value={form.dimensions} onChange={set('dimensions')} error={errors.dimensions} />
                <FormField className="col-md-4" label="Quantity" name="quantity" type="number" min="0" step="0.01" required value={form.quantity} onChange={set('quantity')} error={errors.quantity}
                           hint={editing ? 'Total quantity. It cannot go below what is already reserved.' : undefined} />
                <FormField className="col-md-4" label="Unit" name="unit" error={errors.unit} required>
                  <select id="unit" className="form-select" value={form.unit} onChange={set('unit')}>
                    {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                </FormField>
                <FormField className="col-md-4" label="Condition" name="conditionGrade" error={errors.conditionGrade} required>
                  <select id="conditionGrade" className="form-select" value={form.conditionGrade} onChange={set('conditionGrade')}>
                    {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </FormField>
                <FormField className="col-md-6" label="Location" name="location" required placeholder="Pune, Maharashtra" value={form.location} onChange={set('location')} error={errors.location} />
                <FormField className="col-md-6" label="Pickup Availability" name="pickupAvailability" placeholder="Weekdays 9am to 5pm" value={form.pickupAvailability} onChange={set('pickupAvailability')} error={errors.pickupAvailability} />
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="rl-card rl-card-body">
              <h6 className="mb-3">Photographs</h6>
              <ImageUploader files={files} onChange={setFiles} existing={savedImages} onRemoveExisting={removeSaved} />
            </div>
          </div>
        </div>
        <div className="d-flex gap-2 flex-wrap mt-4">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}{editing ? 'Save and Publish' : 'Publish Listing'}
          </button>
          <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => save(true)}>Save Draft</button>
          <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => navigate(`${base}/listings`)}>Cancel</button>
        </div>
      </form>
    </>
  );
}
