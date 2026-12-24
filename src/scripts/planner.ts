import { whatsappLink } from '../data/contact'
import { rooms, type RoomId } from '../data/planner'
import { whenNear } from './near'
import {
  createOrder,
  createPlan,
  figuresOf,
  floorOf,
  format,
  has,
  listOf,
  MOST_OPENINGS,
  MOST_ROOMS,
  nameOf,
  NOTE_LENGTH,
  planText,
  restore,
  sizeOf,
  sizeText,
  workText,
  type Order,
  type Plan,
} from './plan-model'

const STORE = 'plano-da-obra'

const section = document.querySelector<HTMLElement>('[data-planner]')

if (section) {
  const form = section.querySelector('form')!
  const part = <Kind extends HTMLElement = HTMLElement>(name: string) => section.querySelector<Kind>(`[data-${name}]`)!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement & RadioNodeList
  const services = [...form.querySelectorAll<HTMLInputElement>('[name="servico"]')]
  const tabs = [...section.querySelectorAll<HTMLButtonElement>('[data-go]')]
  const add = part<HTMLButtonElement>('add')
  const remove = part<HTMLButtonElement>('remove')
  const copy = part<HTMLButtonElement>('copy')

  let plans: Plan[] = [createPlan('sala')]
  let order: Order = createOrder()
  let current = 0

  const load = () => {
    try {
      const saved = restore(localStorage.getItem(STORE))
      if (saved) ({ plans, order } = saved)
    } catch {
      return
    }
  }

  const store = () => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ plans, order }))
    } catch {
      return
    }
  }

  const create = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, text: string) => {
    const element = document.createElement(tag)
    element.textContent = text
    return element
  }

  const showRooms = () => {
    const buttons = plans.map((plan, index) => {
      const button = create('button', nameOf(plans, index))
      button.type = 'button'
      button.setAttribute('aria-pressed', String(index === current))
      button.addEventListener('click', () => {
        choose(index)
        part('saved').querySelectorAll('button')[index].focus({ preventScroll: true })
      })
      return button
    })
    part('saved').replaceChildren(...buttons)
  }

  const showSummary = () => {
    part('summary').replaceChildren(
      ...plans.map((plan, index) => {
        const item = document.createElement('li')
        const edit = create('button', 'Mudar')
        edit.type = 'button'
        edit.setAttribute('aria-label', `Mudar ${nameOf(plans, index)}`)
        edit.addEventListener('click', () => {
          choose(index)
          go('medidas')
        })
        item.append(create('h3', nameOf(plans, index)), edit, create('p', `${sizeText(plan)}.`), create('p', `Serviço: ${workText(plan)}.`))
        return item
      }),
    )
    const list = listOf(plans)
    part('supplies').hidden = !list.length
    part('list').replaceChildren(
      ...list.map(({ name, amount }) => {
        const row = document.createElement('div')
        row.append(create('dt', name), create('dd', amount))
        return row
      }),
    )
  }

  const show = () => {
    const plan = plans[current]
    const values = {
      largura: `${format(plan.width)} m`,
      comprimento: `${format(plan.length)} m`,
      teto: `${format(plan.ceiling)} m`,
      altura: `${format(plan.height)} m`,
      portas: String(plan.doors),
      janelas: String(plan.windows),
    }
    for (const [name, text] of Object.entries(values)) {
      section.querySelectorAll(`[data-value="${name}"], [data-size="${name}"]`).forEach((label) => {
        label.textContent = text
      })
    }
    form.querySelectorAll<HTMLElement>('[data-only]').forEach((group) => {
      group.hidden = !has(plan, group.dataset.only!)
    })
    form.querySelectorAll<HTMLButtonElement>('[data-count]').forEach((button) => {
      const count = button.dataset.count === 'portas' ? plan.doors : plan.windows
      button.disabled = button.dataset.by === '1' ? count >= MOST_OPENINGS : count <= 0
    })
    const { floor, count, tile } = figuresOf(plan)
    part('floor').textContent = `${format(floor)} m² com a sobra, ou ${count} peças.`
    part('tile').textContent = `${format(tile)} m² com a sobra.`
    part('title').textContent = nameOf(plans, current)
    part('area').textContent = `${format(floorOf(plan))} m²`

    showRooms()
    showSummary()
    remove.hidden = plans.length < 2
    add.hidden = plans.length >= MOST_ROOMS
    part('left').textContent = String(NOTE_LENGTH - order.note.length)
    part<HTMLAnchorElement>('send').href = whatsappLink(
      `Olá, Edson! Planejei a minha obra no site.\n\n${planText(plans, order)}\n\nPode me passar um orçamento?`,
    )
    section.dispatchEvent(new Event('plan'))
  }


  const fill = () => {
    const plan = plans[current]
    field('altura').max = String(plan.ceiling)
    const values = {
      comodo: plan.room,
      largura: plan.width,
      comprimento: plan.length,
      teto: plan.ceiling,
      altura: plan.height,
      peca: plan.piece,
      paginacao: plan.layout,
      paredes: plan.walls,
      tipo: order.building,
      cidade_obra: order.city,
      inicio: order.start,
      material: order.material,
      recado: order.note,
    }
    for (const [name, value] of Object.entries(values)) field(name).value = String(value)
    form.querySelectorAll<HTMLInputElement>('[name="estado"]').forEach((input) => {
      input.checked = input.value === plan.state
    })
    for (const input of services) input.checked = has(plan, input.value)
  }

  const choose = (index: number) => {
    current = index
    fill()
    show()
  }

  const go = (step: string) => {
    tabs.forEach((tab) => {
      if (tab.dataset.go === step && tab.closest('ol')) tab.setAttribute('aria-current', 'step')
      else tab.removeAttribute('aria-current')
    })
    form.querySelectorAll<HTMLElement>('[data-step]').forEach((panel) => {
      panel.hidden = panel.dataset.step !== step
    })
    part('steps').scrollIntoView({ block: 'nearest' })
  }

  const read = () => {
    const plan = plans[current]
    const room = field('comodo').value as RoomId
    if (room !== plan.room) {
      plan.room = room
      if (!plan.measured) [plan.width, plan.length] = sizeOf(room)
      fill()
    }
    if (plan.width !== field('largura').valueAsNumber || plan.length !== field('comprimento').valueAsNumber) {
      plan.measured = true
    }
    plan.width = field('largura').valueAsNumber
    plan.length = field('comprimento').valueAsNumber
    plan.ceiling = field('teto').valueAsNumber
    field('altura').max = String(plan.ceiling)
    plan.height = field('altura').valueAsNumber
    plan.state = field('estado').value
    plan.piece = Number(field('peca').value)
    plan.layout = field('paginacao').value
    plan.walls = field('paredes').value
    plan.jobs = services.filter(({ checked }) => checked).map(({ value }) => value)
    order = {
      building: field('tipo').value,
      city: field('cidade_obra').value,
      start: field('inicio').value,
      material: field('material').value,
      note: field('recado').value,
    }
    show()
    store()
  }

  form.addEventListener('input', read)
  form.addEventListener('submit', (event) => event.preventDefault())
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      go(tab.dataset.go!)
      part('steps').querySelector<HTMLElement>('[aria-current]')!.focus({ preventScroll: true })
    })
  })

  form.querySelectorAll<HTMLButtonElement>('[data-count]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.count === 'portas' ? 'doors' : 'windows'
      const plan = plans[current]
      plan[key] = Math.min(MOST_OPENINGS, Math.max(0, plan[key] + Number(button.dataset.by)))
      show()
      store()
    })
  })

  add.addEventListener('click', () => {
    const next = rooms.find(({ id }) => !plans.some(({ room }) => room === id)) ?? rooms[1]
    plans.push(createPlan(next.id))
    choose(plans.length - 1)
    store()
    go('medidas')
  })

  remove.addEventListener('click', () => {
    plans.splice(current, 1)
    choose(Math.min(current, plans.length - 1))
    store()
    add.focus({ preventScroll: true })
  })

  copy.addEventListener('click', async () => {
    const label = copy.textContent
    try {
      await navigator.clipboard.writeText(planText(plans, order).replaceAll('*', ''))
      copy.textContent = 'Copiado'
    } catch {
      copy.textContent = 'Não deu para copiar'
    }
    setTimeout(() => (copy.textContent = label), 2200)
  })

  part('reset').addEventListener('click', () => {
    plans = [createPlan('sala')]
    order = createOrder()
    choose(0)
    try {
      localStorage.removeItem(STORE)
    } catch {
      return
    } finally {
      go('medidas')
    }
  })

  const resize = (width: number, length: number) => {
    field('largura').value = String(width)
    field('comprimento').value = String(length)
    read()
  }

  whenNear(section, () => {
    load()
    fill()
    show()
    import('./plan')
      .then(({ startPlan }) => startPlan(section, () => plans[current], resize))
      .catch(() => part('plan').remove())
  })
}
