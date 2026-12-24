import { CanvasTexture, MirroredRepeatWrapping, SRGBColorSpace } from 'three'
import { colors, patterns } from '../../data/builder'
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

interface Stone {
  base: string
  specks?: string[]
  vein?: string
}

const stones: Record<string, Stone> = {
  marmore: { base: '#eeeeec', vein: '96, 102, 110' },
  preto: { base: '#17181a', specks: ['#0c0d0e', '#2a2c2f', '#3c3f43', '#1f2123'] },
  verde: { base: '#223029', specks: ['#121b16', '#3a5144', '#6f7350', '#1a2620'] },
  cinza: { base: '#6b6e71', specks: ['#303336', '#8d9094', '#b9bbbd', '#4a4d50'] },
  marrom: { base: '#4a3428', specks: ['#2a1d16', '#74513c', '#9a7357', '#1c1512'] },
  bege: { base: '#c9b592', specks: ['#a08a66', '#e0d2b5', '#7d6a4e', '#d6bf94'] },
}

export function stoneTexture(id: string) {
  const random = createRandom(23)
  const { base, specks, vein } = stones[id] ?? stones.marmore
  const texture = draw(512, 512, (context) => {
    context.fillStyle = base
    context.fillRect(0, 0, 512, 512)
    if (specks) {
      for (let i = 0; i < 4200; i++) {
        context.fillStyle = specks[Math.floor(random() * specks.length)]
        context.beginPath()
        context.arc(random() * 512, random() * 512, 0.6 + random() * 2.4, 0, Math.PI * 2)
        context.fill()
      }
    }
    if (vein) {
      for (let i = 0; i < 14; i++) {
        let x = random() * 512
        let y = -20
        context.strokeStyle = `rgba(${vein}, ${0.1 + random() * 0.32})`
        context.lineWidth = 0.5 + random() * 2.6
        context.beginPath()
        context.moveTo(x, y)
        while (y < 540) {
          x += (random() - 0.32) * 46
          y += 12 + random() * 30
          context.lineTo(x, y)
        }
        context.stroke()
      }
    }
  })
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping
  return texture
}

export function azulejoTexture(patternId: string, colorId: string) {
  const pattern = patterns.find(({ id }) => id === patternId) ?? patterns[0]
  const color = colors.find(({ id }) => id === colorId) ?? colors[0]
  return draw(256, 256, (context) => {
    context.fillStyle = color.base
    context.fillRect(0, 0, 256, 256)
    context.fillStyle = color.ink
    context.fill(new Path2D(pattern.path))
  })
}

const floorTones: Record<string, string> = {
  claro: '#ffffff',
  cinza: '#a3a7aa',
  grafite: '#565b61',
  madeira: '#b98d63',
  terracota: '#c17a5a',
}

export function floorTexture(id: string) {
  const random = createRandom(5)
  return draw(256, 256, (context) => {
    context.fillStyle = floorTones[id] ?? floorTones.claro
    context.fillRect(0, 0, 256, 256)
    if (id !== 'madeira') return
    for (let plank = 0; plank < 4; plank++) {
      context.fillStyle = `rgba(60, 32, 14, ${random() * 0.22})`
      context.fillRect(0, plank * 64, 256, 64)
      for (let line = 0; line < 14; line++) {
        const y = plank * 64 + random() * 64
        context.strokeStyle = `rgba(58, 32, 16, ${0.08 + random() * 0.22})`
        context.lineWidth = 0.6 + random() * 1.6
        context.beginPath()
        context.moveTo(0, y)
        context.bezierCurveTo(80, y + (random() - 0.5) * 9, 170, y + (random() - 0.5) * 9, 256, y)
        context.stroke()
      }
      context.fillStyle = 'rgba(30, 16, 8, 0.6)'
      context.fillRect(0, plank * 64, 256, 1.5)
    }
  })
}

export function wallTexture(id: string) {
  if (id !== 'tijolinho') return floorTexture(id === 'reboco' ? 'claro' : id)
  const random = createRandom(9)
  const tones = ['#8a4734', '#96523d', '#7a3c2b', '#a05f49']
  return draw(256, 256, (context) => {
    context.fillStyle = '#b9b2a8'
    context.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 8; row++) {
      for (let column = -1; column < 3; column++) {
        context.fillStyle = tones[Math.floor(random() * tones.length)]
        context.fillRect(column * 96 + (row % 2) * 48, row * 32, 92, 28)
      }
    }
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
