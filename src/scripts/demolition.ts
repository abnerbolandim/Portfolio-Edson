import { whenNear } from './near'

const section = document.querySelector<HTMLElement>('[data-demolition]')

if (section) {
  whenNear(section, () => {
    import('./hammer').then(({ startDemolition }) => startDemolition(section)).catch(() => section.remove())
  })
}
