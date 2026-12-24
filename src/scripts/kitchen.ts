import { whatsappLink } from '../data/contact'

const form = document.querySelector<HTMLFormElement>('[data-kitchen]')
const link = form?.querySelector<HTMLAnchorElement>('a')

const update = () => {
  if (!form || !link) return
  const picks = [...form.querySelectorAll<HTMLInputElement>('input:checked')].map((input) => input.dataset.message)
  link.href = whatsappLink(`Olá, Edson! Montei uma cozinha no site com ${picks.join(' e ')}. Quero pedir um orçamento.`)
}

form?.addEventListener('change', update)
update()
