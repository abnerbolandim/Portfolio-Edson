import { buzz } from './buzz'

interface Move {
  time: number
  frames: Keyframe[]
}

const REST = { transform: 'none' }

const MOVES: Record<string, Move> = {
  tijolo: {
    time: 560,
    frames: [
      REST,
      { transform: 'translateY(-0.36em) rotate(-10deg)', offset: 0.35 },
      { transform: 'translateY(0.05em) rotate(2deg)', offset: 0.72 },
      REST,
    ],
  },
  telha: {
    time: 620,
    frames: [
      REST,
      { transform: 'translateY(-0.12em) rotate(24deg)', offset: 0.3 },
      { transform: 'rotate(-9deg)', offset: 0.65 },
      REST,
    ],
  },
  azulejo: {
    time: 720,
    frames: [
      { transform: 'perspective(5em) rotateY(0deg)' },
      { transform: 'perspective(5em) rotateY(180deg)', color: '#e98a5c', offset: 0.5 },
      { transform: 'perspective(5em) rotateY(360deg)' },
    ],
  },
  luz: {
    time: 1100,
    frames: [
      { textShadow: '0 0 0 transparent' },
      { color: '#ffd59a', textShadow: '0 0 0.45em #ff9d4a', offset: 0.2 },
      { color: '#ffd59a', textShadow: '0 0 0.45em #ff9d4a', offset: 0.55 },
      { textShadow: '0 0 0 transparent' },
    ],
  },
  degrau: {
    time: 700,
    frames: [
      REST,
      { transform: 'translateY(-0.42em)', offset: 0.28 },
      { transform: 'translateY(-0.42em)', offset: 0.55 },
      REST,
    ],
  },
  trena: {
    time: 640,
    frames: [REST, { transform: 'scaleY(1.45)', offset: 0.4 }, { transform: 'scaleY(0.94)', offset: 0.75 }, REST],
  },
  queda: {
    time: 1000,
    frames: [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(0.9em) rotate(40deg)', opacity: 0, offset: 0.36 },
      { transform: 'translateY(-0.8em) rotate(-12deg)', opacity: 0, offset: 0.42 },
      { transform: 'translateY(0.04em)', opacity: 1, offset: 0.8 },
      { transform: 'none', opacity: 1 },
    ],
  },
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const playing = new WeakSet<Element>()

const lettersOf = (heading: Element) => [...heading.querySelectorAll<HTMLElement>('[data-letter]')]

const play = (letter: HTMLElement, delay = 0) => {
  const { time, frames } = MOVES[letter.closest<HTMLElement>('[data-letters]')!.dataset.letters!]
  if (playing.has(letter)) return
  playing.add(letter)
  letter.animate(frames, { duration: time, delay, easing: 'ease-out' }).finished.finally(() => playing.delete(letter))
}

const wave = (heading: Element) => lettersOf(heading).forEach((letter, index) => play(letter, index * 34))

const ripple = (letter: HTMLElement) => {
  const letters = lettersOf(letter.closest('[data-letters]')!)
  const center = letters.indexOf(letter)
  letters.forEach((other, index) => {
    const distance = Math.abs(index - center)
    if (distance < 4) play(other, distance * 60)
  })
}

const shake = (heading: Element, x: number) => {
  const straight = lettersOf(heading).filter((letter) => !letter.style.transform)
  const middle = (letter: HTMLElement) => {
    const { left, right } = letter.getBoundingClientRect()
    return Math.abs((left + right) / 2 - x)
  }
  straight
    .sort((one, other) => middle(one) - middle(other))
    .slice(0, 2)
    .forEach((letter) => {
      const side = Math.random() < 0.5 ? -1 : 1
      letter.style.transform = `translateY(${(0.06 + Math.random() * 0.14).toFixed(2)}em) rotate(${side * (12 + Math.random() * 16)}deg)`
    })
}

export const writeHeading = (heading: HTMLElement, text: string) => {
  if (calm || !heading.dataset.letters) {
    heading.textContent = text
    return
  }
  const spoken = document.createElement('span')
  spoken.className = 'spoken'
  spoken.textContent = text
  const shown = document.createElement('span')
  shown.ariaHidden = 'true'
  text.split(' ').forEach((word, index) => {
    if (index) shown.append(' ')
    const group = document.createElement('span')
    group.dataset.word = ''
    for (const sign of word) {
      const letter = document.createElement('span')
      letter.dataset.letter = ''
      letter.textContent = sign
      group.append(letter)
    }
    shown.append(group)
  })
  heading.replaceChildren(spoken, shown)
}

const letterAt = (target: EventTarget | null) => (target as Element | null)?.closest?.<HTMLElement>('[data-letter]') ?? undefined

export const startLetters = () => {
  if (calm) return
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        seen.unobserve(target)
        wave(target)
      }
    },
    { rootMargin: '0px 0px -18% 0px', threshold: 1 },
  )
  document.querySelectorAll<HTMLElement>('[data-letters]').forEach((heading) => {
    writeHeading(heading, heading.textContent!.trim())
    heading.addEventListener('wave', () => wave(heading))
    heading.addEventListener('shake', (event) => shake(heading, (event as CustomEvent<number>).detail))
    if (!heading.closest('[data-chapter]')) seen.observe(heading)
  })

  let last: HTMLElement | undefined
  document.addEventListener('pointerdown', (event) => {
    last = letterAt(event.target)
    if (!last) return
    ripple(last)
    buzz(10)
  })
  document.addEventListener(
    'pointermove',
    (event) => {
      if (!last || event.pointerType === 'mouse') return
      const letter = letterAt(document.elementFromPoint(event.clientX, event.clientY))
      if (!letter || letter === last) return
      last = letter
      play(letter)
      buzz(5)
    },
    { passive: true },
  )
  const stop = () => (last = undefined)
  document.addEventListener('pointerup', stop)
  document.addEventListener('pointercancel', stop)
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return
    const letter = letterAt(event.target)
    if (letter) play(letter)
  })
}
