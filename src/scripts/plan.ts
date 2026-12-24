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
  Plane,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { colors } from '../data/builder'
import { stoneTones, tones } from '../data/planner'
import { createFurniture } from './furniture'
import { createRandom, damp, easeOut } from './house/math'
import { azulejoTexture } from './house/textures'
import { doorOf, has, windowOf, type Opening, type Plan } from './plan-model'
import { createStage } from './stage'

const MOST = 33
const COLUMNS = 17
const ROWS = 12
const TILE = [0.6, 0.3]
const TILT = 0.66
const TURN = -0.7
const OPENINGS = 3
const TILE_COLOR = '#9fbccb'
const COUNTER = '#4a5057'
const UNITS = {
  tijolo: { mortar: '#d8cfc4', side: '#b95a33', faces: ['#c0623a', '#b95a33', '#c66a41', '#b4552f'], width: 0.4 },
  bloco: { mortar: '#c9cac8', side: '#93979a', faces: ['#9a9ea0', '#92969a', '#a2a6a8', '#8d9194'], width: 0.8 },
}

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

function blockTexture({ mortar, faces }: (typeof UNITS)['tijolo']) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const context = canvas.getContext('2d')!
  context.fillStyle = mortar
  context.fillRect(0, 0, 256, 128)
  for (let row = 0; row < 2; row++) {
    for (let column = -1; column < 2; column++) {
      context.fillStyle = faces[(row * 2 + column + 2) % 2 + row * 2]
      context.fillRect(column * 128 + row * 64 + 3, row * 64 + 3, 122, 58)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export function startPlan(section: HTMLElement, read: () => Plan, resize: (width: number, length: number) => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const plan = section.querySelector<HTMLElement>('[data-plan]')!
  const handle = section.querySelector<HTMLElement>('[data-handle]')!
  const labels = [...section.querySelectorAll<HTMLElement>('[data-size]')]
  const box = new BoxGeometry(1, 1, 1)
  const paint = (color: string) => new MeshLambertMaterial({ color })

  const slab = new Mesh(box, paint('#a9a69f'))
  const plaster = paint('#f3f1ec')
  const rough = Object.values(UNITS).map((unit) => {
    const side = paint(unit.side)
    const faces = [0, 1].map(() => new MeshLambertMaterial({ map: blockTexture(unit) }))
    const cover = [
      [side, side, side, side, faces[0], side],
      [faces[1], side, side, side, side, side],
    ]
    return { faces, cover, width: unit.width }
  })
  const walls = [0, 1].map(() => new Mesh<BoxGeometry, MeshLambertMaterial | MeshLambertMaterial[]>(box, plaster))
  const tapes = [0, 1].map(() => new Mesh(box, new MeshLambertMaterial({ map: tapeTexture() })))
  const edges = [0, 1, 2, 3].map(() => new Plane())
  const limits = [0, 1, 2, 3].map(() => new Plane())
  const tiles = new InstancedMesh(box, new MeshLambertMaterial({ clippingPlanes: edges }), MOST * MOST)
  tiles.frustumCulled = false
  const glaze = new MeshLambertMaterial()
  const facing = new InstancedMesh(box, glaze, COLUMNS * ROWS * 2)
  facing.frustumCulled = false
  const random = createRandom(12)
  const color = new Color()
  const tint = (mesh: InstancedMesh, base: string, spread: number) => {
    for (let index = 0; index < mesh.count; index++) {
      mesh.setColorAt(index, color.set(base).offsetHSL(0, 0, (random() - 0.5) * spread))
    }
    return new Array<number>(mesh.count).fill(0)
  }
  const levels = tint(tiles, tones.claro, 0.045)
  const facingLevels = tint(facing, TILE_COLOR, 0.07)
  let shades = ''
  const furniture = createFurniture(box)

  const wood = paint('#8d5c38')
  const frame = paint('#ffffff')
  const glass = paint('#a8cbdc')
  const copper = paint('#8a4b2a')
  const assemble = (parts: [MeshLambertMaterial, number, number, number, number, number, number][]) => {
    const group = new Group()
    for (const [material, width, height, depth, x, y, z] of parts) {
      const mesh = new Mesh(box, material)
      mesh.scale.set(width, height, depth)
      mesh.position.set(x, y, z)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    return group
  }
  const doors = Array.from({ length: OPENINGS }, () =>
    assemble([
      [frame, 1, 1, 0.08, 0, 0.5, 0.04],
      [wood, 0.86, 0.95, 0.1, 0, 0.475, 0.05],
      [glass, 0.07, 0.03, 0.14, 0.32, 0.48, 0.07],
    ]),
  )
  const windows = Array.from({ length: OPENINGS }, () =>
    assemble([
      [frame, 1, 1, 0.09, 0, 0.5, 0.045],
      [glass, 0.41, 0.86, 0.1, -0.23, 0.5, 0.05],
      [glass, 0.41, 0.86, 0.1, 0.23, 0.5, 0.05],
    ]),
  )
  const pipes = assemble([
    [copper, 1, 0.05, 0.05, 0, 0.6, 0.06],
    [copper, 0.05, 1.5, 0.05, -0.3, 1.3, 0.06],
    [copper, 0.05, 0.6, 0.05, 0.05, 0.9, 0.06],
  ])

  const room = new Group()
  room.rotation.y = TURN
  room.add(slab, ...walls, ...tapes, tiles, facing, furniture.root, ...doors, ...windows, pipes)
  for (const mesh of [slab, ...walls, tiles, facing]) mesh.castShadow = mesh.receiveShadow = true
  tiles.castShadow = false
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
  let wall = read().ceiling
  let pattern = ''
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

  const hang = (group: Group, { width, height, sill }: Opening, side: number, along: number, most: number) => {
    group.visible = true
    group.scale.set(Math.min(width, most), Math.min(height, wall - sill), 1)
    group.rotation.y = side ? Math.PI / 2 : 0
    group.position.set(side ? -across / 2 : along, sill, side ? along : -deep / 2)
  }

  const placeOpenings = (current: Plan) => {
    for (const group of [...doors, ...windows]) group.visible = false
    const door = doorOf(current.room)
    if (current.doors) hang(doors[0], door, 0, across / 2 - 0.14 - door.width / 2, across * 0.8)
    const beside = [
      ...windows.slice(0, current.windows).map((group) => ({ group, opening: windowOf(current.room) })),
      ...doors.slice(1, current.doors).map((group) => ({ group, opening: door })),
    ]
    const slot = deep / beside.length
    beside.forEach(({ group, opening }, index) => hang(group, opening, 1, -deep / 2 + slot * (index + 0.5), slot * 0.86))
  }

  const draw = (delta: number) => {
    const current = read()
    const { room: kind, width: goalAcross, length: goalDeep, ceiling: goalWall, layout } = current
    const piece = has(current, 'piso') ? current.piece / 100 : 0
    const tile = has(current, 'azulejo') ? current.height : 0
    const diagonal = layout === 'diagonal'
    const nextShades = [current.floorLook, current.tileColor, current.tilePattern, current.stone].join()
    if (nextShades !== shades) {
      shades = nextShades
      tint(tiles, tones[current.floorLook] ?? tones.claro, 0.045)
      const printed = current.tilePattern && current.tilePattern !== 'liso'
      const plain = colors.find(({ id }) => id === current.tileColor)?.ink ?? TILE_COLOR
      tint(facing, printed ? '#f4f4f4' : plain, 0.07)
      glaze.map?.dispose()
      glaze.map = printed ? azulejoTexture(current.tilePattern, current.tileColor) : null
      if (glaze.map) {
        glaze.map.wrapS = RepeatWrapping
        glaze.map.repeat.x = TILE[0] / TILE[1]
      }
      glaze.needsUpdate = true
      furniture.tint(stoneTones[current.stone] ?? COUNTER)
      tiles.instanceColor!.needsUpdate = facing.instanceColor!.needsUpdate = true
    }
    const nextPattern = `${piece} ${layout}`
    if (nextPattern !== pattern) {
      pattern = nextPattern
      for (let index = 0; index < levels.length; index++) {
        levels[index] = -((index % MOST) + Math.floor(index / MOST)) * 0.07
      }
    }
    across = calm ? goalAcross : damp(across, goalAcross, 14, delta)
    deep = calm ? goalDeep : damp(deep, goalDeep, 14, delta)
    if (Math.abs(across - goalAcross) < 0.002) across = goalAcross
    if (Math.abs(deep - goalDeep) < 0.002) deep = goalDeep
    wall = calm ? goalWall : damp(wall, goalWall, 9, delta)
    if (Math.abs(wall - goalWall) < 0.002) wall = goalWall
    furniture.arrange(kind, across, deep)
    placeOpenings(current)
    const goalScale = fit(goalWall)
    if (!dragging) scale = calm || !scale ? goalScale : damp(scale, goalScale, 7, delta)
    if (Math.abs(scale - goalScale) < 0.02) scale = goalScale
    let moving = wall !== goalWall || across !== goalAcross || deep !== goalDeep || (!dragging && scale !== goalScale)

    view.scale.setScalar(scale)
    view.position.set(wide / 2, -high / 2 - wall * scale * 0.36, 0)
    room.position.set(0, 0, 0)
    const left = -across / 2
    const back = -deep / 2

    slab.scale.set(across + 0.24, 0.14, deep + 0.24)
    slab.position.set(0, -0.08, 0)
    walls[0].scale.set(across + 0.24, wall + 0.14, 0.12)
    walls[0].position.set(0, wall / 2 - 0.07, back - 0.06)
    walls[1].scale.set(0.12, wall + 0.14, deep + 0.12)
    walls[1].position.set(left - 0.06, wall / 2 - 0.07, 0.06)
    const raw = has(current, 'parede') && !has(current, 'reboco')
    const { faces, cover, width: unit } = rough[current.brick === 'bloco' ? 1 : 0]
    walls.forEach((mesh, side) => {
      mesh.material = raw ? cover[side] : plaster
      faces[side].map!.repeat.set((side ? deep : across) / unit, wall / 0.4)
    })
    pipes.visible = has(current, 'cano')
    pipes.position.set(0, 0, back)
    pipes.scale.x = across * 0.96
    pipes.children.slice(1).forEach((pipe) => (pipe.scale.x = 0.05 / pipes.scale.x))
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
      const column = index % MOST
      const row = Math.floor(index / MOST)
      let x = left + column * piece
      let z = back + row * piece
      let width = Math.min(piece, across / 2 - x)
      let length = Math.min(piece, deep / 2 - z)
      let inside = piece > 0 && width > 0.01 && length > 0.01
      if (diagonal) {
        const aside = (column - (MOST - 1) / 2) * piece * Math.SQRT1_2
        const ahead = (row - (MOST - 1) / 2) * piece * Math.SQRT1_2
        x = aside - ahead
        z = aside + ahead
        width = length = piece
        inside = piece > 0 && Math.abs(x) < across / 2 + piece * 0.7 && Math.abs(z) < deep / 2 + piece * 0.7
      } else {
        x += width / 2
        z += length / 2
      }
      if (settle(levels, index, inside, 0, delta)) moving = true
      const shown = inside && levels[index] > 0
      const away = 1 - easeOut(Math.max(levels[index], 0))
      dummy.position.set(x, away * 1.2, z)
      dummy.rotation.y = diagonal ? -Math.PI / 4 : 0
      dummy.scale.set(shown ? width - 0.014 : 0, shown ? 0.035 : 0, shown ? length - 0.014 : 0)
      dummy.updateMatrix()
      tiles.setMatrixAt(index, dummy.matrix)
    }
    tiles.instanceMatrix.needsUpdate = true
    dummy.rotation.y = 0

    for (let index = 0; index < facingLevels.length; index++) {
      const side = index % 2
      const spot = (index - side) / 2
      const column = spot % COLUMNS
      const row = Math.floor(spot / COLUMNS)
      const start = column * TILE[0]
      const bottom = row * TILE[1]
      const width = Math.min(TILE[0], (side ? deep : across) - start)
      const height = Math.min(TILE[1], tile - bottom)
      const inside = width > 0.01 && height > 0.01 && (!side || current.walls === 'todas')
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
    limits[0].setComponents(1, 0, 0, across / 2)
    limits[1].setComponents(-1, 0, 0, across / 2)
    limits[2].setComponents(0, 0, 1, deep / 2)
    limits[3].setComponents(0, 0, -1, deep / 2)
    edges.forEach((edge, index) => edge.copy(limits[index]).applyMatrix4(room.matrixWorld))
    pin(labels[0], 0, 0, -back + 0.5)
    pin(labels[1], -left + 0.5, 0, 0)
    pin(handle, -left, 0.02, -back)
    section.dataset.ready = ''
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
  stage.renderer.localClippingEnabled = true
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
}
