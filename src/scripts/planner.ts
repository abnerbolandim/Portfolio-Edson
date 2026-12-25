import { whatsappLink } from '../data/contact'
import { bricks, rooms, starters, type RoomId } from '../data/planner'
import { whenNear } from './near'
import { watchNote } from './note'
import { say, shareLink } from './share'
import {
  boxKinds,
  boxOf,
  createOrder,
  createPlan,
  figuresOf,
  floorOf,
  format,
  has,
  isPlanLink,
  linkOf,
  listOf,
  MOST_OPENINGS,
  MOST_ROOMS,
  nameOf,
  NOTE_LENGTH,
  planText,
  readLink,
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

  const house = document.querySelector<HTMLElement>('[data-builder]')

  let plans: Plan[] = [createPlan('sala')]
  let order: Order = createOrder()
  let current = 0
  const fresh = new WeakSet(plans)

  const note = watchNote(part('note'), (text) => {
    field('recado').value = text
    read()
  })

  const load = () => {
    try {
      const saved = readLink() ?? restore(localStorage.getItem(STORE))
      if (saved) ({ plans, order } = saved)
    } catch {
      return
    }
  }

  const store = () => {
    if (isPlanLink()) history.replaceState(null, '', location.pathname)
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
    const list = listOf(plans, order)
    const kinds = list.map(({ kind }) => kind)
    part('boxes').hidden = !kinds.some(Boolean)
    section.querySelectorAll<HTMLElement>('[data-box]').forEach((label) => {
      label.hidden = !kinds.includes(label.dataset.box)
    })
    part('supplies').hidden = !list.length
    part('list').replaceChildren(
      ...list.map(({ name, amount }) => {
        const row = document.createElement('div')
        row.append(create('dt', name), create('dd', amount))
        return row
      }),
    )
  }

  const built = (name: string) => house!.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value

  const showCarry = () => {
    const plan = plans[current]
    const match = house?.dataset.touched === '' && built('comodo').replace('gourmet', 'area') === plan.room
    part('carry').hidden = !match
    if (match) part('built').textContent = house!.dataset.summary!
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
    const { floor, count, tile, wall, units } = figuresOf(plan)
    const { many } = bricks.find(({ id }) => id === plan.brick)!
    part('units').textContent = `${format(wall)} m², uns ${units.toLocaleString('pt-BR')} ${many} com a sobra.`
    part('starters').hidden = !fresh.has(plan)
    section.querySelectorAll<HTMLElement>('[data-starter]').forEach((button) => {
      const { room, jobs } = starters.find(({ id }) => id === button.dataset.starter)!
      button.ariaPressed = String(room === plan.room && jobs.join() === plan.jobs.join())
    })
    part('twin').hidden = plans.length >= MOST_ROOMS
    part('floor').textContent = `${format(floor)} m² com a sobra, ou ${count} peças.`
    part('tile').textContent = `${format(tile)} m² com a sobra.`
    part('title').textContent = nameOf(plans, current)
    part('area').textContent = `${format(floorOf(plan))} m²`

    showRooms()
    showSummary()
    showCarry()
    remove.hidden = plans.length < 2
    add.hidden = plans.length >= MOST_ROOMS
    part('left').textContent = String(NOTE_LENGTH - order.note.length)
    part('send').ariaDisabled = String(!note.check())
    part<HTMLAnchorElement>('send').href = whatsappLink(
      `Olá, Edson! Planejei a minha obra no site.\n\n${planText(plans, order)}\n\nPode me passar um orçamento?`,
    )
    section.dispatchEvent(new Event('plan'))
  }


  const pick = (name: string, value: string) => {
    form.querySelectorAll<HTMLInputElement>(`[name="${name}"]`).forEach((input) => {
      input.checked = input.value === value
    })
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
      tijolo: plan.brick,
      recado: order.note,
    }
    pick('cor_piso', plan.floorLook)
    pick('cor_azulejo', plan.tileColor)
    pick('desenho', plan.tilePattern)
    pick('pedra', plan.stone)
    pick('estado', plan.state)
    pick('tipo', order.building)
    pick('cidade_obra', order.city)
    pick('inicio', order.start)
    pick('material', order.material)
    for (const [name, value] of Object.entries(values)) field(name).value = String(value)
    for (const kind of boxKinds) {
      field(`caixa_${kind}`).value = order.boxes[kind] ? String(order.boxes[kind]).replace('.', ',') : ''
    }
    for (const input of services) input.checked = has(plan, input.value)
  }

  const choose = (index: number) => {
    current = index
    fill()
    show()
  }

  const go = (step: string) => {
    if (step !== 'medidas') {
      fresh.delete(plans[current])
      part('starters').hidden = true
    }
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
    plan.floorLook = field('cor_piso').value
    plan.tileColor = field('cor_azulejo').value
    plan.tilePattern = field('desenho').value
    plan.stone = field('pedra').value
    plan.brick = field('tijolo').value
    plan.jobs = services.filter(({ checked }) => checked).map(({ value }) => value)
    order = {
      building: field('tipo').value,
      city: field('cidade_obra').value,
      start: field('inicio').value,
      material: field('material').value,
      note: field('recado').value,
      boxes: Object.fromEntries(
        boxKinds.map((kind) => [kind, boxOf(parseFloat(field(`caixa_${kind}`).value.replace(',', '.')))]),
      ),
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
    const plan = createPlan(next.id)
    plans.push(plan)
    fresh.add(plan)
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

  section.querySelectorAll<HTMLElement>('[data-starter]').forEach((button) => {
    button.addEventListener('click', () => {
      const plan = plans[current]
      const { room, state, height, jobs } = starters.find(({ id }) => id === button.dataset.starter)!
      if (!plan.measured) [plan.width, plan.length] = sizeOf(room)
      Object.assign(plan, { room, state, height: Math.min(height, plan.ceiling), jobs: [...jobs] })
      fill()
      show()
      store()
      const picked = form.querySelector<HTMLElement>('[name="comodo"]:checked')!.parentElement!
      const strip = picked.parentElement!
      const left = picked.getBoundingClientRect().left - strip.getBoundingClientRect().left - 20
      strip.scrollBy({ left, behavior: 'smooth' })
    })
  })

  part('twin').addEventListener('click', () => {
    plans.splice(current + 1, 0, structuredClone(plans[current]))
    choose(current + 1)
    store()
    say(part('twin'), 'Copiado, já pode mudar')
  })

  part('send').addEventListener('click', () => {
    if (part('send').ariaDisabled === 'true') note.refuse()
  })

  copy.addEventListener('click', async () => {
    if (!note.check()) return note.refuse()
    try {
      await navigator.clipboard.writeText(planText(plans, order).replaceAll('*', ''))
      say(copy, 'Copiado')
    } catch {
      say(copy, 'Não deu para copiar')
    }
  })

  part('use').addEventListener('click', () => {
    const plan = plans[current]
    const bedroom = plan.room === 'quarto'
    plan.floorLook = built('piso')
    plan.stone = built('bancada')
    plan.tileColor = bedroom ? '' : built('cor')
    plan.tilePattern = bedroom ? '' : built('azulejo')
    plan.cover = bedroom ? built('parede') : ''
    plan.jobs = [...new Set([...plan.jobs, 'piso', 'bancada', ...(bedroom ? [] : ['azulejo'])])]
    fill()
    show()
    store()
    say(part('use'), 'Pronto, está no plano')
  })
  house?.addEventListener('change', () => setTimeout(showCarry))

  part('share').addEventListener('click', () => {
    if (!note.check()) return note.refuse()
    shareLink(part('share'), { title: 'Plano da obra', url: linkOf(plans, order) })
  })

  part('reset').addEventListener('click', () => {
    plans = [createPlan('sala')]
    fresh.add(plans[0])
    order = createOrder()
    choose(0)
    if (isPlanLink()) history.replaceState(null, '', location.pathname)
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

  const wanted = services.find(({ value }) => value === new URLSearchParams(location.search).get('servico'))?.value

  const start = () => {
    load()
    if (wanted) {
      const plan = plans[current]
      plan.jobs = fresh.has(plan) ? [wanted] : [...new Set([...plan.jobs, wanted])]
      history.replaceState(null, '', location.pathname + location.hash)
      store()
    }
    fill()
    show()
    import('./plan')
      .then(({ startPlan }) => startPlan(section, () => plans[current], resize))
      .catch(() => part('plan').remove())
  }

  if (isPlanLink()) {
    start()
    go('resumo')
    section.scrollIntoView({ behavior: 'instant' })
  } else if (wanted) {
    start()
    go('servicos')
  } else whenNear(section, start)

  addEventListener('hashchange', () => {
    if (isPlanLink()) location.reload()
  })
}
