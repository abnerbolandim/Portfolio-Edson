import { colors, floors, patterns, stones, walls } from '../data/builder'
import { cities } from '../data/contact'
import {
  bricks,
  buildings,
  jobs,
  layouts,
  materials,
  pieces,
  rooms,
  sides,
  starts,
  states,
  type RoomId,
} from '../data/planner'

export interface Plan {
  room: RoomId
  width: number
  length: number
  ceiling: number
  doors: number
  windows: number
  state: string
  jobs: string[]
  piece: number
  layout: string
  height: number
  walls: string
  brick: string
  floorLook: string
  tileColor: string
  tilePattern: string
  stone: string
  cover: string
  measured: boolean
}

export interface Order {
  building: string
  city: string
  start: string
  material: string
  note: string
  boxes: Record<string, number>
}

export interface Opening {
  width: number
  height: number
  sill: number
}

export const MOST_ROOMS = 8
export const MOST_OPENINGS = 3
export const NOTE_LENGTH = 300

export const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
export const has = (plan: Plan, job: string) => plan.jobs.includes(job)
export const floorOf = (plan: Plan) => plan.width * plan.length
export const sizeOf = (room: RoomId) => rooms.find(({ id }) => id === room)!.size

const DOORS: Partial<Record<RoomId, number>> = { banheiro: 0.6, garagem: 2.4 }

export const doorOf = (room: RoomId): Opening => ({ width: DOORS[room] ?? 0.8, height: 2.1, sill: 0 })
export const windowOf = (room: RoomId): Opening =>
  room === 'banheiro' ? { width: 0.6, height: 0.6, sill: 1.5 } : { width: 1.2, height: 1.1, sill: 1 }

export const createPlan = (room: RoomId): Plan => {
  const [width, length] = sizeOf(room)
  return {
    room,
    width,
    length,
    ceiling: 2.7,
    doors: 1,
    windows: 1,
    state: '',
    jobs: ['piso'],
    piece: 60,
    layout: 'reto',
    height: 1.5,
    walls: 'todas',
    brick: 'tijolo',
    floorLook: '',
    tileColor: '',
    tilePattern: '',
    stone: '',
    cover: '',
    measured: false,
  }
}

export const boxKinds = [...pieces.map(String), 'azulejo']

export const createOrder = (): Order => ({ building: '', city: '', start: '', material: '', note: '', boxes: {} })

export const boxOf = (value: unknown) =>
  typeof value === 'number' && value >= 0.2 && value <= 10 ? Math.round(value * 100) / 100 : 0

export const nameOf = (plans: Plan[], index: number) => {
  const { room } = plans[index]
  const name = rooms.find(({ id }) => id === room)!.name
  if (plans.filter((plan) => plan.room === room).length < 2) return name
  return `${name} ${plans.slice(0, index + 1).filter((plan) => plan.room === room).length}`
}

const edgeOf = (plan: Plan) => (plan.width + plan.length) * 2

const covered = ({ width, height, sill }: Opening, limit: number) =>
  width * Math.max(0, Math.min(limit, sill + height) - sill)

const wallOf = (plan: Plan, limit: number) =>
  Math.max(
    0,
    edgeOf(plan) * limit -
      plan.doors * covered(doorOf(plan.room), limit) -
      plan.windows * covered(windowOf(plan.room), limit),
  )

export const spareOf = (plan: Plan) => (plan.layout === 'diagonal' ? 1.15 : 1.1)

export const figuresOf = (plan: Plan) => {
  const floor = has(plan, 'piso') ? floorOf(plan) * spareOf(plan) : 0
  const single = Math.max(0, plan.width * plan.height - Math.min(plan.doors, 1) * covered(doorOf(plan.room), plan.height))
  const tile = has(plan, 'azulejo') ? (plan.walls === 'uma' ? single : wallOf(plan, plan.height)) * 1.1 : 0
  const bare = has(plan, 'azulejo') && plan.walls === 'todas'
  const wall = has(plan, 'parede') ? wallOf(plan, plan.ceiling) : 0
  const { perMeter } = bricks.find(({ id }) => id === plan.brick)!
  return {
    floor,
    count: Math.ceil(floor / (plan.piece / 100) ** 2 - 0.001),
    skirting: floor && !bare ? Math.max(0, edgeOf(plan) - plan.doors * doorOf(plan.room).width) : 0,
    tile,
    wall,
    units: Math.ceil(wall * perMeter * 1.1 - 0.001),
    plaster: has(plan, 'reboco') ? wallOf(plan, plan.ceiling) : 0,
  }
}

