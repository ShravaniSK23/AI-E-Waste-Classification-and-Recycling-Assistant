import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ClassificationContext } from '../hooks/useClassification'
import {
  buildAssistantContext,
  buildClassificationRecord,
} from '../utils/classificationRecord'
import {
  clearAllHistory,
  deleteHistoryRecord,
  loadHistory,
  saveHistoryRecord,
} from '../utils/historyStorage'

export function ClassificationProvider({ children }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [imageMeta, setImageMeta] = useState(null)

  const [classificationResult, setClassificationResult] = useState(null)
  const [guidanceError, setGuidanceError] = useState(null)
  const [classificationTimestamp, setClassificationTimestamp] = useState(null)
  const [resultSource, setResultSource] = useState(null)
  const [isHistoricalView, setIsHistoricalView] = useState(false)
  const [historicalThumbnail, setHistoricalThumbnail] = useState(null)
  const [classificationRecord, setClassificationRecord] = useState(null)
  const [assistantContext, setAssistantContext] = useState(null)

  const [historyState, setHistoryState] = useState(() => loadHistory())

  const activePreviewRef = useRef(null)
  const savedRecordIdsRef = useRef(new Set(historyState.records.map((r) => r.id)))

  const revokeUrlIfPresent = useCallback((url) => {
    if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try {
        URL.revokeObjectURL(url)
      } catch {
        // Ignore revoke errors in constrained test environments.
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (activePreviewRef.current) {
        revokeUrlIfPresent(activePreviewRef.current)
        activePreviewRef.current = null
      }
    }
  }, [revokeUrlIfPresent])

  const selectImage = useCallback(
    ({ file, metadata }) => {
      if (activePreviewRef.current) {
        revokeUrlIfPresent(activePreviewRef.current)
      }
      const nextUrl =
        file && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : null

      activePreviewRef.current = nextUrl
      setSelectedFile(file || null)
      setPreviewUrl(nextUrl)
      setImageMeta(metadata || null)
      setIsHistoricalView(false)
      setHistoricalThumbnail(null)
    },
    [revokeUrlIfPresent],
  )

  const clearSelectedImage = useCallback(() => {
    if (activePreviewRef.current) {
      revokeUrlIfPresent(activePreviewRef.current)
      activePreviewRef.current = null
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setImageMeta(null)
  }, [revokeUrlIfPresent])

  const recordClassificationOutcome = useCallback(
    ({
      classification,
      guidanceError: nextGuidanceError = null,
      source = 'mock',
      thumbnail = null,
    }) => {
      const timestamp = new Date().toISOString()
      const record = buildClassificationRecord({
        classification,
        source,
        thumbnail,
        timestamp,
      })
      const nextAssistantContext = buildAssistantContext(classification)

      setClassificationResult(classification)
      setGuidanceError(nextGuidanceError)
      setClassificationTimestamp(timestamp)
      setResultSource(source)
      setIsHistoricalView(false)
      setHistoricalThumbnail(null)
      setClassificationRecord(record)
      setAssistantContext({
        ...nextAssistantContext,
        source,
        is_confident: classification.is_confident,
        uncertainty_notice: classification.uncertainty_notice ?? null,
      })

      if (record && !savedRecordIdsRef.current.has(record.id)) {
        savedRecordIdsRef.current.add(record.id)
        const nextHistory = saveHistoryRecord(record)
        setHistoryState(nextHistory)
      }

      return record
    },
    [],
  )

  const openHistoricalRecord = useCallback(
    (record) => {
      if (!record) return
      clearSelectedImage()

      const restoredClassification = {
        classification_mode:
          record.classification_mode ??
          (record.confidence === null ? 'vision' : 'cnn'),
        predicted_category: record.predicted_category,
        confidence:
          typeof record.confidence === 'number' ? record.confidence : null,
        is_confident: record.is_confident,
        confidence_threshold:
          typeof record.confidence_threshold === 'number'
            ? record.confidence_threshold
            : null,
        uncertainty_notice: record.uncertainty_notice ?? null,
        uncertainty_method: record.uncertainty_method ?? null,
        model_id: record.model_id ?? null,
        inference_time_ms: record.inference_time_ms ?? null,
        top_predictions: Array.isArray(record.top_predictions)
          ? record.top_predictions
          : [],
        identified_object: record.identified_object ?? null,
        is_electronic:
          typeof record.is_electronic === 'boolean'
            ? record.is_electronic
            : null,
        appears_discarded_or_damaged:
          record.appears_discarded_or_damaged ?? null,
        visible_condition: record.visible_condition ?? null,
        alternative_identification: record.alternative_identification ?? null,
        hazardous_components: Array.isArray(record.hazardous_components)
          ? record.hazardous_components
          : [],
        identification_explanation: record.identification_explanation ?? null,
        image: record.image_metadata || {
          filename: 'Saved record',
          content_type: null,
          format: 'IMAGE',
          width: 0,
          height: 0,
          size_bytes: 0,
        },
        recycling_guidance: record.recycling_guidance ?? null,
        llm_explanation: record.llm_explanation ?? null,
      }

      setClassificationResult(restoredClassification)
      setGuidanceError(null)
      setClassificationTimestamp(record.timestamp)
      setResultSource(record.source || 'mock')
      setIsHistoricalView(true)
      setHistoricalThumbnail(record.thumbnail ?? null)
      setClassificationRecord(record)
    },
    [clearSelectedImage],
  )

  const prepareAssistantContext = useCallback(
    (classification, meta = {}) => {
      if (!classification) {
        setAssistantContext(null)
        return null
      }
      const context = buildAssistantContext(classification)
      const enriched = {
        ...context,
        source: meta.source || resultSource || 'mock',
        is_confident: classification.is_confident,
        uncertainty_notice: classification.uncertainty_notice ?? null,
      }
      setAssistantContext(enriched)
      return enriched
    },
    [resultSource],
  )

  const clearAssistantContext = useCallback(() => {
    setAssistantContext(null)
  }, [])

  const removeHistoryRecord = useCallback((id) => {
    savedRecordIdsRef.current.delete(id)
    const nextHistory = deleteHistoryRecord(id)
    setHistoryState(nextHistory)
  }, [])

  const clearHistory = useCallback(() => {
    savedRecordIdsRef.current.clear()
    const nextHistory = clearAllHistory()
    setHistoryState(nextHistory)
  }, [])

  const resetClassification = useCallback(() => {
    setClassificationResult(null)
    setGuidanceError(null)
    setClassificationTimestamp(null)
    setResultSource(null)
    setIsHistoricalView(false)
    setHistoricalThumbnail(null)
    setClassificationRecord(null)
  }, [])

  const value = useMemo(
    () => ({
      selectedFile,
      previewUrl,
      imageMeta,
      classificationResult,
      guidanceError,
      classificationTimestamp,
      resultSource,
      isHistoricalView,
      historicalThumbnail,
      classificationRecord,
      assistantContext,
      historyRecords: historyState.records,
      historyWarning: historyState.warning,
      selectImage,
      clearSelectedImage,
      recordClassificationOutcome,
      openHistoricalRecord,
      prepareAssistantContext,
      clearAssistantContext,
      removeHistoryRecord,
      clearHistory,
      resetClassification,
    }),
    [
      selectedFile,
      previewUrl,
      imageMeta,
      classificationResult,
      guidanceError,
      classificationTimestamp,
      resultSource,
      isHistoricalView,
      historicalThumbnail,
      classificationRecord,
      assistantContext,
      historyState,
      selectImage,
      clearSelectedImage,
      recordClassificationOutcome,
      openHistoricalRecord,
      prepareAssistantContext,
      clearAssistantContext,
      removeHistoryRecord,
      clearHistory,
      resetClassification,
    ],
  )

  return (
    <ClassificationContext.Provider value={value}>
      {children}
    </ClassificationContext.Provider>
  )
}
