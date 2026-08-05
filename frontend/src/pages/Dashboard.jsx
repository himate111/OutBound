import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  Clock3,
  Percent,
  PhoneCall,
  PhoneForwarded,
  PhoneOff,
  Timer
} from 'lucide-react';

import ChartCard from '../components/ChartCard';
import ErrorState from '../components/ErrorState';
import FilterBar from '../components/FilterBar';
import Header from '../components/Header';
import KpiCard from '../components/KpiCard';
import DataInsights from '../components/DataInsights';

import { dashboardApi } from '../services/api';
import { formatNumber, formatPercent } from '../services/formatters';

const HorizontalBarChart = lazy(() => import('../charts/HorizontalBarChart'));
const HourlyLineChart = lazy(() => import('../charts/HourlyLineChart'));
const OutcomeDonut = lazy(() => import('../charts/OutcomeDonut'));
const ShiftBarChart = lazy(() => import('../charts/ShiftBarChart'));
const GroupDistributionChart = lazy(() => import('../charts/GroupDistributionChart'));
const TopAgentsChart = lazy(() => import('../charts/TopAgentsChart'));
import TimeBarChart from '../charts/TimeBarChart';

const defaultFilters = {
  year: [],
  month: [],
  groupName: [],
  disposition: [],
  subDisposition: []
};

const defaultOptions = {
  years: [
    '2024',
    '2025',
    '2026',
    '2027'
  ],

  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ],
  groupNames: [],
  dispositions: [],
  subDispositions: []
};

const emptyDashboard = {
  kpis: null,
  outcomeMix: [],
  callsByHour: [],
  connectedByHour: [],
  callsByShift: [],
  topAgents: [],
  topSubDispositions: [],
  bottomSubDispositions: [],
  wastedAttempts: [],
  groupDistribution: []
};

function ChartFallback() {
  return (
    <div className="h-[300px] animate-pulse rounded-md bg-slate-100" />
  );
}

function Dashboard() {
  const [filters, setFilters] = useState(defaultFilters);
  const [filterOptions, setFilterOptions] = useState(defaultOptions);
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importMessage, setImportMessage] = useState(null);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

