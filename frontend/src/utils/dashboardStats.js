import { formatCategoryLabel } from './imageValidation'

export function filterRecordsForAnalytics(
  records,
  { sourceFilter = 'all', timeRange = 'all', now = Date.now() } = {},
) {
  if (!Array.isArray(records)) return []

  const cutoffMs =
    timeRange === '7d'
      ? now - 7 * 24 * 60 * 60 * 1000
      : timeRange === '30d'
        ? now - 30 * 24 * 60 * 60 * 1000
        : null

  return records.filter((rec) => {
    if (sourceFilter !== 'all' && rec.source !== sourceFilter) {
      return false
    }
    if (cutoffMs !== null) {
      const ts = Date.parse(rec.timestamp)
      if (Number.isNaN(ts) || ts < cutoffMs) {
        return false
      }
    }
    return true
  })
}

export function computeDashboardStats(records) {
  const list = Array.isArray(records) ? records : []
  const totalCount = list.length

  if (totalCount === 0) {
    return {
      totalCount: 0,
      mockCount: 0,
      realCount: 0,
      numericConfidenceCount: 0,
      averageConfidencePercent: null,
      topCategory: null,
      uniqueCategoriesCount: 0,
      confidentCount: 0,
      uncertainCount: 0,
      categoryDistribution: [],
      activityOverTime: [],
      confidenceDistribution: [
        { bucket: '0–39%', count: 0 },
        { bucket: '40–59%', count: 0 },
        { bucket: '60–79%', count: 0 },
        { bucket: '80–100%', count: 0 },
      ],
      confidenceBreakdown: [
        { name: 'Confident', value: 0 },
        { name: 'Uncertain', value: 0 },
      ],
      recentRecords: [],
    }
  }

  let confidenceSum = 0
  let numericConfidenceCount = 0
  let confidentCount = 0
  let uncertainCount = 0
  let mockCount = 0
  let realCount = 0

  const categoryCounts = new Map()
  const dayBuckets = new Map()
  const confBuckets = [0, 0, 0, 0]

  for (const rec of list) {
    const hasNumericConf =
      typeof rec.confidence === 'number' && !Number.isNaN(rec.confidence)

    if (hasNumericConf) {
      const conf = Math.min(1, Math.max(0, rec.confidence))
      confidenceSum += conf
      numericConfidenceCount += 1

      const pct = Math.round(conf * 100)
      if (pct < 40) confBuckets[0] += 1
      else if (pct < 60) confBuckets[1] += 1
      else if (pct < 80) confBuckets[2] += 1
      else confBuckets[3] += 1
    }

    if (rec.is_confident) confidentCount += 1
    else uncertainCount += 1

    if (rec.source === 'real') realCount += 1
    else mockCount += 1

    const cat = rec.predicted_category || 'unknown_electronic'
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1)

    const parsedDate = new Date(rec.timestamp)
    const dayKey = Number.isNaN(parsedDate.getTime())
      ? 'Unknown'
      : parsedDate.toISOString().slice(0, 10)
    const existingDay = dayBuckets.get(dayKey) || {
      date: dayKey,
      total: 0,
      confident: 0,
      uncertain: 0,
    }
    existingDay.total += 1
    if (rec.is_confident) existingDay.confident += 1
    else existingDay.uncertain += 1
    dayBuckets.set(dayKey, existingDay)
  }

  const categoryDistribution = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({
      category,
      label: formatCategoryLabel(category),
      count,
    }))
    .sort((a, b) => b.count - a.count)

  const topCategory = categoryDistribution[0] || null

  const activityOverTime = Array.from(dayBuckets.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  )

  const averageConfidencePercent =
    numericConfidenceCount > 0
      ? Math.round((confidenceSum / numericConfidenceCount) * 100)
      : null

  const recentRecords = [...list]
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 5)

  return {
    totalCount,
    mockCount,
    realCount,
    numericConfidenceCount,
    averageConfidencePercent,
    topCategory,
    uniqueCategoriesCount: categoryCounts.size,
    confidentCount,
    uncertainCount,
    categoryDistribution,
    activityOverTime,
    confidenceDistribution: [
      { bucket: '0–39%', count: confBuckets[0] },
      { bucket: '40–59%', count: confBuckets[1] },
      { bucket: '60–79%', count: confBuckets[2] },
      { bucket: '80–100%', count: confBuckets[3] },
    ],
    confidenceBreakdown: [
      { name: 'Confident', value: confidentCount },
      { name: 'Uncertain', value: uncertainCount },
    ],
    recentRecords,
  }
}