const plural = (count: number, one: string, many: string) => (count ? `${count} ${count > 1 ? many : one}` : '')

const boxText = (area: number, box: number | undefined) =>
  box ? plural(Math.ceil(area / box - 0.001), 'caixa', 'caixas') : ''

export const listOf = (plans: Plan[], { boxes }: Order) => {
  const all = plans.map((plan) => ({ plan, ...figuresOf(plan) }))
  const total = (key: 'skirting' | 'tile' | 'plaster') => all.reduce((sum, item) => sum + item[key], 0)
  const list: { name: string; amount: string; kind?: string }[] = pieces.flatMap((piece) => {
    const same = all.filter((item) => item.plan.piece === piece && item.floor)
    if (!same.length) return []
    const area = same.reduce((sum, { floor }) => sum + floor, 0)
    const count = same.reduce((sum, item) => sum + item.count, 0)
    const packed = boxText(area, boxes[piece])
    return [
      {
        name: `Piso ${piece} × ${piece} cm`,
        amount: `${format(area)} m² (${packed && `${packed}, `}${count} peças)`,
        kind: String(piece),
      },
    ]
  })
  if (total('skirting')) list.push({ name: 'Rodapé', amount: `${format(total('skirting'))} m` })
  if (total('tile')) {
    const packed = boxText(total('tile'), boxes.azulejo)
    list.push({ name: 'Azulejo', amount: `${format(total('tile'))} m²${packed && ` (${packed})`}`, kind: 'azulejo' })
  }
  for (const { id, name, many } of bricks) {
    const same = all.filter(({ plan, wall }) => wall && plan.brick === id)
    if (!same.length) continue
    const area = same.reduce((sum, { wall }) => sum + wall, 0)
    const units = same.reduce((sum, item) => sum + item.units, 0)
    list.push({ name: `Parede, ${name.toLowerCase()} cm`, amount: `${format(area)} m² (${units.toLocaleString('pt-BR')} ${many})` })
  }
  if (total('plaster')) list.push({ name: 'Reboco', amount: `${format(total('plaster'))} m²` })
  return list
}

export const sizeText = (plan: Plan) =>
  [
    `${format(plan.width)} × ${format(plan.length)} m (${format(floorOf(plan))} m²)`,
    `teto a ${format(plan.ceiling)} m`,
    plural(plan.doors, 'porta', 'portas'),
    plural(plan.windows, 'janela', 'janelas'),
    states.find(({ id }) => id === plan.state)?.message,
  ]
    .filter(Boolean)
    .join(', ')

const messageOf = (list: readonly { id: string; message: string }[], chosen: string) =>
  list.find(({ id }) => id === chosen)?.message ?? ''

export const workText = (plan: Plan) =>
  jobs
    .filter(({ id }) => has(plan, id))
    .map(({ id, message }) => {
      if (id === 'piso') {
        const look = messageOf(floors, plan.floorLook)
        const turned = plan.layout === 'diagonal' ? ' na diagonal' : ''
        return `${message} de ${plan.piece} × ${plan.piece} cm${turned}${look && ` em ${look}`}`
      }
      if (id === 'azulejo') {
        const where = plan.walls === 'uma' ? ' só na parede do fundo' : ''
        const color = colors.find(({ id }) => id === plan.tileColor)?.name.toLowerCase()
        const look = ['azulejo', color, messageOf(patterns, plan.tilePattern)].filter(Boolean).join(' ')
        return `${look} na parede até ${format(plan.height)} m${where}`
      }
      if (id === 'parede') return `${message} de ${plan.brick === 'bloco' ? 'bloco de concreto' : 'tijolo cerâmico'}`
      if (id === 'bancada' && plan.stone) return `${message} de ${messageOf(stones, plan.stone)}`
      return message
    })
    .concat(plan.cover ? `parede de ${messageOf(walls, plan.cover)}` : [])
    .join(', ') || 'serviço a combinar'

