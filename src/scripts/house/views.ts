import { lerp, range, smooth } from './math'

export interface View {
  turn: number
  tilt: number
  target: [number, number, number]
  fit: [number, number]
  cut: number
}

const WHOLE = 60

const steps: View[] = [
  { turn: 31, tilt: 8, target: [0.2, 1.95, 0.4], fit: [11.6, 7], cut: WHOLE },
  { turn: -30, tilt: 21, target: [0, 1.35, 0.4], fit: [13.2, 7.4], cut: WHOLE },
  { turn: 27, tilt: 24, target: [0.2, 1.9, 0.3], fit: [13.4, 7.6], cut: WHOLE },
  { turn: 5, tilt: 5, target: [2.1, 1.22, -1.2], fit: [3.9, 2.7], cut: WHOLE },
  { turn: 3, tilt: 8, target: [2.2, 1.22, -0.6], fit: [2.9, 2], cut: WHOLE },
]

export const rooms: Record<string, View> = {
  cozinha: { turn: 5, tilt: 9, target: [2.2, 1.2, -0.8], fit: [3.3, 2.3], cut: WHOLE },
  banheiro: { turn: 4, tilt: 9, target: [-1.95, 1.18, -1.7], fit: [3.9, 2.5], cut: 2 },
  quarto: { turn: 12, tilt: 13, target: [-1.95, 1.12, -1.6], fit: [4.1, 2.6], cut: 2 },
  gourmet: { turn: 66, tilt: 10, target: [4.6, 1.3, -0.25], fit: [4.3, 3.1], cut: WHOLE },
}

const night: View = { turn: 34, tilt: 7, target: [0.1, 1.9, 0.4], fit: [11.8, 7], cut: WHOLE }
const nightWithGrill: View = { turn: 38, tilt: 8, target: [0.9, 1.9, 0.2], fit: [13.6, 7.2], cut: WHOLE }

export const LAST_STEP = steps.length + 1

const lerpCut = (from: number, to: number, amount: number) => {
  const moved = from > to ? range(amount, 0, 0.3) : range(amount, 0.5, 0.95)
  return Math.exp(lerp(Math.log(from), Math.log(to), moved))
}

export function blend(from: View, to: View, amount: number): View {
  const mix = (a: number, b: number) => lerp(a, b, amount)
  const zoom = (a: number, b: number) => Math.exp(lerp(Math.log(a), Math.log(b), amount))
  return {
    turn: mix(from.turn, to.turn),
    tilt: mix(from.tilt, to.tilt),
    target: [
      mix(from.target[0], to.target[0]),
      mix(from.target[1], to.target[1]),
      mix(from.target[2], to.target[2]),
    ],
    fit: [zoom(from.fit[0], to.fit[0]), zoom(from.fit[1], to.fit[1])],
    cut: lerpCut(from.cut, to.cut, amount),
  }
}

const ROOM_STEP = steps.length

export function travel(step: number) {
  const index = Math.min(Math.floor(step), LAST_STEP - 1)
  const moved = step - index
  if (index === ROOM_STEP - 1) return { index, amount: smooth(range(moved, 0, 0.6)) }
  if (index === ROOM_STEP) return { index, amount: smooth(range(moved, 0.34, 0.86)) }
  return { index, amount: smooth(Math.min(moved, 1)) }
}

export function viewAt(step: number, room: View, grill: number): View {
  const views = [...steps, room, blend(night, nightWithGrill, grill)]
  const { index, amount } = travel(step)
  return blend(views[index], views[index + 1], amount)
}
