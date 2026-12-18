import { CONDITIONS } from '../../utils/constants.js';

/** Search bar and filters for Browse Materials. `filters` is controlled by the parent page. */
export default function MaterialFilters({ filters, onChange, categories, onReset }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="rl-card rl-card-body mb-4">
      <div className="row g-3 align-items-end">
        <div className="col-12 col-lg-4">
          <label className="form-label" htmlFor="f-q">Search</label>
          <div className="input-group">
            <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
            <input id="f-q" className="form-control" placeholder="Search by material name" value={filters.q} onChange={set('q')} />
          </div>
        </div>
        <div className="col-6 col-lg-2">
          <label className="form-label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className="form-select" value={filters.categoryId} onChange={set('categoryId')}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-6 col-lg-2">
          <label className="form-label" htmlFor="f-cond">Condition</label>
          <select id="f-cond" className="form-select" value={filters.condition} onChange={set('condition')}>
            <option value="">Any condition</option>
            {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div className="col-6 col-lg-2">
          <label className="form-label" htmlFor="f-loc">Location</label>
          <input id="f-loc" className="form-control" placeholder="City or state" value={filters.location} onChange={set('location')} />
        </div>
        <div className="col-6 col-lg-2">
          <label className="form-label" htmlFor="f-qty">Minimum quantity</label>
          <input id="f-qty" type="number" min="0" className="form-control" placeholder="e.g. 50" value={filters.minQuantity} onChange={set('minQuantity')} />
        </div>
        <div className="col-6 col-lg-3">
          <label className="form-label" htmlFor="f-sort">Sort by</label>
          <select id="f-sort" className="form-select" value={filters.sort} onChange={set('sort')}>
            <option value="newest">Newest first</option>
            <option value="relevance">Relevance to search</option>
          </select>
        </div>
        <div className="col-6 col-lg-5">
          <div className="form-check form-switch mb-2">
            <input id="f-avail" className="form-check-input" type="checkbox" checked={filters.availableOnly} onChange={set('availableOnly')} />
            <label className="form-check-label" htmlFor="f-avail">Only show materials with quantity available</label>
          </div>
        </div>
        <div className="col-12 col-lg-4 text-lg-end">
          <button className="btn btn-outline-secondary" onClick={onReset}><i className="bi bi-x-circle me-1" /> Clear filters</button>
        </div>
      </div>
    </div>
  );
}
