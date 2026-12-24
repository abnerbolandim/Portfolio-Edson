import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'

const DISTANCE = 1600

export interface Stage {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
  wake: () => void
}

export function createStage(
  canvas: HTMLCanvasElement,
  resize: (width: number, height: number) => void,
  draw: (delta: number) => boolean,
): Stage {
  const box = canvas.parentElement!
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.debug.checkShaderErrors = false
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 100, 3200)
  let request = 0
  let last = 0
  let onScreen = false

  const render = (time: number) => {
    request = 0
    const delta = last ? Math.min((time - last) / 1000, 0.05) : 0.016
    last = time
    const moving = draw(delta)
    renderer.render(scene, camera)
    if (moving) wake()
    else last = 0
  }

  const wake = () => {
    if (!request && onScreen && !document.hidden) request = requestAnimationFrame(render)
  }

  new ResizeObserver(() => {
    const width = box.clientWidth
    const height = box.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = (Math.atan(height / 2 / DISTANCE) * 360) / Math.PI
    camera.position.set(width / 2, -height / 2, DISTANCE)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    resize(width, height)
    wake()
  }).observe(box)

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    wake()
  }).observe(box)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
    wake()
  })

  return { scene, camera, renderer, wake }
}
