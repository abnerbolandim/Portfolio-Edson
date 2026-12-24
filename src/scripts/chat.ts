const SEALED = [8, 5, 8, 3, 0, 6, 4, 0, 4, 5, 5, 9, 1]
const OPENINGS = 3
const SHOWN = 4
const MISTAKES = 3
const REST = 20
const QUICKEST = 400

const dialog = document.querySelector<HTMLDialogElement>('[data-check]')!
const board = dialog.querySelector<HTMLElement>('[data-pictures]')!
const pictures = [...board.querySelectorAll<HTMLButtonElement>('button')]
const answer = dialog.querySelector<HTMLElement>('[data-answer]')!

let left = 0
let mistakes = 0
let blockedUntil = 0
let openedAt = 0
let target = ''
let pending: (() => void) | undefined

const digits = () => SEALED.map((value, index) => (value + 700 - index * 7 - 3) % 10).join('')

const draw = () => {
  const order = pictures
    .map((picture) => ({ picture, place: crypto.getRandomValues(new Uint32Array(1))[0] }))
    .sort((one, other) => one.place - other.place)
    .map(({ picture }) => picture)
  order.forEach((picture, index) => (picture.hidden = index >= SHOWN))
  const chosen = order[crypto.getRandomValues(new Uint32Array(1))[0] % SHOWN]
  board.append(...order)
  target = chosen.dataset.picture!
  dialog.querySelector('[data-wanted]')!.textContent = chosen.dataset.where!
}

const countDown = () => {
  const seconds = Math.ceil((blockedUntil - Date.now()) / 1000)
  const blocked = seconds > 0
  pictures.forEach((picture) => (picture.disabled = blocked))
  if (!blocked) {
    answer.textContent = ''
    return
  }
  answer.textContent = `Espere ${seconds} s e tente de novo.`
  setTimeout(countDown, 1000)
}

const verify = (action: () => void) => {
  if (left > 0) {
    left--
    action()
    return
  }
  pending = action
  answer.textContent = ''
  draw()
  dialog.showModal()
  openedAt = performance.now()
  if (blockedUntil > Date.now()) countDown()
}

board.addEventListener('click', (event) => {
  const picture = (event.target as Element).closest<HTMLButtonElement>('button')
  if (!picture || !event.isTrusted || performance.now() - openedAt < QUICKEST) return
  if (picture.dataset.picture === target) {
    const action = pending
    left = OPENINGS - 1
    mistakes = 0
    dialog.close()
    action?.()
    return
  }
  mistakes++
  draw()
  answer.textContent = 'Não era esse. Tente de novo.'
  if (mistakes < MISTAKES) return
  mistakes = 0
  blockedUntil = Date.now() + REST * 1000
  countDown()
})

dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close())
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('close', () => (pending = undefined))

const openChat = (search: string) => {
  const link = document.createElement('a')
  link.href = `https://wa.me/${digits()}${search}`
  link.target = '_blank'
  link.rel = 'noopener'
  link.click()
}

document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]')
    if (!link || link.origin !== location.origin || link.pathname !== '/whatsapp') return
    event.preventDefault()
    const { search } = link
    verify(() => openChat(search))
  },
  true,
)

document.querySelectorAll<HTMLElement>('[data-phone]').forEach((cover) => {
  cover.addEventListener('click', () => {
    verify(() => {
      const number = digits()
      const link = document.createElement('a')
      link.className = cover.className
      link.href = `tel:+${number}`
      link.textContent = `(${number.slice(2, 4)}) ${number.slice(4, 9)}-${number.slice(9)}`
      for (const { name } of cover.attributes) if (name.startsWith('data-astro')) link.setAttribute(name, '')
      cover.replaceWith(link)
      link.focus({ preventScroll: true })
    })
  })
})

const page = document.querySelector<HTMLAnchorElement>('[data-chat-page]')
if (page && new URLSearchParams(location.search).get('text')) page.search = location.search
