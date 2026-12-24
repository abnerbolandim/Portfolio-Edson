import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { clamp, createRandom, damp, easeOut } from './house/math'
import { azulejoTexture } from './house/textures'
import { buzz } from './buzz'
import { writeHeading } from './letters'
import { createStage } from './stage'

const GRAVITY = 2100
const SHARDS = 140
const SWING_SECONDS = 0.34
const LOOKS = [
  ['curvas', 'azul'],
  ['losangos', 'verde'],
  ['faixas', 'terracota'],
  ['triangulos', 'preto'],
]

interface Flying {
  x: number
  y: number
  z: number
  speed: [number, number, number]
  spin: [number, number, number]
  turn: [number, number, number]
  age: number
}

interface Tile extends Flying {
  homeX: number
  homeY: number
  loose: number
  state: 'fixed' | 'falling' | 'gone'
  wait: number
}

function picture(size: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

const oldTile = () =>
  picture(256, (context) => {
    context.fillStyle = '#cdbf9c'
    context.fillRect(0, 0, 256, 256)
    context.strokeStyle = '#a98f62'
    context.lineWidth = 7
    context.strokeRect(20, 20, 216, 216)
    context.fillStyle = '#96683c'
    for (let petal = 0; petal < 6; petal++) {
      const angle = (petal / 6) * Math.PI * 2
      context.beginPath()
      context.ellipse(128 + Math.cos(angle) * 34, 128 + Math.sin(angle) * 34, 27, 14, angle, 0, Math.PI * 2)
      context.fill()
    }
    context.fillStyle = '#c78a1e'
    context.beginPath()
    context.arc(128, 128, 15, 0, Math.PI * 2)
    context.fill()
    context.strokeStyle = 'rgba(70, 54, 34, 0.55)'
    context.lineWidth = 2.5
    context.beginPath()
    context.moveTo(0, 62)
    context.lineTo(54, 88)
    context.lineTo(76, 142)
    context.lineTo(132, 176)
    context.lineTo(150, 256)
    context.moveTo(76, 142)
    context.lineTo(30, 190)
    context.stroke()
  })

const oldMortar = () => {
  const texture = picture(256, (context) => {
    const random = createRandom(17)
    context.fillStyle = '#948f87'
    context.fillRect(0, 0, 256, 256)
    for (let line = 0; line < 32; line++) {
      context.fillStyle = line % 2 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(40, 36, 30, 0.13)'
      context.fillRect(0, line * 8, 256, 4)
    }
    for (let spot = 0; spot < 260; spot++) {
      context.fillStyle = random() > 0.5 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(30, 26, 20, 0.14)'
      context.fillRect(random() * 256, random() * 256, 2 + random() * 5, 2 + random() * 3)
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

function buildHammer() {
  const steel = new MeshStandardMaterial({ color: '#737a82', roughness: 0.42, metalness: 0.25 })
  const wood = new MeshStandardMaterial({ color: '#b27a45', roughness: 0.7 })
  const head = new Mesh(new BoxGeometry(58, 58, 124), steel)
  const handle = new Mesh(new CylinderGeometry(12, 15, 250, 20), wood)
  handle.position.y = -140
  const tool = new Group()
  tool.add(head, handle)
  tool.position.set(0, 250, 0)
  const pivot = new Group()
  pivot.add(tool)
  return pivot
}

export function startDemolition(section: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const hover = matchMedia('(hover: hover)').matches
  const site = section.querySelector<HTMLElement>('[data-site]')!
  const title = section.querySelector<HTMLElement>('[data-title]')!
  const status = section.querySelector<HTMLElement>('[data-status]')!
  const button = section.querySelector<HTMLButtonElement>('[data-hit]')!
  const random = createRandom(77)
  const between = (low: number, high: number) => low + random() * (high - low)

  const box = new BoxGeometry(1, 1, 1)
  const oldMaterial = new MeshLambertMaterial({ map: oldTile() })
  const newMaterial = new MeshLambertMaterial({ map: azulejoTexture(LOOKS[0][0], LOOKS[0][1]) })
  const mortarTexture = oldMortar()
  const mortar = new Mesh(new PlaneGeometry(1, 1), new MeshLambertMaterial({ map: mortarTexture }))
  const shardMesh = new InstancedMesh(box, new MeshLambertMaterial({ color: '#cfc4aa' }), SHARDS)
  shardMesh.frustumCulled = false
  const hammer = buildHammer()
  hammer.visible = false
  const dummy = new Object3D()

  let width = 0
  let height = 0
  let size = 90
  let columns = 0
  let rows = 0
  let tiles: Tile[] = []
  let shards: Flying[] = []
  let oldMesh: InstancedMesh | undefined
  let newMesh: InstancedMesh | undefined
  let phase: 'old' | 'laying' | 'new' = 'old'
  let clock = 0
  let look = 0
  let swing = 1
  let strike: { x: number; y: number } | undefined
  let pointer: { x: number; y: number } | undefined

  const rebuild = () => {
    tiles = []
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const homeX = (column + 0.5) * size - (columns * size - width) / 2
        const homeY = height - (row + 0.5) * size
        tiles.push({
          homeX,
          homeY,
          x: homeX,
          y: homeY,
          z: 0,
          speed: [0, 0, 0],
          spin: [0, 0, 0],
          turn: [0, 0, 0],
          age: 0,
          loose: 0,
          state: 'fixed',
          wait: 0,
        })
      }
    }
    shards = []
    phase = 'old'
    clock = 0
  }

  const drop = (tile: Tile, push: number, fromX: number, fromY: number, wait = 0) => {
    if (tile.state !== 'fixed') return
    const away = Math.hypot(tile.homeX - fromX, tile.homeY - fromY) || 1
    tile.state = calm ? 'gone' : 'falling'
    tile.wait = wait
    tile.speed = [
      ((tile.homeX - fromX) / away) * push * between(0.4, 1) + between(-50, 50),
      ((tile.homeY - fromY) / away) * push * 0.4 - between(80, 340),
      between(220, 520),
    ]
    tile.spin = [between(-7, 7), between(-7, 7), between(-5, 5)]
  }

  const say = (heading: string, text: string, action: string) => {
    writeHeading(title, heading)
    status.textContent = text
    button.textContent = action
  }

  const hit = (x: number, y: number) => {
    if (phase !== 'old') return
    buzz(28)
    title.dispatchEvent(new CustomEvent('shake', { detail: x }))
    for (const tile of tiles) {
      if (tile.state !== 'fixed') continue
      const distance = Math.hypot(tile.homeX - x, tile.homeY - y) / size
      if (distance < 1.2) drop(tile, 420, x, y)
      else if (distance < 2.5) {
        tile.loose += between(0.25, 0.75)
        if (tile.loose > 1) drop(tile, 160, x, y, between(0.05, 0.3))
      }
    }
    if (!calm) {
      for (let count = 0; count < 16; count++) {
        shards.push({
          x: x + between(-20, 20),
          y: y + between(-20, 20),
          z: 20,
          speed: [between(-420, 420), between(-560, 60), between(100, 620)],
          spin: [between(-12, 12), between(-12, 12), between(-12, 12)],
          turn: [random() * 6, random() * 6, random() * 6],
          age: 0,
        })
      }
      shards = shards.slice(-SHARDS)
    }
    const fixed = tiles.filter(({ state }) => state === 'fixed')
    if (fixed.length < tiles.length * 0.3) {
      fixed.forEach((tile) => drop(tile, 60, x, y, between(0.1, 0.7)))
      status.textContent = 'Lá vem o resto!'
    }
  }

  const fly = (piece: Flying, delta: number, floor: number) => {
    piece.age += delta
    piece.speed[1] += GRAVITY * delta
    piece.x += piece.speed[0] * delta
    piece.y += piece.speed[1] * delta
    piece.z += piece.speed[2] * delta
    piece.speed[2] *= 1 - delta
    if (piece.y > floor && piece.speed[1] > 0) {
      piece.y = floor
      piece.speed = [piece.speed[0] * 0.6, piece.speed[1] * -0.32, piece.speed[2] * 0.6]
      piece.spin = [piece.spin[0] * 0.5, piece.spin[1] * 0.5, piece.spin[2] * 0.5]
    }
    piece.turn = [
      piece.turn[0] + piece.spin[0] * delta,
      piece.turn[1] + piece.spin[1] * delta,
      piece.turn[2] + piece.spin[2] * delta,
    ]
  }

  const place = (mesh: InstancedMesh, index: number, piece: Flying, scale: [number, number, number]) => {
    dummy.position.set(piece.x, -piece.y, piece.z)
    dummy.rotation.set(...piece.turn)
    dummy.scale.set(...scale)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  }

  const drawTiles = (delta: number) => {
    let moving = false
    tiles.forEach((tile, index) => {
      if (tile.state === 'falling') {
        moving = true
        tile.wait -= delta
        if (tile.wait <= 0) fly(tile, delta, height - size * 0.2)
        if (tile.age > 1.9) tile.state = 'gone'
      } else if (tile.state === 'fixed') {
        tile.turn = [0, 0, Math.sin(tile.homeX + tile.homeY) * tile.loose * 0.1]
        tile.z = tile.loose * 9
      }
      const left = tile.state === 'gone' ? 0 : clamp((1.9 - tile.age) / 0.35)
      const wide = (size - 3) * left
      place(oldMesh!, index, tile, [wide, wide, 14 * left])
    })
    oldMesh!.instanceMatrix.needsUpdate = true
    return moving
  }

  const drawShards = (delta: number) => {
    shards.forEach((shard) => fly(shard, delta, height - 6))
    shards = shards.filter(({ age }) => age < 1.4)
    for (let index = 0; index < SHARDS; index++) {
      const shard = shards[index]
      if (shard) {
        const wide = (5 + (index % 5) * 3) * clamp((1.4 - shard.age) / 0.4)
        place(shardMesh, index, shard, [wide, wide * 0.8, wide * 0.6])
      } else {
        dummy.scale.set(0, 0, 0)
        dummy.updateMatrix()
        shardMesh.setMatrixAt(index, dummy.matrix)
      }
    }
    shardMesh.instanceMatrix.needsUpdate = true
    return shards.length > 0
  }

  const drawNew = (delta: number) => {
    newMesh!.visible = phase !== 'old'
    if (phase !== 'laying') return false
    clock += delta
    let laid = true
    tiles.forEach((tile, index) => {
      const row = Math.floor(index / columns)
      const start = 0.25 + row * 0.13 + (index % columns) * 0.035
      const along = calm ? 1 : clamp((clock - start) / 0.5)
      if (along < 1) laid = false
      const away = 1 - easeOut(along)
      dummy.position.set(tile.homeX, -tile.homeY + away * 60, away * 620)
      dummy.rotation.set(away * -1.1, 0, (((index * 7) % 4) * Math.PI) / 2)
      const wide = along ? size - 2 : 0
      dummy.scale.set(wide, wide, along ? 14 : 0)
      dummy.updateMatrix()
      newMesh!.setMatrixAt(index, dummy.matrix)
    })
    newMesh!.instanceMatrix.needsUpdate = true
    if (laid) {
      phase = 'new'
      say('Olha a parede nova aí', 'Na sua casa, quem faz a parte pesada sou eu.', 'Quebrar de novo')
    }
    return !laid
  }

  const drawHammer = (delta: number) => {
    const spot = strike ?? pointer
    hammer.visible = Boolean(spot) && phase === 'old' && !calm
    if (swing < 1) {
      const before = swing
      swing = clamp(swing + delta / SWING_SECONDS)
      if (before < 0.4 && swing >= 0.4 && strike) hit(strike.x, strike.y)
      if (swing === 1) strike = undefined
    }
    if (!spot) return swing < 1
    const back = swing < 0.4 ? 1 - (swing / 0.4) ** 3 : easeOut((swing - 0.4) / 0.6)
    const scale = clamp(width / 900, 0.62, 1)
    hammer.scale.setScalar(scale)
    const x = damp(hammer.position.x, spot.x, 26, delta)
    const y = damp(hammer.position.y, -spot.y - 250 * scale, 26, delta)
    hammer.position.set(strike ? spot.x : x, strike ? -spot.y - 250 * scale : y, 74 * scale)
    hammer.rotation.set(back * 0.62, 0, -0.16)
    return swing < 1 || Math.abs(x - spot.x) > 0.5 || Math.abs(y + spot.y + 250 * scale) > 0.5
  }

  const stage = createStage(
    section.querySelector('canvas')!,
    (nextWidth, nextHeight) => {
      const nextSize = clamp(nextWidth / 13, 64, 112)
      const nextColumns = Math.ceil(nextWidth / nextSize)
      const nextRows = Math.ceil(nextHeight / nextSize)
      width = nextWidth
      height = nextHeight
      size = nextSize
      mortar.scale.set(width * 1.3, height * 1.3, 1)
      mortar.position.set(width / 2, -height / 2, -9)
      mortarTexture.repeat.set((width * 1.3) / 256, (height * 1.3) / 256)
      columns = nextColumns
      rows = nextRows
      if (oldMesh && newMesh) {
        stage.scene.remove(oldMesh, newMesh)
        oldMesh.dispose()
        newMesh.dispose()
      }
      oldMesh = new InstancedMesh(box, oldMaterial, columns * rows)
      newMesh = new InstancedMesh(box, newMaterial, columns * rows)
      oldMesh.frustumCulled = newMesh.frustumCulled = false
      stage.scene.add(oldMesh, newMesh)
      const finished = phase !== 'old'
      rebuild()
      if (finished) {
        tiles.forEach((tile) => (tile.state = 'gone'))
        phase = 'laying'
        clock = 99
      }
    },
    (delta) => {
      const swinging = drawHammer(delta)
      const falling = drawTiles(delta)
      const flying = drawShards(delta)
      if (phase === 'old' && tiles.every(({ state }) => state === 'gone')) phase = 'laying'
      const laying = drawNew(delta)
      return swinging || falling || flying || laying || phase === 'laying'
    },
  )

  const sun = new DirectionalLight('#ffffff', 1.7)
  sun.position.set(-500, 800, 1000)
  stage.scene.add(new AmbientLight('#ffffff', 1.9), sun, mortar, shardMesh, hammer)

  const swingAt = (x: number, y: number) => {
    if (phase !== 'old') return
    if (calm) hit(x, y)
    else {
      if (swing < 0.4 && strike) hit(strike.x, strike.y)
      strike = { x, y }
      swing = 0
    }
    stage.wake()
  }

  const locate = (event: MouseEvent) => {
    const area = site.getBoundingClientRect()
    return { x: event.clientX - area.left, y: event.clientY - area.top }
  }
  site.addEventListener('click', (event) => {
    const { x, y } = locate(event)
    swingAt(x, y)
  })
  if (hover) {
    site.addEventListener('pointermove', (event) => {
      pointer = locate(event)
      stage.wake()
    })
    site.addEventListener('pointerleave', () => {
      pointer = undefined
      stage.wake()
    })
  }
  button.addEventListener('click', () => {
    if (phase === 'laying') return
    if (phase === 'new') {
      look = (look + 1) % LOOKS.length
      newMaterial.map?.dispose()
      newMaterial.map = azulejoTexture(LOOKS[look][0], LOOKS[look][1])
      rebuild()
      say('Quebre a parede velha', 'Toque nos azulejos e veja o que entra no lugar.', 'Dar uma marretada')
      stage.wake()
      return
    }
    const fixed = tiles.filter(({ state, homeX, homeY }) => state === 'fixed' && homeX > 0 && homeX < width && homeY > 0)
    const tile = fixed[Math.floor(random() * fixed.length)]
    if (tile) swingAt(tile.homeX, tile.homeY)
  })
  section.dataset.ready = ''
}
