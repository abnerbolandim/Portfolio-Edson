import { pictures } from '../data/check'

export interface Challenge {
  kind: string
  title: string
  build: (board: HTMLElement, finish: (right: boolean, event: Event) => void) => void
}

const SPACE = 'http://www.w3.org/2000/svg'

export const pickNumber = (most: number) => crypto.getRandomValues(new Uint32Array(1))[0] % most

const shuffle = <Item,>(items: readonly Item[]) =>
  items
    .map((item) => ({ item, place: pickNumber(1e9) }))
    .sort((one, other) => one.place - other.place)
    .map(({ item }) => item)

const addButton = (board: HTMLElement, label: string, tap: (event: Event) => void) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', label)
  button.addEventListener('click', tap)
  board.append(button)
  return button
}

const picture = (): Challenge => {
  const shown = shuffle(pictures).slice(0, 4)
  const wanted = shown[pickNumber(shown.length)]
  return {
    kind: 'desenho',
    title: `Toque ${wanted.ask}`,
    build(board, finish) {
      for (const item of shown) {
        const svg = document.createElementNS(SPACE, 'svg')
        svg.setAttribute('viewBox', '0 0 48 48')
        const path = document.createElementNS(SPACE, 'path')
        path.setAttribute('d', item.path)
        svg.append(path)
        addButton(board, item.name, (event) => finish(item === wanted, event)).append(svg)
      }
    },
  }
}

const count = (): Challenge => {
  const total = 3 + pickNumber(5)
  const first = Math.max(2, total - pickNumber(4))
  return {
    kind: 'contar',
    title: 'Quantos tijolos tem aqui?',
    build(board, finish) {
      const pile = document.createElement('div')
      pile.className = 'pile'
      pile.setAttribute('role', 'img')
      pile.setAttribute('aria-label', Array(total).fill('tijolo').join(', '))
      for (let index = 0; index < total; index++) pile.append(document.createElement('i'))
      board.append(pile)
      for (let number = first; number < first + 4; number++) {
        addButton(board, String(number), (event) => finish(number === total, event)).textContent = String(number)
      }
    },
  }
}

const gap = (): Challenge => {
  const missing = pickNumber(12)
  return {
    kind: 'buraco',
    title: 'Falta um tijolo. Toque no buraco',
    build(board, finish) {
      for (let index = 0; index < 12; index++) {
        const empty = index === missing
        const button = addButton(board, empty ? 'buraco' : 'tijolo', (event) => finish(empty, event))
        if (empty) button.className = 'empty'
      }
    },
  }
}

const level = (): Challenge => {
  const center = 25 + pickNumber(51)
  const start = center > 50 ? 4 : 96
  return {
    kind: 'nivel',
    title: 'Deixe a bolha no meio do nível',
    build(board, finish) {
      const tube = document.createElement('div')
      tube.className = 'tube'
      const bubble = document.createElement('i')
      tube.append(bubble)
      const slider = document.createElement('input')
      slider.type = 'range'
      slider.min = '0'
      slider.max = '100'
      slider.value = String(start)
      slider.setAttribute('aria-label', 'Inclinação do nível')
      const move = () => {
        const away = slider.valueAsNumber - center
        bubble.style.left = `${50 + Math.max(-42, Math.min(42, away))}%`
        tube.style.transform = `rotate(${(away / 14).toFixed(2)}deg)`
        const side = away < 0 ? 'à esquerda' : 'à direita'
        slider.setAttribute('aria-valuetext', Math.abs(away) <= 4 ? 'bolha no meio' : `bolha ${side}`)
      }
      slider.addEventListener('input', move)
      move()
      const ready = document.createElement('button')
      ready.type = 'button'
      ready.className = 'wide'
      ready.textContent = 'Está no nível'
      ready.addEventListener('click', (event) => finish(Math.abs(slider.valueAsNumber - center) <= 4, event))
      board.append(tube, slider, ready)
    },
  }
}

const order = (): Challenge => {
  const sizes = shuffle([25, 50, 75, 100])
  const sorted = [...sizes].sort((one, other) => one - other)
  return {
    kind: 'ordem',
    title: 'Toque nas tábuas, da menor para a maior',
    build(board, finish) {
      let next = 0
      for (const size of sizes) {
        const button = addButton(board, `tábua de ${size} cm`, (event) => {
          if (size !== sorted[next]) {
            finish(false, event)
            return
          }
          next++
          button.disabled = true
          if (next === sorted.length) finish(true, event)
        })
        const plank = document.createElement('i')
        plank.style.height = `${size}%`
        button.append(plank)
      }
    },
  }
}

const kinds = [picture, count, gap, level, order]
let bag: (() => Challenge)[] = []
let last: (() => Challenge) | undefined

export const nextChallenge = () => {
  if (!bag.length) {
    bag = shuffle(kinds)
    if (bag[0] === last) bag.push(bag.shift()!)
  }
  last = bag.shift()!
  return last()
}
