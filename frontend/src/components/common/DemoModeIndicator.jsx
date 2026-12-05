import { FlaskConical, Info } from 'lucide-react'
import { getEnvConfig } from '../../utils/env'

export function DemoModeIndicator({ compact = false, className = '' }) {
  const { useMockApi } = getEnvConfig()

  if (!useMockApi) {
    return null
  }

  if (compact) {
    return (
      <div
        role="status"
        aria-label="Demonstration mode active"
        title="AI classification and assistant responses currently use simulated demonstration responses until backend CNN and Gemini integrations are enabled."
        className={`inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/20 bg-[#ECFCCB] px-2.5 py-1 text-xs font-semibold text-[#14532D] ${className}`}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#14532D]" aria-hidden="true" />
        <span>Demo Mode</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      className={`border-b border-[#DCE4DA] bg-[#F1F5EF] text-xs text-[#17211B] ${className}`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center sm:px-6 lg:px-8">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#14532D]" aria-hidden="true" />
        <p className="leading-snug">
          <span className="font-semibold text-[#14532D]">Demo Mode Active:</span>{' '}
          AI classification and assistant features use simulated responses until the backend CNN and Gemini integrations are connected.
        </p>
      </div>
    </div>
  )
}
