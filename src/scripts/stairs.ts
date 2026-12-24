import { whenNear } from './near'

const section = document.querySelector<HTMLElement>('[data-stairs]')

if (section) {
  whenNear(section, () => {
    import('./helmet').then(({ startHelmet }) => startHelmet(section)).catch(() => undefined)
  })
}
