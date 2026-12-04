import { Inbox } from 'lucide-react'
import { Button } from './Button'

export function EmptyState({
  icon: CustomIcon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  className = '',
}) {
  const Icon = CustomIcon || Inbox

  return (
    <div
      className={`eco-card flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#DCE4DA] bg-[#F1F5EF] text-[#14532D]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-[#17211B]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#4A5A50]">
          {description}
        </p>
      )}
      {(actionTo || onAction) && actionLabel && (
        <div className="mt-6">
          <Button to={actionTo} onClick={onAction} variant="primary" size="md">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
