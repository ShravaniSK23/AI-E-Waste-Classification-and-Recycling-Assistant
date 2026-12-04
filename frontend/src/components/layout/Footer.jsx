import { Link } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import { NAV_LINKS } from '../../data/landingContent'
import { Logo } from '../common/Logo'
import { PageContainer } from '../common/PageContainer'

export function Footer() {
  return (
    <footer className="border-t border-[#DCE4DA] bg-white">
      <PageContainer className="py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              <Logo showTagline />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4A5A50]">
              AI E-Waste Classification &amp; Recycling Assistant designed to help
              identify discarded electronics and surface safe, responsible
              disposal guidance.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#DCE4DA] bg-[#F8FAF7] px-3 py-1.5 text-xs font-medium text-[#14532D]">
              <Leaf className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span>Academic Engineering Project · Frontend Demo Build</span>
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-[#4A5A50] transition-colors hover:text-[#14532D]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
              Responsible E-Waste Commitment
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#4A5A50]">
              Always follow local municipal or certified e-waste collection
              guidelines before discarding batteries, devices, or circuit
              components. Illustrative guidance shown during development must
              not replace certified hazardous-waste instructions.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#DCE4DA] pt-6 text-xs text-[#4A5A50] sm:flex-row sm:items-center sm:justify-between">
          <p>
            EcoSort AI — AI E-Waste Classification &amp; Recycling Assistant
          </p>
          <p>Smarter Sorting. Greener Tomorrow.</p>
        </div>
      </PageContainer>
    </footer>
  )
}
