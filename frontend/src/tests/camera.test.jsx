import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCamera } from '../hooks/useCamera'

describe('useCamera hook', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('handles camera permission denied cleanly', async () => {
    const err = new Error('Permission denied')
    err.name = 'NotAllowedError'

    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockRejectedValue(err),
      },
    })

    const { result } = renderHook(() => useCamera())

    let started
    await act(async () => {
      started = await result.current.startCamera()
    })

    expect(started).toBe(false)
    expect(result.current.status).toBe('error')
    expect(result.current.error).toMatch(/camera access was denied/i)
  })

  it('stops all MediaStream tracks on cancel and unmount', async () => {
    const trackStop = vi.fn()
    const fakeStream = {
      getTracks: () => [{ stop: trackStop }],
    }

    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue(fakeStream),
      },
    })

    const { result, unmount } = renderHook(() => useCamera())

    await act(async () => {
      const ok = await result.current.startCamera()
      expect(ok).toBe(true)
    })

    expect(result.current.isActive).toBe(true)

    act(() => {
      result.current.stopCamera()
    })

    expect(trackStop).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('idle')

    // Re-activate and verify cleanup on unmount
    await act(async () => {
      await result.current.startCamera()
    })
    unmount()
    expect(trackStop).toHaveBeenCalledTimes(2)
  })
})
