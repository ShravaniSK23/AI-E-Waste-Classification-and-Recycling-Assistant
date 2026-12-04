import { Link } from 'react-router-dom'

const VARIANT_CLASSES = {
  primary:
    'bg-[#14532D] text-white hover:bg-[#166534] border border-[#14532D] shadow-xs',
  accent:
    'bg-[#10B981] text-[#0C361D] font-semibold hover:bg-[#059669] hover:text-white border border-[#10B981]',
  secondary:
    'bg-white text-[#14532D] border border-[#DCE4DA] hover:bg-[#F1F5EF] hover:border-[#14532D]/30',
  outline:
    'bg-transparent text-[#14532D] border border-[#14532D]/30 hover:bg-[#ECFDF5] hover:border-[#14532D]',
  ghost:
    'bg-transparent text-[#17211B] border border-transparent hover:bg-[#F1F5EF]',
}

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs font-semibold rounded-[var(--radius-control)] gap-1.5',
  md: 'px-5 py-2.5 text-sm font-semibold rounded-[var(--radius-control)] gap-2',
  lg: 'px-6 py-3.5 text-base font-semibold rounded-[var(--radius-control)] gap-2.5',
}

export function Button({
  children,
  to,
  href,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8FAF7] disabled:pointer-events-none disabled:opacity-50 cursor-pointer'

  const classes = `${baseClasses} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  )
}
