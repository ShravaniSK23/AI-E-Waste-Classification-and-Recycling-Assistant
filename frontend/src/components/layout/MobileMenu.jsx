import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Camera, X } from 'lucide-react'
import { NAV_LINKS } from '../../data/landingContent'
import { Button } from '../common/Button'
import { DemoModeIndicator } from '../common/DemoModeIndicator'

export function MobileMenu({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) {
    return null
  }

  return (
    <div
      id="mobile-navigation"
      className="border-t border-[#DCE4DA] bg-white lg:hidden"
      role="region"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
        <div className="mb-2 flex items-center justify-between">
          <DemoModeIndicator compact />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE4DA] text-[#17211B] hover:bg-[#F1F5EF]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Mobile links">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#ECFDF5] font-semibold text-[#14532D]'
                    : 'text-[#17211B] hover:bg-[#F1F5EF]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-3 border-t border-[#DCE4DA] pt-3">
          <Button
            to="/scan"
            onClick={onClose}
            variant="primary"
            size="md"
            className="w-full"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Scan E-Waste</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
