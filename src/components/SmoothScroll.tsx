import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis'

interface SmoothScrollProps {
  enabled: boolean
  children: ReactNode
}

/**
 * Activates Lenis smooth scroll on public marketing surfaces (Landing Page).
 * Interactive app routes (Discover, Onboarding, Admin) run native scroll.
 */
export function SmoothScroll({ enabled, children }: SmoothScrollProps) {
  useEffect(() => {
    if (!enabled) return

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      prevent: (node) => node.closest('[data-lenis-prevent]') !== null,
    })

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = window.requestAnimationFrame(raf)
    }
    rafId = window.requestAnimationFrame(raf)

    return () => {
      window.cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [enabled])

  return <>{children}</>
}
