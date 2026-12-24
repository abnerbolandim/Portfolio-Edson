export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount

export const range = (value: number, start: number, end: number) => clamp((value - start) / (end - start))

export const smooth = (value: number) => value * value * (3 - 2 * value)

export const easeOut = (value: number) => 1 - (1 - value) ** 4

export const damp = (from: number, to: number, speed: number, delta: number) =>
  lerp(from, to, 1 - Math.exp(-speed * delta))

export function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}
