import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Plane,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type MeshStandardMaterialParameters,
  type Object3D,
  type Raycaster,
  type Texture,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Layer, type Piece } from './layer'
import { clayTile, hollowBlock, layWall, slab, wallSkin, type Opening } from './shapes'
import { azulejoTexture, floorTexture, stoneTexture } from './textures'
import { clamp, createRandom, damp, range } from './math'

export interface Build {
  walls: number
  structure: number
  tiles: number
  finish: number
}

const LEFT = -4.2
const RIGHT = 4.2
const FRONT = 2.6
const BACK = -2.6
const TALL = 2.8
const THICK = 0.16
const EAVE = TALL + 0.18
const RIDGE = 1.5

const windowGap: Opening = { from: -3.4, to: -1.8, bottom: 1, top: 2.2 }
const doorGap: Opening = { from: -0.95, to: -0.05, bottom: 0, top: 2.2 }
const wideGap: Opening = { from: 0.5, to: 3.7, bottom: 0, top: 2.4 }
const frontGaps = [windowGap, doorGap, wideGap]

type Box = [x: number, y: number, z: number, width: number, height: number, depth: number, delay?: number]

const toPieces = (boxes: Box[]): Piece[] =>
  boxes.map(([x, y, z, width, height, depth, delay = 0]) => ({
    position: [x, y, z],
    scale: [width, height, depth],
    delay,
  }))

const breathe = () => new Promise((resolve) => setTimeout(resolve))

