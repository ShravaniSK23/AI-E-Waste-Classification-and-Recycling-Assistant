export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className = '',
}) {
  const alignment =
    align === 'center' ? 'mx-auto text-center items-center' : 'text-left items-start'

  return (
    <div className={`flex max-w-2xl flex-col gap-3 ${alignment} ${className}`}>
      {eyebrow && (
        <span className="inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
          {eyebrow}
        </span>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-[#17211B] sm:text-3xl lg:text-[2.125rem] lg:leading-[1.18]">
        {title}
      </h2>
      {subtitle && (
        <p className="text-base leading-relaxed text-[#4A5A50] sm:text-[1.0625rem]">
          {subtitle}
        </p>
      )}
    </div>
  )
}
