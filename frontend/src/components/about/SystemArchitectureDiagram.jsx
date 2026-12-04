import {
  ArrowDown,
  ArrowRight,
  Cpu,
  FileText,
  Image as ImageIcon,
  MessageSquareText,
  Recycle,
  Server,
  UploadCloud,
} from 'lucide-react'

const ARCHITECTURE_NODES = [
  {
    id: 'upload',
    title: 'User Image Upload',
    detail: 'JPG, PNG, WEBP or camera',
    status: 'Implemented',
    Icon: UploadCloud,
  },
  {
    id: 'frontend',
    title: 'React Frontend',
    detail: 'Vite + Tailwind + Axios',
    status: 'Implemented',
    Icon: ImageIcon,
  },
  {
    id: 'backend',
    title: 'FastAPI Backend',
    detail: 'Validation & API orchestration',
    status: 'Implemented',
    Icon: Server,
  },
  {
    id: 'cnn',
    title: 'CNN Classification',
    detail: 'MobileNetV2 (ETID dataset)',
    status: 'Pending Integration',
    Icon: Cpu,
  },
  {
    id: 'guidance',
    title: 'Recycling Guidance',
    detail: 'JSON knowledge base lookup',
    status: 'Implemented',
    Icon: Recycle,
  },
  {
    id: 'gemini',
    title: 'Gemini Assistant',
    detail: 'Contextual Q&A via backend',
    status: 'Pending Integration',
    Icon: MessageSquareText,
  },
  {
    id: 'results',
    title: 'User Results',
    detail: 'Category, confidence & care',
    status: 'Implemented',
    Icon: FileText,
  },
]

export function SystemArchitectureDiagram() {
  return (
    <div
      className="eco-card p-5 sm:p-7"
      role="region"
      aria-label="System architecture workflow diagram"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4DA] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#17211B]">
            End-to-End System Architecture Pipeline
          </h3>
          <p className="mt-1 text-xs text-[#4A5A50]">
            Distinguishes components operational in the current codebase from
            external AI/ML integrations pending connection.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#14532D]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Implemented
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-900">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Pending Integration
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {ARCHITECTURE_NODES.map((node, index) => {
          const isPending = node.status === 'Pending Integration'
          const Icon = node.Icon
          return (
            <div key={node.id} className="relative flex flex-col items-stretch">
              <div
                className={`flex h-full flex-col justify-between rounded-xl border p-3.5 ${
                  isPending
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-[#DCE4DA] bg-[#F8FAF7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        isPending
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-[#ECFDF5] text-[#14532D]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {index < ARCHITECTURE_NODES.length - 1 && (
                      <ArrowRight
                        className="hidden h-3.5 w-3.5 text-[#10B981] lg:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-3 text-xs font-bold text-[#17211B]">
                    {node.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#4A5A50]">
                    {node.detail}
                  </p>
                </div>
                <span
                  className={`mt-3 inline-block w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isPending
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-[#ECFDF5] text-[#14532D]'
                  }`}
                >
                  {node.status}
                </span>
              </div>

              {index < ARCHITECTURE_NODES.length - 1 && (
                <div className="flex justify-center py-1 sm:hidden">
                  <ArrowDown
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
