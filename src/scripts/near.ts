const once = (element: Element, start: () => void, options: IntersectionObserverInit) => {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      start()
    },
    options,
  )
  observer.observe(element)
}

export const whenNear = (element: Element, start: () => void) => once(element, start, { rootMargin: '600px 0px' })

export const whenSeen = (element: Element, start: () => void) => once(element, start, { rootMargin: '-35% 0px' })
