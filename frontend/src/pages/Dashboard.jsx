import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  FlaskConical,
  Info,
  Layers,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { PageContainer } from '../components/common/PageContainer'
import { useClassification } from '../hooks/useClassification'
import {
  computeDashboardStats,
  filterRecordsForAnalytics,
} from '../utils/dashboardStats'
import { getEnvConfig } from '../utils/env'
import { formatCategoryLabel } from '../utils/imageValidation'

const PIE_COLORS = ['#10B981', '#F59E0B']

export function Dashboard() {
  const navigate = useNavigate()
  const { useMockApi } = getEnvConfig()
  const { historyRecords, openHistoricalRecord } = useClassification()

  const [sourceFilter, setSourceFilter] = useState(() =>
    useMockApi ? 'all' : 'real',
  )
  const [timeRange, setTimeRange] = useState('all')

  const filteredRecords = useMemo(
    () => filterRecordsForAnalytics(historyRecords, { sourceFilter, timeRange }),
    [historyRecords, sourceFilter, timeRange],
  )

  const stats = useMemo(
    () => computeDashboardStats(filteredRecords),
    [filteredRecords],
  )

  const handleOpenRecord = (rec) => {
    openHistoricalRecord(rec)
    navigate('/results')
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#DCE4DA] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
              <BarChart3
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              <span>Analytics Dashboard</span>
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
              Classification Activity &amp; Record Summary
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A50]">
              All metrics and charts are calculated dynamically from your saved
              classification history in browser storage.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div>
              <label
                htmlFor="dashboard-source-filter"
                className="block text-[11px] font-semibold text-[#4A5A50]"
              >
                Record Source
              </label>
              <select
                id="dashboard-source-filter"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="eco-input mt-1 text-xs"
              >
                <option value="all">All Records (Demo + Real)</option>
                <option value="mock">Demo Records Only</option>
                <option value="real">Real Backend Only</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="dashboard-time-filter"
                className="block text-[11px] font-semibold text-[#4A5A50]"
              >
                Time Range
              </label>
              <select
                id="dashboard-time-filter"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="eco-input mt-1 text-xs"
              >
                <option value="all">All Time</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>
          </div>
        </div>

        {/* Transparency & Demo vs Real Notice */}
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#DCE4DA] bg-white p-4 text-xs leading-relaxed text-[#4A5A50] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-[#17211B]">
                Analytics Interpretation:
              </strong>{' '}
              Prediction confidence reflects model output certainty, not verified
              model accuracy. Classifying an item does not confirm physical
              recycling occurred.
            </p>
          </div>
          {stats.totalCount > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFCCB] px-2.5 py-1 font-semibold text-[#14532D]">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                <span>Demo: {stats.mockCount}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 font-semibold text-[#14532D]">
                <CheckCircle2 className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                <span>Real: {stats.realCount}</span>
              </span>
            </div>
          )}
        </div>

        {stats.totalCount === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={BarChart3}
              title="No classification analytics to display"
              description={
                historyRecords.length === 0
                  ? 'Scan an electronic waste item first. Metrics and charts populate automatically from saved classification records.'
                  : 'No saved records match the selected source and time-range filters.'
              }
              actionLabel={
                historyRecords.length === 0 ? 'Scan E-Waste' : 'Reset Filters'
              }
              actionTo={historyRecords.length === 0 ? '/scan' : undefined}
              onAction={
                historyRecords.length > 0
                  ? () => {
                      setSourceFilter('all')
                      setTimeRange('all')
                    }
                  : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <div className="eco-card p-5">
                <p className="text-xs font-medium text-[#4A5A50]">
                  Total Classified
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#17211B]">
                  {stats.totalCount}
                </p>
              </div>

              <div className="eco-card p-5">
                <p className="text-xs font-medium text-[#4A5A50]">
                  Avg. Confidence
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#14532D]">
                  {stats.averageConfidencePercent !== null
                    ? `${stats.averageConfidencePercent}%`
                    : 'N/A'}
                </p>
              </div>

              <div className="eco-card p-5">
                <p className="text-xs font-medium text-[#4A5A50]">
                  Top Category
                </p>
                <p className="mt-2 truncate text-lg font-extrabold text-[#17211B]">
                  {stats.topCategory ? stats.topCategory.label : 'None'}
                </p>
                {stats.topCategory && (
                  <p className="text-[11px] text-[#4A5A50]">
                    {stats.topCategory.count} record(s)
                  </p>
                )}
              </div>

              <div className="eco-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[#4A5A50]">
                    Unique Categories
                  </p>
                  <Layers className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#17211B]">
                  {stats.uniqueCategoriesCount}
                </p>
              </div>

              <div className="eco-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[#4A5A50]">
                    Confident Scans
                  </p>
                  <CheckCircle2
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#14532D]">
                  {stats.confidentCount}
                </p>
              </div>

              <div className="eco-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[#4A5A50]">
                    Uncertain Scans
                  </p>
                  <AlertTriangle
                    className="h-4 w-4 text-amber-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-amber-800">
                  {stats.uncertainCount}
                </p>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {/* Category Distribution */}
              <div className="eco-card p-6">
                <div className="flex items-center gap-2">
                  <BarChart3
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Category Distribution
                  </h2>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.categoryDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4DA" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Records"
                        fill="#14532D"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Classification Activity Over Time */}
              <div className="eco-card p-6">
                <div className="flex items-center gap-2">
                  <TrendingUp
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Classification Activity Over Time
                  </h2>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.activityOverTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4DA" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Scans"
                        stroke="#14532D"
                        fill="#D1FAE5"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Confidence Distribution */}
              <div className="eco-card p-6">
                <div className="flex items-center gap-2">
                  <Activity
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Confidence Distribution
                  </h2>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.confidenceDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4DA" />
                      <XAxis dataKey="bucket" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Scans"
                        fill="#10B981"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Confident vs Uncertain Breakdown */}
              <div className="eco-card p-6">
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Confident vs. Uncertain Classifications
                  </h2>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.confidenceBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {stats.confidenceBreakdown.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#14532D]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                    Confident ({stats.confidentCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-800">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    Uncertain ({stats.uncertainCount})
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Classifications */}
            <div className="eco-card mt-8 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4DA] pb-4">
                <h2 className="text-base font-bold text-[#17211B]">
                  Recent Classifications
                </h2>
                <Button to="/history" variant="secondary" size="sm">
                  <span>View All History</span>
                </Button>
              </div>

              <div className="mt-4 divide-y divide-[#DCE4DA]">
                {stats.recentRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#17211B]">
                        {formatCategoryLabel(rec.predicted_category)}
                      </p>
                      <p className="text-xs text-[#4A5A50]">
                        {new Date(rec.timestamp).toLocaleString()} ·{' '}
                        {rec.source === 'real' ? 'Backend' : 'Demo'} ·{' '}
                        {typeof rec.confidence === 'number' &&
                        !Number.isNaN(rec.confidence)
                          ? `${Math.round(rec.confidence * 100)}% confidence`
                          : rec.is_confident
                            ? 'Vision Identified'
                            : 'Needs Verification'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenRecord(rec)}
                    >
                      <span>Open Result</span>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="mt-8 flex justify-end">
          <Button to="/scan" variant="primary" size="md">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Scan Another Item</span>
          </Button>
        </div>
      </PageContainer>
    </section>
  )
}
