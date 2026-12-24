const wall = document.querySelector<HTMLElement>('[data-tiles]')

if (wall && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const flip = (event: Event) => {
    const tile = event.target as HTMLElement
    if (tile === wall) return
    const flips = Number(tile.dataset.flips ?? 0) + 1
    tile.dataset.flips = String(flips)
    tile.style.setProperty('--flip', `${flips * 180}deg`)
  }
  wall.addEventListener(matchMedia('(hover: hover)').matches ? 'pointerover' : 'click', flip)
}
