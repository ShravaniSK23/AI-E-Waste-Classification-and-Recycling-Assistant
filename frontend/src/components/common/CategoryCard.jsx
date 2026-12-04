import { BatteryCharging, Cable, Cpu, Smartphone } from 'lucide-react'

const CATEGORY_ARTWORK = {
  battery: {
    Icon: BatteryCharging,
    accentBg: 'bg-[#ECFDF5]',
    accentBorder: 'border-[#10B981]/30',
  },
  smartphone: {
    Icon: Smartphone,
    accentBg: 'bg-[#F1F5EF]',
    accentBorder: 'border-[#14532D]/20',
  },
  circuit_board: {
    Icon: Cpu,
    accentBg: 'bg-[#ECFCCB]/70',
    accentBorder: 'border-[#14532D]/20',
  },
  cable_and_charger: {
    Icon: Cable,
    accentBg: 'bg-[#ECFDF5]',
    accentBorder: 'border-[#10B981]/30',
  },
}

export function CategoryCard({ id, name, description, guidanceHint }) {
  const art = CATEGORY_ARTWORK[id] || CATEGORY_ARTWORK.battery
  const { Icon, accentBg, accentBorder } = art

  return (
    <article className="eco-card flex h-full flex-col justify-between p-6 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${accentBg} ${accentBorder} text-[#14532D]`}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <span className="rounded-full border border-[#DCE4DA] bg-[#F8FAF7] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A5A50]">
            Illustrative
          </span>
        </div>

        <h3 className="mt-5 text-lg font-bold text-[#17211B]">{name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#4A5A50]">
          {description}
        </p>
      </div>

      {guidanceHint && (
        <p className="mt-5 rounded-lg border border-[#DCE4DA] bg-[#F8FAF7] px-3 py-2.5 text-xs leading-relaxed text-[#17211B]">
          <span className="font-semibold text-[#14532D]">Sample guidance: </span>
          {guidanceHint}
        </p>
      )}
    </article>
  )
}
