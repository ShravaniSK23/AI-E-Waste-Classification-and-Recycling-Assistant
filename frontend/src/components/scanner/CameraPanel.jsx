import { Camera, RefreshCw, X } from 'lucide-react'
import { Button } from '../common/Button'
import { ErrorMessage } from '../common/ErrorMessage'
import { LoadingSpinner } from '../common/LoadingSpinner'

export function CameraPanel({
  videoRef,
  status,
  error,
  onCapture,
  onCancel,
  onRetry,
}) {
  if (status === 'idle') {
    return null
  }

  return (
    <div
      className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 sm:p-5"
      aria-label="Camera capture workspace"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#DCE4DA] pb-3">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#17211B]">Camera Capture</h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close camera"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE4DA] bg-white text-[#17211B] hover:bg-[#F1F5EF]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {status === 'requesting' && (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 py-8 text-center">
          <LoadingSpinner label="Requesting camera permission..." />
          <p className="text-xs text-[#4A5A50]">
            Please respond to your browser&apos;s camera access prompt.
          </p>
        </div>
      )}

      {status === 'error' && error && (
        <div className="mt-4 space-y-3">
          <ErrorMessage title="Camera Unavailable" message={error} />
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Camera</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <span>Use File Upload Instead</span>
            </Button>
          </div>
        </div>
      )}

      {status === 'active' && (
        <div className="mt-4 space-y-4">
          <div className="overflow-hidden rounded-xl border border-[#DCE4DA] bg-[#0C361D]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="aspect-video w-full object-cover"
              aria-label="Live camera preview"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#4A5A50]">
              Center a single electronic item in good lighting before capturing.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" size="sm" onClick={onCancel}>
                <span>Cancel</span>
              </Button>
              <Button variant="primary" size="sm" onClick={onCapture}>
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Capture Photo</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
