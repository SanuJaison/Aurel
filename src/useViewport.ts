import { useLayoutEffect } from 'react'

// Android can resize the layout viewport. On iOS the keyboard often covers
// the page and only the visual viewport shrinks or pans.
export function useViewport() {
  useLayoutEffect(() => {
    const root = document.documentElement
    const view = window.visualViewport
    let baseline = window.innerHeight
    let frame = 0
    let settle = 0
    let blurTimer = 0

    function currentInput() {
      const active = document.activeElement
      return active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLInputElement &&
          /^(text|email|search|password|number|url|tel)$/.test(active.type))
        ? active
        : null
    }

    function reveal() {
      const input = currentInput()
      if (!input || !root.hasAttribute('data-keyboard')) return
      const rect = input.getBoundingClientRect()
      const top = view?.offsetTop ?? 0
      const height = view?.height ?? innerHeight
      const scroller = input.closest<HTMLElement>('.popup,.sheet')
      const box = scroller?.getBoundingClientRect()
      const pad = 14
      const start = Math.max(top, box?.top ?? top) + pad
      const end = Math.min(top + height, box?.bottom ?? top + height) - pad
      if (rect.top >= start && rect.bottom <= end) return
      const delta = rect.top < start || rect.height > end - start ? rect.top - start : rect.bottom - end
      const target = scroller || window
      target.scrollBy({ top: delta, behavior: 'instant' })
    }

    function update() {
      const height = Math.round(view?.height ?? innerHeight)
      const top = Math.round(view?.offsetTop ?? 0)
      const overlay = innerHeight - height > 96
      const typing =
        !!currentInput() &&
        (!view || view.scale === 1) &&
        (overlay || baseline - height > 96 || (navigator.maxTouchPoints > 0 && height < 570))
      if (!typing && !currentInput()) baseline = innerHeight
      root.toggleAttribute('data-keyboard', typing)
      if (typing) {
        root.style.setProperty('--view-height', height + 'px')
        root.style.setProperty('--view-top', top + 'px')
        root.style.setProperty('--view-bottom', Math.max(0, innerHeight - height - top) + 'px')
      } else {
        root.style.removeProperty('--view-height')
        root.style.removeProperty('--view-top')
        root.style.removeProperty('--view-bottom')
      }
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
      clearTimeout(settle)
      settle = window.setTimeout(reveal, 105)
    }
    function focus() {
      if (!currentInput()) return
      clearTimeout(blurTimer)
      schedule()
    }
    // Don't move a submit button between pointerdown and click.
    function blur() {
      clearTimeout(blurTimer)
      blurTimer = window.setTimeout(schedule, 160)
    }
    window.addEventListener('resize', schedule)
    view?.addEventListener('resize', schedule)
    view?.addEventListener('scroll', update)
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', blur)
    update()
    return () => {
      window.removeEventListener('resize', schedule)
      view?.removeEventListener('resize', schedule)
      view?.removeEventListener('scroll', update)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', blur)
      cancelAnimationFrame(frame)
      clearTimeout(settle)
      clearTimeout(blurTimer)
    }
  }, [])
}
