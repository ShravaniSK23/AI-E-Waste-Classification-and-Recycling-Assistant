import { ArrowLeft, Camera, Compass } from 'lucide-react'
import { Button } from '../components/common/Button'
import { PageContainer } from '../components/common/PageContainer'

export function NotFound() {
  return (
    <section className="py-16 sm:py-24">
      <PageContainer>
        <div className="eco-card mx-auto flex max-w-xl flex-col items-center p-8 text-center sm:p-12">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] text-[#14532D]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#10B981]">
            Error 404
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4A5A50] sm:text-base">
            The route you requested does not exist in EcoSort AI. Return to the
            landing page or head to the E-Waste Scanner route.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button to="/" variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </Button>
            <Button to="/scan" variant="secondary" size="md">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Scan E-Waste</span>
            </Button>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}
