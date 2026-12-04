import {
  Camera,
  Cpu,
  Database,
  Leaf,
  MessageSquareText,
  Server,
  ShieldAlert,
} from 'lucide-react'
import { SystemArchitectureDiagram } from '../components/about/SystemArchitectureDiagram'
import { Button } from '../components/common/Button'
import { PageContainer } from '../components/common/PageContainer'
import { SectionHeading } from '../components/common/SectionHeading'

const OBJECTIVES = [
  'Provide a fast, accessible web interface for uploading or capturing photos of discarded electronic items.',
  'Validate uploaded images cleanly before running classification and surfacing confidence-aware predictions.',
  'Deliver clear recycling recommendations, disposal instructions, and safety precautions per item category.',
  'Offer an optional AI assistant capable of answering contextual follow-up questions without altering model classifications.',
]

const STACK_SECTIONS = [
  {
    title: 'Frontend Stack',
    Icon: Camera,
    items: [
      'React.js & JavaScript (ES6+)',
      'Vite development server & production bundler',
      'Tailwind CSS v4 design tokens',
      'React Router DOM for multi-page navigation',
      'Axios HTTP client with AbortController cancellation',
      'Recharts for dynamic local history analytics',
      'Lucide React icons & Framer Motion',
    ],
  },
  {
    title: 'Backend Stack',
    Icon: Server,
    items: [
      'Python & FastAPI REST API',
      'Pydantic request/response schemas',
      'Uvicorn ASGI server',
      'Pillow (PIL) authoritative image validation',
      'JSON knowledge base for illustrative guidance',
      'Centralized error normalization & CORS controls',
    ],
  },
  {
    title: 'AI / ML Stack (Planned Integration)',
    Icon: Cpu,
    items: [
      'Convolutional Neural Network (MobileNetV2)',
      'TensorFlow & Keras transfer learning pipeline',
      'ETID / e-waste image classification dataset',
      'Confidence thresholding for uncertain predictions',
      'Gemini LLM integration via backend /api/assistant',
    ],
  },
]

export function About() {
  return (
    <section className="py-12 sm:py-16">
      <PageContainer className="space-y-14">
        {/* Intro */}
        <div className="max-w-3xl">
          <SectionHeading
            eyebrow="About EcoSort AI"
            title="AI E-Waste Classification & Recycling Assistant"
            subtitle="EcoSort AI (Smarter Sorting. Greener Tomorrow.) is an academic engineering project combining computer vision, structured recycling guidance, and an optional conversational assistant to make electronic waste disposal safer and clearer."
          />
        </div>

        {/* Problem Statement & Objectives */}
        <div className="grid gap-6 lg:grid-cols-12">
          <article className="eco-card p-6 sm:p-7 lg:col-span-6">
            <h2 className="text-lg font-bold text-[#17211B]">
              Electronic Waste Problem Statement
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              Discarded consumer electronics—such as batteries, smartphones,
              printed circuit boards, cables, and adapters—are frequently mixed
              into household trash or regular curbside bins because users lack
              quick, reliable guidance on what an item is and how to dispose of
              it safely.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              Improper disposal increases fire risks from damaged batteries,
              contributes to environmental contamination, and prevents valuable
              electronic materials from entering certified recovery streams.
            </p>
          </article>

          <article className="eco-card p-6 sm:p-7 lg:col-span-6">
            <h2 className="text-lg font-bold text-[#17211B]">
              Project Objectives &amp; Proposed Solution
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#4A5A50]">
              {OBJECTIVES.map((obj) => (
                <li key={obj} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]"
                    aria-hidden="true"
                  />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* Visual System Architecture Diagram */}
        <SystemArchitectureDiagram />

        {/* Methodology: Computer Vision + Gemini Assistant */}
        <div className="grid gap-6 lg:grid-cols-2">
          <article className="eco-card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#17211B]">
                Computer Vision Methodology (CNN &amp; MobileNetV2)
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              The planned vision pipeline uses a Convolutional Neural Network
              (CNN) built with <strong>MobileNetV2</strong> via TensorFlow and
              Keras using <strong>transfer learning</strong> on the{' '}
              <strong>ETID</strong> e-waste image dataset.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              Once trained externally and connected to the FastAPI backend,
              predictions are evaluated against a configurable confidence
              threshold (<code>0.60</code> default). Low-confidence outputs
              explicitly warn the user rather than presenting uncertain labels
              as definitive.
            </p>
          </article>

          <article className="eco-card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <MessageSquareText
                className="h-5 w-5 text-[#14532D]"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-[#17211B]">
                Gemini-Based Recycling Assistant
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              The optional assistant connects strictly through the FastAPI
              backend endpoint (<code>POST /api/assistant</code>) so API keys
              are never exposed in browser code.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              The assistant receives individual user questions along with
              optional predicted category and recycling guidance context. By
              architectural rule, Gemini responses provide explanatory support
              only and never overwrite a valid CNN classification result.
            </p>
          </article>
        </div>

        {/* Technology Stack */}
        <div>
          <SectionHeading
            eyebrow="Technology Stack"
            title="Modular Architecture Across Frontend, Backend, and ML"
          />
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {STACK_SECTIONS.map(({ title, Icon, items }) => (
              <article key={title} className="eco-card p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] text-[#14532D]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#17211B]">
                  {title}
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4A5A50]">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        {/* Sustainability, Limitations & Future Improvements */}
        <div className="grid gap-6 lg:grid-cols-3">
          <article className="eco-card p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#14532D]">
              <Leaf className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
              <h2>Sustainability Contribution</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              Encourages safer handling of hazardous cells and components,
              reduces accidental curbside contamination, and guides users toward
              reuse, manufacturer take-back, and certified electronics
              recyclers.
            </p>
          </article>

          <article className="eco-card p-6">
            <div className="flex items-center gap-2 text-base font-bold text-amber-900">
              <ShieldAlert
                className="h-5 w-5 text-amber-700"
                aria-hidden="true"
              />
              <h2>Current Limitations</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4A5A50]">
              <li>
                • CNN model and Gemini provider are currently unconfigured on
                the backend (returning HTTP 503 in real API mode).
              </li>
              <li>
                • Demo Mode uses deterministic simulated responses and does not
                inspect image pixels.
              </li>
              <li>
                • Recycling guidance JSON entries are illustrative samples and
                must be verified against local regulations.
              </li>
              <li>
                • Local scan history is stored per-browser in{' '}
                <code>localStorage</code> without cloud sync.
              </li>
            </ul>
          </article>

          <article className="eco-card p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#14532D]">
              <Database className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
              <h2>Future Improvements</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4A5A50]">
              <li>
                • Connect the trained MobileNetV2 model weights and align final
                ETID dataset categories.
              </li>
              <li>
                • Enable backend Gemini integration for live contextual Q&amp;A.
              </li>
              <li>
                • Add optional class probability distributions or Grad-CAM
                explainability if officially supported by future backend schemas.
              </li>
              <li>
                • Integrate region-specific certified e-waste drop-off
                directories.
              </li>
            </ul>
          </article>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button to="/scan" variant="primary" size="md">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Try the E-Waste Scanner</span>
          </Button>
          <Button to="/dashboard" variant="secondary" size="md">
            <span>View Analytics Dashboard</span>
          </Button>
        </div>
      </PageContainer>
    </section>
  )
}
