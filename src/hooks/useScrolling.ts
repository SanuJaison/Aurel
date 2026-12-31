import { useEffect } from 'react'
import type { Prefs } from '../core'

// Smooth the discrete steps of a mouse wheel. Trackpads and touch already have momentum.
export function useScrolling({ smooth, motion }: Prefs) {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const jobs = new Map<Element, { frame: number; target: number }>()
    function cancel(el: Element) {
      const job = jobs.get(el)
      if (job) {
        cancelAnimationFrame(job.frame)
        jobs.delete(el)
      }
    }
    function stop() {
      jobs.forEach((_, el) => cancel(el))
    }
    function wheel(event: WheelEvent) {
      if (
        !smooth ||
        motion === 'Reduced' ||
        (motion === 'System' && reduced.matches) ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented ||
        !event.deltaY ||
        event.deltaX ||
        !(event.target instanceof Element)
      )
        return
      if (!event.deltaMode && (Math.abs(event.deltaY) < 50 || !Number.isInteger(event.deltaY))) {
        stop()
        return
      }
      let node: Element | null = event.target
      let horizontal = false
      const root = document.scrollingElement
      while (node && node !== root) {
        if (node.matches('input,textarea,video,[contenteditable]')) return
        if (node.matches('.tabs') && node.scrollWidth > node.clientWidth) {
          const atEdge =
            event.deltaY < 0
              ? node.scrollLeft <= 0
              : node.scrollLeft + node.clientWidth >= node.scrollWidth - 1
          if (!atEdge) {
            horizontal = true
            break
          }
        }
        if (
          node.scrollHeight > node.clientHeight &&
          /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)
        )
          break
        if (node.matches('.popup,dialog,.rail-scroll')) return
        node = node.parentElement
      }
      if (!node || (node === root && document.querySelector('dialog[open],.expanded'))) return
      const el = node
      const max = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
      const start = horizontal ? el.scrollLeft : el.scrollTop
      const delta =
        event.deltaY * (event.deltaMode === 1 ? 19 : event.deltaMode === 2 ? el.clientHeight : 1)
      const previous = jobs.get(el)
      const base = previous && (previous.target - start) * delta > 0 ? previous.target : start
      const target = Math.max(0, Math.min(max, base + delta))
      if (max <= 0 || !event.cancelable) return
      event.preventDefault()
      cancel(el)
      const begin = performance.now()
      const job = { frame: 0, target }
      function tick(time: number) {
        if (!el.isConnected || (el === root && document.querySelector('dialog[open],.expanded'))) {
          jobs.delete(el)
          return
        }
        const t = Math.max(0, Math.min(1, (time - begin) / 205))
        const position = target + (start - target) * (1 - t) ** 3
        el.scrollTo({ [horizontal ? 'left' : 'top']: position, behavior: 'instant' })
        if (t < 1) job.frame = requestAnimationFrame(tick)
        else jobs.delete(el)
      }
      jobs.set(el, job)
      job.frame = requestAnimationFrame(tick)
    }
    document.addEventListener('wheel', wheel, { passive: false })
    document.addEventListener('pointerdown', stop, true)
    document.addEventListener('keydown', stop, true)
    return () => {
      stop()
      document.removeEventListener('wheel', wheel)
      document.removeEventListener('pointerdown', stop, true)
      document.removeEventListener('keydown', stop, true)
    }
  }, [smooth, motion])
}
