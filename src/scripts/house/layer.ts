import {
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { clamp, createRandom, easeOut, smooth } from './math'

export interface Piece {
  position: [number, number, number]
  scale?: [number, number, number]
  rotation?: [number, number, number]
  delay: number
}

interface LayerOptions {
  from?: [number, number, number]
  span?: number
  grow?: boolean
  tones?: string[]
  seed?: number
}

const WAVE_REACH = 3.4
const WAVE_DELAY = 0.18
const WAVE_LENGTH = 0.85

const matrix = new Matrix4()
const hidden = new Matrix4().makeScale(0, 0, 0)
const position = new Vector3()
const scale = new Vector3()
const turn = new Quaternion()
const spin = new Quaternion()
const euler = new Euler()

export class Layer {
  readonly mesh: InstancedMesh
  private readonly pieces: Piece[]
  private readonly from: [number, number, number]
  private readonly span: number
  private readonly grow: boolean
  private progress = -1
  private order: 'XYZ' | 'YXZ' = 'XYZ'
  private readonly center = new Vector3()
  private readonly push = new Vector3()
  private readonly axis = new Vector3()
  private wave = -1
  private waving = false

  constructor(geometry: BufferGeometry, material: Material, pieces: Piece[], options: LayerOptions = {}) {
    this.pieces = pieces
    this.from = options.from ?? [0, 1.4, 0]
    this.span = options.span ?? 0.16
    this.grow = options.grow ?? false
    this.mesh = new InstancedMesh(geometry, material, pieces.length)
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    if (options.tones) this.paint(options.tones, options.seed ?? 7)
  }

  orderYFirst() {
    this.order = 'YXZ'
  }

  private paint(tones: string[], seed: number) {
    const random = createRandom(seed)
    const color = new Color()
    this.pieces.forEach((_, index) => {
      color.set(tones[Math.floor(random() * tones.length)])
      color.offsetHSL(0, 0, (random() - 0.5) * 0.05)
      this.mesh.setColorAt(index, color)
    })
  }

  touch(point: Vector3, normal: Vector3) {
    this.center.copy(point)
    const flat = Math.abs(normal.y) > 0.6
    this.axis.set(flat ? 1 : 0, flat ? 0 : 1, 0)
    if (this.pieces.length > 8) this.push.copy(normal).multiplyScalar(0.55)
    else this.push.set(0, 0.16, 0)
    this.wave = 0
  }

  advance(delta: number) {
    if (this.wave < 0) return false
    this.wave += delta
    if (this.wave > WAVE_REACH * WAVE_DELAY + WAVE_LENGTH) this.wave = -1
    return true
  }

  private moment(piece: Piece) {
    if (this.wave < 0) return 0
    const alone = this.pieces.length <= 8
    const [x, y, z] = piece.position
    const distance = alone ? 0 : Math.hypot(x - this.center.x, y - this.center.y, z - this.center.z)
    if (distance > WAVE_REACH) return 0
    return clamp((this.wave - distance * WAVE_DELAY) / WAVE_LENGTH)
  }

  update(progress: number) {
    if (progress === this.progress && this.wave < 0 && !this.waving) return false
    this.waving = this.wave >= 0
    this.progress = progress
    this.mesh.visible = progress > 0
    this.pieces.forEach((piece, index) => {
      const local = clamp((progress - piece.delay * (1 - this.span)) / this.span)
      if (local === 0) {
        this.mesh.setMatrixAt(index, hidden)
        return
      }
      const settled = easeOut(local)
      const away = 1 - settled
      const [width, height, depth] = piece.scale ?? [1, 1, 1]
      const size = this.grow ? 1 : clamp(local * 4)
      const rise = this.grow ? Math.max(settled, 0.001) : size
      scale.set(width * size, height * rise, depth * size)
      position.set(
        piece.position[0] + (this.grow ? 0 : this.from[0] * away),
        piece.position[1] + (this.grow ? (-height * (1 - settled)) / 2 : this.from[1] * away),
        piece.position[2] + (this.grow ? 0 : this.from[2] * away),
      )
      const moment = this.moment(piece)
      if (moment) position.addScaledVector(this.push, Math.sin(moment * Math.PI))
      euler.set(...(piece.rotation ?? [0, 0, 0]), this.order)
      turn.setFromEuler(euler)
      if (moment && this.pieces.length > 8) turn.premultiply(spin.setFromAxisAngle(this.axis, smooth(moment) * Math.PI * 2))
      matrix.compose(position, turn, scale)
      this.mesh.setMatrixAt(index, matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
    return true
  }
}
