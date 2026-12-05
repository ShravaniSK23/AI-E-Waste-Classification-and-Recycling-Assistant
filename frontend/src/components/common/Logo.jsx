export function Logo({ showTagline = false, size = 'md', className = '' }) {
  const markSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        className={`${markSize} shrink-0`}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label="EcoSort AI emblem"
      >
        <rect width="64" height="64" rx="16" fill="#14532D" />
        <path
          d="M46 18C34 18 22 25 19 37C17.5 42.5 21 47 26.5 46.5C38 45.5 46 34 46 18Z"
          fill="#10B981"
        />
        <path
          d="M21 44C26 36 33 30 43 23"
          stroke="#F8FAF7"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <circle cx="29" cy="34" r="3" fill="#A3E635" />
        <circle cx="37" cy="27" r="2.5" fill="#A3E635" />
        <path
          d="M15 24C17.5 17.5 23.5 13 31 12.5"
          stroke="#A3E635"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M49 38C46.5 44.5 40.5 49.5 33 50.5"
          stroke="#A3E635"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-[#14532D] sm:text-lg">
          EcoSort <span className="text-[#10B981]">AI</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-[#4A5A50]">
            Smarter Sorting. Greener Tomorrow.
          </span>
        )}
      </span>
    </span>
  )
}
