/**
 * Build the request context structure expected by POST /api/assistant.
 */
export function buildAssistantContext(classification) {
  if (!classification) return null

  const guidance = classification.recycling_guidance
  return {
    predicted_category: classification.predicted_category,
    recycling_context: {
      classification_mode: classification.classification_mode ?? null,
      identified_object: classification.identified_object ?? null,
      is_electronic: classification.is_electronic ?? null,
      appears_discarded_or_damaged:
        classification.appears_discarded_or_damaged ?? null,
      visible_condition: classification.visible_condition ?? null,
      alternative_identification:
        classification.alternative_identification ?? null,
      hazardous_components: Array.isArray(classification.hazardous_components)
        ? classification.hazardous_components
        : [],
      is_confident: classification.is_confident ?? null,
      uncertainty_notice: classification.uncertainty_notice ?? null,
      ...(guidance
        ? {
            category: guidance.category,
            description: guidance.description,
            recyclability: guidance.recyclability ?? null,
            recoverable_materials: Array.isArray(guidance.recoverable_materials)
              ? guidance.recoverable_materials
              : [],
            recycling_recommendation: guidance.recycling_recommendation,
            disposal_guidance: guidance.disposal_guidance,
            safety_precautions: guidance.safety_precautions,
            hazardous_materials: guidance.hazardous_materials ?? null,
            environmental_impact: guidance.environmental_impact ?? null,
            repair_and_refurbishment: guidance.repair_and_refurbishment ?? null,
            is_illustrative: guidance.is_illustrative,
          }
        : {}),
    },
  }
}

/**
 * Normalized classification record structure for History & Dashboard.
 */
export function buildClassificationRecord({
  classification,
  source = 'mock',
  thumbnail = null,
  timestamp = new Date().toISOString(),
}) {
  if (!classification) return null

  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

  return {
    id: uniqueId,
    timestamp,
    classification_mode:
      classification.classification_mode ??
      (classification.confidence === null ? 'vision' : 'cnn'),
    predicted_category: classification.predicted_category,
    confidence:
      typeof classification.confidence === 'number'
        ? classification.confidence
        : null,
    is_confident: classification.is_confident,
    confidence_threshold:
      typeof classification.confidence_threshold === 'number'
        ? classification.confidence_threshold
        : null,
    uncertainty_notice: classification.uncertainty_notice ?? null,
    uncertainty_method: classification.uncertainty_method ?? null,
    model_id: classification.model_id ?? null,
    inference_time_ms: classification.inference_time_ms ?? null,
    top_predictions: Array.isArray(classification.top_predictions)
      ? classification.top_predictions
      : [],
    identified_object: classification.identified_object ?? null,
    is_electronic:
      typeof classification.is_electronic === 'boolean'
        ? classification.is_electronic
        : null,
    appears_discarded_or_damaged:
      classification.appears_discarded_or_damaged ?? null,
    visible_condition: classification.visible_condition ?? null,
    alternative_identification:
      classification.alternative_identification ?? null,
    hazardous_components: Array.isArray(classification.hazardous_components)
      ? classification.hazardous_components
      : [],
    identification_explanation:
      classification.identification_explanation ?? null,
    source,
    image_metadata: classification.image,
    thumbnail,
    recycling_guidance: classification.recycling_guidance ?? null,
    llm_explanation: classification.llm_explanation ?? null,
  }
}

/**
 * Generate a compact JPEG thumbnail data URL (<= 160px) for history storage.
 */
export async function createLightweightThumbnail(file, maxDimension = 160) {
  if (!file || typeof document === 'undefined') return null

  try {
    const probe = document.createElement('canvas')
    if (!probe.getContext || !probe.getContext('2d')) {
      return null
    }
  } catch {
    return null
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    let settled = false

    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      URL.revokeObjectURL(objectUrl)
      resolve(value)
    }

    const timeoutId = setTimeout(() => finish(null), 1000)

    img.onload = () => {
      try {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1),
        )
        const targetWidth = Math.max(1, Math.round((img.naturalWidth || 1) * scale))
        const targetHeight = Math.max(1, Math.round((img.naturalHeight || 1) * scale))

        const canvas = document.createElement('canvas')
        canvas.width = targetWidth
        canvas.height = targetHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          finish(null)
          return
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
        finish(canvas.toDataURL('image/jpeg', 0.65))
      } catch {
        finish(null)
      }
    }

    img.onerror = () => finish(null)
    img.src = objectUrl
  })
}
