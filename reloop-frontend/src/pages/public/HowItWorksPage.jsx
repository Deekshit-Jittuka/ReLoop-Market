import { Link } from 'react-router-dom';

const FLOWS = [
  {
    role: 'Supplier',
    icon: 'bi-box-seam',
    tone: '',
    steps: [
      ['Create a listing', 'Describe the material, upload photographs and set quantity, unit, condition and pickup details.'],
      ['Review requests', 'See who wants how much. Accept, reject, or counter-offer with a different quantity.'],
      ['Arrange collection', 'Set the collection location and time. Accepted quantity is reserved automatically.'],
      ['Confirm handover', 'Record the quantity that was actually collected. Your buyer confirms the same.'],
    ],
  },
  {
    role: 'Buyer / Reuse partner',
    icon: 'bi-search',
    tone: 'blue',
    steps: [
      ['Search materials', 'Filter by category, location, condition and quantity to find what you can reuse.'],
      ['Send a request', 'Ask for a quantity up to what is available, with an optional quote and message.'],
      ['Respond to offers', 'If the supplier proposes a different quantity, accept or decline the counter-offer.'],
      ['Collect and confirm', 'Collect the material, confirm the real quantity, or report a problem.'],
    ],
  },
  {
    role: 'Network Verifier',
    icon: 'bi-patch-check',
    tone: 'grey',
    steps: [
      ['Review flagged listings', 'Check reported or unsafe listings and approve, reject or flag them.'],
      ['Resolve disputes', 'When quantities differ or a problem is reported, decide the final handed-over quantity.'],
      ['Verify exchanges', 'Approve completed exchanges after checking the records.'],
      ['Keep an audit trail', 'Every decision is stored with who made it and when.'],
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <div className="container py-5">
      <div className="text-center mb-5">
        <span className="eyebrow">How it works</span>
        <h1 className="mt-1">One workflow for three roles</h1>
        <p className="text-muted mx-auto" style={{ maxWidth: 620 }}>
          ReLoop Market is not a shopping cart. There is no online payment: parties agree on terms and arrange the
          handover themselves, and the platform keeps quantities and confirmations trustworthy.
        </p>
      </div>
      <div className="row g-4">
        {FLOWS.map((f) => (
          <div className="col-lg-4" key={f.role}>
            <div className="rl-card h-100">
              <div className="rl-card-header">
                <div className="d-flex align-items-center gap-3">
                  <div className={`stat-icon ${f.tone}`}><i className={`bi ${f.icon}`} /></div>
                  <h5>{f.role}</h5>
                </div>
              </div>
              <div className="rl-card-body">
                {f.steps.map(([title, text], i) => (
                  <div className="d-flex gap-3 mb-3" key={title}>
                    <span className="step-number mb-0 flex-shrink-0" style={{ width: 32, height: 32, fontSize: '0.85rem' }}>{i + 1}</span>
                    <div>
                      <div className="fw-semibold">{title}</div>
                      <div className="small text-muted">{text}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rl-card rl-card-body mt-5">
        <h5>How quantities stay accurate</h5>
        <p className="text-muted mb-0">
          If a supplier lists 100 kg and accepts a 40 kg request, 40 kg is reserved immediately and 60 kg stays available
          for others. A request never completes just because it was accepted: both parties confirm the real handover
          quantity, and a verifier can check the exchange. If an accepted request is cancelled before collection, the
          reserved quantity is released.
        </p>
      </div>
      <div className="text-center mt-5">
        <Link to="/register" className="btn btn-primary btn-lg me-2">Create an account</Link>
        <Link to="/materials" className="btn btn-outline-primary btn-lg">Browse materials</Link>
      </div>
    </div>
  );
}