const loadFilterOptions =
  useCallback(async (activeFilters) => {
    try {
      
      const options =
  await dashboardApi.getFilterOptions(
    activeFilters
  );

     setFilterOptions({
  years: options.years?.length
    ? options.years
    : defaultOptions.years,

months: defaultOptions.months,

  groupNames: options.groupNames || [],

  dispositions: options.dispositions || [],

  subDispositions:
    options.subDispositions || []
});
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  const loadDashboard = useCallback(async (activeFilters, silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
     const [
  kpis,
  outcomeMix,
  callsByHour,
  connectedByHour,
  callsByShift,
  topAgents,
  topSubDispositions,
  bottomSubDispositions,
  wastedAttempts,
  groupDistribution
] = await Promise.all([
        dashboardApi.getKpis(activeFilters),
        dashboardApi.getOutcomeMix(activeFilters),
        dashboardApi.getCallsByHour(activeFilters),
        dashboardApi.getConnectedByHour(activeFilters),
        dashboardApi.getCallsByShift(activeFilters),
        dashboardApi.getTopAgents(activeFilters),
        dashboardApi.getTopSubDispositions(activeFilters),
        dashboardApi.getBottomSubDispositions(activeFilters),
        dashboardApi.getWastedAttempts(activeFilters),
        dashboardApi.getGroupDistribution(activeFilters)
      ]);

      setDashboard({
        kpis,
        outcomeMix,
        callsByHour,
        connectedByHour,
        callsByShift,
        topAgents,
        topSubDispositions,
        bottomSubDispositions,
        wastedAttempts,
        groupDistribution
      });

      setLastUpdated(new Date());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

 useEffect(() => {
  loadFilterOptions(filters);
}, [filters, loadFilterOptions]);

  useEffect(() => {
    loadDashboard(filters);
  }, [filters, loadDashboard]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value
    }));
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
  };

  const importCsv = async (file) => {
    setImporting(true);
    setImportProgress(0);
    setImportMessage(null);

    try {
      const summary = await dashboardApi.importCsv(file, setImportProgress);
      setImportProgress(100);
      setImportMessage({
        type: summary.failedRows || summary.warnings?.length ? 'warning' : 'success',
        text: [
          `Import complete: ${summary.importedRows} imported, ${summary.skippedRows} skipped, ${summary.failedRows} failed out of ${summary.totalRows} rows.`,
          ...(summary.warnings || [])
        ].join(' ')
      });

      await Promise.all([
        loadFilterOptions(filters),
        loadDashboard(filters, true)
      ]);
    } catch (importError) {
      setImportMessage({ type: 'error', text: `Import failed: ${importError.message}` });
    } finally {
      setImporting(false);
    }
  };

  const kpis = dashboard.kpis || {};

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-3 py-2 sm:px-4 lg:px-5">

        <Header
          lastUpdated={lastUpdated}
          refreshing={refreshing}
          onRefresh={() => loadDashboard(filters, true)}
          importing={importing}
          importProgress={importProgress}
          onImport={importCsv}
        />

        {importMessage ? (
          <div
            role="status"
            className={`rounded-md border px-4 py-3 text-sm font-medium ${
              importMessage.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : importMessage.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-green-200 bg-green-50 text-green-800'
            }`}
          >
            {importMessage.text}
          </div>
        ) : null}

        <FilterBar
          filters={filters}
          options={filterOptions}
          onChange={updateFilter}
          onReset={resetFilters}
        />

        {error ? (
          <ErrorState
            message={error}
            onRetry={() => loadDashboard(filters, true)}
          />
        ) : null}

        {/* KPI ROW */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-8">
          <KpiCard
            title="Total Calls"
            value={formatNumber(kpis.totalCalls)}
          
            icon={PhoneCall}
            accent="blue"
            loading={loading}
          />

          <KpiCard
            title="Connected Calls"
            value={formatNumber(kpis.connectedCalls)}
            
            icon={PhoneForwarded}
            accent="green"
            loading={loading}
          />

          <KpiCard
            title="Connection Rate"
            value={formatPercent(kpis.connectionRate)}
            icon={Percent}
            accent="violet"
            loading={loading}
          />

          <KpiCard
            title="Not Connected"
            value={formatNumber(kpis.notConnected)}
            icon={PhoneOff}
            accent="red"
            loading={loading}
          />

          <KpiCard
            title="Not Connected %"
            value={formatPercent(kpis.notConnectedPercent)}
            icon={Percent}
            accent="red"
            loading={loading}
          />

          <KpiCard
            title="Other %"
            value={formatPercent(kpis.otherPercent)}
            icon={Percent}
            accent="blue"
            loading={loading}
          />

          <KpiCard
            title="Avg Total Duration"
            value={kpis.avgTotalDuration || '00:00:00'}
            icon={Clock3}
            accent="amber"
            loading={loading}
          />

          <KpiCard
            title="Avg Talk Time"
            value={kpis.avgTalkTime || '00:00:00'}
            icon={Timer}
            accent="cyan"
            loading={loading}
          />
        </section>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-4">

          {/* LEFT SIDE */}
          <div className="xl:col-span-3 space-y-5">

            {/* TOP ROW */}
            <section className="grid grid-cols-1 gap-3 xl:grid-cols-2">

              <ChartCard
            title={
  filters.year.length === 0
    ? 'Calls By Year'
    : 'Outbound Call Distribution'
}
                loading={loading}
              >
                <TimeBarChart
                  mode="year"
                  filters={filters}
                  kpis={dashboard.kpis}
                />
              </ChartCard>

              
              <ChartCard title="Calls By Month" loading={loading}>
              <TimeBarChart
                mode="month"
                filters={filters}
                kpis={dashboard.kpis}
              />
            </ChartCard>
              
            </section>

            {/* ROW 2 */}
{/* ROW 2 */}
<section className="grid grid-cols-1 gap-3 xl:grid-cols-2">

  <ChartCard
    title="Outbound Call Name Distribution"
    loading={loading}
  >
    <Suspense fallback={<ChartFallback />}>
      <GroupDistributionChart
        data={dashboard.groupDistribution}
        limit={5}
      />
    </Suspense>
  </ChartCard>

  <ChartCard
    title="Call Outcome Distribution"
    loading={loading}
  >
    <Suspense fallback={<ChartFallback />}>
      <OutcomeDonut
        data={dashboard.outcomeMix}
      />
    </Suspense>
  </ChartCard>

</section>

            {/* ROW 3 */}
            {/* ROW 3 */}
<section className="grid grid-cols-1 gap-3 xl:grid-cols-2">

  <ChartCard
    title="Top 5 Connected Sub-Disposition"
    loading={loading}
  >
    <Suspense fallback={<ChartFallback />}>
      <GroupDistributionChart
        data={dashboard.topSubDispositions}
        color="#16a34a"
        limit={5}
      />
    </Suspense>
  </ChartCard>

  <ChartCard
    title="Bottom 5 Connected Sub-Disposition"
    loading={loading}
  >
    <Suspense fallback={<ChartFallback />}>
      <GroupDistributionChart
        data={dashboard.bottomSubDispositions}
        color="#94a3b8"
        limit={5}
      />
    </Suspense>
  </ChartCard>

</section>

            {/* ROW 4 */}
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2 items-start">
  <ChartCard
    title="Calls By Shift"
    loading={loading}
    className="h-[260px]"
  >
    <Suspense fallback={<ChartFallback />}>
      <ShiftBarChart data={dashboard.callsByShift} />
    </Suspense>
  </ChartCard>

  <ChartCard
    title="Wasted Attempts"
    loading={loading}
    className="h-[260px]"
  >
    <Suspense fallback={<ChartFallback />}>
      <HorizontalBarChart
        data={dashboard.wastedAttempts}
        color="#4f81bd"
        valueLabel="Not connected calls"
      />
    </Suspense>
  </ChartCard>
</section>

            {/* ROW 5 */}
 <section>
  <ChartCard
    
    loading={loading}
    className="h-[300px]"
  >
    <Suspense fallback={<ChartFallback />}>
      <TopAgentsChart data={dashboard.topAgents} />
    </Suspense>
  </ChartCard>
</section>

          </div>

          {/* RIGHT SIDE */}
          <div className="xl:col-span-1">
            <div className="sticky top-5">
              <DataInsights dashboard={dashboard} />
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}

export default Dashboard;
