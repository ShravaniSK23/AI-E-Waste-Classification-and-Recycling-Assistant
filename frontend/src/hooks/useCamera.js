import { useCallback, useEffect, useRef, useState } from 'react'

function mapCameraError(err) {
  const name = err?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera access was denied. Allow camera permission in your browser settings or upload an image file instead.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera device was detected on this device. Please upload an image file instead.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your camera appears to be in use by another application. Close the other app or upload an image file.'
  }
  if (name === 'OverconstrainedError') {
    return 'Could not initialize the requested camera mode. Please try file upload instead.'
  }
  return 'Unable to access the camera right now. Please upload an image file instead.'
}

export function stopMediaStream(stream) {
  if (!stream || typeof stream.getTracks !== 'function') return
  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // Ignore track stop errors during cleanup.
    }
  }
}

export function useCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | requesting | active | error
  const [error, setError] = useState(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      stopMediaStream(streamRef.current)
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setStatus('idle')
  }, [])

  useEffect(() => {
    if (status === 'active' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      if (typeof videoRef.current.play === 'function') {
        videoRef.current.play().catch(() => {})
      }
    }
  }, [status])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        stopMediaStream(streamRef.current)
        streamRef.current = null
      }
    }
  }, [])

  const startCamera = useCallback(async () => {
    setError(null)

    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      const msg =
        'Camera capture requires a secure HTTPS or localhost connection. Please upload an image file instead.'
      setError(msg)
      setStatus('error')
      return false
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      const msg =
        'Camera capture is not supported in this browser. Please upload an image file instead.'
      setError(msg)
      setStatus('error')
      return false
    }

    if (streamRef.current) {
      stopMediaStream(streamRef.current)
      streamRef.current = null
    }

    setStatus('requesting')

    try {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch (constraintErr) {
        if (constraintErr?.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          })
        } else {
          throw constraintErr
        }
      }

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setStatus('active')
      return true
    } catch (err) {
      setError(mapCameraError(err))
      setStatus('error')
      return false
    }
  }, [])

  const capturePhoto = useCallback(() => {
    const video = videoRef.current
    if (!video || status !== 'active') {
      return Promise.resolve(null)
    }

    const width = video.videoWidth || 640
    const height = video.videoHeight || 480
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) {
      setError('Could not capture a frame from the camera.')
      return Promise.resolve(null)
    }

    context.drawImage(video, 0, 0, width, height)

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError('Failed to encode captured camera image.')
            resolve(null)
            return
          }
          const capturedFile = new File([blob], `ewaste-capture-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          })
          stopCamera()
          resolve(capturedFile)
        },
        'image/jpeg',
        0.92,
      )
    })
  }, [status, stopCamera])

  return {
    videoRef,
    status,
    error,
    isActive: status === 'active',
    isRequesting: status === 'requesting',
    startCamera,
    stopCamera,
    capturePhoto,
    clearError: () => setError(null),
  }
}
