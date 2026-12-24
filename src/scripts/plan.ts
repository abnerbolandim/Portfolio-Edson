import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PCFShadowMap,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { createFurniture } from './furniture'
import { createRandom, damp, easeOut } from './house/math'
import type { Shape } from './planner'
import { createStage } from './stage'

const MOST = 23
const COLUMNS = 17
const ROWS = 9
const TILE = [0.6, 0.3]
const TILT = 0.66
const TURN = -0.7
const WALL = 0.9

function tapeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 64
  const context = canvas.getContext('2d')!
  context.fillStyle = '#f0b62c'
  context.fillRect(0, 0, 512, 64)
  context.fillStyle = '#24272b'
  for (let mark = 0; mark < 10; mark++) context.fillRect(mark * 51.2, 0, 5, mark ? (mark === 5 ? 40 : 26) : 64)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export function startPlan(section: HTMLElement, read: () => Shape, resize: (width: number, length: number) => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const plan = section.querySelector<HTMLElement>('[data-plan]')!
  const handle = section.querySelector<HTMLElement>('[data-handle]')!
  const labels = [...section.querySelectorAll<HTMLElement>('[data-size]')]
  const box = new BoxGeometry(1, 1, 1)
  const paint = (color: string) => new MeshLambertMaterial({ color })

  const slab = new Mesh(box, paint('#a9a69f'))
  const wallMaterial = paint('#f3f1ec')
  const walls = [new Mesh(box, wallMaterial), new Mesh(box, wallMaterial)]
  const tapes = [0, 1].map(() => new Mesh(box, new MeshLambertMaterial({ map: tapeTexture() })))
  const tiles = new InstancedMesh(box, new MeshLambertMaterial(), MOST * MOST)
  tiles.frustumCulled = false
  const facing = new InstancedMesh(box, new MeshLambertMaterial(), COLUMNS * ROWS * 2)
  facing.frustumCulled = false
  const random = createRandom(12)
  const color = new Color()
  const tint = (mesh: InstancedMesh, base: string, spread: number) => {
    for (let index = 0; index < mesh.count; index++) {
      mesh.setColorAt(index, color.set(base).offsetHSL(0, 0, (random() - 0.5) * spread))
    }
    return new Array<number>(mesh.count).fill(0)
  }
  const levels = tint(tiles, '#d9d3c8', 0.045)
  const facingLevels = tint(facing, '#9fbccb', 0.07)
  const furniture = createFurniture(box)

  const room = new Group()
  room.rotation.y = TURN
  room.add(slab, ...walls, ...tapes, tiles, facing, furniture.root)
  for (const mesh of [slab, ...walls, tiles, facing]) mesh.castShadow = mesh.receiveShadow = true
  const view = new Group()
  view.rotation.x = TILT
  view.add(room)

  const dummy = new Object3D()
  const point = new Vector3()
  const origin = new Vector3()
  let wide = 1
  let high = 1
  let across = read().width
  let deep = read().length
  let wall = WALL
  let piece = read().piece
  let scale = 0
  let dragging = false

  const fit = (tall: number) => {
    const sin = Math.abs(Math.sin(TURN))
    const cos = Math.cos(TURN)
    const flatWidth = across * cos + deep * sin + 1.1
    const flatHeight = (across * sin + deep * cos) * Math.sin(TILT) + tall * Math.cos(TILT) + 0.9
    return Math.min(wide / flatWidth, high / flatHeight) * 0.94
  }

  const pin = (element: HTMLElement, x: number, y: number, z: number) => {
    point.set(x, y, z)
    room.localToWorld(point).project(stage.camera)
    const left = ((point.x + 1) / 2) * wide
    const top = ((1 - point.y) / 2) * high
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -50%)`
  }

  const settle = (list: number[], index: number, inside: boolean, wait: number, delta: number) => {
    if (!inside) {
      list[index] = -wait
      return false
    }
    if (list[index] >= 1) return false
    list[index] = calm ? 1 : Math.min(1, list[index] + delta * 3)
    return true
  }

  const draw = (delta: number) => {
    const { room: kind, width: goalAcross, length: goalDeep, piece: goalPiece, tile } = read()
    if (goalPiece !== piece) {
      piece = goalPiece
      for (let index = 0; index < levels.length; index++) {
        levels[index] = -((index % MOST) + Math.floor(index / MOST)) * 0.07
      }
    }
    across = calm ? goalAcross : damp(across, goalAcross, 14, delta)
    deep = calm ? goalDeep : damp(deep, goalDeep, 14, delta)
    if (Math.abs(across - goalAcross) < 0.002) across = goalAcross
    if (Math.abs(deep - goalDeep) < 0.002) deep = goalDeep
    const goalWall = Math.max(WALL, tile ? tile + 0.06 : 0)
    wall = calm ? goalWall : damp(wall, goalWall, 9, delta)
    if (Math.abs(wall - goalWall) < 0.002) wall = goalWall
    const tall = Math.max(goalWall, furniture.arrange(kind, across, deep))
    const goalScale = fit(tall)
    if (!dragging) scale = calm || !scale ? goalScale : damp(scale, goalScale, 7, delta)
    if (Math.abs(scale - goalScale) < 0.02) scale = goalScale
    let moving = wall !== goalWall || across !== goalAcross || deep !== goalDeep || (!dragging && scale !== goalScale)

    view.scale.setScalar(scale)
    view.position.set(wide / 2, -high / 2 - tall * scale * 0.32, 0)
    room.position.set(0, 0, 0)
    const left = -across / 2
    const back = -deep / 2

    slab.scale.set(across + 0.24, 0.14, deep + 0.24)
    slab.position.set(0, -0.08, 0)
    walls[0].scale.set(across + 0.24, wall + 0.14, 0.12)
    walls[0].position.set(0, wall / 2 - 0.07, back - 0.06)
    walls[1].scale.set(0.12, wall + 0.14, deep + 0.12)
    walls[1].position.set(left - 0.06, wall / 2 - 0.07, 0.06)
    tapes[0].scale.set(across, 0.02, 0.16)
    tapes[0].position.set(0, 0.02, -back + 0.3)
    tapes[1].scale.set(deep, 0.02, 0.16)
    tapes[1].rotation.y = Math.PI / 2
    tapes[1].position.set(-left + 0.3, 0.02, 0)
    tapes.forEach((tape, index) => {
      const { map } = tape.material as MeshLambertMaterial
      map!.repeat.x = index ? deep : across
    })

    for (let index = 0; index < levels.length; index++) {
      const startX = (index % MOST) * piece
      const startZ = Math.floor(index / MOST) * piece
      const width = Math.min(piece, across - startX)
      const length = Math.min(piece, deep - startZ)
      const inside = piece > 0 && width > 0.01 && length > 0.01
      if (settle(levels, index, inside, 0, delta)) moving = true
      const shown = inside && levels[index] > 0
      const away = 1 - easeOut(Math.max(levels[index], 0))
      dummy.position.set(left + startX + width / 2, away * 1.2, back + startZ + length / 2)
      dummy.scale.set(shown ? width - 0.014 : 0, shown ? 0.035 : 0, shown ? length - 0.014 : 0)
      dummy.updateMatrix()
      tiles.setMatrixAt(index, dummy.matrix)
    }
    tiles.instanceMatrix.needsUpdate = true

    for (let index = 0; index < facingLevels.length; index++) {
      const side = index % 2
      const spot = (index - side) / 2
      const column = spot % COLUMNS
      const row = Math.floor(spot / COLUMNS)
      const start = column * TILE[0]
      const bottom = row * TILE[1]
      const width = Math.min(TILE[0], (side ? deep : across) - start)
      const height = Math.min(TILE[1], tile - bottom)
      const inside = width > 0.01 && height > 0.01
      if (settle(facingLevels, index, inside, column * 0.05 + row * 0.12, delta)) moving = true
      const shown = inside && facingLevels[index] > 0
      const away = (1 - easeOut(Math.max(facingLevels[index], 0))) * 0.8 + 0.012
      const along = start + width / 2
      dummy.position.set(side ? left + away : left + along, bottom + height / 2 + 0.02, side ? back + along : back + away)
      dummy.scale.set(side ? 0.024 : width - 0.014, height - 0.014, side ? width - 0.014 : 0.024)
      if (!shown) dummy.scale.setScalar(0)
      dummy.updateMatrix()
      facing.setMatrixAt(index, dummy.matrix)
    }
    facing.instanceMatrix.needsUpdate = true

    view.updateMatrixWorld(true)
    pin(labels[0], 0, 0, -back + 0.5)
    pin(labels[1], -left + 0.5, 0, 0)
    pin(handle, -left, 0.02, -back)
    return moving
  }

  const stage = createStage(
    section.querySelector('canvas')!,
    (width, height) => {
      wide = width
      high = height
      scale = 0
    },
    draw,
  )
  stage.renderer.shadowMap.enabled = true
  stage.renderer.shadowMap.type = PCFShadowMap
  const sun = new DirectionalLight('#fff6e8', 2.1)
  sun.position.set(700, 1100, 700)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  sun.shadow.normalBias = 2
  Object.assign(sun.shadow.camera, { left: -700, right: 700, top: 700, bottom: -700, near: 100, far: 3200 })
  stage.scene.add(new AmbientLight('#e6ecf2', 1.75), sun, sun.target, view)

  const floorAt = (event: PointerEvent) => {
    const area = plan.getBoundingClientRect()
    point.set(((event.clientX - area.left) / wide) * 2 - 1, 1 - ((event.clientY - area.top) / high) * 2, 0.5)
    point.unproject(stage.camera)
    room.worldToLocal(point)
    room.worldToLocal(origin.copy(stage.camera.position))
    const along = origin.y / (origin.y - point.y)
    return { x: origin.x + (point.x - origin.x) * along, z: origin.z + (point.z - origin.z) * along }
  }

  handle.addEventListener('pointerdown', (event) => {
    dragging = true
    handle.setPointerCapture(event.pointerId)
    event.preventDefault()
  })
  handle.addEventListener('pointermove', (event) => {
    if (!dragging) return
    const { x, z } = floorAt(event)
    resize(x * 2, z * 2)
  })
  const release = () => {
    dragging = false
    stage.wake()
  }
  handle.addEventListener('pointerup', release)
  handle.addEventListener('pointercancel', release)
  section.addEventListener('plan', stage.wake)
  section.dataset.ready = ''
}
