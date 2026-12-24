import { saveContact } from './agenda'
import { nextChallenge } from './challenges'
import { topicLink } from './topic'

const SEALED = [8, 5, 8, 3, 0, 6, 4, 0, 4, 5, 5, 9, 1]
const OPENINGS = 3
const MISTAKES = 3
const REST = 20
const QUICKEST = 400

const dialog = document.querySelector<HTMLDialogElement>('[data-check]')!
const board = dialog.querySelector<HTMLElement>('[data-board]')!
const answer = dialog.querySelector<HTMLElement>('[data-answer]')!

let left = 0
let mistakes = 0
let blockedUntil = 0
let openedAt = 0
let pending: (() => void) | undefined

const digits = () => SEALED.map((value, index) => (value + 700 - index * 7 - 3) % 10).join('')

const draw = () => {
  const { kind, title, build } = nextChallenge()
  dialog.querySelector('[data-wanted]')!.textContent = title
  board.dataset.kind = kind
  board.replaceChildren()
  build(board, finish)
}

const countDown = () => {
  const seconds = Math.ceil((blockedUntil - Date.now()) / 1000)
  const blocked = seconds > 0
  board.inert = blocked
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

const finish = (right: boolean, event: Event) => {
  if (!event.isTrusted || performance.now() - openedAt < QUICKEST) return
  if (right) {
    const action = pending
    left = OPENINGS - 1
    mistakes = 0
    dialog.close()
    action?.()
    return
  }
  mistakes++
  draw()
  answer.textContent = 'Não foi dessa vez. Tente este.'
  board.querySelector<HTMLElement>('button, input')!.focus()
  if (mistakes < MISTAKES) return
  mistakes = 0
  blockedUntil = Date.now() + REST * 1000
  countDown()
}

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
    if (link.ariaDisabled === 'true') return
    const topic = link.hasAttribute('data-context') && topicLink()
    const { search } = topic ? new URL(topic, location.origin) : link
    verify(() => openChat(search))
  },
  true,
)

const reveal = document.querySelector<HTMLElement>('[data-phone]')
const place = document.querySelector<HTMLElement>('[data-number]')
const save = document.querySelector<HTMLElement>('[data-save]')
if (reveal && place && save) {
  reveal.addEventListener('click', () => {
    verify(() => {
      const number = digits()
      const link = document.createElement('a')
      link.href = `tel:+${number}`
      link.textContent = `(${number.slice(2, 4)}) ${number.slice(4, 9)}-${number.slice(9)}`
      place.replaceChildren(link)
      place.hidden = false
      save.hidden = false
      save.addEventListener('click', () => saveContact(number))
      reveal.remove()
      link.focus()
    })
  })
}

const page = document.querySelector<HTMLAnchorElement>('[data-chat-page]')
if (page && new URLSearchParams(location.search).get('text')) page.search = location.search
