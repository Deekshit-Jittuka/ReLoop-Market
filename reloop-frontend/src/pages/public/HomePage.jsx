import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import { materialService } from '../../services/materialService.js';
import MaterialCard from '../../components/material/MaterialCard.jsx';
import Loader from '../../components/ui/Loader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import { CATEGORY_ICONS } from '../../utils/constants.js';
import { formatQty } from '../../utils/formatters.js';

const STEPS = [
  { icon: 'bi-box-seam', title: 'Suppliers list reusable materials', text: 'Publish surplus materials with photographs, quantity, condition and pickup details.' },
  { icon: 'bi-search', title: 'Buyers discover and request', text: 'Search by category, location and condition, then request the exact quantity you need.' },
  { icon: 'bi-chat-left-text', title: 'Suppliers accept or negotiate', text: 'Accept a request, reject it, or propose a different quantity with a counter-offer.' },
  { icon: 'bi-patch-check', title: 'Both parties confirm handover', text: 'Arrange collection, confirm the quantity that changed hands, and let a verifier check the exchange.' },
];

const WHY = [
  { icon: 'bi-shield-check', title: 'Verified exchanges', text: 'Handovers need confirmation from both sides, and independent verifiers can review any exchange.' },
  { icon: 'bi-lock', title: 'Safe quantity tracking', text: 'Accepted quantities are reserved immediately, so a listing can never be over-promised.' },
  { icon: 'bi-bar-chart-line', title: 'Honest reporting', text: 'See listed, requested, exchanged and verified quantities, counted from real records only.' },
  { icon: 'bi-people', title: 'Built for organizations', text: 'Designed for manufacturers, builders, studios and non-profits that need reliable reuse partners.' },
];

export default function HomePage() {
  const featured = useFetch(() => materialService.featured(), []);
  const categories = useFetch(() => materialService.categories(), []);
  const stats = useFetch(() => materialService.stats(), []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <span className="eyebrow">Reusable materials marketplace</span>
              <h1 className="mt-2 mb-3">Give Reusable Materials a Second Life.</h1>
              <p className="lead mb-4">
                Discover reusable resources, connect with suppliers and build a more circular future through smarter material exchanges.
              </p>
              <div className="d-flex gap-3 flex-wrap">
                <Link to="/materials" className="btn btn-primary btn-lg">Explore Materials</Link>
                <Link to="/register" className="btn btn-outline-primary btn-lg">Join ReLoop Market</Link>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="hero-panel">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="stat-icon"><i className="bi bi-recycle" /></div>
                  <div>
                    <div className="fw-bold">From surplus to resource</div>
                    <div className="small text-muted">One workflow, four steps</div>
                  </div>
                </div>
                {['List', 'Request', 'Reserve', 'Hand over and verify'].map((s, i) => (
                  <div key={s} className="d-flex align-items-center gap-3 py-2 border-top">
                    <span className="step-number mb-0" style={{ width: 32, height: 32, fontSize: '0.85rem' }}>{i + 1}</span>
                    <span className="fw-semibold">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="text-center mb-5">
            <span className="eyebrow">How it works</span>
            <h2 className="section-title mt-1">From surplus to second life in four steps</h2>
          </div>
          <div className="row g-4">
            {STEPS.map((s, i) => (
              <div className="col-md-6 col-lg-3" key={s.title}>
                <div className="rl-card step-card">
                  <div className="step-number">{i + 1}</div>
                  <h6><i className={`bi ${s.icon} me-2 text-success`} />{s.title}</h6>
                  <p className="text-muted mb-0 small">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-4">
            <div>
              <span className="eyebrow">Featured materials</span>
              <h2 className="section-title mt-1 mb-0">Recently listed</h2>
            </div>
            <Link to="/materials" className="btn btn-outline-primary">View all materials</Link>
          </div>
          {featured.loading && <Loader />}
          {featured.error && <ErrorState message={featured.error} onRetry={featured.reload} />}
          {featured.data && featured.data.length === 0 && (
            <div className="rl-card">
              <EmptyState icon="bi-box-seam" title="No materials listed yet" text="Be the first supplier to list reusable materials on ReLoop Market.">
                <Link to="/register" className="btn btn-primary">Register as a supplier</Link>
              </EmptyState>
            </div>
          )}
          {featured.data && featured.data.length > 0 && (
            <div className="row g-4">
              {featured.data.slice(0, 4).map((l) => (
                <div className="col-sm-6 col-lg-3" key={l.id}><MaterialCard listing={l} /></div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">Browse categories</span>
            <h2 className="section-title mt-1">Find the material you need</h2>
          </div>
          {categories.loading && <Loader small />}
          {categories.data && (
            <div className="row g-3">
              {categories.data.map((c) => (
                <div className="col-sm-6 col-lg-4" key={c.id}>
                  <Link to={`/materials?categoryId=${c.id}`} className="rl-card category-tile">
                    <div className="stat-icon"><i className={`bi ${CATEGORY_ICONS[c.name] || 'bi-boxes'}`} /></div>
                    <div>
                      <div className="fw-semibold">{c.name}</div>
                      <div className="small text-muted">{c.description}</div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="text-center mb-5">
            <span className="eyebrow">Why ReLoop Market</span>
            <h2 className="section-title mt-1">A marketplace built on trust</h2>
          </div>
          <div className="row g-4">
            {WHY.map((w) => (
              <div className="col-md-6 col-lg-3" key={w.title}>
                <div className="rl-card step-card">
                  <div className="stat-icon blue mb-3"><i className={`bi ${w.icon}`} /></div>
                  <h6>{w.title}</h6>
                  <p className="text-muted small mb-0">{w.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="impact-strip">
            <div className="text-center mb-4">
              <h2 className="text-white mb-1">Platform impact</h2>
              <div className="lbl">Live figures from the ReLoop Market database</div>
            </div>
            {stats.loading && <Loader small />}
            {stats.error && <div className="text-center">Statistics are unavailable right now.</div>}
            {stats.data && (
              <div className="row g-4 text-center">
                <div className="col-6 col-lg-3"><div className="num">{stats.data.activeListings}</div><div className="lbl">Active listings</div></div>
                <div className="col-6 col-lg-3"><div className="num">{formatQty(stats.data.totalQuantityListed)}</div><div className="lbl">Total quantity listed</div></div>
                <div className="col-6 col-lg-3"><div className="num">{stats.data.completedExchanges}</div><div className="lbl">Completed exchanges</div></div>
                <div className="col-6 col-lg-3"><div className="num">{stats.data.verifiedExchanges}</div><div className="lbl">Verified exchanges</div></div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <div className="rl-card rl-card-body p-4 p-lg-5">
            <div className="row align-items-center g-4">
              <div className="col-lg-7">
                <span className="eyebrow">SDG contribution</span>
                <h2 className="section-title mt-1">Supporting the Sustainable Development Goals</h2>
                <p className="text-muted mb-0">
                  ReLoop Market keeps useful materials in circulation and makes reuse practical for industry. We report only
                  what we can count: quantities listed, requested, exchanged and verified. We do not claim carbon savings.
                </p>
              </div>
              <div className="col-lg-5 d-grid gap-3">
                <div className="sdg-badge"><i className="bi bi-recycle fs-4" /> SDG 12: Responsible Consumption and Production</div>
                <div className="sdg-badge"><i className="bi bi-lightbulb fs-4" /> SDG 9: Industry, Innovation and Infrastructure</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
