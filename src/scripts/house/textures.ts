import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { createRandom } from './math'

function draw(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function graniteTexture() {
  const random = createRandom(11)
  const texture = draw(512, 512, (context) => {
    context.fillStyle = '#3b3d40'
    context.fillRect(0, 0, 512, 512)
    const tones = ['#1f2123', '#5c5f63', '#8d9094', '#b9bbbd', '#2a2c2f']
    for (let i = 0; i < 5200; i++) {
      context.fillStyle = tones[Math.floor(random() * tones.length)]
      context.beginPath()
      context.arc(random() * 512, random() * 512, 0.6 + random() * 2.4, 0, Math.PI * 2)
      context.fill()
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

export function marbleTexture() {
  const random = createRandom(23)
  return draw(1024, 512, (context) => {
    context.fillStyle = '#eeeeec'
    context.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 26; i++) {
      let x = random() * 1024
      let y = -20
      context.strokeStyle = `rgba(96, 102, 110, ${0.08 + random() * 0.28})`
      context.lineWidth = 0.6 + random() * 3.4
      context.beginPath()
      context.moveTo(x, y)
      while (y < 540) {
        x += (random() - 0.32) * 46
        y += 12 + random() * 30
        context.lineTo(x, y)
      }
      context.stroke()
    }
  })
}

export function azulejoTexture() {
  return draw(256, 256, (context) => {
    context.fillStyle = '#eceff1'
    context.fillRect(0, 0, 256, 256)
    context.fillStyle = '#1b4797'
    context.beginPath()
    context.moveTo(0, 0)
    context.arc(0, 0, 176, 0, Math.PI / 2)
    context.fill()
    context.fillStyle = '#eceff1'
    context.beginPath()
    context.moveTo(0, 0)
    context.arc(0, 0, 84, 0, Math.PI / 2)
    context.fill()
    context.fillStyle = '#1b4797'
    context.beginPath()
    context.moveTo(256, 256)
    context.arc(256, 256, 62, Math.PI, Math.PI * 1.5)
    context.fill()
  })
}

export function groundFade() {
  return draw(512, 512, (context) => {
    const gradient = context.createRadialGradient(256, 256, 60, 256, 256, 256)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.45, '#9a9a9a')
    gradient.addColorStop(0.8, '#1c1c1c')
    gradient.addColorStop(1, '#000000')
    context.fillStyle = gradient
    context.fillRect(0, 0, 512, 512)
  })
}
