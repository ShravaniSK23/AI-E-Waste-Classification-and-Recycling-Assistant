import { AlertCircle } from 'lucide-react'
import { Button } from './Button'

export function ErrorMessage({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try Again',
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`rounded-[var(--radius-card)] border border-red-200 bg-red-50/80 p-4 text-left ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
          aria-hidden="true"
        />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          {message && (
            <p className="mt-1 text-sm leading-relaxed text-red-800">{message}</p>
          )}
          {onRetry && (
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                {retryLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
