import { ApiServiceError } from '../apiErrors'
import { validateRecyclingGuidanceResponse } from '../responseValidators'

const ILLUSTRATIVE_DISCLAIMER =
  'These entries are illustrative examples only. Categories will be aligned with the trained CNN model classes later. All recycling, disposal, and safety instructions must be verified against local regulations before deployment.'

export const MOCK_RECYCLING_ENTRIES = {
  battery: {
    category: 'battery',
    description:
      'Illustrative sample entry for portable electronic batteries (e.g., rechargeable or single-use cells).',
    recycling_recommendation:
      'Take spent batteries to a designated battery drop-off bin or certified e-waste collection point rather than household trash.',
    disposal_guidance:
      'Keep batteries separate from general municipal waste and follow local hazardous or universal waste collection rules.',
    safety_precautions:
      'Illustrative guidance only: avoid crushing, puncturing, or exposing batteries to high heat; tape terminals if recommended by local collection guidelines.',
    is_illustrative: true,
    disclaimer: ILLUSTRATIVE_DISCLAIMER,
  },
  smartphone: {
    category: 'smartphone',
    description:
      'Illustrative sample entry for handheld mobile devices and phones.',
    recycling_recommendation:
      'Consider manufacturer take-back programs, certified electronics recyclers, or device reuse programs if functional.',
    disposal_guidance:
      'Back up and factory-reset personal data before drop-off, and check whether the battery is removable per local recycler rules.',
    safety_precautions:
      'Illustrative guidance only: do not attempt to pry out swollen or damaged internal batteries; handle damaged screens carefully.',
    is_illustrative: true,
    disclaimer: ILLUSTRATIVE_DISCLAIMER,
  },
  circuit_board: {
    category: 'circuit_board',
    description:
      'Illustrative sample entry for printed circuit boards and internal electronic assemblies.',
    recycling_recommendation:
      'Deliver to a certified e-waste recycler equipped for component and metal recovery.',
    disposal_guidance:
      'Do not place in regular curbside recycling or landfill bins.',
    safety_precautions:
      'Illustrative guidance only: avoid breaking, burning, or sanding boards to prevent exposure to sharp edges or hazardous materials.',
    is_illustrative: true,
    disclaimer: ILLUSTRATIVE_DISCLAIMER,
  },
  cable_and_charger: {
    category: 'cable_and_charger',
    description:
      'Illustrative sample entry for power adapters, USB cords, and external cables.',
    recycling_recommendation:
      'Drop off at electronics retail recycling bins or municipal e-waste collection events.',
    disposal_guidance:
      'Bundle cords neatly and keep them out of standard household plastic recycling streams where they can tangle sorting machinery.',
    safety_precautions:
      'Illustrative guidance only: unplug and inspect for frayed wiring before handling; discontinue use of damaged adapters.',
    is_illustrative: true,
    disclaimer: ILLUSTRATIVE_DISCLAIMER,
  },
}

export function normalizeCategoryKey(category) {
  return String(category || '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_')
}

export async function mockGetRecyclingGuidance(
  category,
  { signal, scenario = 'default', delayMs = 150 } = {},
) {
  await new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new ApiServiceError({
          message: 'The request was cancelled.',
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
            message: 'The request was cancelled.',
            code: 'request_cancelled',
            isCancelled: true,
          }),
        )
      },
      { once: true },
    )
  })

  if (scenario === 'network_error') {
    throw new ApiServiceError({
      message: 'Simulated network error while retrieving recycling guidance.',
      code: 'network_error',
      isNetworkError: true,
    })
  }

  if (scenario === 'malformed_response') {
    return validateRecyclingGuidanceResponse({ invalid: true })
  }

  const normalized = normalizeCategoryKey(category)
  const entry = MOCK_RECYCLING_ENTRIES[normalized]
  if (!entry) {
    throw new ApiServiceError({
      message: `No recycling guidance found for category '${category}'.`,
      code: 'category_not_found',
      status: 404,
      details: {
        available_categories: Object.keys(MOCK_RECYCLING_ENTRIES),
      },
    })
  }

  return validateRecyclingGuidanceResponse(entry)
}
