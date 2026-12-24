import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three'
import type { Piece } from './layer'

export interface Opening {
  from: number
  to: number
  bottom: number
  top: number
}

interface WallOptions {
  from: number
  to: number
  height: number
  brick: [number, number, number]
  openings?: Opening[]
  place: (along: number, up: number) => [number, number, number]
  turn?: number
  limit?: (up: number) => [number, number]
}

export function layWall(options: WallOptions): Piece[] {
  const [length, tall] = options.brick
  const courses = Math.round(options.height / tall)
  const pieces: Piece[] = []
  for (let course = 0; course < courses; course++) {
    const up = (course + 0.5) * tall
    const [low, high] = options.limit?.(up) ?? [options.from, options.to]
    const gaps = (options.openings ?? [])
      .filter((opening) => up > opening.bottom && up < opening.top)
      .sort((a, b) => a.from - b.from)
    const runs: [number, number][] = []
    let cursor = Math.max(low, options.from)
    for (const gap of gaps) {
      runs.push([cursor, gap.from])
      cursor = gap.to
    }
    runs.push([cursor, Math.min(high, options.to)])
    const shift = course % 2 ? length / 2 : 0
    for (const [start, end] of runs) {
      let left = Math.floor((start - options.from + shift) / length) * length + options.from - shift
      for (; left < end; left += length) {
        const a = Math.max(left, start)
        const b = Math.min(left + length, end)
        if (b - a < 0.03) continue
        const middle = (a + b) / 2
        const across = (middle - options.from) / (options.to - options.from)
        pieces.push({
          position: options.place(middle, up),
          scale: [(b - a) / length, 1, 1],
          rotation: [0, options.turn ?? 0, 0],
          delay: (course + across) / courses,
        })
      }
    }
  }
  return pieces
}

export function hollowBlock(length: number, tall: number, thick: number) {
  const joint = 0.012
  const h = (tall - joint) / 2
  const t = thick / 2
  const shape = new Shape()
  shape.moveTo(-t, -h)
  shape.lineTo(t, -h)
  shape.lineTo(t, h)
  shape.lineTo(-t, h)
  shape.closePath()
  const gap = 0.018
  const holeWidth = (thick - gap * 3) / 2
  const holeHeight = (tall - joint - gap * 4) / 3
  for (let column = 0; column < 2; column++) {
    for (let row = 0; row < 3; row++) {
      const x = -t + gap + column * (holeWidth + gap)
      const y = -h + gap + row * (holeHeight + gap)
      const hole = new Path()
      hole.moveTo(x, y)
      hole.lineTo(x, y + holeHeight)
      hole.lineTo(x + holeWidth, y + holeHeight)
      hole.lineTo(x + holeWidth, y)
      hole.closePath()
      shape.holes.push(hole)
    }
  }
  const geometry = new ExtrudeGeometry(shape, { depth: length - joint, bevelEnabled: false })
  geometry.translate(0, 0, -(length - joint) / 2)
  geometry.rotateY(Math.PI / 2)
  return geometry
}

export function slab(width: number, height: number, depth: number) {
  const geometry = new BoxGeometry(width, height, depth)
  const uv = geometry.attributes.uv
  const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]]
  for (let index = 0; index < uv.count; index++) {
    const [u, v] = faces[Math.floor(index / 4)]
    uv.setXY(index, uv.getX(index) * u, uv.getY(index) * v)
  }
  return geometry
}

export function clayTile(width: number, length: number) {
  const steps = 10
  const rise = 0.075
  const lip = 0.02
  const positions: number[] = []
  const indices: number[] = []
  const profile = (step: number) => {
    const u = step / steps
    const y = u < 0.6 ? Math.sin((u / 0.6) * Math.PI) * rise : -Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.02
    return [(u - 0.5) * width, y]
  }
  for (let step = 0; step <= steps; step++) {
    const [x, y] = profile(step)
    positions.push(x, y, -length / 2, x, y + 0.035, length / 2, x, y + 0.035 - lip, length / 2)
  }
  for (let step = 0; step < steps; step++) {
    const a = step * 3
    const b = a + 3
    indices.push(a, a + 1, b, b, a + 1, b + 1)
    indices.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function wallSkin(outline: [number, number][], openings: Opening[], depth: number) {
  const shape = new Shape()
  outline.forEach(([x, y], index) => (index ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  for (const { from, to, bottom, top } of openings) {
    const hole = new Path()
    hole.moveTo(from, bottom)
    hole.lineTo(from, top)
    hole.lineTo(to, top)
    hole.lineTo(to, bottom)
    hole.closePath()
    shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}
