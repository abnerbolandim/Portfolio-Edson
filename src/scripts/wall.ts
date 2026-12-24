import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
} from 'three'
import { clamp, createRandom, damp } from './house/math'
import { whenSeen } from './near'
import { createStage } from './stage'

const LENGTH = 120
const TALL = 44
const TONES = ['#b0431b', '#a93f19', '#b5461d', '#a53c17', '#ad411a']
const REACH = 190
const SPEED = 900

interface Brick {
  x: number
  y: number
  lift: number
}

interface Wave {
  x: number
  y: number
  age: number
}

export function startWall(section: HTMLElement) {
  const geometry = new BoxGeometry(116, 40, 60)
  const material = new MeshLambertMaterial()
  const mortar = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: '#8a3010' }))
  mortar.position.z = -30
  const dummy = new Object3D()
  let bricks: Brick[] = []
  let mesh: InstancedMesh | undefined
  let waves: Wave[] = []
  let pointer: { x: number; y: number } | undefined

  const stage = createStage(
    section.querySelector('canvas')!,
    (width, height) => {
      const random = createRandom(31)
      const color = new Color()
      bricks = []
      for (let row = 0; row < Math.ceil(height / TALL) + 1; row++) {
        for (let column = -1; column < Math.ceil(width / LENGTH) + 1; column++) {
          bricks.push({ x: (column + 0.5 + (row % 2) / 2) * LENGTH, y: (row + 0.5) * TALL, lift: 0 })
        }
      }
      if (mesh) {
        stage.scene.remove(mesh)
        mesh.dispose()
      }
      mesh = new InstancedMesh(geometry, material, bricks.length)
      mesh.frustumCulled = false
      bricks.forEach((_, index) => mesh!.setColorAt(index, color.set(TONES[Math.floor(random() * TONES.length)])))
      stage.scene.add(mesh)
      mortar.scale.set(width * 1.2, height * 1.2, 1)
      mortar.position.set(width / 2, -height / 2, -30)
      lay(1)
    },
    (delta) => lay(delta),
  )

  const lay = (delta: number) => {
    let moving = waves.length > 0
    waves.forEach((wave) => (wave.age += delta))
    waves = waves.filter(({ age }) => age < 2)
    bricks.forEach((brick, index) => {
      let goal = 0
      let slopeX = 0
      let slopeY = 0
      if (pointer) {
        const x = brick.x - pointer.x
        const y = brick.y - pointer.y
        const near = clamp(1 - Math.hypot(x, y) / REACH)
        goal = near * 0.7
        slopeX = (x / REACH) * near
        slopeY = (y / REACH) * near
      }
      for (const wave of waves) {
        const x = brick.x - wave.x
        const y = brick.y - wave.y
        const distance = Math.hypot(x, y)
        const moment = clamp((wave.age - distance / SPEED) / 0.55)
        const rise = Math.sin(moment * Math.PI) * clamp(1.15 - distance / 1300)
        goal += rise
        slopeX += (x / (distance + 60)) * rise * 0.5
        slopeY += (y / (distance + 60)) * rise * 0.5
      }
      brick.lift = damp(brick.lift, goal, 16, delta)
      if (Math.abs(brick.lift - goal) > 0.004) moving = true
      dummy.position.set(brick.x, -brick.y, -30 + brick.lift * 95)
      dummy.rotation.set(slopeY * 0.8, slopeX * 0.8, 0)
      dummy.updateMatrix()
      mesh!.setMatrixAt(index, dummy.matrix)
    })
    mesh!.instanceMatrix.needsUpdate = true
    return moving
  }

  const sun = new DirectionalLight('#ffffff', 1.55)
  sun.position.set(-600, 700, 900)
  stage.scene.add(new AmbientLight('#ffffff', 2.0), sun, mortar)

  const locate = (event: MouseEvent) => {
    const box = section.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  if (matchMedia('(hover: hover)').matches) {
    section.addEventListener('pointermove', (event) => {
      pointer = locate(event)
      stage.wake()
    })
    section.addEventListener('pointerleave', () => {
      pointer = undefined
      stage.wake()
    })
  }
  section.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a, button')) return
    if (event.detail === 0) return
    waves.push({ ...locate(event), age: 0 })
    stage.wake()
  })
  whenSeen(section, () => {
    waves.push({ x: section.clientWidth, y: 0, age: 0 })
    stage.wake()
  })
  section.dataset.ready = ''
}
