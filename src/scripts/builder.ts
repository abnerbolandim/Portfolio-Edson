import { whatsappLink } from '../data/contact'

const form = document.querySelector<HTMLFormElement>('[data-builder]')

if (form) {
  const link = form.querySelector('a')!
  const tabs = [...form.querySelectorAll<HTMLButtonElement>('[role="tab"]')]

  const picked = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.dataset

  const update = () => {
    form.style.setProperty('--ink', picked('cor').ink!)
    form.style.setProperty('--base', picked('cor').base!)
    form.querySelectorAll<HTMLElement>('[data-picked]').forEach((label) => {
      label.textContent = picked(label.dataset.picked!).label!
    })
    link.href = whatsappLink(
      `Olá, Edson! Montei ${picked('comodo').message} no site: azulejo ${picked('cor').message} ${picked('azulejo').message}, ` +
        `bancada de ${picked('bancada').message} e piso de ${picked('piso').message}. Quero pedir um orçamento.`,
    )
  }

  const open = (tab: HTMLButtonElement) => {
    for (const other of tabs) {
      const active = other === tab
      other.setAttribute('aria-selected', String(active))
      other.tabIndex = active ? 0 : -1
      document.getElementById(other.getAttribute('aria-controls')!)!.hidden = !active
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => open(tab))
    tab.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (!move) return
      event.preventDefault()
      const next = tabs[(index + move + tabs.length) % tabs.length]
      open(next)
      next.focus()
    })
  })

  form.addEventListener('change', update)
  update()
}
