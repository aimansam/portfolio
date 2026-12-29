/**
 * Motion helpers for the portfolio.
 * Everything here is progressive: content is visible without JS, and every
 * effect is skipped when the visitor prefers reduced motion.
 */

// `window` is absent when the render modules run in Node for prerendering.
const REDUCED = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null

export const prefersReducedMotion = () => Boolean(REDUCED?.matches)

const STAGGER_MS = 60
const MAX_STAGGER_STEPS = 5
const SETTLE_MS = 700

// Visible now, or already scrolled past (for example after a reload mid-page): nothing to animate.
const isInViewport = (element) => {
  const rect = element.getBoundingClientRect()
  return rect.top < window.innerHeight * 0.92
}

// Once an element has finished animating in, hand its transitions back to its own CSS.
const settle = (element) => {
  window.setTimeout(() => {
    element.removeAttribute('data-reveal')
    element.classList.remove('is-revealed')
    element.style.removeProperty('--reveal-delay')
  }, SETTLE_MS + MAX_STAGGER_STEPS * STAGGER_MS)
}

/**
 * Reveals elements as they scroll into view.
 * groups: [{ selector, variant = 'up' }]. Elements already on screen are left alone,
 * so nothing above the fold waits for a script.
 */
export const initReveal = (groups) => {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return

  const targets = []
  groups.forEach(({ selector, variant = 'up' }) => {
    document.querySelectorAll(selector).forEach((element) => {
      if (element.hasAttribute('data-reveal') || isInViewport(element)) return
      // A container whose children already animate, or a child of one that does, stays still.
      if (element.querySelector('[data-reveal]') || element.parentElement?.closest('[data-reveal]')) return
      element.setAttribute('data-reveal', variant)
      targets.push(element)
    })
  })
  if (!targets.length) return

  const observer = new IntersectionObserver((entries) => {
    // Entries that arrive together (a row of cards) cascade by their position on screen.
    // Anything the visitor scrolled straight past is shown without animation.
    entries
      .filter((entry) => !entry.isIntersecting && entry.boundingClientRect.bottom < 0)
      .forEach((entry) => {
        entry.target.classList.add('is-revealed')
        observer.unobserve(entry.target)
        settle(entry.target)
      })

    entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((entry, index) => {
        const step = Math.min(index, MAX_STAGGER_STEPS)
        entry.target.style.setProperty('--reveal-delay', `${step * STAGGER_MS}ms`)
        entry.target.classList.add('is-revealed')
        observer.unobserve(entry.target)
        settle(entry.target)
      })
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })

  targets.forEach((element) => observer.observe(element))

  // A big jump (End key, scrollbar drag) can carry elements out of view without ever
  // intersecting; once scrolling settles, show those without animation.
  let idle
  window.addEventListener('scroll', () => {
    window.clearTimeout(idle)
    idle = window.setTimeout(() => {
      targets.forEach((element) => {
        if (element.hasAttribute('data-reveal') && !element.classList.contains('is-revealed') && element.getBoundingClientRect().bottom < 0) {
          element.classList.add('is-revealed')
          observer.unobserve(element)
          settle(element)
        }
      })
    }, 150)
  }, { passive: true })
}

/** Counts plain numbers (350+, 3.80, 5) up from zero once they scroll into view. */
export const initCountUp = (selector) => {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return

  const elements = [...document.querySelectorAll(selector)].filter((element) => /^\d+(?:\.\d+)?[+%]?$/.test(element.textContent.trim()) && parseFloat(element.textContent) >= 3)
  if (!elements.length) return

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      observer.unobserve(entry.target)
      const text = entry.target.textContent.trim()
      const match = /^(\d+(?:\.\d+)?)([+%]?)$/.exec(text)
      const target = parseFloat(match[1])
      const decimals = (match[1].split('.')[1] || '').length
      const suffix = match[2]
      const duration = 1200
      const start = performance.now()
      // Reserve the final width so the layout never shifts while counting.
      entry.target.style.minWidth = `${entry.target.getBoundingClientRect().width}px`

      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration)
        const eased = progress === 1 ? 1 : 1 - 2 ** (-10 * progress)
        entry.target.textContent = `${(target * eased).toFixed(decimals)}${suffix}`
        if (progress < 1) requestAnimationFrame(tick)
        else entry.target.style.minWidth = ''
      }
      requestAnimationFrame(tick)
    })
  }, { threshold: 0.6 })

  elements.forEach((element) => observer.observe(element))
}

/** Fades images in once they have loaded (skips ones that are already complete). */
export const initImageFade = (selector) => {
  if (prefersReducedMotion()) return
  document.querySelectorAll(selector).forEach((image) => {
    if (image.complete) return
    image.classList.add('is-loading')
    const done = () => {
      image.classList.remove('is-loading')
      image.classList.add('is-loading-done')
      image.addEventListener('animationend', () => image.classList.remove('is-loading-done'), { once: true })
    }
    image.addEventListener('load', done, { once: true })
    image.addEventListener('error', () => image.classList.remove('is-loading'), { once: true })
  })
}

/**
 * FLIP: animate elements from where they were to where they are after `change()` runs.
 * `items` is a function returning the elements to track (called before and after).
 */
export const flip = (items, change) => {
  if (prefersReducedMotion()) {
    change()
    return
  }
  const before = new Map(items().map((element) => [element, element.getBoundingClientRect()]))
  change()
  items().forEach((element) => {
    const from = before.get(element)
    const to = element.getBoundingClientRect()
    if (!from) {
      // Newly shown.
      element.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
      return
    }
    const dx = from.left - to.left
    const dy = from.top - to.top
    if (!dx && !dy) return
    element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  })
}
