import { MessageSquareText, ScanSearch, ShieldCheck } from 'lucide-react'

const ICON_MAP = {
  ScanSearch,
  MessageSquareText,
  ShieldCheck,
}

export function FeatureCard({ title, description, statusNote, iconName }) {
  const Icon = ICON_MAP[iconName] || ScanSearch

  return (
    <article className="eco-card flex h-full flex-col justify-between p-6 transition-shadow duration-200 hover:shadow-[var(--shadow-elevated)] sm:p-7">
      <div>
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#ECFDF5] text-[#14532D]">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-5 text-lg font-bold text-[#17211B]">{title}</h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[#4A5A50]">
          {description}
        </p>
      </div>
      {statusNote && (
        <div className="mt-6 border-t border-[#DCE4DA] pt-4">
          <p className="text-xs font-medium text-[#14532D]/85">{statusNote}</p>
        </div>
      )}
    </article>
  )
}
