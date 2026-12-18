
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { exchangeService } from '../../services/exchangeService.js';
import { errorMessage, fieldErrors } from '../../services/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import FormField from '../../components/ui/FormField.jsx';
import { defaultSchedule, formatDateTime, formatQty, qtyWithUnit } from '../../utils/formatters.js';

const CAN_CONFIRM = ['COLLECTION_SCHEDULED', 'AWAITING_CONFIRMATION'];
const CAN_REPORT = ['COLLECTION_SCHEDULED', 'AWAITING_CONFIRMATION', 'COMPLETED'];

export default function ExchangesPage({ role }) {
  const toast = useToast();
  const { user } = useAuth();
  const currentUserId = user?.id;
  const { data, loading, error, reload } = useFetch(() => exchangeService.mine(), []);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const isSupplier = (exchange) => Number(exchange?.supplier?.id) === Number(currentUserId);

  console.log('Current role:', role);

  const myConfirmed = (x) =>
    isSupplier(x) ? x.supplierConfirmedQuantity : x.buyerConfirmedQuantity;

  const otherParty = (x) =>
    isSupplier(x) ? x.buyer : x.supplier;

  const open = (type, exchange) => {
    setErrors({});
    if (type === 'schedule') {
      setForm({
        collectionLocation: exchange.collectionLocation || '',
        collectionSchedule: defaultSchedule()
      });
    } else if (type === 'confirm') {
      setForm({ actualQuantity: exchange.agreedQuantity });
    } else if (type === 'problem') {
      setForm({ reason: '' });
    }
    setModal({ type, exchange });
  };

  const close = () => setModal(null);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      close();
      reload();
    } catch (e) {
      setErrors(fieldErrors(e));
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitSchedule = () => {
    const next = {};
    if (!form.collectionLocation?.trim()) {
      next.collectionLocation = 'Collection location is required';
    }
    if (!form.collectionSchedule) {
      next.collectionSchedule = 'Collection date and time are required';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    run(
      () => exchangeService.schedule(modal.exchange.id, form),
      'Collection scheduled'
    );
  };

  const submitConfirm = () => {
    const q = Number(form.actualQuantity);

    if (!Number.isFinite(q) || q <= 0) {
      return setErrors({
        actualQuantity: 'Enter a quantity greater than zero'
      });
    }

    run(
      () => exchangeService.confirm(modal.exchange.id, q),
      'Handover confirmed'
    );
  };

  const submitProblem = () => {
    if (!form.reason?.trim()) {
      return setErrors({ reason: 'Please describe the problem' });
    }

    run(
      () => exchangeService.reportProblem(modal.exchange.id, form.reason.trim()),
      'Problem reported to the verifiers'
    );
  };

  const x = modal?.exchange;

  return (
    <>
      <PageHeader
        title="Exchanges"
        subtitle="Manage collections and confirm materials exchanged with other organizations." 
      />

      {loading && <Loader />}

      {error && <ErrorState message={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <div className="rl-card">
          <EmptyState
            icon="bi-arrow-left-right"
            title="No exchanges yet"
            text="An exchange starts when a request is accepted."
          />
        </div>
      )}

      {data && data.length > 0 && (
        <div className="rl-card">
          <div className="table-responsive">
            <table className="table rl-table table-stack">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Other Organization</th>
                  <th>Agreed quantity</th>
                  <th>Collection</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((e) => {
                  console.log('Exchange:', e.id, 'Status:', e.status, 'My confirmed:', myConfirmed(e));

                  const confirmed = myConfirmed(e) != null;
                  const canConfirm =
                    CAN_CONFIRM.includes(e.status) && !confirmed;

                  return (
                    <tr key={e.id}>
                      <td data-label="Material">
                        <div className="fw-semibold">{e.materialName}</div>
                      </td>

                      <td data-label={isSupplier(e) ? 'Buyer' : 'Supplier'}>
                        {otherParty(e).organizationName || otherParty(e).fullName}
                      </td>

                      <td data-label="Agreed quantity">
                        {qtyWithUnit(e.agreedQuantity, e.unit)}
                      </td>

                      <td data-label="Collection">
                        {e.collectionSchedule
                          ? formatDateTime(e.collectionSchedule)
                          : <span className="text-muted">Not scheduled</span>}
                      </td>

                      <td data-label="Status">
                        <StatusBadge status={e.status} />
                      </td>

                      <td data-label="Actions" className="text-end">
                        <div className="d-flex gap-1 justify-content-end flex-wrap">
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => open('view', e)}
                          >
                            View Details
                          </button>

                          {isSupplier(e) &&
                            ['AWAITING_COLLECTION', 'COLLECTION_SCHEDULED'].includes(e.status) && (
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => open('schedule', e)}
                              >
                                {e.status === 'AWAITING_COLLECTION'
                                  ? 'Schedule Collection'
                                  : 'Reschedule'}
                              </button>
                            )}

                          {canConfirm && (
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => open('confirm', e)}
                            >
                              Confirm Handover
                            </button>
                          )}

                          {CAN_REPORT.includes(e.status) && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => open('problem', e)}
                            >
                              Report a Problem
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal?.type === 'view' && (
        <Modal
          title="Exchange details"
          large
          onClose={close}
          footer={
            <button className="btn btn-outline-secondary" onClick={close}>
              Close
            </button>
          }
        >
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              <h5 className="mb-1">{x.materialName}</h5>
              <div className="text-muted small">Exchange #{x.id}</div>
            </div>
            <StatusBadge status={x.status} />
          </div>

          <dl className="row detail-list mb-0">
            <dt className="col-sm-5">Supplier</dt>
            <dd className="col-sm-7">
              {x.supplier.organizationName || x.supplier.fullName}
              {isSupplier(x) ? '' : ` (${x.supplier.email})`}
            </dd>

            <dt className="col-sm-5">Buyer</dt>
            <dd className="col-sm-7">
              {x.buyer.organizationName || x.buyer.fullName}
              {isSupplier(x) ? ` (${x.buyer.email})` : ''}
            </dd>

            <dt className="col-sm-5">Agreed quantity</dt>
            <dd className="col-sm-7">{qtyWithUnit(x.agreedQuantity, x.unit)}</dd>

            <dt className="col-sm-5">Supplier confirmed</dt>
            <dd className="col-sm-7">
              {x.supplierConfirmedQuantity != null
                ? qtyWithUnit(x.supplierConfirmedQuantity, x.unit)
                : 'Not yet'}
            </dd>

            <dt className="col-sm-5">Buyer confirmed</dt>
            <dd className="col-sm-7">
              {x.buyerConfirmedQuantity != null
                ? qtyWithUnit(x.buyerConfirmedQuantity, x.unit)
                : 'Not yet'}
            </dd>

            <dt className="col-sm-5">Final quantity</dt>
            <dd className="col-sm-7">
              {x.finalQuantity != null
                ? qtyWithUnit(x.finalQuantity, x.unit)
                : '-'}
            </dd>

            <dt className="col-sm-5">Collection location</dt>
            <dd className="col-sm-7">{x.collectionLocation || '-'}</dd>

            <dt className="col-sm-5">Collection time</dt>
            <dd className="col-sm-7">{formatDateTime(x.collectionSchedule)}</dd>

            <dt className="col-sm-5">Collection preferences</dt>
            <dd className="col-sm-7">{x.collectionPreferences || '-'}</dd>

            <dt className="col-sm-5">Completed</dt>
            <dd className="col-sm-7">{formatDateTime(x.completedAt)}</dd>

            <dt className="col-sm-5">Verified</dt>
            <dd className="col-sm-7">
              {x.verifiedAt
                ? `${formatDateTime(x.verifiedAt)} by ${x.verifiedBy}`
                : 'Not verified'}
            </dd>
          </dl>

          {CAN_CONFIRM.includes(x.status) && myConfirmed(x) == null && (
            <div className="mt-3">
              <button
                className="btn btn-primary"
                onClick={() => open('confirm', x)}
              >
                Confirm Handover
              </button>
            </div>
          )}

          {x.latestDispute && (
            <div className="alert alert-warning mt-3 mb-0">
              <div className="fw-semibold mb-1">
                Problem reported by {x.latestDispute.raisedBy}{' '}
                <StatusBadge status={x.latestDispute.status} />
              </div>
              <div>{x.latestDispute.reason}</div>
              {x.latestDispute.resolutionNotes && (
                <div className="mt-2">
                  <strong>Resolution:</strong> {x.latestDispute.resolutionNotes}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {modal?.type === 'schedule' && (
        <Modal
          title="Schedule collection"
          onClose={close}
          footer={
            <>
              <button
                className="btn btn-outline-secondary"
                onClick={close}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={submitSchedule}
                disabled={busy}
              >
                Save Schedule
              </button>
            </>
          }
        >
          <FormField
            label="Collection location"
            name="collectionLocation"
            required
            placeholder="Warehouse gate 3, Plot 14, Pune"
            value={form.collectionLocation}
            onChange={(e) =>
              setForm({ ...form, collectionLocation: e.target.value })
            }
            error={errors.collectionLocation}
          />

          <FormField
            label="Collection date and time"
            name="collectionSchedule"
            type="datetime-local"
            required
            value={form.collectionSchedule}
            onChange={(e) =>
              setForm({ ...form, collectionSchedule: e.target.value })
            }
            error={errors.collectionSchedule}
          />
        </Modal>
      )}

      {modal?.type === 'confirm' && (
        <Modal
          title="Confirm handover"
          onClose={close}
          footer={
            <>
              <button
                className="btn btn-outline-secondary"
                onClick={close}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={submitConfirm}
                disabled={busy}
              >
                Confirm Handover
              </button>
            </>
          }
        >
          <p className="text-muted">
            Enter the quantity that actually {isSupplier(x) ? 'left your premises' : 'you received'}.
            The agreed quantity was{' '}
            <strong>{qtyWithUnit(x.agreedQuantity, x.unit)}</strong>.
            If both sides enter different numbers, a verifier will review the exchange.
          </p>

          <FormField
            label={`Actual quantity (${x.unit?.toLowerCase()})`}
            name="actualQuantity"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.actualQuantity}
            onChange={(e) =>
              setForm({ ...form, actualQuantity: e.target.value })
            }
            error={errors.actualQuantity}
            hint={`Agreed: ${formatQty(x.agreedQuantity)}`}
          />
        </Modal>
      )}

      {modal?.type === 'problem' && (
        <Modal
          title="Report a problem"
          onClose={close}
          footer={
            <>
              <button
                className="btn btn-outline-secondary"
                onClick={close}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={submitProblem}
                disabled={busy}
              >
                Report Problem
              </button>
            </>
          }
        >
          <p className="text-muted">
            A Network Verifier will review the exchange and decide the final quantity.
          </p>

          <FormField
            label="What went wrong?"
            name="reason"
            as="textarea"
            rows={4}
            required
            placeholder="For example: only 30 kg was available at collection."
            value={form.reason}
            onChange={(e) =>
              setForm({ ...form, reason: e.target.value })
            }
            error={errors.reason}
          />
        </Modal>
      )}
    </>
  );
}
