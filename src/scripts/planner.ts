import { whatsappLink } from '../data/contact'
import { jobs, rooms, starts, type RoomId } from '../data/planner'
import { whenNear } from './near'

interface Plan {
  room: RoomId
  width: number
  length: number
  jobs: string[]
  piece: number
  height: number
  measured: boolean
}

export interface Shape {
  room: RoomId
  width: number
  length: number
  piece: number
  tile: number
}

const SPARE = 1.1
const MOST_ROOMS = 6

const section = document.querySelector<HTMLElement>('[data-planner]')

if (section) {
  const form = section.querySelector('form')!
  const saved = section.querySelector<HTMLElement>('[data-saved]')!
  const sum = section.querySelector<HTMLElement>('[data-sum]')!
  const add = section.querySelector<HTMLButtonElement>('[data-add]')!
  const remove = section.querySelector<HTMLButtonElement>('[data-remove]')!
  const send = section.querySelector<HTMLAnchorElement>('[data-send]')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement & RadioNodeList
  const services = [...form.querySelectorAll<HTMLInputElement>('[name="servico"]')]
  const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

  const sizeOf = (room: RoomId) => rooms.find(({ id }) => id === room)!.size

  const createPlan = (room: RoomId): Plan => {
    const [width, length] = sizeOf(room)
    return { room, width, length, jobs: ['piso'], piece: 60, height: 1.5, measured: false }
  }

  const plans = [createPlan('sala')]
  let current = 0

  const nameOf = (plan: Plan) => rooms.find(({ id }) => id === plan.room)!.name
  const floorOf = (plan: Plan) => plan.width * plan.length
  const edgeOf = (plan: Plan) => (plan.width + plan.length) * 2
  const has = (plan: Plan, job: string) => plan.jobs.includes(job)

  const sumLines = (plan: Plan) => {
    const lines: string[] = []
    if (has(plan, 'piso')) {
      const needed = floorOf(plan) * SPARE
      const count = Math.ceil(needed / (plan.piece / 100) ** 2 - 0.001)
      lines.push(`Piso: ${format(needed)} m² com 10% de sobra, ou ${count} peças de ${plan.piece} × ${plan.piece} cm.`)
      if (!has(plan, 'azulejo')) lines.push(`Rodapé: ${format(edgeOf(plan))} m.`)
    }
    if (has(plan, 'azulejo')) {
      lines.push(`Azulejo: ${format(edgeOf(plan) * plan.height * SPARE)} m² com 10% de sobra.`)
    }
    if (plans.length > 1) {
      const total = plans.reduce((area, item) => area + floorOf(item), 0)
      lines.push(`Os ${plans.length} cômodos somam ${format(total)} m².`)
    }
    return lines
  }

  const describe = (plan: Plan) => {
    const work = jobs
      .filter(({ id }) => has(plan, id))
      .map(({ id, message }) => {
        if (id === 'piso') return `${message} com peças de ${plan.piece} × ${plan.piece} cm`
        if (id === 'azulejo') return `${message} até ${format(plan.height)} m de altura`
        return message
      })
    const size = `${nameOf(plan)}, ${format(plan.width)} × ${format(plan.length)} m (${format(floorOf(plan))} m²)`
    return work.length ? `${size}: ${work.join(', ')}` : size
  }

  const message = () => {
    const list = plans.map((plan, index) => (plans.length > 1 ? `${index + 1}. ` : '') + describe(plan))
    const start = starts.find(({ id }) => id === field('inicio').value)
    const ending = `${start ? `${start.message} ` : ''}Pode me passar um orçamento?`
    return ['Olá, Edson! Planejei a minha obra no site.', list.join('\n'), ending].join('\n\n')
  }

  const show = () => {
    const plan = plans[current]
    const sizes = { largura: plan.width, comprimento: plan.length, altura: plan.height }
    for (const [name, value] of Object.entries(sizes)) {
      section.querySelectorAll(`[data-value="${name}"], [data-size="${name}"]`).forEach((label) => {
        label.textContent = `${format(value)} m`
      })
    }
    form.querySelectorAll<HTMLElement>('[data-only]').forEach((part) => {
      part.hidden = !has(plan, part.dataset.only!)
    })

    const area = document.createElement('strong')
    area.textContent = `${format(floorOf(plan))} m²`
    const lines = sumLines(plan).map((text) => {
      const line = document.createElement('span')
      line.textContent = text
      return line
    })
    sum.replaceChildren(area, ...lines)

    saved.hidden = plans.length < 2
    saved.replaceChildren(
      ...plans.map((item, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = `${nameOf(item)} ${format(floorOf(item))} m²`
        button.setAttribute('aria-pressed', String(index === current))
        button.addEventListener('click', () => {
          choose(index)
          saved.querySelectorAll('button')[index].focus({ preventScroll: true })
        })
        return button
      }),
    )
    remove.hidden = plans.length < 2
    add.hidden = plans.length >= MOST_ROOMS
    send.href = whatsappLink(message())
  }

  const fill = () => {
    const plan = plans[current]
    field('comodo').value = plan.room
    field('largura').value = String(plan.width)
    field('comprimento').value = String(plan.length)
    field('altura').value = String(plan.height)
    field('peca').value = String(plan.piece)
    for (const input of services) input.checked = has(plan, input.value)
  }

  const choose = (index: number) => {
    current = index
    fill()
    show()
    section.dispatchEvent(new Event('plan'))
  }

  form.addEventListener('input', (event) => {
    const plan = plans[current]
    const { name } = event.target as HTMLInputElement
    if (name === 'comodo') {
      plan.room = field('comodo').value as RoomId
      if (!plan.measured) [plan.width, plan.length] = sizeOf(plan.room)
      fill()
    }
    if (name === 'largura' || name === 'comprimento') plan.measured = true
    plan.width = field('largura').valueAsNumber
    plan.length = field('comprimento').valueAsNumber
    plan.height = field('altura').valueAsNumber
    plan.piece = Number(field('peca').value)
    plan.jobs = services.filter(({ checked }) => checked).map(({ value }) => value)
    show()
    section.dispatchEvent(new Event('plan'))
  })
  form.addEventListener('submit', (event) => event.preventDefault())

  add.addEventListener('click', () => {
    const next = rooms.find(({ id }) => !plans.some(({ room }) => room === id)) ?? rooms[0]
    plans.push(createPlan(next.id))
    choose(plans.length - 1)
    field('comodo').forEach((input) => {
      if ((input as HTMLInputElement).checked) (input as HTMLInputElement).focus({ preventScroll: true })
    })
    section.scrollIntoView({ block: 'start' })
  })

  remove.addEventListener('click', () => {
    plans.splice(current, 1)
    choose(Math.min(current, plans.length - 1))
    add.focus({ preventScroll: true })
  })

  const shape = (): Shape => {
    const plan = plans[current]
    return {
      room: plan.room,
      width: plan.width,
      length: plan.length,
      piece: has(plan, 'piso') ? plan.piece / 100 : 0,
      tile: has(plan, 'azulejo') ? plan.height : 0,
    }
  }

  const resize = (width: number, length: number) => {
    field('largura').value = String(width)
    field('comprimento').value = String(length)
    field('largura').dispatchEvent(new Event('input', { bubbles: true }))
  }

  whenNear(section, () => {
    fill()
    show()
    import('./plan')
      .then(({ startPlan }) => startPlan(section, shape, resize))
      .catch(() => section.querySelector('[data-plan]')!.remove())
  })
}
