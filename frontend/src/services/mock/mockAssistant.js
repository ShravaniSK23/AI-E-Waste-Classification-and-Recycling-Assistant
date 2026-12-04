import { ApiServiceError } from '../apiErrors'
import { validateAssistantResponse } from '../responseValidators'
import { MOCK_RECYCLING_ENTRIES, normalizeCategoryKey } from './mockRecycling'

function waitWithAbort(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new ApiServiceError({
          message: 'The assistant request was cancelled.',
          code: 'request_cancelled',
          isCancelled: true,
        }),
      )
      return
    }
    const timer = setTimeout(resolve, delayMs)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(
          new ApiServiceError({
            message: 'The assistant request was cancelled.',
            code: 'request_cancelled',
            isCancelled: true,
          }),
        )
      },
      { once: true },
    )
  })
}

function buildContextGuidedAnswer(question, predictedCategory, recyclingContext) {
  const q = question.toLowerCase()
  const catKey = normalizeCategoryKey(predictedCategory)
  const guidanceEntry =
    (recyclingContext && typeof recyclingContext === 'object' && recyclingContext) ||
    MOCK_RECYCLING_ENTRIES[catKey] ||
    null

  if (q.includes('damaged') || q.includes('swollen') || q.includes('safe') || q.includes('precaution')) {
    if (guidanceEntry?.safety_precautions) {
      return `For ${guidanceEntry.category || predictedCategory || 'this item'}, prioritize safety first:\n\n• Safety Precautions: ${guidanceEntry.safety_precautions}\n• Disposal Guidance: ${guidanceEntry.disposal_guidance || 'Check local hazardous or certified e-waste collection rules.'}\n\nNote: This is illustrative demonstration guidance, not an official Gemini API response.`
    }
    return 'Damaged electronics—especially lithium-ion batteries—should never be punctured, crushed, or placed in household trash. Store damaged items in a cool, non-flammable container away from combustibles and contact a local hazardous waste or certified e-waste facility.\n\nNote: This is a simulated demonstration response.'
  }

  if (q.includes('before recycling') || q.includes('data') || q.includes('reset') || q.includes('phone') || q.includes('smartphone')) {
    const phone = MOCK_RECYCLING_ENTRIES.smartphone
    return `Before recycling a smartphone or mobile device:\n\n• Back up important photos and files, sign out of accounts, and perform a factory reset.\n• Remove any SIM or external memory cards.\n• ${phone.recycling_recommendation}\n• Safety note: ${phone.safety_precautions}\n\nNote: Simulated demonstration guidance based on illustrative backend data.`
  }

  if (q.includes('battery')) {
    const battery = MOCK_RECYCLING_ENTRIES.battery
    return `Recommended handling for spent batteries:\n\n• Recycling: ${battery.recycling_recommendation}\n• Disposal: ${battery.disposal_guidance}\n• Safety: ${battery.safety_precautions}\n\nNote: Simulated demonstration guidance — verify local universal/hazardous waste rules before disposal.`
  }

  if (q.includes('cable') || q.includes('charger') || q.includes('cord') || q.includes('wire')) {
    const cable = MOCK_RECYCLING_ENTRIES.cable_and_charger
    return `Yes, cables and chargers can typically be recycled through specialized electronics collection streams:\n\n• Recycling: ${cable.recycling_recommendation}\n• Disposal: ${cable.disposal_guidance}\n• Safety: ${cable.safety_precautions}\n\nNote: Simulated demonstration guidance.`
  }

  if (q.includes('circuit') || q.includes('board') || q.includes('pcb')) {
    const board = MOCK_RECYCLING_ENTRIES.circuit_board
    return `Handling printed circuit boards:\n\n• Recycling: ${board.recycling_recommendation}\n• Disposal: ${board.disposal_guidance}\n• Safety: ${board.safety_precautions}\n\nNote: Simulated demonstration guidance.`
  }

  if (q.includes('harmful') || q.includes('why') || q.includes('household waste') || q.includes('trash')) {
    return 'Electronic waste should be kept out of regular household trash and standard curbside bins because:\n\n• Batteries and certain internal components can pose fire hazards or leach harmful substances into soil and water.\n• Circuit boards, wiring, and housings contain recoverable metals and plastics that certified recyclers can reclaim.\n• Loose cables can tangle sorting equipment at standard recycling plants.\n\nNote: Simulated demonstration guidance.'
  }

  if (guidanceEntry) {
    return `Here is illustrative guidance related to ${guidanceEntry.category || predictedCategory}:\n\n• Recycling Recommendation: ${guidanceEntry.recycling_recommendation || 'Deliver to a certified e-waste collection point.'}\n• Disposal Guidance: ${guidanceEntry.disposal_guidance || 'Keep separate from municipal household waste.'}\n• Safety Precautions: ${guidanceEntry.safety_precautions || 'Handle carefully and avoid breaking open sealed components.'}\n\nNote: Simulated demonstration response.`
  }

  return 'To dispose of electronic waste responsibly: keep batteries, devices, cables, and circuit boards out of household trash, back up and wipe personal data on storage devices, and drop items off at a certified e-waste recycler or manufacturer take-back bin.\n\nNote: Simulated demonstration response (Gemini backend integration is pending).'
}

export async function mockAskAssistant(
  { question, predicted_category = null, recycling_context = null },
  { signal, scenario = 'default', delayMs = 400 } = {},
) {
  await waitWithAbort(delayMs, signal)

  if (scenario === 'service_unavailable') {
    throw new ApiServiceError({
      message:
        'The backend Gemini assistant is not configured yet (simulated HTTP 503).',
      code: 'llm_not_configured',
      status: 503,
      isServiceUnavailable: true,
    })
  }

  if (scenario === 'network_error') {
    throw new ApiServiceError({
      message: 'Simulated network failure while contacting the assistant API.',
      code: 'network_error',
      isNetworkError: true,
    })
  }

  if (scenario === 'malformed_response') {
    return validateAssistantResponse({ invalid: true })
  }

  const answer = buildContextGuidedAnswer(
    question,
    predicted_category,
    recycling_context,
  )

  return validateAssistantResponse({
    answer,
    predicted_category: predicted_category || null,
    provider: 'demo-simulator',
    model: 'illustrative-guidance-responder',
    note: 'Simulated Demo Mode response (not generated by Gemini). Verify disposal instructions against local regulations.',
  })
}
