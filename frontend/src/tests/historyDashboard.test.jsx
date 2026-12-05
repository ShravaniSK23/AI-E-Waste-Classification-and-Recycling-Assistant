import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ClassificationProvider } from '../context/ClassificationContext'
import { Dashboard } from '../pages/Dashboard'
import { History } from '../pages/History'
import { Results } from '../pages/Results'
import { computeDashboardStats, filterRecordsForAnalytics } from '../utils/dashboardStats'
import {
  clearAllHistory,
  deleteHistoryRecord,
  HISTORY_STORAGE_KEY,
  loadHistory,
  saveHistoryRecord,
} from '../utils/historyStorage'

function makeRecord(overrides = {}) {
  return {
    id: overrides.id || 'rec_1',
    timestamp: overrides.timestamp || '2026-12-04T10:00:00.000Z',
    predicted_category: overrides.predicted_category || 'battery',
    confidence: 'confidence' in overrides ? overrides.confidence : 0.9,
    is_confident: overrides.is_confident ?? true,
    confidence_threshold: 0.6,
    uncertainty_notice: overrides.uncertainty_notice ?? null,
    source: overrides.source || 'mock',
    image_metadata: {
      filename: 'battery.jpg',
      content_type: 'image/jpeg',
      format: 'JPEG',
      width: 200,
      height: 200,
      size_bytes: 1024,
    },
    thumbnail: overrides.thumbnail ?? null,
    recycling_guidance: null,
    llm_explanation: null,
  }
}

describe('History persistence and Dashboard analytics', () => {
  afterEach(() => {
    window.localStorage.clear()
    cleanup()
    vi.restoreAllMocks()
  })

  it('saves records once without duplicates and strips blob URLs', () => {
    const rec = makeRecord({ id: 'rec_dup', thumbnail: 'blob:http://localhost/123' })
    const first = saveHistoryRecord(rec)
    expect(first.records).toHaveLength(1)
    expect(first.records[0].thumbnail).toBeNull()

    const second = saveHistoryRecord(rec)
    expect(second.records).toHaveLength(1)

    const deleted = deleteHistoryRecord('rec_dup')
    expect(deleted.records).toHaveLength(0)

    saveHistoryRecord(makeRecord({ id: 'rec_clear' }))
    const cleared = clearAllHistory()
    expect(cleared.records).toHaveLength(0)
  })

  it('handles corrupted localStorage and quota errors gracefully', () => {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, '{not valid json')
    const loaded = loadHistory()
    expect(loaded.records).toEqual([])
    expect(loaded.warning).toMatch(/could not be parsed/i)

    window.localStorage.clear()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    const quotaResult = saveHistoryRecord(makeRecord({ id: 'rec_quota' }))
    expect(quotaResult.warning).toMatch(/quota|unavailable/i)
  })

  it('computes dashboard stats accurately and avoids NaN on empty dataset', () => {
    const empty = computeDashboardStats([])
    expect(empty.totalCount).toBe(0)
    expect(empty.averageConfidencePercent).toBeNull()
    expect(empty.topCategory).toBeNull()

    const records = [
      makeRecord({ id: '1', predicted_category: 'battery', confidence: 0.9, is_confident: true, source: 'mock' }),
      makeRecord({ id: '2', predicted_category: 'battery', confidence: 0.8, is_confident: true, source: 'mock' }),
      makeRecord({ id: '3', predicted_category: 'smartphone', confidence: 0.4, is_confident: false, source: 'real' }),
    ]

    const allStats = computeDashboardStats(records)
    expect(allStats.totalCount).toBe(3)
    expect(allStats.averageConfidencePercent).toBe(70)
    expect(allStats.topCategory.category).toBe('battery')
    expect(allStats.uniqueCategoriesCount).toBe(2)
    expect(allStats.confidentCount).toBe(2)
    expect(allStats.uncertainCount).toBe(1)
    expect(allStats.mockCount).toBe(2)
    expect(allStats.realCount).toBe(1)

    const visionRecords = [
      makeRecord({ id: 'v1', predicted_category: 'laptop', confidence: null, is_confident: true, source: 'real' }),
      makeRecord({ id: 'v2', predicted_category: 'non_electronic', confidence: null, is_confident: true, source: 'real' }),
    ]
    const visionStats = computeDashboardStats(visionRecords)
    expect(visionStats.totalCount).toBe(2)
    expect(visionStats.averageConfidencePercent).toBeNull()
    expect(visionStats.numericConfidenceCount).toBe(0)
    expect(visionStats.realCount).toBe(2)
    expect(saveHistoryRecord(visionRecords[0]).records.length).toBeGreaterThanOrEqual(1)
    clearAllHistory()

    const realOnly = filterRecordsForAnalytics(records, { sourceFilter: 'real' })
    expect(realOnly).toHaveLength(1)
    expect(realOnly[0].predicted_category).toBe('smartphone')
  })

  it('filters, reopens historical records without duplication, deletes, and clears history in UI', async () => {
    saveHistoryRecord(makeRecord({ id: 'h1', predicted_category: 'battery', confidence: 0.92, source: 'mock' }))
    saveHistoryRecord(makeRecord({ id: 'h2', predicted_category: 'circuit_board', confidence: 0.45, is_confident: false, source: 'real' }))

    render(
      <ClassificationProvider>
        <MemoryRouter initialEntries={['/history']}>
          <Routes>
            <Route path="/history" element={<History />} />
            <Route path="/results" element={<Results />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </MemoryRouter>
      </ClassificationProvider>,
    )

    expect(screen.getByRole('heading', { name: 'Battery' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Circuit Board' })).toBeTruthy()

    // Filter by search
    fireEvent.change(screen.getByLabelText(/search/i), {
      target: { value: 'circuit' },
    })
    expect(screen.queryByRole('heading', { name: 'Battery' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Circuit Board' })).toBeTruthy()

    // Reopen historical record -> /results without creating duplicate
    fireEvent.click(screen.getByRole('button', { name: /view details/i }))
    await waitFor(() => {
      expect(screen.getByText(/classification summary/i)).toBeTruthy()
    })
    expect(screen.getByText(/saved historical thumbnail/i)).toBeTruthy()
    expect(loadHistory().records).toHaveLength(2)
  })

  it('renders Dashboard empty state cleanly and deletes/clears history in UI', async () => {
    render(
      <ClassificationProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </MemoryRouter>
      </ClassificationProvider>,
    )

    expect(
      screen.getByText(/no classification analytics to display/i),
    ).toBeTruthy()

    cleanup()

    saveHistoryRecord(makeRecord({ id: 'del_1', predicted_category: 'battery' }))
    saveHistoryRecord(makeRecord({ id: 'del_2', predicted_category: 'smartphone' }))

    render(
      <ClassificationProvider>
        <MemoryRouter initialEntries={['/history']}>
          <Routes>
            <Route path="/history" element={<History />} />
          </Routes>
        </MemoryRouter>
      </ClassificationProvider>,
    )

    fireEvent.click(
      screen.getByRole('button', { name: /delete battery record/i }),
    )
    expect(screen.queryByRole('heading', { name: 'Battery' })).toBeNull()
    expect(loadHistory().records).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /clear all history/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^clear history$/i }))

    await waitFor(() => {
      expect(screen.getByText(/no classification records yet/i)).toBeTruthy()
    })
    expect(loadHistory().records).toHaveLength(0)
  })
})
