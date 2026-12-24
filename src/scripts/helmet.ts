import {
  AmbientLight,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { clamp, damp, lerp, smooth } from './house/math'
import { whenSeen } from './near'
import { createStage } from './stage'

const HOP_SECONDS = 0.6

function buildHelmet() {
  const shell = new MeshStandardMaterial({ color: '#f0ae1c', roughness: 0.38, side: DoubleSide })
  const group = new Group()
  const dome = new Mesh(new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), shell)
  dome.scale.set(1.12, 0.95, 0.96)
  const brim = new Mesh(new CylinderGeometry(1.08, 1.14, 0.09, 56), shell)
  brim.scale.set(1.14, 1, 0.98)
  const visor = new Mesh(new CylinderGeometry(0.86, 0.92, 0.07, 48), shell)
  visor.position.set(0.68, 0, 0)
  visor.rotation.z = -0.1
  group.add(dome, brim, visor)
  for (const [side, size] of [[0, 1], [-0.3, 0.955], [0.3, 0.955]]) {
    const ridge = new Mesh(new TorusGeometry(size, 0.055, 10, 48, Math.PI), shell)
    ridge.scale.set(1.12, 0.97, side ? 1 : 1.5)
    ridge.position.z = side
    group.add(ridge)
  }
  return group
}

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const fade = context.createRadialGradient(64, 64, 6, 64, 64, 64)
  fade.addColorStop(0, 'rgba(20, 22, 24, 0.55)')
  fade.addColorStop(1, 'rgba(20, 22, 24, 0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 128, 128)
  return new CanvasTexture(canvas)
}

export function startHelmet(section: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const steps = [...section.querySelectorAll('li')]
  const helmet = buildHelmet()
  const body = new Group()
  body.add(helmet)
  const shadow = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  )

  let spots: { x: number; y: number }[] = []
  let size = 40
  let from = 0
  let to = 0
  let goal = 0
  let hop = 1
  let squash = 0
  let turn = -0.5
  let turnGoal = -0.5

  const place = () => {
    const start = spots[from]
    const end = spots[to]
    const along = smooth(hop)
    const height = Math.max(end.y - start.y, 0) * 0.35 + size * 2.2
    const x = lerp(start.x, end.x, along)
    const ground = lerp(start.y, end.y, along)
    const air = Math.sin(hop * Math.PI) * height
    body.position.set(x, ground + air, 90)
    body.rotation.set(0.36, turn, 0)
    body.scale.set(size * (1 + squash * 0.14), size * (1 - squash * 0.24), size * (1 + squash * 0.14))
    const near = spots[hop < 0.5 ? from : to]
    const spread = size * (3.1 - Math.sin(hop * Math.PI) * 1.2)
    shadow.position.set(x, near.y - size * 0.1, 40)
    shadow.scale.set(spread, spread * 0.42, 1)
    shadow.material.opacity = 1 - Math.sin(hop * Math.PI) * 0.75
  }

  const stage = createStage(
    section.querySelector('canvas')!,
    () => {
      const box = section.getBoundingClientRect()
      const beside = matchMedia('(min-width: 900px)').matches
      size = beside ? 46 : 25
      spots = steps.map((step) => {
        const rect = step.getBoundingClientRect()
        const x = beside ? rect.left + rect.width / 2 + 20 : rect.right - 62
        return { x: x - box.left, y: -(rect.top - box.top) + (beside ? 14 : 8) }
      })
      place()
    },
    (delta) => {
      squash = damp(squash, 0, 11, delta)
      turn = damp(turn, turnGoal, 7, delta)
      if (hop < 1) {
        hop = clamp(hop + delta / HOP_SECONDS)
        if (hop === 1) {
          from = to
          squash = 1
          steps[to].animate([{ transform: 'none' }, { transform: 'translateY(7px)' }, { transform: 'none' }], {
            duration: 260,
            easing: 'ease-out',
          })
        }
      }
      if (hop === 1 && from !== goal) {
        to = from + Math.sign(goal - from)
        hop = 0
        turnGoal += Math.PI * 2 * Math.sign(goal - from)
      }
      place()
      return hop < 1 || squash > 0.01 || Math.abs(turn - turnGoal) > 0.01
    },
  )

  const sun = new DirectionalLight('#fff4e2', 2.6)
  sun.position.set(-500, 900, 700)
  stage.scene.add(new AmbientLight('#dfe6ec', 1.3), sun, sun.target, shadow, body)

  steps.forEach((step, index) => {
    step.addEventListener('click', () => {
      if (calm) {
        from = to = goal = index
      } else if (goal === index && hop === 1) {
        hop = 0
        turnGoal += Math.PI * 2
      } else {
        goal = index
      }
      stage.wake()
    })
  })
  if (!calm) {
    whenSeen(steps[0], () => {
      if (goal || hop < 1) return
      hop = 0
      turnGoal += Math.PI * 2
      stage.wake()
    })
  }
  section.dataset.ready = ''
}