export const planText = (plans: Plan[], order: Order) => {
  const list = plans.map((plan, index) => `*${nameOf(plans, index)}:* ${sizeText(plan)}.\nServiço: ${workText(plan)}.`)
  const supplies = listOf(plans, order).map(({ name, amount }) => `${name}: ${amount}`)
  const building = buildings.find(({ id }) => id === order.building)
  const details = [
    building || order.city
      ? `A obra é ${building ? `em ${building.message}` : ''}${building && order.city ? ', ' : ''}${order.city ? `em ${order.city}` : ''}.`
      : '',
    starts.find(({ id }) => id === order.start)?.message,
    materials.find(({ id }) => id === order.material)?.message,
    order.note.trim() ? `Recado: ${order.note.trim()}` : '',
  ].filter(Boolean)
  return [
    ...list,
    supplies.length ? `*Conta aproximada, com sobra:*\n${supplies.join('\n')}` : '',
    details.join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
}

const number = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

const option = <Value,>(value: unknown, options: readonly Value[], fallback: Value) =>
  options.includes(value as Value) ? (value as Value) : fallback

const ids = <Id,>(list: readonly { id: Id }[]) => list.map(({ id }) => id)

export const restore = (text: string | null) => {
  try {
    const saved = JSON.parse(text ?? '') as { plans: Partial<Plan>[]; order: Partial<Order> }
    const plans = saved.plans.slice(0, MOST_ROOMS).map((plan): Plan => {
      const base = createPlan(option(plan.room, ids(rooms), 'sala'))
      const ceiling = number(plan.ceiling, 2.2, 3.5, base.ceiling)
      return {
        room: base.room,
        width: number(plan.width, 1, 10, base.width),
        length: number(plan.length, 1, 10, base.length),
        ceiling,
        doors: Math.round(number(plan.doors, 0, MOST_OPENINGS, base.doors)),
        windows: Math.round(number(plan.windows, 0, MOST_OPENINGS, base.windows)),
        state: option<string>(plan.state, ids(states), ''),
        jobs: ids(jobs).filter((id) => plan.jobs?.includes(id)),
        piece: option<number>(plan.piece, pieces, base.piece),
        layout: option<string>(plan.layout, ids(layouts), base.layout),
        height: number(plan.height, 0.6, ceiling, base.height),
        walls: option<string>(plan.walls, ids(sides), base.walls),
        brick: option<string>(plan.brick, ids(bricks), base.brick),
        floorLook: option(plan.floorLook, ids(floors), ''),
        tileColor: option(plan.tileColor, ids(colors), ''),
        tilePattern: option(plan.tilePattern, ids(patterns), ''),
        stone: option(plan.stone, ids(stones), ''),
        cover: option(plan.cover, ids(walls), ''),
        measured: true,
      }
    })
    if (!plans.length) return undefined
    const order: Order = {
      building: option<string>(saved.order.building, ids(buildings), ''),
      city: option(saved.order.city, cities, ''),
      start: option<string>(saved.order.start, ids(starts), ''),
      material: option<string>(saved.order.material, ids(materials), ''),
      note: typeof saved.order.note === 'string' ? saved.order.note.slice(0, NOTE_LENGTH) : '',
      boxes: Object.fromEntries(boxKinds.map((kind) => [kind, boxOf(saved.order.boxes?.[kind])])),
    }
    return { plans, order }
  } catch {
    return undefined
  }
}

const LINK = '#plano='

export const linkOf = (plans: Plan[], order: Order) => {
  const bytes = new TextEncoder().encode(JSON.stringify({ plans, order }))
  const text = btoa(String.fromCharCode(...bytes))
  return `${location.origin}/${LINK}${text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`
}

export const isPlanLink = () => location.hash.startsWith(LINK)

export const readLink = () => {
  if (!isPlanLink()) return undefined
  try {
    const text = atob(location.hash.slice(LINK.length).replaceAll('-', '+').replaceAll('_', '/'))
    return restore(new TextDecoder().decode(Uint8Array.from(text, (letter) => letter.charCodeAt(0))))
  } catch {
    return undefined
  }
}
