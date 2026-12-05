import { ApiServiceError } from './apiErrors'

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function assertString(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiServiceError({
      message: `Invalid server response: missing or invalid '${fieldName}'.`,
      code: 'malformed_response',
    })
  }
}

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim() ? value : null
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return []
  return value.filter((item) => typeof item === 'string' && item.trim())
}

function validateTopPredictions(rawList) {
  if (!Array.isArray(rawList)) return []
  return rawList
    .filter(
      (item) =>
        isPlainObject(item) &&
        typeof item.category === 'string' &&
        item.category.trim() &&
        typeof item.confidence === 'number' &&
        !Number.isNaN(item.confidence) &&
        item.confidence >= 0 &&
        item.confidence <= 1,
    )
    .map((item) => ({
      category: item.category,
      confidence: item.confidence,
    }))
}

export function validateRecyclingGuidanceResponse(data) {
  if (!isPlainObject(data)) {
    throw new ApiServiceError({
      message: 'Invalid recycling guidance payload received from server.',
      code: 'malformed_response',
    })
  }

  assertString(data.category, 'category')
  assertString(data.description, 'description')
  assertString(data.recycling_recommendation, 'recycling_recommendation')
  assertString(data.disposal_guidance, 'disposal_guidance')
  assertString(data.safety_precautions, 'safety_precautions')
  assertString(data.disclaimer, 'disclaimer')

  return {
    category: data.category,
    description: data.description,
    recyclability: normalizeOptionalString(data.recyclability),
    recoverable_materials: normalizeStringArray(data.recoverable_materials),
    recycling_recommendation: data.recycling_recommendation,
    disposal_guidance: data.disposal_guidance,
    safety_precautions: data.safety_precautions,
    hazardous_materials: normalizeOptionalString(data.hazardous_materials),
    environmental_impact: normalizeOptionalString(data.environmental_impact),
    repair_and_refurbishment: normalizeOptionalString(
      data.repair_and_refurbishment,
    ),
    is_illustrative:
      typeof data.is_illustrative === 'boolean' ? data.is_illustrative : true,
    disclaimer: data.disclaimer,
  }
}

export function validateClassificationResponse(data) {
  if (!isPlainObject(data)) {
    throw new ApiServiceError({
      message: 'Invalid classification payload received from server.',
      code: 'malformed_response',
    })
  }

  assertString(data.predicted_category, 'predicted_category')

  const confidence =
    data.confidence === null || data.confidence === undefined
      ? null
      : data.confidence

  if (
    confidence !== null &&
    (typeof confidence !== 'number' ||
      Number.isNaN(confidence) ||
      confidence < 0 ||
      confidence > 1)
  ) {
    throw new ApiServiceError({
      message:
        "Invalid server response: 'confidence' must be null or between 0 and 1.",
      code: 'malformed_response',
    })
  }

  if (typeof data.is_confident !== 'boolean') {
    throw new ApiServiceError({
      message: "Invalid server response: 'is_confident' must be a boolean.",
      code: 'malformed_response',
    })
  }

  const confidenceThreshold =
    data.confidence_threshold === null || data.confidence_threshold === undefined
      ? null
      : data.confidence_threshold

  if (
    confidenceThreshold !== null &&
    (typeof confidenceThreshold !== 'number' ||
      Number.isNaN(confidenceThreshold) ||
      confidenceThreshold < 0 ||
      confidenceThreshold > 1)
  ) {
    throw new ApiServiceError({
      message:
        "Invalid server response: 'confidence_threshold' must be null or between 0 and 1.",
      code: 'malformed_response',
    })
  }

  if (!isPlainObject(data.image)) {
    throw new ApiServiceError({
      message: "Invalid server response: missing 'image' metadata.",
      code: 'malformed_response',
    })
  }

  assertString(data.image.format, 'image.format')

  if (
    typeof data.image.width !== 'number' ||
    typeof data.image.height !== 'number' ||
    typeof data.image.size_bytes !== 'number'
  ) {
    throw new ApiServiceError({
      message: 'Invalid server response: incomplete image metadata dimensions.',
      code: 'malformed_response',
    })
  }

  let validatedGuidance = null
  if (data.recycling_guidance !== null && data.recycling_guidance !== undefined) {
    validatedGuidance = validateRecyclingGuidanceResponse(data.recycling_guidance)
  }

  return {
    classification_mode:
      typeof data.classification_mode === 'string' &&
      data.classification_mode.trim()
        ? data.classification_mode
        : confidence === null
          ? 'vision'
          : 'cnn',
    predicted_category: data.predicted_category,
    confidence,
    is_confident: data.is_confident,
    confidence_threshold: confidenceThreshold,
    uncertainty_notice:
      typeof data.uncertainty_notice === 'string'
        ? data.uncertainty_notice
        : null,
    uncertainty_method: normalizeOptionalString(data.uncertainty_method),
    model_id: normalizeOptionalString(data.model_id),
    inference_time_ms:
      typeof data.inference_time_ms === 'number' &&
      !Number.isNaN(data.inference_time_ms)
        ? data.inference_time_ms
        : null,
    top_predictions: validateTopPredictions(data.top_predictions),
    identified_object: normalizeOptionalString(data.identified_object),
    is_electronic:
      typeof data.is_electronic === 'boolean' ? data.is_electronic : null,
    appears_discarded_or_damaged: normalizeOptionalString(
      data.appears_discarded_or_damaged,
    ),
    visible_condition: normalizeOptionalString(data.visible_condition),
    alternative_identification: normalizeOptionalString(
      data.alternative_identification,
    ),
    hazardous_components: normalizeStringArray(data.hazardous_components),
    identification_explanation: normalizeOptionalString(
      data.identification_explanation,
    ),
    image: {
      filename:
        typeof data.image.filename === 'string' ? data.image.filename : null,
      content_type:
        typeof data.image.content_type === 'string'
          ? data.image.content_type
          : null,
      format: data.image.format,
      width: data.image.width,
      height: data.image.height,
      size_bytes: data.image.size_bytes,
    },
    recycling_guidance: validatedGuidance,
    llm_explanation:
      typeof data.llm_explanation === 'string' ? data.llm_explanation : null,
  }
}

export function validateHealthResponse(data) {
  if (!isPlainObject(data)) {
    throw new ApiServiceError({
      message: 'Invalid health response payload received from server.',
      code: 'malformed_response',
    })
  }

  assertString(data.status, 'status')
  assertString(data.app_name, 'app_name')
  assertString(data.version, 'version')

  if (
    !isPlainObject(data.integrations) ||
    !isPlainObject(data.integrations.cnn) ||
    !isPlainObject(data.integrations.llm)
  ) {
    throw new ApiServiceError({
      message: "Invalid health response: missing 'integrations' status.",
      code: 'malformed_response',
    })
  }

  return data
}

export function validateAssistantResponse(data) {
  if (!isPlainObject(data)) {
    throw new ApiServiceError({
      message: 'Invalid assistant response payload received from server.',
      code: 'malformed_response',
    })
  }

  assertString(data.answer, 'answer')

  return {
    answer: data.answer,
    predicted_category:
      typeof data.predicted_category === 'string' ? data.predicted_category : null,
    provider: typeof data.provider === 'string' ? data.provider : null,
    model: typeof data.model === 'string' ? data.model : null,
    note: typeof data.note === 'string' ? data.note : null,
  }
}
