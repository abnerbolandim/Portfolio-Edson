import { whatsappLink } from '../data/contact'
import { estimate, example, kinds } from '../data/calculator'

const form = document.querySelector<HTMLFormElement>('[data-calculator]')!
const result = document.querySelector<HTMLElement>('[data-result]')!
const main = result.querySelector<HTMLElement>('[data-main]')!
const rows = result.querySelector<HTMLElement>('[data-rows]')!
const order = result.querySelector<HTMLAnchorElement>('[data-order]')!

const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
const numberIn = (name: string) => Number(field(name).value.trim().replace(',', '.'))

const wrong = (name: string, most: number, needed: boolean) => {
  const value = numberIn(name)
  const bad = !Number.isFinite(value) || value < 0 || value > most || (needed && !value)
  field(name).ariaInvalid = String(bad)
  form.querySelector<HTMLElement>(`[data-error="${name}"]`)!.hidden = !bad
  return bad
}

const showKind = () => {
  const { value } = field('tipo')
  form.querySelectorAll<HTMLElement>('[data-for]').forEach((part) => {
    part.hidden = !part.dataset.for!.split(' ').includes(value)
  })
  form.querySelector('[data-side]')!.textContent = value === 'piso' ? 'Comprimento, em metros' : 'Altura, em metros'
}

const update = () => {
  const kind = field('tipo').value
  const mistakes = [
    wrong('largura', 100, true),
    wrong('comprimento', 100, true),
    kind !== 'piso' && wrong('vaos', 1000, false),
    kind !== 'parede' && wrong('caixa', 10, false),
  ]
  const sum = mistakes.some(Boolean)
    ? undefined
    : estimate({
        kind,
        width: numberIn('largura'),
        length: numberIn('comprimento'),
        openings: numberIn('vaos'),
        piece: field('peca').value,
        brick: field('tijolo').value,
        diagonal: field('assentamento').value === 'diagonal',
        box: numberIn('caixa'),
      })
  result.querySelector<HTMLElement>('[data-lead]')!.hidden = !sum
  main.textContent = sum?.main ?? (mistakes.some(Boolean) ? 'Confira as medidas' : 'As portas e janelas ocupam a parede toda')
  rows.replaceChildren(
    ...(sum?.rows ?? []).map(([name, amount]) => {
      const row = document.createElement('div')
      const term = document.createElement('dt')
      const detail = document.createElement('dd')
      term.textContent = name
      detail.textContent = amount
      row.append(term, detail)
      return row
    }),
  )
  order.hidden = !sum
  if (sum) order.href = whatsappLink(sum.message)
}

let typed = false
form.addEventListener('input', ({ target }) => {
  const { name } = target as HTMLInputElement
  if (name === 'largura' || name === 'comprimento') typed = true
  if (name === 'tipo') {
    showKind()
    if (!typed) field('comprimento').value = field('tipo').value === 'piso' ? String(example.length) : '2,7'
  }
  update()
})
form.addEventListener('submit', (event) => event.preventDefault())

const asked = new URLSearchParams(location.search).get('tipo')
if (kinds.some(({ id }) => id === asked)) {
  const choice = form.querySelector<HTMLInputElement>(`[name="tipo"][value="${asked}"]`)!
  choice.checked = true
  if (asked !== 'piso') field('comprimento').value = '2,7'
}
showKind()
update()
