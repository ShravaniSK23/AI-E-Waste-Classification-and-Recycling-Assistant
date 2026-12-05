import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  FlaskConical,
  History as HistoryIcon,
  ImageOff,
  MessageSquareText,
  Search,
  Trash2,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { EmptyState } from '../components/common/EmptyState'
import { PageContainer } from '../components/common/PageContainer'
import { useClassification } from '../hooks/useClassification'
import { formatCategoryLabel } from '../utils/imageValidation'

export function History() {
  const navigate = useNavigate()
  const {
    historyRecords,
    historyWarning,
    openHistoricalRecord,
    prepareAssistantContext,
    removeHistoryRecord,
    clearHistory,
  } = useClassification()

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [confidenceFilter, setConfidenceFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false)

  const uniqueCategories = useMemo(() => {
    const set = new Set(historyRecords.map((rec) => rec.predicted_category))
    return Array.from(set).sort()
  }, [historyRecords])

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const list = historyRecords.filter((rec) => {
      if (categoryFilter !== 'all' && rec.predicted_category !== categoryFilter) {
        return false
      }
      if (sourceFilter !== 'all' && rec.source !== sourceFilter) {
        return false
      }
      if (confidenceFilter === 'confident' && !rec.is_confident) {
        return false
      }
      if (confidenceFilter === 'uncertain' && rec.is_confident) {
        return false
      }
      if (query) {
        const label = formatCategoryLabel(rec.predicted_category).toLowerCase()
        const rawCat = rec.predicted_category.toLowerCase()
        const filename = String(rec.image_metadata?.filename || '').toLowerCase()
        if (
          !label.includes(query) &&
          !rawCat.includes(query) &&
          !filename.includes(query)
        ) {
          return false
        }
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return Date.parse(a.timestamp) - Date.parse(b.timestamp)
      }
      if (sortBy === 'conf_desc') {
        return (b.confidence ?? -1) - (a.confidence ?? -1)
      }
      if (sortBy === 'conf_asc') {
        return (a.confidence ?? 2) - (b.confidence ?? 2)
      }
      return Date.parse(b.timestamp) - Date.parse(a.timestamp)
    })
  }, [
    historyRecords,
    searchQuery,
    categoryFilter,
    sourceFilter,
    confidenceFilter,
    sortBy,
  ])

  const handleResetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('all')
    setSourceFilter('all')
    setConfidenceFilter('all')
    setSortBy('newest')
  }

  const handleViewDetails = (record) => {
    openHistoricalRecord(record)
    navigate('/results')
  }

  const handleAskAssistant = (record) => {
    prepareAssistantContext(
      {
        predicted_category: record.predicted_category,
        is_confident: record.is_confident,
        uncertainty_notice: record.uncertainty_notice,
        recycling_guidance: record.recycling_guidance,
      },
      { source: record.source },
    )
    navigate('/assistant')
  }

  const handleConfirmClearAll = () => {
    clearHistory()
    setConfirmClearAllOpen(false)
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#DCE4DA] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
              <HistoryIcon
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              <span>Classification History</span>
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
              Saved Local Classification Records
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5A50]">
              Stored in browser <code>localStorage</code> (up to 50 most recent
              records with compressed thumbnails). Total saved:{' '}
              <strong className="font-semibold text-[#17211B]">
                {historyRecords.length}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button to="/scan" variant="primary" size="sm">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>New Scan</span>
            </Button>
            {historyRecords.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmClearAllOpen(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear All History</span>
              </Button>
            )}
          </div>
        </div>

        {historyWarning && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-950"
          >
            {historyWarning}
          </div>
        )}

        {historyRecords.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={HistoryIcon}
              title="No classification records yet"
              description="Completed scans from the E-Waste Scanner will appear here with compressed thumbnails, confidence status, and recycling guidance."
              actionLabel="Scan E-Waste"
              actionTo="/scan"
            />
          </div>
        ) : (
          <>
            {/* Search & Filters */}
            <div className="eco-card mt-8 p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label
                    htmlFor="history-search"
                    className="block text-xs font-semibold text-[#17211B]"
                  >
                    Search
                  </label>
                  <div className="relative mt-1.5">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5A50]"
                      aria-hidden="true"
                    />
                    <input
                      id="history-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Category or filename..."
                      className="eco-input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="history-category-filter"
                    className="block text-xs font-semibold text-[#17211B]"
                  >
                    Category
                  </label>
                  <select
                    id="history-category-filter"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="eco-input mt-1.5"
                  >
                    <option value="all">All Categories</option>
                    {uniqueCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {formatCategoryLabel(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="history-source-filter"
                    className="block text-xs font-semibold text-[#17211B]"
                  >
                    Source
                  </label>
                  <select
                    id="history-source-filter"
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="eco-input mt-1.5"
                  >
                    <option value="all">All Sources</option>
                    <option value="mock">Demo (Simulated)</option>
                    <option value="real">Real Backend</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="history-confidence-filter"
                    className="block text-xs font-semibold text-[#17211B]"
                  >
                    Confidence
                  </label>
                  <select
                    id="history-confidence-filter"
                    value={confidenceFilter}
                    onChange={(e) => setConfidenceFilter(e.target.value)}
                    className="eco-input mt-1.5"
                  >
                    <option value="all">All Levels</option>
                    <option value="confident">Confident</option>
                    <option value="uncertain">Uncertain</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="history-sort"
                    className="block text-xs font-semibold text-[#17211B]"
                  >
                    Sort By
                  </label>
                  <select
                    id="history-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="eco-input mt-1.5"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="conf_desc">Highest Confidence</option>
                    <option value="conf_asc">Lowest Confidence</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Records List or No Matches */}
            {filteredRecords.length === 0 ? (
              <div className="mt-8">
                <EmptyState
                  icon={Search}
                  title="No matching classification records"
                  description="Try clearing your search query or adjusting the category, source, or confidence filters."
                  actionLabel="Reset Filters"
                  onAction={handleResetFilters}
                />
              </div>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {filteredRecords.map((rec) => {
                  const hasNumericConf =
                    typeof rec.confidence === 'number' &&
                    !Number.isNaN(rec.confidence)
                  const confidencePercent = hasNumericConf
                    ? Math.round(rec.confidence * 100)
                    : null
                  const categoryLabel =
                    rec.identified_object ||
                    formatCategoryLabel(rec.predicted_category)

                  return (
                    <article
                      key={rec.id}
                      className="eco-card flex flex-col justify-between gap-4 p-5"
                    >
                      <div className="flex gap-4">
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#DCE4DA] bg-[#F1F5EF]">
                          {rec.thumbnail ? (
                            <>
                              <img
                                src={rec.thumbnail}
                                alt={`Saved thumbnail for ${categoryLabel}`}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute bottom-1 left-1 rounded bg-[#17211B]/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                Thumbnail
                              </span>
                            </>
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] text-[#4A5A50]">
                              <ImageOff
                                className="h-4 w-4 text-[#4A5A50]"
                                aria-hidden="true"
                              />
                              <span>No image</span>
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                rec.source === 'real'
                                  ? 'bg-[#ECFDF5] text-[#14532D]'
                                  : 'bg-[#ECFCCB] text-[#14532D]'
                              }`}
                            >
                              {rec.source === 'mock' && (
                                <FlaskConical
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {rec.source === 'real' ? 'Backend' : 'Demo'}
                              </span>
                            </span>

                            {rec.is_confident ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                                <CheckCircle2
                                  className="h-3 w-3 text-[#10B981]"
                                  aria-hidden="true"
                                />
                                <span>Confident</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 border border-amber-200">
                                <AlertTriangle
                                  className="h-3 w-3 text-amber-700"
                                  aria-hidden="true"
                                />
                                <span>Uncertain</span>
                              </span>
                            )}
                          </div>

                          <h2 className="mt-2 truncate text-base font-bold text-[#17211B]">
                            {categoryLabel}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#4A5A50]">
                            {confidencePercent !== null ? (
                              <>
                                Confidence:{' '}
                                <strong className="font-semibold text-[#14532D]">
                                  {confidencePercent}%
                                </strong>
                              </>
                            ) : (
                              <>
                                Mode:{' '}
                                <strong className="font-semibold text-[#14532D]">
                                  {rec.classification_mode === 'vision'
                                    ? 'Vision'
                                    : 'CNN'}
                                </strong>
                              </>
                            )}
                            {rec.image_metadata?.filename
                              ? ` · ${rec.image_metadata.filename}`
                              : ''}
                          </p>
                          <p className="mt-1 text-[11px] text-[#4A5A50]">
                            {new Date(rec.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE4DA] pt-3.5">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleViewDetails(rec)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View Details</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAskAssistant(rec)}
                          >
                            <MessageSquareText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Ask AI Assistant</span>
                          </Button>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${categoryLabel} record`}
                          onClick={() => removeHistoryRecord(rec.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        )}
      </PageContainer>

      <ConfirmDialog
        isOpen={confirmClearAllOpen}
        title="Clear All Classification History?"
        message="This permanently removes all saved classification records and thumbnails from browser localStorage."
        confirmLabel="Clear History"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAllOpen(false)}
      />
    </section>
  )
}
