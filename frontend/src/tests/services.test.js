import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, resolveApiBaseUrl } from '../services/api'
import { ApiServiceError } from '../services/apiErrors'
import {
  classifyImage,
  classifyWithGuidance,
} from '../services/classificationService'
import { getHealthStatus } from '../services/healthService'
import { getRecyclingGuidance } from '../services/recyclingService'

function sampleFile() {
  return new File([new Uint8Array([1, 2, 3, 4])], 'sample.jpg', {
    type: 'image/jpeg',
  })
}

describe('API services (mock and real modes)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves proxy relative URL in dev and strips duplicate /api in prod', () => {
    expect(resolveApiBaseUrl({ isDev: true, configuredBaseUrl: 'http://localhost:8000' })).toBe('')
    expect(resolveApiBaseUrl({ isDev: false, configuredBaseUrl: 'http://localhost:8000/api/' })).toBe('http://localhost:8000')
  })

  it('returns valid high-confidence mock classification matching backend schema', async () => {
    const res = await classifyImage({
      file: sampleFile(),
      imageMeta: { format: 'JPEG', width: 320, height: 240 },
      useMockApi: true,
      scenario: 'high_confidence',
      delayMs: 0,
    })

    expect(res.predicted_category).toBe('battery')
    expect(res.confidence).toBe(0.91)
    expect(res.is_confident).toBe(true)
    expect(res.confidence_threshold).toBe(0.6)
    expect(res.image.filename).toBe('sample.jpg')
    expect(res.recycling_guidance?.category).toBe('battery')
    expect(res.llm_explanation).toBeNull()
  })

  it('handles low-confidence mock prediction and missing optional fields', async () => {
    const res = await classifyImage({
      file: sampleFile(),
      useMockApi: true,
      scenario: 'low_confidence',
      delayMs: 0,
    })

    expect(res.is_confident).toBe(false)
    expect(res.uncertainty_notice).toBeTruthy()
    expect(res.recycling_guidance).toBeNull()
    expect(res.llm_explanation).toBeNull()
  })

  it('rejects malformed responses via schema validation', async () => {
    await expect(
      classifyImage({
        file: sampleFile(),
        useMockApi: true,
        scenario: 'malformed_response',
        delayMs: 0,
      }),
    ).rejects.toMatchObject({
      code: 'malformed_response',
    })
  })

  it('supports request cancellation via AbortController', async () => {
    const controller = new AbortController()
    const promise = classifyImage({
      file: sampleFile(),
      useMockApi: true,
      scenario: 'high_confidence',
      delayMs: 50,
      signal: controller.signal,
    })
    controller.abort()

    await expect(promise).rejects.toMatchObject({
      code: 'request_cancelled',
      isCancelled: true,
    })
  })

  it('maps real backend HTTP 503 classifier_not_configured without falling back to mock', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 503,
        data: {
          error: 'classifier_not_configured',
          message: 'Image classifier is not configured.',
          details: null,
        },
      },
    })

    await expect(
      classifyImage({
        file: sampleFile(),
        useMockApi: false,
      }),
    ).rejects.toMatchObject({
      code: 'classifier_not_configured',
      status: 503,
      isServiceUnavailable: true,
    })

    expect(postSpy).toHaveBeenCalledTimes(1)
    const [url, body] = postSpy.mock.calls[0]
    expect(url).toBe('/api/classify')
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('file')).toBeTruthy()
  })

  it('maps network errors cleanly in real mode', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      message: 'Network Error',
      code: 'ERR_NETWORK',
    })

    await expect(
      classifyImage({
        file: sampleFile(),
        useMockApi: false,
      }),
    ).rejects.toMatchObject({
      code: 'network_error',
      isNetworkError: true,
    })
  })

  it('handles known, unknown, and HTTP 404 recycling guidance lookups', async () => {
    const known = await getRecyclingGuidance('battery', {
      useMockApi: true,
      delayMs: 0,
    })
    expect(known.category).toBe('battery')
    expect(known.is_illustrative).toBe(true)

    await expect(
      getRecyclingGuidance('unknown_xyz', {
        useMockApi: true,
        delayMs: 0,
      }),
    ).rejects.toMatchObject({
      code: 'category_not_found',
      status: 404,
    })

    vi.spyOn(apiClient, 'get').mockRejectedValue({
      response: {
        status: 404,
        data: {
          error: 'category_not_found',
          message: "No recycling guidance found for category 'laptop'.",
          details: { available_categories: ['battery'] },
        },
      },
    })

    await expect(
      getRecyclingGuidance('laptop', { useMockApi: false }),
    ).rejects.toMatchObject({
      code: 'category_not_found',
      status: 404,
    })
  })

  it('preserves valid classification when fallback guidance lookup fails', async () => {
    const outcome = await classifyWithGuidance({
      file: sampleFile(),
      useMockApi: true,
      scenario: 'missing_guidance',
      delayMs: 0,
    })

    expect(outcome.classification.predicted_category).toBe('unmapped_sample_device')
    expect(outcome.classification.is_confident).toBe(true)
    expect(outcome.classification.recycling_guidance).toBeNull()
    expect(outcome.guidanceError).toBeInstanceOf(ApiServiceError)
    expect(outcome.guidanceError.status).toBe(404)
  })

  it('avoids duplicate recycling request when classification already includes guidance', async () => {
    const getSpy = vi.spyOn(apiClient, 'get')
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        predicted_category: 'battery',
        confidence: 0.92,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        uncertainty_method: null,
        model_id: 'mobilenet_v2_ewaste_v1',
        inference_time_ms: 14.5,
        top_predictions: [
          { category: 'battery', confidence: 0.92 },
          { category: 'circuit_board', confidence: 0.05 },
          { category: 'mobile_phone', confidence: 0.03 },
        ],
        image: {
          filename: 'sample.jpg',
          content_type: 'image/jpeg',
          format: 'JPEG',
          width: 100,
          height: 100,
          size_bytes: 500,
        },
        recycling_guidance: {
          category: 'battery',
          description: 'desc',
          recyclability: 'recyclability',
          recycling_recommendation: 'rec',
          disposal_guidance: 'disp',
          safety_precautions: 'safe',
          hazardous_materials: 'haz',
          environmental_impact: 'env',
          is_illustrative: true,
          disclaimer: 'disc',
        },
        llm_explanation: null,
      },
    })

    const outcome = await classifyWithGuidance({
      file: sampleFile(),
      useMockApi: false,
    })

    expect(outcome.classification.model_id).toBe('mobilenet_v2_ewaste_v1')
    expect(outcome.classification.inference_time_ms).toBe(14.5)
    expect(outcome.classification.top_predictions).toHaveLength(3)
    expect(outcome.classification.recycling_guidance.category).toBe('battery')
    expect(outcome.classification.recycling_guidance.hazardous_materials).toBe('haz')
    expect(outcome.classification.recycling_guidance.environmental_impact).toBe('env')
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('fetches and validates real health status', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        status: 'ok',
        app_name: 'AI E-Waste Classification & Recycling Assistant',
        version: '0.1.0',
        integrations: {
          cnn: { configured: false, status: 'not_configured', message: 'no cnn' },
          llm: { configured: false, status: 'not_configured', message: 'no llm' },
        },
      },
    })

    const health = await getHealthStatus({ useMockApi: false })
    expect(health.status).toBe('ok')
    expect(health.integrations.cnn.configured).toBe(false)
  })
})
