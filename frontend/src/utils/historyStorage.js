export const HISTORY_STORAGE_KEY = 'ecosort_classification_history_v1'
export const MAX_HISTORY_RECORDS = 50

function isStorageAvailable() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    const testKey = '__ecosort_storage_test__'
    window.localStorage.setItem(testKey, '1')
    window.localStorage.removeItem(testKey)
    return true
  } catch {
    return false
  }
}

function isValidRecord(record) {
  const validConfidence =
    record?.confidence === null ||
    record?.confidence === undefined ||
    (typeof record.confidence === 'number' && !Number.isNaN(record.confidence))

  return (
    Boolean(record) &&
    typeof record === 'object' &&
    typeof record.id === 'string' &&
    record.id.trim().length > 0 &&
    typeof record.timestamp === 'string' &&
    typeof record.predicted_category === 'string' &&
    validConfidence &&
    typeof record.is_confident === 'boolean'
  )
}

function sanitizeThumbnail(thumbnail) {
  if (typeof thumbnail !== 'string') return null
  if (thumbnail.startsWith('blob:')) return null
  if (!thumbnail.startsWith('data:image/')) return null
  return thumbnail
}

function sanitizeRecord(record) {
  const confidence =
    typeof record.confidence === 'number' && !Number.isNaN(record.confidence)
      ? record.confidence
      : null

  return {
    id: record.id,
    timestamp: record.timestamp,
    classification_mode:
      typeof record.classification_mode === 'string'
        ? record.classification_mode
        : confidence === null
          ? 'vision'
          : 'cnn',
    predicted_category: record.predicted_category,
    confidence,
    is_confident: record.is_confident,
    confidence_threshold:
      typeof record.confidence_threshold === 'number'
        ? record.confidence_threshold
        : null,
    uncertainty_notice:
      typeof record.uncertainty_notice === 'string'
        ? record.uncertainty_notice
        : null,
    uncertainty_method:
      typeof record.uncertainty_method === 'string'
        ? record.uncertainty_method
        : null,
    model_id: typeof record.model_id === 'string' ? record.model_id : null,
    inference_time_ms:
      typeof record.inference_time_ms === 'number' &&
      !Number.isNaN(record.inference_time_ms)
        ? record.inference_time_ms
        : null,
    top_predictions: Array.isArray(record.top_predictions)
      ? record.top_predictions
      : [],
    identified_object:
      typeof record.identified_object === 'string'
        ? record.identified_object
        : null,
    is_electronic:
      typeof record.is_electronic === 'boolean' ? record.is_electronic : null,
    appears_discarded_or_damaged:
      typeof record.appears_discarded_or_damaged === 'string'
        ? record.appears_discarded_or_damaged
        : null,
    visible_condition:
      typeof record.visible_condition === 'string'
        ? record.visible_condition
        : null,
    alternative_identification:
      typeof record.alternative_identification === 'string'
        ? record.alternative_identification
        : null,
    hazardous_components: Array.isArray(record.hazardous_components)
      ? record.hazardous_components
      : [],
    identification_explanation:
      typeof record.identification_explanation === 'string'
        ? record.identification_explanation
        : null,
    source: record.source === 'real' ? 'real' : 'mock',
    image_metadata:
      record.image_metadata && typeof record.image_metadata === 'object'
        ? record.image_metadata
        : null,
    thumbnail: sanitizeThumbnail(record.thumbnail),
    recycling_guidance:
      record.recycling_guidance && typeof record.recycling_guidance === 'object'
        ? record.recycling_guidance
        : null,
    llm_explanation:
      typeof record.llm_explanation === 'string' ? record.llm_explanation : null,
  }
}

export function loadHistory() {
  if (!isStorageAvailable()) {
    return {
      records: [],
      warning: 'Browser localStorage is unavailable; history will not persist across reloads.',
    }
  }

  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) {
      return { records: [], warning: null }
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return {
        records: [],
        warning: 'Stored history format was invalid and has been safely ignored.',
      }
    }

    const validRecords = parsed
      .filter(isValidRecord)
      .map(sanitizeRecord)
      .slice(0, MAX_HISTORY_RECORDS)

    const droppedCount = parsed.length - validRecords.length
    return {
      records: validRecords,
      warning:
        droppedCount > 0
          ? `${droppedCount} corrupted history item(s) were skipped.`
          : null,
    }
  } catch {
    return {
      records: [],
      warning: 'Saved classification history could not be parsed and was safely reset in memory.',
    }
  }
}

function writeRecordsWithQuotaFallback(records) {
  const capped = records.slice(0, MAX_HISTORY_RECORDS)
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(capped))
    return { savedRecords: capped, warning: null }
  } catch {
    // Retry after stripping thumbnails from older records to reclaim quota.
    const withoutOlderThumbnails = capped.map((item, index) =>
      index === 0 ? item : { ...item, thumbnail: null },
    )
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(withoutOlderThumbnails),
      )
      return {
        savedRecords: withoutOlderThumbnails,
        warning:
          'Storage quota is nearly full. Older history thumbnails were trimmed to preserve records.',
      }
    } catch {
      const strippedAll = capped.slice(0, 20).map((item) => ({
        ...item,
        thumbnail: null,
      }))
      try {
        window.localStorage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify(strippedAll),
        )
        return {
          savedRecords: strippedAll,
          warning:
            'Browser storage quota exceeded; thumbnails were omitted and history was trimmed to 20 records.',
        }
      } catch {
        return {
          savedRecords: capped,
          warning:
            'Browser localStorage quota is full. This record is available in active session only.',
        }
      }
    }
  }
}

export function saveHistoryRecord(record) {
  if (!isValidRecord(record)) {
    return { records: loadHistory().records, warning: 'Skipped saving invalid record.' }
  }

  const sanitized = sanitizeRecord(record)
  const { records: existing } = loadHistory()

  // Prevent duplicate records by ID.
  if (existing.some((item) => item.id === sanitized.id)) {
    return { records: existing, warning: null }
  }

  const next = [sanitized, ...existing].slice(0, MAX_HISTORY_RECORDS)

  if (!isStorageAvailable()) {
    return {
      records: next,
      warning: 'Browser localStorage is unavailable; history is kept in memory for this session only.',
    }
  }

  const { savedRecords, warning } = writeRecordsWithQuotaFallback(next)
  return { records: savedRecords, warning }
}

export function deleteHistoryRecord(id) {
  const { records: existing } = loadHistory()
  const next = existing.filter((item) => item.id !== id)

  if (!isStorageAvailable()) {
    return { records: next, warning: null }
  }

  const { savedRecords, warning } = writeRecordsWithQuotaFallback(next)
  return { records: savedRecords, warning }
}

export function clearAllHistory() {
  if (isStorageAvailable()) {
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY)
    } catch {
      return {
        records: [],
        warning: 'Could not clear localStorage cleanly.',
      }
    }
  }
  return { records: [], warning: null }
}
