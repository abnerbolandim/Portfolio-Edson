import { whatsappLink } from '../data/contact'

const form = document.querySelector<HTMLFormElement>('[data-builder]')

if (form) {
  const link = form.querySelector('a')!
  const tabs = [...form.querySelectorAll<HTMLButtonElement>('[role="tab"]')]

  const picked = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.dataset

  const room = () => form.querySelector<HTMLInputElement>('input[name="comodo"]:checked')!.value

  const update = () => {
    form.style.setProperty('--ink', picked('cor').ink!)
    form.style.setProperty('--base', picked('cor').base!)
    form.querySelectorAll<HTMLElement>('[data-picked]').forEach((label) => {
      label.textContent = picked(label.dataset.picked!).label!
    })
    const covering =
      room() === 'quarto'
        ? `parede de ${picked('parede').message}`
        : `azulejo ${picked('cor').message} ${picked('azulejo').message}`
    const choices = `${covering}, bancada de ${picked('bancada').message} e piso de ${picked('piso').message}`
    form.dataset.summary = choices[0].toUpperCase() + choices.slice(1)
    link.href = whatsappLink(
      `Olá, Edson! Montei ${picked('comodo').message} no site: ${choices}. Quero pedir um orçamento.`,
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

  const showTabs = () => {
    for (const tab of tabs) {
      const { only, except } = tab.dataset
      tab.hidden = (only !== undefined && only !== room()) || except === room()
    }
    const current = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')
    if (current?.hidden) open(tabs.find((tab) => !tab.hidden)!)
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => open(tab))
    tab.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (!move) return
      event.preventDefault()
      const shown = tabs.filter((other) => !other.hidden)
      const next = shown[(shown.indexOf(tab) + move + shown.length) % shown.length]
      open(next)
      next.focus()
    })
  })

  form.addEventListener('change', () => {
    form.dataset.touched = ''
    showTabs()
    update()
    form.closest<HTMLElement>('.kit')!.dataset.topic = link.href
  })
  showTabs()
  update()
}
