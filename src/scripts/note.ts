import { findRude, tidy, type Spot } from './manners'

const SCOLDS = [
  'Opa! Essa palavra eu tapei com tijolo. Xingar não pode e não é legal.',
  'De novo? Tijolo é o que não falta por aqui. Xingamento não entra na obra.',
  'Assim a parede só cresce. Fale comigo com respeito que eu respondo do mesmo jeito.',
]
const PRAISE = 'Agora sim! Recado limpo, obra limpa.'

export function watchNote(box: HTMLElement, write: (text: string) => void) {
  const area = box.querySelector('textarea')!
  const wall = box.querySelector<HTMLElement>('[data-wall]')!
  const bricked = wall.querySelector<HTMLElement>('[data-bricked]')!
  const scold = box.querySelector<HTMLElement>('[data-scold]')!
  let strikes = 0
  let covered = 0
  let timer = 0

  const lay = (text: string, spots: Spot[]) => {
    let from = 0
    const parts: Node[] = []
    spots.forEach(({ start, end }, index) => {
      const bricks = document.createElement('span')
      bricks.className = 'bricks'
      if (index >= covered) bricks.dataset.fresh = ''
      for (let count = 0; count < Math.min(Math.max(end - start, 3), 9); count++) {
        const brick = document.createElement('i')
        brick.style.setProperty('--order', String(count))
        bricks.append(brick)
      }
      parts.push(document.createTextNode(text.slice(from, start)), bricks)
      from = end
    })
    parts.push(document.createTextNode(text.slice(from)))
    bricked.replaceChildren(...parts)
  }

  const paint = (settled: boolean) => {
    timer = 0
    const all = findRude(area.value)
    const writing = document.activeElement === area && all.length > covered && !settled
    const spots = writing ? all.filter(({ end }) => end !== area.selectionEnd) : all
    const count = spots.length
    const before = covered
    lay(area.value, spots)
    covered = count
    wall.hidden = !count
    area.setAttribute('aria-invalid', String(count > 0))
    if (count > before) {
      scold.textContent = SCOLDS[Math.min(strikes, SCOLDS.length - 1)]
      strikes++
    }
    if (!count && before) scold.textContent = PRAISE
    if (!count && !before) scold.textContent = ''
    return all.length - count
  }

  const check = () => {
    clearTimeout(timer)
    if (paint(false)) timer = window.setTimeout(paint, 900, true)
    return !findRude(area.value).length
  }

  area.addEventListener('blur', () => {
    if (timer) paint(true)
  })

  wall.querySelector('button')!.addEventListener('click', () => {
    write(tidy(area.value))
    area.focus()
  })

  const refuse = () => {
    paint(true)
    box.scrollIntoView({ block: 'center' })
    area.focus({ preventScroll: true })
    wall.animate?.(
      [0, -8, 8, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380 },
    )
  }

  return { check, refuse }
}
