import { Cpu, Leaf, ShieldCheck } from 'lucide-react'

export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="eco-card overflow-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#DCE4DA] pb-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            <span className="text-xs font-semibold tracking-wide text-[#14532D]">
              VISION CLASSIFICATION PIPELINE
            </span>
          </div>
          <span className="rounded-full border border-[#DCE4DA] bg-[#F8FAF7] px-2.5 py-0.5 text-[11px] font-medium text-[#4A5A50]">
            Architecture Preview
          </span>
        </div>

        <div className="mt-5 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
          <svg
            viewBox="0 0 420 250"
            className="h-auto w-full"
            role="img"
            aria-label="Illustration of an electronic circuit board and battery being analyzed by computer vision scanning frames for recycling guidance"
          >
            {/* Subtle grid lines */}
            <g stroke="#DCE4DA" strokeWidth="1" opacity="0.65">
              <line x1="0" y1="50" x2="420" y2="50" />
              <line x1="0" y1="100" x2="420" y2="100" />
              <line x1="0" y1="150" x2="420" y2="150" />
              <line x1="0" y1="200" x2="420" y2="200" />
              <line x1="84" y1="0" x2="84" y2="250" />
              <line x1="168" y1="0" x2="168" y2="250" />
              <line x1="252" y1="0" x2="252" y2="250" />
              <line x1="336" y1="0" x2="336" y2="250" />
            </g>

            {/* Circuit Board Illustration */}
            <rect
              x="74"
              y="44"
              width="172"
              height="162"
              rx="14"
              fill="#14532D"
            />
            <rect
              x="86"
              y="56"
              width="148"
              height="138"
              rx="8"
              fill="#166534"
              stroke="#10B981"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />

            {/* PCB traces */}
            <path
              d="M106 86 H140 V110 M106 160 H134 V136 M214 90 H182 V114 M214 158 H178 V138"
              stroke="#A3E635"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="106" cy="86" r="4" fill="#A3E635" />
            <circle cx="106" cy="160" r="4" fill="#A3E635" />
            <circle cx="214" cy="90" r="4" fill="#A3E635" />
            <circle cx="214" cy="158" r="4" fill="#A3E635" />

            {/* Processor chip */}
            <rect
              x="136"
              y="102"
              width="48"
              height="48"
              rx="6"
              fill="#0C361D"
              stroke="#10B981"
              strokeWidth="2"
            />
            <rect x="148" y="114" width="24" height="24" rx="3" fill="#10B981" />

            {/* Detection bounding corners */}
            <path
              d="M58 58 V34 H82 M238 34 H262 V58 M58 192 V216 H82 M238 216 H262 V192"
              stroke="#10B981"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Connecting arrow to guidance card */}
            <path
              d="M268 125 H298"
              stroke="#14532D"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            <polygon points="296,119 306,125 296,131" fill="#14532D" />

            {/* Output leaf / sorting node card */}
            <rect
              x="310"
              y="58"
              width="90"
              height="134"
              rx="12"
              fill="#FFFFFF"
              stroke="#DCE4DA"
              strokeWidth="1.5"
            />
            <circle cx="355" cy="96" r="22" fill="#ECFDF5" />
            <path
              d="M367 84C357 84 347 90 344 100C342.8 104.5 345.8 108.5 350.5 108C360 107 367 97.5 367 84Z"
              fill="#10B981"
            />
            <path
              d="M346 106C350 99 356 94 364 88"
              stroke="#14532D"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect x="326" y="132" width="58" height="8" rx="4" fill="#14532D" />
            <rect x="330" y="148" width="50" height="6" rx="3" fill="#DCE4DA" />
            <rect x="326" y="162" width="58" height="6" rx="3" fill="#A3E635" />
          </svg>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-left">
          <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-3">
            <Cpu className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-semibold text-[#17211B]">
              Image Input
            </p>
            <p className="mt-0.5 text-[11px] text-[#4A5A50]">
              JPG, PNG, WEBP
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-3">
            <Leaf className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-semibold text-[#17211B]">
              CNN Classifier
            </p>
            <p className="mt-0.5 text-[11px] text-[#4A5A50]">
              MobileNetV2 ready
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-3">
            <ShieldCheck className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-semibold text-[#17211B]">
              Safe Guidance
            </p>
            <p className="mt-0.5 text-[11px] text-[#4A5A50]">
              Disposal &amp; care
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
