import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="container py-5" style={{ maxWidth: 960 }}>
      <span className="eyebrow">About us</span>
      <h1 className="mt-1 mb-4">Making reusable materials easier to find and exchange</h1>

      <div className="rl-card rl-card-body mb-4">
        <h5>The problem</h5>
        <p className="mb-0 text-muted">
          Factories, builders and logistics companies often have useful surplus: wood offcuts, packaging, metal stock,
          furniture and equipment. Reuse partners need exactly these materials, but there is no reliable place where
          they can find each other, agree on quantities and prove that an exchange really happened. Good material
          ends up as waste.
        </p>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="rl-card rl-card-body h-100">
            <h5>Our purpose</h5>
            <p className="text-muted mb-0">
              ReLoop Market connects suppliers who have reusable surplus with buyers and reuse partners who need it. It
              helps them discover resources, request quantities, negotiate terms and coordinate verified exchanges.
              It is not a payment gateway, a shopping cart or a waste-disposal service.
            </p>
          </div>
        </div>
        <div className="col-md-6">
          <div className="rl-card rl-card-body h-100">
            <h5>How the platform works</h5>
            <p className="text-muted mb-0">
              Suppliers list materials. Buyers request a quantity. Suppliers accept, reject or counter-offer, and accepted
              quantities are reserved. Both parties confirm the handover, and independent Network Verifiers resolve
              disputes and verify exchanges.
            </p>
          </div>
        </div>
      </div>

      <div className="rl-card rl-card-body mb-4">
        <h5>Sustainability goals</h5>
        <p className="text-muted">
          We want more materials to stay in use for longer. To keep that claim honest, ReLoop Market reports four
          separate quantities: listed, requested, exchanged and verified. We do not estimate carbon savings or other
          lifecycle benefits, because those need validated evidence.
        </p>
        <div className="row g-3">
          <div className="col-md-6">
            <div className="sdg-badge w-100"><i className="bi bi-recycle fs-4" />
              <span>SDG 12: Responsible Consumption and Production</span></div>
            <p className="small text-muted mt-2 mb-0">Supports reuse and reduces avoidable waste by matching surplus with demand.</p>
          </div>
          <div className="col-md-6">
            <div className="sdg-badge w-100"><i className="bi bi-lightbulb fs-4" />
              <span>SDG 9: Industry, Innovation and Infrastructure</span></div>
            <p className="small text-muted mt-2 mb-0">Gives industry a digital tool for resource-efficient, transparent material exchange.</p>
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link to="/register" className="btn btn-primary btn-lg">Join ReLoop Market</Link>
      </div>
    </div>
  );
}
