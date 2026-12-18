import useFetch from '../../hooks/useFetch.js';
import { dashboardService } from '../../services/dashboardService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loader from '../../components/ui/Loader.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import CircularityCharts from '../../components/charts/CircularityCharts.jsx';

export default function ReportsPage() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.circularity(), []);
  return (
    <>
      <PageHeader title="Circularity Report" subtitle="Quantities listed, requested, exchanged and verified, counted from platform records." />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && <CircularityCharts report={data} />}
    </>
  );
}
