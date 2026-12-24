import {
  ACESFilmicToneMapping,
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createHouse, type Build } from './house'
import { clamp, damp, lerp, range, smooth } from './math'
import { floorTexture, groundFade, stoneTexture, wallTexture } from './textures'
import { blend, rooms, travel, viewAt, type View } from './views'
import { sendPhoto } from './photo'
import { whenNear } from '../near'

interface Frame {
  x: number
  y: number
  width: number
  height: number
}

const FOV = 24
const INTRO_SECONDS = 2.6
const SHORT_SCREEN = '(max-height: 560px) and (min-width: 600px)'
const SIDE_BY_SIDE = `(min-width: 900px), ${SHORT_SCREEN}`

const pause = () => new Promise((resolve) => setTimeout(resolve))

export async function startHouse(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!
  const scrim = root.querySelector<HTMLElement>('[data-scrim]')!
  const chapters = [...root.querySelectorAll<HTMLElement>('[data-chapter]')]
  const kit = chapters.length - 2
  const texts = chapters.map((chapter) => chapter.querySelector<HTMLElement>('[data-text]')!)
  const guide = root.querySelector<HTMLElement>('[data-guide]')!
  const marks = [...guide.querySelectorAll('button')]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = matchMedia('(pointer: coarse)').matches

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.debug.checkShaderErrors = false
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.localClippingEnabled = true
  await pause()

  const scene = new Scene()
  if (!coarse) {
    const environment = new PMREMGenerator(renderer)
    scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.32
    environment.dispose()
    await pause()
  }

  const camera = new PerspectiveCamera(FOV, 1, 1, 90)
  const skyDay = coarse ? 1.15 : 0.75
  const skyNight = coarse ? 0.36 : 0.22
  const sky = new HemisphereLight('#c4cdd6', '#5b5048', skyDay)
  scene.add(sky)
  const sun = new DirectionalLight('#ffe2c2', 3.1)
  sun.position.set(9, 9.5, 11)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(coarse ? 1536 : 2560)
  sun.shadow.normalBias = 0.025
  sun.shadow.bias = -0.0004
  sun.shadow.radius = 3
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6, near: 1, far: 32 })
  const rim = new DirectionalLight('#8fb2e0', 1.1)
  rim.position.set(-9, 6, -7)
  scene.add(sun, rim)

  const ground = new Mesh(
    new CircleGeometry(15, 64),
    new MeshLambertMaterial({ color: '#53585e', transparent: true, alphaMap: groundFade() }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.245
  ground.receiveShadow = true
  scene.add(ground)

  const sunDay = new Color('#ffe2c2')
  const sunNight = new Color('#7f9fd0')
  const house = await createHouse(!coarse)
  scene.add(house.group)
  await pause()

  let width = 0
  let height = 0
  let frames: Frame[] = []
  let stops: number[] = []
  let releases: number[] = []
  let stacked = false
  let low = false
  let step = 0
  let goal = 0
  let intro = calm || root.querySelector<HTMLElement>('[data-poster]')!.offsetHeight ? 1 : 0
  let sway = 0
  let swayGoal = 0
  let last = 0
  let request = 0
  let onScreen = true
  let compiled = false
  let spin = 0
  let spinSpeed = 0
  let dragging = false
  let turned = 0
  let night = 1
  let nightGoal = 1
  let room = 'cozinha'
  let roomStart = rooms.cozinha
  let roomView = rooms.cozinha
  let roomTime = 1

  const measure = () => {
    width = stage.clientWidth
    height = stage.clientHeight
    const beside = matchMedia(SIDE_BY_SIDE).matches
    const short = matchMedia(SHORT_SCREEN).matches
    const margin = beside ? 24 : 12
    stacked = !beside
    low = short
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.75 : 2))
    renderer.setSize(width, height, false)

    frames = texts.map((text, index) => {
      const below = index === 0 || index === texts.length - 1
      if (below ? !short : !beside) {
        const free = Math.max(height - text.offsetHeight - (index === 0 ? 0 : 16), height * 0.3)
        return { x: margin, y: margin, width: width - margin * 2, height: free - margin }
      }
      const left = (below ? text.firstElementChild! : text).getBoundingClientRect().right
      return { x: left, y: margin, width: width - left - margin, height: height - margin * 2 }
    })

    const top = root.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top)
    stops = chapters.map((chapter, index) =>
      index === 0 ? 0 : top + chapter.offsetTop + (chapter.offsetHeight - height) * 0.5,
    )
    releases = chapters.map((chapter) => top + chapter.offsetTop + chapter.offsetHeight - height)
  }

  const readScroll = () => {
    let index = 0
    while (index < stops.length - 2 && scrollY >= stops[index + 1]) index++
    goal = index + clamp((scrollY - stops[index]) / Math.max(stops[index + 1] - stops[index], 1))
    if (calm) goal = Math.round(goal)
  }

  const buildAt = (value: number): Build => {
    const undo = range(value, 0, 0.5)
    return {
      walls: value < 0.5 ? 1 - range(undo, 0.35, 1) : range(value, 0.55, 1.25),
      structure: value < 0.5 ? 1 - range(undo, 0.15, 0.75) : range(value, 1.3, 2.25),
      tiles: value < 0.5 ? 1 - range(undo, 0.05, 0.4) : range(value, 2.3, 3.05),
      finish: value < 0.5 ? 1 - range(undo, 0, 0.25) : range(value, 3.1, 4),
    }
  }

  const riseOf = (index: number) => (stacked ? Math.max(0, scrollY - releases[index]) : 0)

  const goneOf = (index: number) => {
    if (index > kit) return 0
    const [start, end] = index === kit ? [height * 0.2, height * 0.32] : [0, 120]
    return smooth(range(riseOf(index), start, end))
  }

  const paintGuide = () => {
    const current = Math.round(step)
    guide.toggleAttribute('data-shown', step > 0.5 && !(low && current === kit))
    marks.forEach((mark, index) => {
      mark.querySelector('i')!.style.transform = `scaleX(${clamp(step - index).toFixed(3)})`
      if (index + 1 === current) mark.setAttribute('aria-current', 'step')
      else mark.removeAttribute('aria-current')
    })
  }

  const headings = new Set(texts.keys())
  const greet = (index: number) => {
    if (!headings.delete(index)) return
    texts[index].querySelector('[data-letters]')?.dispatchEvent(new Event('wave'))
  }

  const paintText = () => {
    if (intro === 1 && step < 0.3) greet(0)
    texts.forEach((text, index) => {
      if (index === 0) return
      const distance = Math.abs(step - index)
      const shown = calm ? 1 : (1 - smooth(range(distance, 0.3, 0.52))) * (1 - goneOf(index))
      text.style.opacity = shown.toFixed(3)
      if (shown > 0.9) greet(index)
      text.style.pointerEvents = shown > 0.5 ? '' : 'none'
    })
    scrim.style.opacity = smooth(range(step, 0.35, 0.8) * (1 - range(step, 5.3, 5.7))).toFixed(3)
  }

  const aim = (view: View, frame: Frame, wide: number, high: number, shift = 0) => {
    const pixels = Math.min(frame.width / view.fit[0], frame.height / view.fit[1])
    const distance = high / pixels / (2 * Math.tan(MathUtils.degToRad(FOV / 2)))
    const turn = MathUtils.degToRad(view.turn + shift)
    const tilt = MathUtils.degToRad(view.tilt)
    const [x, y, z] = view.target
    camera.position.set(
      x + Math.sin(turn) * Math.cos(tilt) * distance,
      y + Math.sin(tilt) * distance,
      z + Math.cos(turn) * Math.cos(tilt) * distance,
    )
    camera.lookAt(x, y, z)
    camera.aspect = wide / high
    camera.near = Math.max(distance * 0.2, distance - (view.cut - z) * Math.cos(tilt) * Math.cos(turn), 0.5)
    camera.far = distance + 40
    const centerX = frame.x + frame.width / 2
    const centerY = frame.y + frame.height / 2
    camera.setViewOffset(wide, high, wide / 2 - centerX, high / 2 - centerY, wide, high)
    camera.updateProjectionMatrix()
  }

  const placeCamera = () => {
    const view = viewAt(step, roomView, smooth(house.grill))
    const { index, amount } = travel(step)
    const from = frames[index]
    const to = frames[index + 1]
    const mix = (key: keyof Frame) => lerp(from[key], to[key], amount)
    const frame = { x: mix('x'), y: mix('y'), width: mix('width'), height: mix('height') }
    const lift = riseOf(kit) * (1 - goneOf(kit))
    scrim.style.setProperty('--edge', `${Math.round(frame.y + frame.height - lift)}px`)
    aim(view, frame, width, height, sway * 5 + (1 - smooth(clamp(intro))) * -26)
  }

  const placeHouse = (delta: number) => {
    if (!dragging) {
      spin += spinSpeed * delta
      spinSpeed = Math.abs(spinSpeed) < 0.01 ? 0 : damp(spinSpeed, 0, 3, delta)
    }
    if (step > 3 && step < 5) {
      spin = 0
      spinSpeed = 0
    }
    const loose = step < 3 ? 1 - smooth(range(step, 2, 2.6)) : smooth(range(step, 5.4, 6))
    const angle = MathUtils.euclideanModulo(spin + Math.PI, Math.PI * 2) - Math.PI
    house.group.rotation.y = angle * loose
    if (house.group.rotation.y !== turned) renderer.shadowMap.needsUpdate = true
    turned = house.group.rotation.y
  }

  const placeLight = () => {
    const dark = smooth(range(step, 5.25, 5.95)) * night
    sun.intensity = lerp(3.1, 0.85, dark)
    sun.color.lerpColors(sunDay, sunNight, dark)
    sky.intensity = lerp(skyDay, skyNight, dark)
    scene.environmentIntensity = lerp(0.32, 0.1, dark)
    house.glow(dark)
  }

  const render = (time: number) => {
    request = 0
    const delta = last ? Math.min((time - last) / 1000, 0.05) : 0.016
    last = time
    step = calm ? goal : damp(step, goal, 6, delta)
    if (Math.abs(step - goal) < 0.0005) step = goal
    sway = damp(sway, swayGoal, 4, delta)
    if (Math.abs(sway - swayGoal) < 0.001) sway = swayGoal
    if (intro < 1) intro = Math.min(intro + delta / INTRO_SECONDS, 1)

    const build = buildAt(step)
    if (intro < 1) {
      build.walls = Math.min(build.walls, range(intro, 0, 0.55))
      build.structure = Math.min(build.structure, range(intro, 0.35, 0.92))
      build.tiles = Math.min(build.tiles, range(intro, 0.5, 0.9))
      build.finish = Math.min(build.finish, range(intro, 0.6, 1))
    }
    const tiling = house.swapTiles(delta)
    const covering = house.swapWall(delta, calm)
    const swapping = tiling || covering
    house.showRoom(step > 4.4 ? room : 'cozinha')
    const growing = house.changeRoom(delta, calm)
    if (roomTime < 1) {
      roomTime = calm ? 1 : Math.min(roomTime + delta / 1.3, 1)
      roomView = blend(roomStart, rooms[room], smooth(roomTime))
    }
    const touching = house.animate(delta, calm)
    if (night !== nightGoal) night = calm || Math.abs(night - nightGoal) < 0.004 ? nightGoal : damp(night, nightGoal, 4, delta)
    if (house.update(build)) renderer.shadowMap.needsUpdate = true
    placeHouse(delta)
    placeLight()
    placeCamera()
    paintText()
    paintGuide()
    renderer.render(scene, camera)
    if (step !== goal || sway !== swayGoal || intro < 1 || swapping || growing || touching || night !== nightGoal || roomTime < 1 || spinSpeed) wake()
    else last = 0
  }

  const wake = () => {
    if (!request && compiled && onScreen && !document.hidden) request = requestAnimationFrame(render)
  }

  const resize = () => {
    measure()
    readScroll()
    wake()
  }

  measure()
  readScroll()
  step = goal
  if (step > 0.2) intro = 1
  wake()

  addEventListener('scroll', () => { readScroll(); wake() }, { passive: true })
  const sizes = new ResizeObserver(resize)
  sizes.observe(stage)
  texts.forEach((text) => sizes.observe(text))
  document.fonts.ready.then(resize)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
    wake()
  })
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    wake()
  }).observe(stage)
  if (!coarse && !calm) {
    addEventListener(
      'pointermove',
      (event) => {
        swayGoal = (event.clientX / innerWidth) * 2 - 1
        wake()
      },
      { passive: true },
    )
  }

  const ray = new Raycaster()
  const pointer = new Vector2()
  const forward = new Vector3()
  const touchHouse = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(pointer, camera)
    ray.near = camera.near / ray.ray.direction.dot(camera.getWorldDirection(forward))
    if (house.touch(ray)) wake()
  }

  let startX = 0
  let startY = 0
  let startTime = 0
  let grabX = 0
  let grabTime = 0
  const release = () => {
    dragging = false
    delete root.dataset.dragging
    if (calm || performance.now() - grabTime > 80) spinSpeed = 0
    wake()
  }
  root.addEventListener('pointerdown', (event) => {
    startTime = 0
    if (event.button || (event.target as Element).closest('a, button, label, h1, h2, p')) return
    startX = event.clientX
    startY = event.clientY
    startTime = performance.now()
    if (step >= 2.3 && step <= 5.6) return
    dragging = true
    spinSpeed = 0
    grabX = event.clientX
    grabTime = performance.now()
    root.dataset.dragging = ''
    root.setPointerCapture(event.pointerId)
  })
  root.addEventListener('pointermove', (event) => {
    if (!dragging) return
    const now = performance.now()
    const moved = ((event.clientX - grabX) / Math.min(width, 900)) * Math.PI * 1.4
    spin += moved
    spinSpeed = clamp((moved / Math.max(now - grabTime, 8)) * 1000, -6, 6)
    grabX = event.clientX
    grabTime = now
    wake()
  })
  root.addEventListener('pointerup', (event) => {
    const still = Math.hypot(event.clientX - startX, event.clientY - startY) < 8
    if (startTime && still && performance.now() - startTime < 500) touchHouse(event)
    startTime = 0
    release()
  })
  root.addEventListener('pointercancel', release)

  marks.forEach((mark, index) => mark.addEventListener('click', () => scrollTo({ top: stops[index + 1] })))

  const switchLight = root.querySelector<HTMLButtonElement>('[data-light]')!
  switchLight.addEventListener('click', () => {
    nightGoal = nightGoal ? 0 : 1
    texts.at(-1)!.querySelector('[data-letters]')!.dispatchEvent(new Event('wave'))
    switchLight.textContent = nightGoal ? 'Ver de dia' : 'Ver de noite'
    wake()
  })

  root.querySelector('[data-photo]')!.addEventListener('click', () => {
    renderer.setPixelRatio(1)
    renderer.setSize(1600, 1100, false)
    aim(rooms[room], { x: -80, y: -50, width: 1760, height: 1200 }, 1600, 1100)
    renderer.render(scene, camera)
    const form = root.querySelector<HTMLElement>('[data-builder]')!
    const name = form.querySelector('input[name="comodo"]:checked')!.nextElementSibling!.textContent!
    sendPhoto(canvas, name, form.dataset.summary!)
    resize()
  })

  const choice = (name: string) => root.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value
  root.addEventListener('change', (event) => {
    const { name, value } = event.target as HTMLInputElement
    if (name === 'comodo') {
      room = value
      roomStart = roomView
      roomTime = 0
    }
    if (name === 'azulejo' || name === 'cor') house.setTile(choice('azulejo'), choice('cor'), calm)
    if (name === 'parede') house.setWall(value)
    if (name === 'bancada') house.setStone(value)
    if (name === 'piso') house.setFloor(value)
    wake()
  })
  placeCamera()
  await renderer.compileAsync(scene, camera)
  compiled = true
  wake()
  root.dataset.ready = ''
  await new Promise<void>((resolve) => whenNear(chapters[kit], resolve))
  root.querySelectorAll<HTMLElement>('[data-stone]').forEach((swatch) => {
    swatch.append(stoneTexture(swatch.dataset.stone!).image as HTMLCanvasElement)
  })
  root.querySelectorAll<HTMLElement>('[data-floor]').forEach((swatch) => {
    swatch.append(floorTexture(swatch.dataset.floor!).image as HTMLCanvasElement)
  })
  root.querySelectorAll<HTMLElement>('[data-wall]').forEach((swatch) => {
    swatch.append(wallTexture(swatch.dataset.wall!).image as HTMLCanvasElement)
  })
}
