import { cityLink } from '../data/contact'
import { whenNear } from './near'
import { shareLink } from './share'

const section = document.querySelector<HTMLElement>('[data-contact]')

if (section) {
  const link = section.querySelector<HTMLAnchorElement>('[data-ask]')!
  const update = () => {
    const city = section.querySelector<HTMLInputElement>('input:checked')
    if (city) link.href = cityLink(city.value)
  }
  section.addEventListener('change', update)
  update()

  const tell = section.querySelector<HTMLElement>('[data-tell]')!
  tell.addEventListener('click', () =>
    shareLink(tell, { title: document.title, text: 'Olha o site do pedreiro Edson Bolandim:', url: `${location.origin}/` }),
  )

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    whenNear(section, () => {
      import('./wall').then(({ startWall }) => startWall(section)).catch(() => undefined)
    })
  }
}
