import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch.js';
import useDebounce from '../../hooks/useDebounce.js';
import { materialService } from '../../services/materialService.js';
import MaterialFilters from '../../components/material/MaterialFilters.jsx';
import MaterialCard from '../../components/material/MaterialCard.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Loader from '../../components/ui/Loader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';

const EMPTY = { q: '', categoryId: '', condition: '', location: '', minQuantity: '', availableOnly: true, sort: 'newest' };

/** Browse Materials. Used in the public site and inside the buyer dashboard (embedded). */
export default function BrowsePage({ base = '/materials', embedded = false }) {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({ ...EMPTY, categoryId: searchParams.get('categoryId') || '' });
  const [page, setPage] = useState(0);
  const categories = useFetch(() => materialService.categories(), []);

  const q = useDebounce(filters.q);
  const location = useDebounce(filters.location);
  const minQuantity = useDebounce(filters.minQuantity);

  useEffect(() => setPage(0), [q, location, minQuantity, filters.categoryId, filters.condition, filters.availableOnly, filters.sort]);

  const result = useFetch(
    () => materialService.browse({
      q: q || undefined,
      categoryId: filters.categoryId || undefined,
      condition: filters.condition || undefined,
      location: location || undefined,
      minQuantity: minQuantity || undefined,
      availableOnly: filters.availableOnly,
      sort: filters.sort,
      page,
      size: 12,
    }),
    [q, location, minQuantity, filters.categoryId, filters.condition, filters.availableOnly, filters.sort, page]
  );

  const content = (
    <>
      <MaterialFilters filters={filters} onChange={setFilters} categories={categories.data || []} onReset={() => setFilters(EMPTY)} />
      {result.loading && !result.data && <Loader label="Finding materials..." />}
      {result.error && <ErrorState message={result.error} onRetry={result.reload} />}
      {result.data && (
        <>
          <div className="text-muted small mb-3">{result.data.totalElements} material{result.data.totalElements === 1 ? '' : 's'} found</div>
          {result.data.content.length === 0 ? (
            <div className="rl-card">
              <EmptyState icon="bi-search" title="No materials match your search" text="Try removing a filter or searching with different words." />
            </div>
          ) : (
            <div className="row g-4" style={{ opacity: result.loading ? 0.6 : 1 }}>
              {result.data.content.map((l) => (
                <div className="col-sm-6 col-lg-4 col-xl-3" key={l.id}><MaterialCard listing={l} base={base} /></div>
              ))}
            </div>
          )}
          <Pagination page={result.data.page} totalPages={result.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );

  if (embedded) {
    return (
      <>
        <PageHeader title="Browse Materials" subtitle="Find reusable materials and send a request to the supplier." />
        {content}
      </>
    );
  }
  return (
    <div className="container py-5">
      <div className="mb-4">
        <span className="eyebrow">Marketplace</span>
        <h1 className="mt-1">Browse Materials</h1>
        <p className="text-muted mb-0">Reusable materials from suppliers across the network.</p>
      </div>
      {content}
    </div>
  );
}