export async function createHouse(detailed: boolean) {
  const surface = ({ roughness, metalness = 0, ...look }: MeshStandardMaterialParameters) =>
    detailed ? new MeshStandardMaterial({ ...look, roughness, metalness }) : new MeshLambertMaterial(look)
  const paint = (color: string, roughness = 0.85, metalness = 0) => surface({ color, roughness, metalness })
  const group = new Group()
  const random = createRandom(42)
  const box = new BoxGeometry(1, 1, 1)
  const steps: ((build: Build) => boolean)[] = []

  const layers = new Map<Object3D, Layer>()

  const add = (layer: Layer, progress: (build: Build) => number) => {
    group.add(layer.mesh)
    layers.set(layer.mesh, layer)
    steps.push((build) => layer.update(progress(build)))
    return layer
  }

  const boxes = (material: Material, list: Box[], progress: (build: Build) => number, grow = false, span = 0.5) =>
    add(new Layer(box, material, toPieces(list), { grow, span }), progress)

  const concrete = paint('#9c9d9b', 0.92)
  const base = new Mesh(new BoxGeometry(RIGHT - LEFT + 0.5, 0.24, FRONT - BACK + 0.5), concrete)
  base.position.y = -0.12
  base.receiveShadow = true
  base.castShadow = true
  const porch = new Mesh(new BoxGeometry(4.4, 0.2, 1.7), concrete)
  porch.position.set(2.1, -0.14, FRONT + 1)
  porch.receiveShadow = true
  porch.castShadow = true
  group.add(base, porch)

  const block: [number, number, number] = [0.42, 0.2, THICK]
  const blockGeometry = detailed ? hollowBlock(...block) : new BoxGeometry(0.408, 0.188, THICK)
  const blockTones = ['#a5644a', '#9d5c43', '#ad6e54', '#96553d', '#a76850']
  const clay = surface({ roughness: 0.9 })
  const sideFrom = BACK + THICK
  const sideTo = FRONT - THICK
  const blocks = [
    ...layWall({
      from: LEFT,
      to: RIGHT,
      height: TALL,
      brick: block,
      openings: frontGaps,
      place: (along, up) => [along, up, FRONT - THICK / 2],
    }),
    ...layWall({
      from: LEFT,
      to: RIGHT,
      height: TALL,
      brick: block,
      place: (along, up) => [along, up, BACK + THICK / 2],
    }),
    ...layWall({
      from: sideFrom,
      to: sideTo,
      height: TALL,
      brick: block,
      turn: Math.PI / 2,
      place: (along, up) => [LEFT + THICK / 2, up, along],
    }),
  ]
  add(new Layer(blockGeometry, clay, blocks, { tones: blockTones, span: 0.12 }), (build) => build.walls)

  const slope = (up: number): [number, number] => {
    const over = Math.max(0, up - EAVE)
    const half = (FRONT - 0.02) * (1 - over / RIDGE)
    return [-half, half]
  }
  const brick: [number, number, number] = [0.25, 0.085, THICK]
  const brickGeometry = new BoxGeometry(0.238, 0.073, THICK)
  const brickTones = ['#8a4734', '#96523d', '#7a3c2b', '#a05f49', '#865044', '#70392b']
  const gables = [RIGHT - THICK / 2, LEFT + THICK / 2].flatMap((x, side) =>
    layWall({
      from: BACK,
      to: FRONT,
      height: EAVE + RIDGE,
      brick,
      turn: Math.PI / 2,
      limit: slope,
      place: (along, up) => [x, up, along],
    }).filter((piece) => side === 0 || piece.position[1] > TALL),
  )
  add(new Layer(brickGeometry, clay, gables, { tones: brickTones, span: 0.12, seed: 19 }), (build) =>
    build.walls,
  )

  await breathe()

  const spare: Piece[] = []
  for (let level = 0; level < 5; level++) {
    for (let column = 0; column < 3; column++) {
      for (let row = 0; row < 5; row++) {
        spare.push({
          position: [-3.5 + column * 0.47, -0.14 + level * 0.2, FRONT + 1.05 + row * 0.18],
          rotation: [0, (random() - 0.5) * 0.08, 0],
          delay: (4 - level) / 5 + random() * 0.15,
        })
      }
    }
  }
  add(
    new Layer(hollowBlock(...block), clay, spare, { tones: blockTones, from: [0, 0.8, 0], span: 0.12 }),
    (build) => range(build.walls, 0, 0.12) * (1 - range(build.walls, 0.55, 1)),
  )

  boxes(
    concrete,
    [
      [0.1, 1.2, FRONT + 1.55, 0.17, 2.52, 0.17, 0],
      [4.0, 1.2, FRONT + 1.55, 0.17, 2.52, 0.17, 0.2],
      [0, TALL + 0.09, FRONT - THICK / 2, 8.4, 0.18, THICK + 0.05, 0.5],
      [0, TALL + 0.09, BACK + THICK / 2, 8.4, 0.18, THICK, 0.6],
      [LEFT + THICK / 2, TALL + 0.09, 0, THICK + 0.05, 0.18, 5.2, 0.7],
      [2.05, 2.55, FRONT + 0.85, 4.4, 0.17, 1.7, 1],
    ],
    (build) => range(build.structure, 0, 0.24),
  )

  const pipe = new CylinderGeometry(0.03, 0.03, 1, 10)
  const face = FRONT + 0.035
  const pipes: Piece[] = [
    { position: [-1.4, 1.4, face], scale: [1, 2.8, 1], delay: 0 },
    { position: [-2.4, 0.5, face], scale: [1, 2, 1], rotation: [0, 0, Math.PI / 2], delay: 0.5 },
    { position: [-3.4, 0.36, face], scale: [1, 0.28, 1], delay: 0.9 },
    { position: [-1.18, 0.9, face], scale: [1, 0.44, 1], rotation: [0, 0, Math.PI / 2], delay: 1 },
  ]
  add(
    new Layer(pipe, paint('#6d4a35', 0.45), pipes, { from: [0, 0, 0.7], span: 0.5 }),
    (build) => range(build.structure, 0.12, 0.34) * (1 - range(build.structure, 0.96, 0.98)),
  )

  const tankMaterial = paint('#2f73b8', 0.4)
  add(
    new Layer(
      new CylinderGeometry(0.56, 0.46, 0.62, 32),
      tankMaterial,
      [{ position: [-1.4, EAVE + 0.36, -0.1], delay: 0 }],
      { from: [0, 2.6, 0], span: 1 },
    ),
    (build) => range(build.structure, 0.2, 0.4),
  )

  const pitch = Math.atan2(RIDGE, FRONT)
  const overhang = 0.42
  const run = (FRONT + overhang) / Math.cos(pitch)
  const onSlope = (side: number, down: number, lift: number): [number, number] => [
    EAVE + RIDGE - down * Math.sin(pitch) + lift * Math.cos(pitch),
    side * (down * Math.cos(pitch) + lift * Math.sin(pitch)),
  ]
  const wood = paint('#8a6a4c', 0.85)
  const rafters: Piece[] = []
  const rafterCount = 13
  for (let index = 0; index < rafterCount; index++) {
    for (const side of [-1, 1]) {
      const x = LEFT - 0.2 + (index / (rafterCount - 1)) * (RIGHT - LEFT + 0.4)
      const [y, z] = onSlope(side, run / 2, 0.05)
      rafters.push({
        position: [x, y, z],
        scale: [0.06, 0.1, run],
        rotation: [side * pitch, 0, 0],
        delay: index / rafterCount,
      })
    }
  }
  rafters.push({ position: [0, EAVE + RIDGE - 0.04, 0], scale: [8.9, 0.14, 0.08], delay: 0 })
  add(new Layer(box, wood, rafters, { span: 0.3 }), (build) => range(build.structure, 0.26, 0.5))

  const rows = 10
  const step = run / rows
  const battens: Piece[] = []
  for (let row = 0; row < rows; row++) {
    for (const side of [-1, 1]) {
      const [y, z] = onSlope(side, (row + 0.5) * step, 0.115)
      battens.push({
        position: [0, y, z],
        scale: [8.9, 0.03, 0.05],
        rotation: [side * pitch, 0, 0],
        delay: 1 - row / rows,
      })
    }
  }
  add(new Layer(box, wood, battens, { span: 0.3 }), (build) => range(build.structure, 0.4, 0.58))

  await breathe()

  const columns = 38
  const tileWidth = 9 / columns
  const roof: Piece[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (const side of [-1, 1]) {
        const x = -4.5 + (column + 0.5) * tileWidth
        const [y, z] = onSlope(side, (row + 0.5) * step, 0.14)
        roof.push({
          position: [x, y, z],
          rotation: [pitch, side > 0 ? 0 : Math.PI, 0],
          delay: ((rows - 1 - row) / rows) * 0.75 + (column / columns) * 0.25,
        })
      }
    }
  }
  const roofMaterial = surface({ roughness: 0.82, side: DoubleSide })
  const roofLayer = new Layer(clayTile(tileWidth, step + 0.05), roofMaterial, roof, {
    tones: ['#97533e', '#9f5b45', '#8d4b37', '#a5654f', '#874a39', '#995740'],
    span: 0.14,
    seed: 31,
  })
  roofLayer.orderYFirst()
  add(roofLayer, (build) => range(build.structure, 0.5, 0.84))

  const caps: Piece[] = []
  for (let index = 0; index < 24; index++) {
    caps.push({
      position: [-4.5 + (index + 0.5) * 0.375, EAVE + RIDGE + 0.12, 0],
      rotation: [0, 0, 0],
      delay: index / 24,
    })
  }
  const capGeometry = new CylinderGeometry(0.15, 0.13, 0.41, 12, 1, true, 0, Math.PI)
  capGeometry.rotateZ(Math.PI / 2)
  add(
    new Layer(capGeometry, roofMaterial, caps, { tones: ['#97533e', '#9f5b45', '#8d4b37'], span: 0.2 }),
    (build) => range(build.structure, 0.8, 0.92),
  )

  const plasterLine = new Plane(new Vector3(0, -1, 0), 0)
  const plaster = surface({
    color: '#e9e8e4',
    roughness: 0.95,
    clippingPlanes: [plasterLine],
    clipShadows: true,
  })
  const outline: [number, number][] = [
    [LEFT - 0.03, 0],
    [RIGHT - 0.03, 0],
    [RIGHT - 0.03, TALL],
    [LEFT - 0.03, TALL],
  ]
  const skins: [BufferGeometry, (mesh: Mesh) => void][] = [
    [wallSkin(outline, frontGaps, 0.07), (mesh) => mesh.position.set(0, 0, FRONT)],
    [wallSkin(outline, frontGaps, 0.02), (mesh) => mesh.position.set(0, 0, FRONT - THICK - 0.02)],
    [wallSkin(outline, [], 0.02), (mesh) => mesh.position.set(0, 0, BACK + THICK)],
    [wallSkin(outline, [], 0.04), (mesh) => mesh.position.set(0, 0, BACK - 0.04)],
    [
      wallSkin([[BACK, 0], [FRONT + 0.06, 0], [FRONT + 0.06, TALL], [BACK, TALL]], [], 0.03),
      (mesh) => {
        mesh.rotation.y = -Math.PI / 2
        mesh.position.x = LEFT
      },
    ],
    [new BoxGeometry(0.12, TALL, 4.8), (mesh) => mesh.position.set(0.18, TALL / 2, 0)],
    [new BoxGeometry(0.03, TALL, 4.8), (mesh) => mesh.position.set(LEFT + THICK + 0.02, TALL / 2, 0)],
    [new BoxGeometry(0.03, TALL, 4.8), (mesh) => mesh.position.set(RIGHT - THICK - 0.02, TALL / 2, 0)],
  ]
  const skinMeshes = skins.map(([geometry, place]) => {
    const mesh = new Mesh(geometry, plaster)
    place(mesh)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  })
  const ceiling = new Mesh(new BoxGeometry(8, 0.04, 4.8), paint('#e4e2dd', 0.95))
  ceiling.position.y = TALL + 0.04
  group.add(ceiling)
  let plasterProgress = -1
  steps.push((build) => {
    const progress = range(build.structure, 0.72, 0.96)
    if (progress === plasterProgress) return false
    plasterProgress = progress
    plasterLine.constant = progress * (TALL + 0.02)
    skinMeshes.forEach((mesh) => (mesh.visible = progress > 0))
    ceiling.visible = progress === 1
    return true
  })

  await breathe()

  const frame = paint('#24272b', 0.5, 0.4)
  const edge = (gap: Opening, sill: boolean): Box[] => {
    const z = FRONT - 0.03
    const width = gap.to - gap.from
    const middle = (gap.from + gap.to) / 2
    const height = gap.top - gap.bottom
    const list: Box[] = [
      [gap.from + 0.03, gap.bottom + height / 2, z, 0.06, height, 0.24],
      [gap.to - 0.03, gap.bottom + height / 2, z, 0.06, height, 0.24],
      [middle, gap.top - 0.03, z, width, 0.06, 0.24],
    ]
    if (sill) list.push([middle, gap.bottom + 0.03, z, width + 0.12, 0.06, 0.3])
    return list
  }
  boxes(
    frame,
    [
      ...edge(windowGap, true),
      ...edge(doorGap, false),
      ...edge(wideGap, false),
      [-2.6, 1.6, FRONT - 0.03, 0.05, 1.2, 0.08],
      [1.3, 1.2, FRONT - 0.03, 0.05, 2.4, 0.06],
    ],
    (build) => range(build.structure, 0.9, 1),
    false,
    1,
  )
  const hinged = (build: Build) => range(build.structure, 0.92, 1)
  const door = [
    boxes(paint('#6a4a36', 0.6), [[0.39, 1.08, 0, 0.78, 2.14, 0.06]], hinged, false, 1),
    boxes(paint('#c9ccce', 0.25, 0.9), [[0.69, 1.04, 0.05, 0.03, 0.24, 0.05]], hinged, false, 1),
  ].map(({ mesh }) => {
    mesh.position.set(-0.89, 0, FRONT - 0.05)
    return mesh
  })
  let doorTurn = 0
  let doorGoal = 0
  let doorMoved = false
  const glass = surface({
    color: '#a9c2d4',
    roughness: 0.05,
    metalness: 0.2,
    transparent: true,
    opacity: 0.22,
  })
  const panes = boxes(
    glass,
    [
      [-2.6, 1.6, FRONT - 0.03, 1.5, 1.1, 0.02],
      [0.9, 1.2, FRONT - 0.03, 0.76, 2.34, 0.02],
    ],
    (build) => range(build.structure, 0.95, 1),
    false,
    1,
  )
  panes.mesh.castShadow = false

  const floorMaterial = surface({ map: floorTexture('claro'), roughness: 0.32, metalness: 0.05 })
  const floor: Piece[] = []
  for (let column = 0; column < 13; column++) {
    for (let row = 0; row < 8; row++) {
      floor.push({
        position: [-3.72 + column * 0.62, 0.015, -2.12 + row * 0.61],
        delay: (column + row) / 21,
      })
    }
  }
  for (let column = 0; column < 7; column++) {
    for (let row = 0; row < 3; row++) {
      floor.push({
        position: [0.21 + column * 0.63, -0.025, FRONT + 0.42 + row * 0.56],
        delay: (column + row + 9) / 21,
      })
    }
  }
  add(
    new Layer(new BoxGeometry(0.608, 0.03, 0.598), floorMaterial, floor, {
      tones: ['#c9c7c2', '#c2c0bb', '#cfcdc8'],
      from: [0, 0.9, 0],
    }),
    (build) => range(build.tiles, 0, 0.5),
  )

  await breathe()

  let bedroom = 0
  let bedroomGoal = 0
  const bath = (run: (build: Build) => number) => (build: Build) => Math.min(run(build), 1 - range(bedroom, 0, 0.35))

  const wall: Piece[] = []
  const bathWall: Piece[] = []
  const size = 0.29
  for (let column = 0; column < 13; column++) {
    for (let row = 0; row < 9; row++) {
      wall.push({
        position: [0.4 + column * size, 0.16 + row * size, BACK + THICK + 0.035],
        rotation: [0, 0, (Math.floor(random() * 4) * Math.PI) / 2],
        delay: (row * 1.3 + column * 0.5) / 18,
      })
    }
  }
  for (let column = 0; column < 14; column++) {
    for (let row = 0; row < 9; row++) {
      bathWall.push({
        position: [-3.87 + column * size, 0.16 + row * size, BACK + THICK + 0.035],
        rotation: [0, 0, (Math.floor(random() * 4) * Math.PI) / 2],
        delay: (row * 1.3 + column * 0.5) / 18,
      })
    }
  }
  const azulejo = surface({
    map: azulejoTexture('curvas', 'azul'),
    roughness: 0.22,
    metalness: 0.02,
  })
  let laid = 1
  let direction = 0
  let nextTile: Texture | undefined
  add(new Layer(new BoxGeometry(0.282, 0.282, 0.02), azulejo, wall, { from: [0, 0, 1.1] }), (build) =>
    Math.min(range(build.tiles, 0.32, 1), laid),
  )
  add(
    new Layer(new BoxGeometry(0.282, 0.282, 0.02), azulejo, bathWall, { from: [0, 0, 1.1] }),
    bath((build) => Math.min(range(build.tiles, 0.32, 1), laid)),
  )
  const useTile = (texture: Texture) => {
    azulejo.map?.dispose()
    azulejo.map = texture
    azulejo.needsUpdate = true
  }
  await breathe()

  const cabinet = paint('#30343a', 0.55)
  boxes(
    cabinet,
    [
      [2.2, 0.45, -2.1, 3.3, 0.82, 0.58, 0],
      [2.2, 0.45, -0.5, 2.1, 0.82, 0.8, 0.6],
    ],
    (build) => range(build.finish, 0, 0.24),
    true,
  )
  const slabs = (material: Material, geometry: BufferGeometry, at: [number, number, number], start: number) =>
    add(new Layer(geometry, material, [{ position: at, delay: 0 }], { span: 1 }), (build) =>
      range(build.finish, start, start + 0.22),
    )
  const granite = surface({ map: stoneTexture('cinza'), roughness: 0.2, metalness: 0.05 })
  slabs(granite, slab(3.36, 0.05, 0.66), [2.2, 0.89, -2.08], 0.2)
  const stone = surface({ map: stoneTexture('marmore'), roughness: 0.14, metalness: 0.02 })
  slabs(stone, slab(2.3, 0.06, 0.95), [2.2, 0.89, -0.5], 0.3)
  slabs(stone, slab(0.06, 0.88, 0.95), [1.06, 0.44, -0.5], 0.3)
  slabs(stone, slab(0.06, 0.88, 0.95), [3.34, 0.44, -0.5], 0.3)

  const chrome = paint('#d4d8dc', 0.16, 1)
  const ceramic = paint('#f4f4f2', 0.15)
  const metal = (geometry: BufferGeometry, material: Material, at: [number, number, number], start: number) =>
    add(new Layer(geometry, material, [{ position: at, delay: 0 }], { from: [0, 0.7, 0], span: 1 }), (build) =>
      range(build.finish, start, start + 0.2),
    )
  const bowl = new CylinderGeometry(0.24, 0.17, 0.14, 40, 1, false)
  metal(bowl, ceramic, [2.75, 0.99, -0.5], 0.46)
  metal(new CylinderGeometry(0.2, 0.2, 0.01, 40), paint('#c9ccce', 0.3), [2.75, 1.062, -0.5], 0.48)
  metal(new CylinderGeometry(0.018, 0.022, 0.36, 16), chrome, [2.75, 1.1, -0.84], 0.52)
  const spout = new TorusGeometry(0.1, 0.017, 12, 28, Math.PI)
  spout.rotateY(Math.PI / 2)
  metal(spout, chrome, [2.75, 1.28, -0.74], 0.54)

  const lampX = [1.55, 2.2, 2.85]
  const shade = new CylinderGeometry(0.03, 0.15, 0.18, 32, 1, true)
  const shadeMaterial = paint('#c2481b', 0.45)
  shadeMaterial.side = DoubleSide
  const cord = new CylinderGeometry(0.006, 0.006, 0.7, 6)
  const lamps = (geometry: BufferGeometry, material: Material, y: number) =>
    add(
      new Layer(
        geometry,
        material,
        lampX.map((x, index) => ({ position: [x, y, -0.5], delay: index / 3 })),
        { from: [0, 0.6, 0], span: 0.5 },
      ),
      (build) => range(build.finish, 0.55, 0.78),
    )
  const kitchenLamps = lamps(shade, shadeMaterial, 1.98)
  lamps(cord, frame, 2.42)
  const glow = new MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false })
  const bulbs = lamps(new SphereGeometry(0.055, 20, 14), glow, 1.92)
  bulbs.mesh.castShadow = false

  await breathe()

  const bathPart = (geometry: BufferGeometry, material: Material, at: [number, number, number], start: number) =>
    add(
      new Layer(geometry, material, [{ position: at, delay: 0 }], { from: [0, 0.7, 0], span: 1 }),
      bath((build) => range(build.finish, start, start + 0.2)),
    )
  bathPart(slab(1.7, 0.06, 0.52), stone, [-1, 0.86, -2.14], 0.24)
  boxes(cabinet, [[-1, 0.64, -2.16, 1.6, 0.36, 0.46]], bath((build) => range(build.finish, 0.1, 0.3)), false, 1)
  bathPart(bowl, ceramic, [-1, 0.96, -2.12], 0.4)
  bathPart(new CylinderGeometry(0.018, 0.022, 0.32, 16), chrome, [-1, 1.05, -2.36], 0.44)
  const tap = new TorusGeometry(0.09, 0.016, 12, 28, Math.PI)
  tap.rotateY(Math.PI / 2)
  bathPart(tap, chrome, [-1, 1.21, -2.27], 0.46)
  const mirror = new CylinderGeometry(0.42, 0.42, 0.025, 56)
  mirror.rotateX(Math.PI / 2)
  const silver = paint(detailed ? '#dfe8ee' : '#8d999f', 0.05, 0.95)
  if (silver instanceof MeshStandardMaterial) silver.envMapIntensity = 3.2
  bathPart(mirror, silver, [-1, 1.74, -2.36], 0.5)
  const rimGeometry = new TorusGeometry(0.425, 0.014, 12, 64)
  bathPart(rimGeometry, frame, [-1, 1.74, -2.35], 0.5)

  const seat = new LatheGeometry(
    [
      [0, 0],
      [0.13, 0],
      [0.12, 0.12],
      [0.15, 0.26],
      [0.21, 0.38],
      [0.21, 0.41],
      [0, 0.415],
    ].map(([x, y]) => new Vector2(x, y)),
    40,
  )
  seat.scale(0.92, 1, 1.3)
  bathPart(seat, ceramic, [-2.32, 0.03, -1.86], 0.36)
  bathPart(new BoxGeometry(0.4, 0.4, 0.17), ceramic, [-2.32, 0.62, -2.3], 0.38)
  bathPart(new CylinderGeometry(0.03, 0.03, 0.02, 20), chrome, [-2.32, 0.83, -2.3], 0.42)

  const showerGlass = boxes(
    glass,
    [[-2.78, 1.05, -1.78, 0.02, 2.05, 1.2]],
    bath((build) => range(build.finish, 0.45, 0.65)),
    false,
    1,
  )
  showerGlass.mesh.castShadow = false
  boxes(chrome, [[-2.78, 2.09, -1.78, 0.03, 0.03, 1.2]], bath((build) => range(build.finish, 0.45, 0.65)), false, 1)
  bathPart(new CylinderGeometry(0.014, 0.014, 1.15, 12), chrome, [-3.4, 1.55, -2.34], 0.44)
  const arm = new CylinderGeometry(0.014, 0.014, 0.34, 12)
  arm.rotateX(Math.PI / 2)
  bathPart(arm, chrome, [-3.4, 2.12, -2.18], 0.46)
  bathPart(new CylinderGeometry(0.13, 0.13, 0.025, 36), chrome, [-3.4, 2.09, -2.02], 0.48)
  bathPart(new CylinderGeometry(0.035, 0.035, 0.05, 20), chrome, [-3.4, 1.05, -2.32], 0.48)

  await breathe()

  let cover = 'tijolinho'
  let nextCover = cover
  let covered = 1
  const coverPart = (bricks: boolean) => () =>
    cover !== 'reboco' && (cover === 'tijolinho') === bricks ? Math.min(range(bedroom, 0.2, 0.8), covered) : 0
  add(
    new Layer(
      brickGeometry,
      clay,
      layWall({
        from: LEFT + THICK + 0.035,
        to: 0.12,
        height: TALL,
        brick,
        place: (along, up) => [along, up, BACK + THICK - 0.02],
      }),
      { tones: brickTones, span: 0.14, seed: 31, from: [0, 0.4, 0.7] },
    ),
    coverPart(true),
  )
  const panelMaterial = surface({ map: floorTexture('madeira'), roughness: 0.42, metalness: 0.02 })
  const panels: Piece[] = []
  for (let column = 0; column < 7; column++) {
    for (let row = 0; row < 3; row++) {
      panels.push({
        position: [-3.71 + column * 0.59, 0.47 + row * 0.93, BACK + THICK + 0.035],
        delay: (row * 2 + column) / 10,
      })
    }
  }
  add(
    new Layer(new BoxGeometry(0.584, 0.924, 0.02), panelMaterial, panels, {
      tones: ['#e6e3de', '#dedad4', '#edeae6'],
      from: [0, 0, 1.1],
    }),
    coverPart(false),
  )

  await breathe()

  const furnish = (geometry: BufferGeometry, material: Material, at: [number, number, number], start: number) =>
    add(new Layer(geometry, material, [{ position: at, delay: 0 }], { from: [0, 0.7, 0], span: 1 }), () =>
      range(bedroom, start, start + 0.3),
    )
  const walnut = paint('#48362b', 0.6)
  const linen = paint('#ece8e1', 0.95)
  const blanket = paint('#b9b4ab', 1)
  furnish(new RoundedBoxGeometry(1.78, 1.1, 0.08, 3, 0.02), walnut, [-2.55, 0.6, -2.3], 0.3)
  furnish(new RoundedBoxGeometry(1.66, 0.22, 2.04, 3, 0.02), walnut, [-2.55, 0.2, -1.24], 0.35)
  furnish(new RoundedBoxGeometry(1.6, 0.26, 1.98, 5, 0.08), linen, [-2.55, 0.43, -1.24], 0.42)
  furnish(new RoundedBoxGeometry(1.74, 0.2, 1.36, 5, 0.09), blanket, [-2.55, 0.5, -0.92], 0.5)
  furnish(new RoundedBoxGeometry(1.77, 0.21, 0.44, 5, 0.09), paint('#6b3527', 1), [-2.55, 0.515, -0.62], 0.56)
  const pillow = new RoundedBoxGeometry(0.68, 0.17, 0.44, 6, 0.08)
  pillow.rotateX(0.55)
  furnish(pillow, linen, [-2.94, 0.69, -1.98], 0.6)
  furnish(pillow, linen, [-2.16, 0.69, -1.98], 0.64)

  furnish(new BoxGeometry(0.44, 0.46, 0.4), cabinet, [-3.7, 0.26, -2.16], 0.4)
  furnish(slab(0.48, 0.05, 0.44), stone, [-3.7, 0.515, -2.16], 0.5)
  furnish(cord, frame, [-3.7, 2.42, -2.1], 0.55)
  const bedroomGlow = glow.clone()
  const bedroomLamp = furnish(shade, shadeMaterial, [-3.7, 1.98, -2.1], 0.58)
  const bedroomBulb = furnish(new SphereGeometry(0.055, 20, 14), bedroomGlow, [-3.7, 1.92, -2.1], 0.6)
  bedroomBulb.mesh.castShadow = false

  furnish(slab(1.36, 0.06, 0.5), stone, [-0.72, 0.78, -2.12], 0.45)
  furnish(new BoxGeometry(1.26, 0.18, 0.42), cabinet, [-0.72, 0.66, -2.15], 0.4)
  furnish(new BoxGeometry(0.66, 1.06, 0.03), frame, [-0.72, 1.56, -2.35], 0.6)
  furnish(new BoxGeometry(0.62, 1.02, 0.03), silver, [-0.72, 1.56, -2.345], 0.6)
  furnish(new CylinderGeometry(0.2, 0.18, 0.42, 40), blanket, [-0.72, 0.24, -1.62], 0.65)

  let grill = 0
  let grillGoal = 0
  const grillPart = (start: number, end: number) => () => range(grill, start, end)
  const outside = RIGHT + 0.06
  boxes(concrete, [[outside + 1.3, -0.14, -0.3, 2.6, 0.2, 4.6]], grillPart(0, 0.2), true, 1)
  const grillBricks: Piece[] = []
  const stack = (x0: number, x1: number, z0: number, z1: number, bottom: number, top: number) => {
    const height = top - bottom
    const half = THICK / 2
    const lift = (piece: Piece): Piece => ({ ...piece, delay: (piece.position[1] + piece.delay * 0.1) / 5 })
    const wallOf = (from: number, to: number, turn: number, place: (along: number, up: number) => [number, number, number]) =>
      grillBricks.push(...layWall({ from, to, height, brick, turn, place }).map(lift))
    wallOf(z0, z1, Math.PI / 2, (along, up) => [x1 - half, bottom + up, along])
    if (x1 - x0 > THICK * 2.2) {
      wallOf(x0, x1 - THICK, 0, (along, up) => [along, bottom + up, z0 + half])
      wallOf(x0, x1 - THICK, 0, (along, up) => [along, bottom + up, z1 - half])
    }
  }
  stack(outside, outside + 0.74, 0.4, 1.6, -0.04, 0.81)
  for (const z of [0.48, 1.52]) {
    grillBricks.push(
      ...layWall({
        from: outside,
        to: outside + 0.74,
        height: 0.68,
        brick,
        place: (along, up) => [along, 0.87 + up, z],
      }).map((piece) => ({ ...piece, delay: piece.position[1] / 5 })),
    )
  }
  stack(outside, outside + 0.74, 0.4, 1.6, 1.62, 2.3)
  stack(outside + 0.3, outside + 0.74, 0.74, 1.26, 2.36, 4.82)
  add(
    new Layer(brickGeometry, clay, grillBricks, { tones: brickTones, span: 0.14, seed: 53, from: [0.5, 0.9, 0] }),
    grillPart(0.12, 0.92),
  )
  boxes(
    concrete,
    [
      [outside + 0.37, 1.585, 1, 0.8, 0.07, 1.26, 0],
      [outside + 0.37, 2.33, 1, 0.8, 0.06, 1.26, 0.6],
      [outside + 0.52, 4.85, 1, 0.54, 0.06, 0.62, 1],
    ],
    grillPart(0.4, 1),
  )
  boxes(paint('#15110f', 0.95), [[outside + 0.03, 1.2, 1, 0.04, 0.72, 0.9]], grillPart(0.3, 0.45), false, 1)
  const coal = new MeshBasicMaterial({ color: '#f2561d', toneMapped: false })
  const embers: Box[] = []
  for (let index = 0; index < 46; index++) {
    embers.push([outside + 0.16 + random() * 0.46, 0.9, 0.66 + random() * 0.68, 0.035 + random() * 0.03, 0.035, 0.04, random()])
  }
  boxes(coal, embers, grillPart(0.8, 1)).mesh.castShadow = false
  const bars: Box[] = []
  for (let index = 0; index < 13; index++) {
    bars.push([outside + 0.38, 1.12, 0.62 + index * 0.0634, 0.66, 0.012, 0.012, index / 13])
  }
  boxes(chrome, bars, grillPart(0.7, 0.95))

  const outdoor = (material: Material, geometry: BufferGeometry, at: [number, number, number], start: number) =>
    add(new Layer(geometry, material, [{ position: at, delay: 0 }], { from: [0, 0.8, 0], span: 1 }), grillPart(start, start + 0.25))
  outdoor(stone, slab(0.78, 0.06, 1.24), [outside + 0.39, 0.84, 1], 0.28)
  outdoor(cabinet, new BoxGeometry(0.56, 0.82, 2.1), [outside + 0.28, 0.37, -0.7], 0.3)
  outdoor(stone, slab(0.66, 0.06, 2.2), [outside + 0.33, 0.84, -0.7], 0.45)
  outdoor(ceramic, bowl, [outside + 0.36, 0.94, -1.1], 0.65)
  outdoor(chrome, new CylinderGeometry(0.018, 0.022, 0.36, 16), [outside + 0.07, 1.05, -1.1], 0.7)
  const outdoorTap = new TorusGeometry(0.09, 0.016, 12, 28, Math.PI)
  outdoor(chrome, outdoorTap, [outside + 0.16, 1.23, -1.1], 0.72)
  const splash: Piece[] = []
  for (let column = 0; column < 7; column++) {
    for (let row = 0; row < 4; row++) {
      splash.push({
        position: [outside - 0.02, 1.03 + row * size, 0.2 - column * size],
        rotation: [0, Math.PI / 2, (Math.floor(random() * 4) * Math.PI) / 2],
        delay: (row + column * 0.5) / 7,
      })
    }
  }
  const splashLayer = new Layer(new BoxGeometry(0.282, 0.282, 0.05), azulejo, splash, { from: [0.9, 0, 0] })
  splashLayer.orderYFirst()
  add(splashLayer, () => Math.min(range(grill, 0.55, 1), laid))

  const lights = [
    new PointLight(detailed ? '#ffbe78' : '#ffe2c4', 0, 9, 1.6),
    new PointLight(detailed ? '#ffb870' : '#ffe0c0', 0, 7, 1.6),
    new PointLight(detailed ? '#ffc88c' : '#ffe4c8', 0, 7, 1.8),
    new PointLight('#ff8a3c', 0, 4, 1.6),
  ]
  lights[0].position.set(2.2, 1.75, 0.3)
  lights[1].position.set(-2.4, 1.9, 0)
  lights[2].position.set(2.05, 2.2, FRONT + 0.9)
  lights[3].position.set(outside + 0.6, 1.2, 1)
  group.add(...lights)
  const rooms = [
    { meshes: [kitchenLamps.mesh, bulbs.mesh] as Object3D[], bulb: glow, level: 1, goal: 1 },
    { meshes: [bedroomLamp.mesh, bedroomBulb.mesh] as Object3D[], bulb: bedroomGlow, level: 1, goal: 1 },
  ]
  const lit = new Color('#ffd9a0')
  const unlit = new Color('#5c5249')
  const touchPoint = new Vector3()
  const touchNormal = new Vector3()
  const pieceMatrix = new Matrix4()
  let power = 0
  steps.push((build) => {
    power = Math.max(range(build.finish, 0.7, 1), range(build.tiles, 0, 0.4) * 0.45)
    return false
  })

  return {
    group,
    update(build: Build) {
      let changed = doorMoved
      doorMoved = false
      for (const run of steps) changed = run(build) || changed
      return changed
    },
    glow(night: number) {
      lights[0].intensity = power * (16 + night * 6) * rooms[0].level
      lights[1].intensity = power * (14 + night * 10) * rooms[1].level
      lights[2].intensity = power * night * 9
      lights[3].intensity = range(grill, 0.8, 1) * (3 + night * 5)
    },
    touch(ray: Raycaster) {
      const targets = group.children.filter((child) => child.visible && child !== panes.mesh && child !== showerGlass.mesh)
      targets.forEach((child) => {
        if (child instanceof InstancedMesh) child.boundingSphere = null
      })
      const hit = ray
        .intersectObjects(targets, false)
        .find(({ object, point }) => (object as Mesh).material !== plaster || point.y < plasterLine.constant)
      if (!hit) return false
      if (door.includes(hit.object as InstancedMesh)) {
        doorGoal = doorGoal ? 0 : 1.75
        return true
      }
      const room = rooms.find(({ meshes }) => meshes.includes(hit.object))
      if (room) room.goal = room.goal ? 0 : 1
      const layer = layers.get(hit.object)
      if (!layer) return Boolean(room)
      touchPoint.copy(hit.point)
      group.worldToLocal(touchPoint)
      layer.mesh.getMatrixAt(hit.instanceId!, pieceMatrix)
      touchNormal.copy(hit.face!.normal).transformDirection(pieceMatrix)
      layer.touch(touchPoint, touchNormal)
      return true
    },
    animate(delta: number, instant: boolean) {
      let moving = false
      layers.forEach((layer) => (moving = layer.advance(delta) || moving))
      if (doorTurn !== doorGoal) {
        doorTurn = instant || Math.abs(doorGoal - doorTurn) < 0.004 ? doorGoal : damp(doorTurn, doorGoal, 5, delta)
        door.forEach((mesh) => (mesh.rotation.y = doorTurn))
        doorMoved = true
        moving = true
      }
      for (const room of rooms) {
        if (room.level === room.goal) continue
        room.level = instant || Math.abs(room.goal - room.level) < 0.01 ? room.goal : damp(room.level, room.goal, 14, delta)
        room.bulb.color.lerpColors(unlit, lit, room.level)
        moving = true
      }
      return moving
    },
    setStone(id: string) {
      stone.map?.dispose()
      stone.map = stoneTexture(id)
      stone.needsUpdate = true
    },
    setFloor(id: string) {
      floorMaterial.map?.dispose()
      floorMaterial.map = floorTexture(id)
      floorMaterial.needsUpdate = true
    },
    setTile(pattern: string, color: string, instant: boolean) {
      nextTile = azulejoTexture(pattern, color)
      if (instant) useTile(nextTile)
      else direction = -1
    },
    setWall(id: string) {
      nextCover = id
    },
    swapWall(delta: number, instant: boolean) {
      if (nextCover !== cover) {
        covered = instant || cover === 'reboco' ? 0 : clamp(covered - delta * 2.4)
        if (covered > 0) return true
        cover = nextCover
        if (cover !== 'tijolinho' && cover !== 'reboco') {
          panelMaterial.map?.dispose()
          panelMaterial.map = floorTexture(cover)
          panelMaterial.needsUpdate = true
        }
        return true
      }
      if (covered === 1) return false
      covered = instant ? 1 : clamp(covered + delta)
      return true
    },
    showRoom(room: string) {
      grillGoal = room === 'gourmet' ? 1 : 0
      bedroomGoal = room === 'quarto' ? 1 : 0
    },
    changeRoom(delta: number, instant: boolean) {
      if (grill === grillGoal && bedroom === bedroomGoal) return false
      const move = (value: number, goal: number) =>
        instant ? goal : clamp(value + (goal ? delta / 2.2 : -delta / 0.9))
      grill = move(grill, grillGoal)
      bedroom = move(bedroom, bedroomGoal)
      return true
    },
    get grill() {
      return grill
    },
    swapTiles(delta: number) {
      if (!direction) return false
      laid = clamp(laid + direction * delta * (direction < 0 ? 2.4 : 1))
      if (laid === 0 && nextTile) {
        useTile(nextTile)
        direction = 1
      } else if (laid === 1 && direction > 0) {
        direction = 0
      }
      return true
    },
  }
}
