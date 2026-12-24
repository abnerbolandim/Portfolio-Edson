import { colors, patterns } from '../data/builder'
import { whenSeen } from './near'

const wall = document.querySelector<HTMLElement>('[data-tiles]')

if (wall) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const tiles = [...wall.children] as HTMLElement[]
  const flips = new Map<HTMLElement, number>()
  const looks = [
    [1, 1],
    [3, 3],
    [2, 0],
    [4, 5],
    [0, 4],
    [0, 0],
  ].map(([pattern, color]) => {
    const { ink, base } = colors[color]
    const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><path fill="${base}" d="M0 0h256v256H0z"/><path fill="${ink}" d="${patterns[pattern].path}"/></svg>`
    return `url("data:image/svg+xml,${encodeURIComponent(picture)}")`
  })
  let look = -1

  const flip = (tile: HTMLElement) => {
    const count = (flips.get(tile) ?? 0) + 1
    flips.set(tile, count)
    tile.style.setProperty('--flip', `${count * 180}deg`)
  }

  const change = (x: number, y: number) => {
    look = (look + 1) % looks.length
    const picture = looks[look]
    for (const tile of tiles) {
      const distance = Math.hypot(tile.offsetLeft + tile.offsetWidth / 2 - x, tile.offsetTop + tile.offsetHeight / 2 - y)
      const wait = calm ? 0 : distance * 0.9
      setTimeout(() => {
        if (!calm) flip(tile)
        setTimeout(() => (tile.style.backgroundImage = picture), calm ? 0 : 90)
      }, wait)
    }
  }

  wall.addEventListener('click', (event) => {
    const box = wall.getBoundingClientRect()
    change(event.clientX - box.left, event.clientY - box.top)
  })
  if (!calm) whenSeen(wall, () => change(0, 0))

  if (!calm && matchMedia('(hover: hover)').matches) {
    wall.addEventListener('pointerover', (event) => {
      if (event.target !== wall) flip(event.target as HTMLElement)
    })
  }
}
