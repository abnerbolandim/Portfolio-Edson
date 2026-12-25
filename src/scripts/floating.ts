const button = document.querySelector<HTMLElement>('[data-float]')
const covered = document.querySelectorAll('.hero, .kit, #como-funciona, [data-demolition], #planejar, #sobre, #perguntas, #contato, footer')

if (button && covered.length) {
  const visible = new Set<Element>()
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target)
      else visible.delete(entry.target)
    }
    button.toggleAttribute('data-shown', visible.size === 0)
  })
  covered.forEach((element) => observer.observe(element))
}
