import { motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  Compass,
  Info,
  Leaf,
  Recycle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { CategoryCard } from '../components/common/CategoryCard'
import { FeatureCard } from '../components/common/FeatureCard'
import { PageContainer } from '../components/common/PageContainer'
import { SectionHeading } from '../components/common/SectionHeading'
import { HeroIllustration } from '../components/home/HeroIllustration'
import {
  CORE_FEATURES,
  HOW_IT_WORKS_STEPS,
  ILLUSTRATIVE_CATEGORIES,
  SUSTAINABILITY_PILLARS,
} from '../data/landingContent'

const PILLAR_ICONS = {
  Leaf,
  Recycle,
  ShieldAlert,
  Compass,
}

export function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#DCE4DA] bg-[#F8FAF7] py-14 sm:py-20 lg:py-24">
        <PageContainer>
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-semibold text-[#14532D]">
                <Sparkles className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span>EcoSort AI · Smarter Sorting. Greener Tomorrow.</span>
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#17211B] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Turn Electronic Waste Into a{' '}
                <span className="text-[#14532D]">Greener Future.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4A5A50] sm:text-lg">
                Identify electronic waste with AI and discover the right way to
                recycle, reuse and dispose of your electronics responsibly.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button to="/scan" variant="primary" size="lg">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Scan E-Waste</span>
                </Button>
                <Button href="#how-it-works" variant="secondary" size="lg">
                  <span>How It Works</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>

              <p className="mt-6 text-xs leading-relaxed text-[#4A5A50]">
                Built for responsible sorting: combines Gemini multimodal vision
                classification with CPCB-aligned disposal guidance and a
                context-aware recycling assistant.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <HeroIllustration />
            </motion.div>
          </div>
        </PageContainer>
      </section>

      {/* Core Features Section */}
      <section className="py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Platform Capabilities"
            title="Built for accurate sorting and safer disposal"
            subtitle="EcoSort AI connects image classification, contextual recycling assistance, and safety-first disposal instructions into one streamlined workflow."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {CORE_FEATURES.map((feature) => (
              <FeatureCard
                key={feature.id}
                title={feature.title}
                description={feature.description}
                statusNote={feature.statusNote}
                iconName={feature.iconName}
              />
            ))}
          </div>
        </PageContainer>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="border-y border-[#DCE4DA] bg-white py-16 sm:py-20"
      >
        <PageContainer>
          <SectionHeading
            eyebrow="How It Works"
            title="Three steps from electronic clutter to responsible action"
            subtitle="Designed to guide users from a quick photograph to practical recycling and safety recommendations."
            align="center"
          />

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item, idx) => (
              <div
                key={item.step}
                className="relative flex flex-col rounded-[var(--radius-card)] border border-[#DCE4DA] bg-[#F8FAF7] p-6 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#14532D] text-sm font-bold text-[#A3E635]">
                    {item.step}
                  </span>
                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <ArrowRight
                      className="hidden h-5 w-5 text-[#10B981] lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#17211B]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A5A50]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs leading-relaxed text-[#4A5A50]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-[#17211B]">
                Architecture Note:
              </strong>{' '}
              In real API mode, uploaded images are classified via the FastAPI
              backend&apos;s Gemini multimodal pipeline and paired with curated
              CPCB-aligned recycling guidance. Demo Mode remains available for
              offline UI previews.
            </p>
          </div>
        </PageContainer>
      </section>

      {/* Illustrative E-Waste Categories Section */}
      <section className="py-16 sm:py-20">
        <PageContainer>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              eyebrow="Supported Categories"
              title="Core e-waste categories (21 total entries in backend KB)"
              subtitle="Backend guidance spans mobile phones, batteries, chargers, cables, laptops, desktops, displays, printers, appliances, and safe handling for unknown or non-electronic items."
            />
            <div className="rounded-xl border border-[#DCE4DA] bg-white px-4 py-3 text-xs leading-relaxed text-[#4A5A50] lg:max-w-xs">
              <span className="font-semibold text-[#14532D]">
                CPCB-Aligned Guidance:
              </span>{' '}
              Disposal and safety instructions follow India&apos;s CPCB E-Waste
              (Management) Rules and EPR take-back practices.
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ILLUSTRATIVE_CATEGORIES.map((category) => (
              <CategoryCard
                key={category.id}
                id={category.id}
                name={category.name}
                description={category.description}
                guidanceHint={category.guidanceHint}
              />
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Sustainability Section */}
      <section className="border-y border-[#DCE4DA] bg-white py-16 sm:py-20">
        <PageContainer>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Why It Matters"
                title="Responsible e-waste disposal protects ecosystems and communities"
                subtitle="Everyday electronics contain valuable recoverable materials alongside components that require careful handling at end of life."
              />
              <div className="mt-6 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-5">
                <p className="text-sm font-semibold text-[#14532D]">
                  Safety Before Disposal
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A5A50]">
                  Always verify local municipal or certified recycler rules
                  before disposing of batteries, damaged screens, or power
                  hardware.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {SUSTAINABILITY_PILLARS.map((pillar) => {
                const Icon = PILLAR_ICONS[pillar.iconName] || Leaf
                return (
                  <article
                    key={pillar.title}
                    className="rounded-[var(--radius-card)] border border-[#DCE4DA] bg-[#F8FAF7] p-5 sm:p-6"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#ECFDF5] text-[#14532D]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#17211B]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A5A50]">
                      {pillar.description}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Final Call-to-Action Section */}
      <section className="py-16 sm:py-20">
        <PageContainer>
          <div className="rounded-[var(--radius-feature)] border border-[#14532D] bg-[#14532D] px-6 py-12 text-white shadow-[var(--shadow-elevated)] sm:px-12 sm:py-14">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
              <span className="inline-flex items-center rounded-full border border-[#A3E635]/40 bg-[#0C361D] px-3 py-1 text-xs font-semibold text-[#A3E635]">
                Explore the Workflow
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Ready to sort electronics with smarter guidance?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-100 sm:text-base">
                Proceed to the E-Waste Scanner route or explore the assistant
                placeholder as we roll out the upcoming interactive phases.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Button to="/scan" variant="accent" size="lg">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Open E-Waste Scanner</span>
                </Button>
                <Button
                  to="/about"
                  variant="secondary"
                  size="lg"
                >
                  <span>About EcoSort AI</span>
                </Button>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>
    </div>
  )
}
