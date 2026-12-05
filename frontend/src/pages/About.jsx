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
      'Python 3.11 & FastAPI REST API',
      'Pydantic v2 structured request/response schemas',
      'Uvicorn ASGI server',
      'Pillow (PIL) authoritative image validation',
      'CPCB-aligned JSON recycling knowledge base (21 entries)',
      'Centralized error normalization & CORS controls',
    ],
  },
  {
    title: 'AI / Vision Stack',
    Icon: Cpu,
    items: [
      'Google GenAI SDK (google-genai) with Gemini multimodal vision',
      'Structured JSON identification without fabricated probabilities',
      'Context-aware Gemini Recycling Assistant with chat history',
      'Isolated experimental ONNX Runtime MobileNetV2 (4 synthetic classes)',
      'Earlier MobileNetV2 training experiment retired from production',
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
                Classification Evolution &amp; Vision Methodology
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              During development, our team evaluated an initial MobileNetV2
              experiment (95% original test accuracy, 64.62% external accuracy,
              65.28% macro F1—excluded from production) as well as a third-party
              4-class synthetic ONNX MobileNetV2 model (retained only as an
              isolated experimental option under <code>CLASSIFICATION_MODE=cnn</code>).
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              In production mode (<code>CLASSIFICATION_MODE=vision</code>), the
              backend invokes Google&apos;s pretrained <strong>Gemini</strong>{' '}
              multimodal API (which we integrate via SDK rather than training
              ourselves) to return structured object identification, visible
              condition, non-electronic detection, and uncertainty flags without
              fabricating numerical probabilities.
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
              The conversational assistant connects strictly through the FastAPI
              backend endpoint (<code>POST /api/assistant</code>) so Gemini API
              credentials stay in backend environment variables and are never
              exposed to browser code.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5A50]">
              It receives user questions, recent conversation history, and
              classification metadata from your scan, grounding answers in our
              CPCB-aligned recycling knowledge base without modifying scan
              predictions.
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
                • In production vision mode, uploaded images are transmitted to
                Google&apos;s Gemini API from the backend for classification.
              </li>
              <li>
                • The optional ONNX CNN checkpoint covers only 4 synthetic
                categories and lacks an explicit upstream redistribution license.
              </li>
              <li>
                • Recycling guidance aligns with CPCB E-Waste (Management) Rules
                (India) and must still be checked against local municipal drop-off
                availability.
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
                • Fine-tune a dedicated real-world multi-class CNN on a curated,
                permissively licensed Indian e-waste photograph dataset.
              </li>
              <li>
                • Add verified CPCB/SPCB authorized recycler directory lookup by
                city or PIN code.
              </li>
              <li>
                • Support multi-item bounding-box localization for mixed e-waste
                piles.
              </li>
              <li>
                • Add optional user accounts and cloud-synced disposal logs.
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
