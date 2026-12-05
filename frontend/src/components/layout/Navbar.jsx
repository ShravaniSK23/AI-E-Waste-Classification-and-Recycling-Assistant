import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Camera, Menu, X } from 'lucide-react'
import { NAV_LINKS } from '../../data/landingContent'
import { Button } from '../common/Button'
import { DemoModeIndicator } from '../common/DemoModeIndicator'
import { Logo } from '../common/Logo'
import { MobileMenu } from './MobileMenu'

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE4DA] bg-[#F8FAF7]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-[#14532D] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <DemoModeIndicator />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          aria-label="EcoSort AI Home"
        >
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#ECFDF5] font-semibold text-[#14532D]'
                    : 'font-medium text-[#4A5A50] hover:bg-[#F1F5EF] hover:text-[#17211B]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden xl:block">
            <DemoModeIndicator compact />
          </div>

          <div className="hidden sm:block">
            <Button to="/scan" variant="primary" size="sm">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Scan E-Waste</span>
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE4DA] bg-white text-[#17211B] hover:bg-[#F1F5EF] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  )
}
