import { lerp, smooth } from './math'

export interface View {
  turn: number
  tilt: number
  target: [number, number, number]
  fit: [number, number]
}

export const views: View[] = [
  { turn: 31, tilt: 8, target: [0.2, 1.95, 0.4], fit: [11.6, 7] },
  { turn: -30, tilt: 21, target: [0, 1.35, 0.4], fit: [13.2, 7.4] },
  { turn: 27, tilt: 24, target: [0.2, 1.9, 0.3], fit: [13.4, 7.6] },
  { turn: 5, tilt: 5, target: [2.1, 1.22, -1.2], fit: [3.9, 2.7] },
  { turn: 3, tilt: 8, target: [2.2, 1.22, -0.6], fit: [2.9, 2] },
  { turn: 5, tilt: 9, target: [2.2, 1.2, -0.8], fit: [3.3, 2.3] },
  { turn: 34, tilt: 7, target: [0.1, 1.9, 0.4], fit: [11.8, 7] },
]

export function viewAt(step: number): View {
  const index = Math.min(Math.floor(step), views.length - 2)
  const amount = smooth(Math.min(step - index, 1))
  const from = views[index]
  const to = views[index + 1]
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
  }
}
