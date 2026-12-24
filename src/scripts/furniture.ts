import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from 'three'
import type { RoomId } from '../data/planner'

type Corner = 'back' | 'corner' | 'middle'
type Block = [color: string, width: number, height: number, depth: number, x: number, y: number, z: number]

interface Piece {
  corner: Corner
  needs: [width: number, length: number]
  blocks: Block[]
}

const WOOD = '#94643c'
const LIGHT = '#f6f4ef'
const STONE = '#4a5057'
const BLUE = '#3f628c'
const BRICK = '#b5461d'
const DARK = '#24272b'
const STEEL = '#c9ced2'
const GREEN = '#4f7550'

const legs = (width: number, height: number, depth: number): Block[] =>
  [-1, 1].flatMap((x) =>
    [-1, 1].map((z): Block => [WOOD, 0.07, height, 0.07, (x * (width - 0.12)) / 2, 0, (z * (depth - 0.12)) / 2]),
  )

const table = (width: number, depth: number): Block[] => [
  [WOOD, width, 0.06, depth, 0, 0.7, 0],
  ...legs(width, 0.7, depth),
]

const furniture: Record<RoomId, Piece[]> = {
  sala: [
    {
      corner: 'back',
      needs: [2.3, 1.6],
      blocks: [
        [BLUE, 2.1, 0.42, 0.9, 0, 0, 0.5],
        [BLUE, 2.1, 0.82, 0.24, 0, 0, 0.17],
        [BLUE, 0.2, 0.6, 0.9, -0.95, 0, 0.5],
        [BLUE, 0.2, 0.6, 0.9, 0.95, 0, 0.5],
      ],
    },
    {
      corner: 'middle',
      needs: [2.3, 3.6],
      blocks: [
        [WOOD, 1, 0.06, 0.55, 0, 0.32, 0.2],
        [WOOD, 0.8, 0.32, 0.35, 0, 0, 0.2],
      ],
    },
  ],
  quarto: [
    {
      corner: 'back',
      needs: [1.6, 2.2],
      blocks: [
        [WOOD, 1.5, 0.95, 0.08, 0, 0, 0.06],
        [WOOD, 1.4, 0.28, 1.9, 0, 0, 1.05],
        [LIGHT, 1.38, 0.22, 1.86, 0, 0.28, 1.05],
        [BLUE, 1.42, 0.06, 1.2, 0, 0.48, 1.4],
        [LIGHT, 0.56, 0.12, 0.36, -0.33, 0.5, 0.36],
        [LIGHT, 0.56, 0.12, 0.36, 0.33, 0.5, 0.36],
      ],
    },
    {
      corner: 'corner',
      needs: [2.7, 1.4],
      blocks: [[WOOD, 0.45, 0.5, 0.4, 0.3, 0, 0.26]],
    },
  ],
  cozinha: [
    {
      corner: 'corner',
      needs: [2.6, 1.4],
      blocks: [
        [STEEL, 0.7, 1.7, 0.68, 0.4, 0, 0.39],
        [DARK, 0.03, 0.5, 0.03, 0.68, 0.9, 0.75],
        [LIGHT, 1.7, 0.86, 0.58, 1.65, 0, 0.32],
        [STONE, 1.72, 0.05, 0.62, 1.65, 0.86, 0.33],
        [STEEL, 0.5, 0.02, 0.38, 1.65, 0.91, 0.33],
      ],
    },
    {
      corner: 'middle',
      needs: [2.6, 2.9],
      blocks: [
        ...table(1.2, 0.75).map(([color, w, h, d, x, y, z]): Block => [color, w, h, d, x, y, z + 0.45]),
        [BLUE, 0.38, 0.45, 0.38, -0.85, 0, 0.45],
        [BLUE, 0.38, 0.45, 0.38, 0.85, 0, 0.45],
      ],
    },
  ],
  banheiro: [
    {
      corner: 'corner',
      needs: [1, 1],
      blocks: [
        [LIGHT, 0.9, 0.07, 0.9, 0.47, 0, 0.47],
        [STEEL, 0.05, 1.6, 0.05, 0.92, 0, 0.92],
        [STEEL, 0.9, 0.04, 0.04, 0.47, 1.58, 0.92],
        [STEEL, 0.04, 0.04, 0.9, 0.92, 1.58, 0.47],
      ],
    },
    {
      corner: 'corner',
      needs: [1.1, 1.8],
      blocks: [
        [LIGHT, 0.2, 0.75, 0.42, 0.13, 0, 1.4],
        [LIGHT, 0.5, 0.4, 0.36, 0.45, 0, 1.4],
      ],
    },
    {
      corner: 'corner',
      needs: [1.1, 2.4],
      blocks: [
        [WOOD, 0.46, 0.8, 0.6, 0.26, 0, 2.05],
        [LIGHT, 0.5, 0.08, 0.64, 0.28, 0.8, 2.05],
      ],
    },
  ],
  area: [
    {
      corner: 'corner',
      needs: [3, 1.6],
      blocks: [
        [BRICK, 1, 1.9, 0.75, 0.55, 0, 0.4],
        [DARK, 0.7, 0.5, 0.04, 0.55, 0.95, 0.78],
        [LIGHT, 1.7, 0.86, 0.6, 1.95, 0, 0.33],
        [STONE, 1.74, 0.05, 0.64, 1.95, 0.86, 0.34],
      ],
    },
    {
      corner: 'middle',
      needs: [2.6, 3.4],
      blocks: [
        ...table(1.8, 0.8).map(([color, w, h, d, x, y, z]): Block => [color, w, h, d, x, y, z + 0.6]),
        [WOOD, 1.7, 0.42, 0.3, 0, 0, -0.1],
        [WOOD, 1.7, 0.42, 0.3, 0, 0, 1.3],
      ],
    },
  ],
  lavanderia: [
    {
      corner: 'corner',
      needs: [1.5, 1],
      blocks: [
        [BLUE, 0.62, 0.86, 0.6, 0.38, 0, 0.34],
        [LIGHT, 0.66, 0.05, 0.64, 0.38, 0.86, 0.34],
        [DARK, 0.36, 0.36, 0.02, 0.38, 0.28, 0.65],
        [WOOD, 0.7, 0.8, 0.55, 1.1, 0, 0.32],
        [STONE, 0.74, 0.06, 0.6, 1.1, 0.8, 0.33],
        [STEEL, 0.44, 0.02, 0.34, 1.1, 0.86, 0.36],
      ],
    },
  ],
  varanda: [
    {
      corner: 'back',
      needs: [2.2, 1.4],
      blocks: [
        [WOOD, 1.5, 0.08, 0.5, 0, 0.38, 0.4],
        [WOOD, 1.5, 0.42, 0.07, 0, 0.46, 0.16],
        [WOOD, 0.08, 0.38, 0.46, -0.66, 0, 0.4],
        [WOOD, 0.08, 0.38, 0.46, 0.66, 0, 0.4],
      ],
    },
    {
      corner: 'corner',
      needs: [2.9, 1.2],
      blocks: [
        [BRICK, 0.36, 0.36, 0.36, 0.36, 0, 0.36],
        [GREEN, 0.52, 0.5, 0.52, 0.36, 0.36, 0.36],
        [GREEN, 0.3, 0.3, 0.3, 0.36, 0.86, 0.36],
      ],
    },
  ],
  garagem: [
    {
      corner: 'middle',
      needs: [2.2, 4.3],
      blocks: [
        [BLUE, 1.6, 0.48, 3.7, 0, 0.24, 0],
        [DARK, 1.42, 0.42, 1.9, 0, 0.72, -0.15],
        [BLUE, 1.36, 0.06, 1.6, 0, 1.14, -0.15],
        [LIGHT, 0.34, 0.12, 0.04, -0.55, 0.46, 1.85],
        [LIGHT, 0.34, 0.12, 0.04, 0.55, 0.46, 1.85],
        [DARK, 0.2, 0.52, 0.54, -0.76, 0, 1.15],
        [DARK, 0.2, 0.52, 0.54, 0.76, 0, 1.15],
        [DARK, 0.2, 0.52, 0.54, -0.76, 0, -1.15],
        [DARK, 0.2, 0.52, 0.54, 0.76, 0, -1.15],
      ],
    },
  ],
  corredor: [
    {
      corner: 'middle',
      needs: [1, 2.8],
      blocks: [[BLUE, 0.6, 0.03, 2, 0, 0.02, 0.2]],
    },
  ],
}

export function createFurniture(box: BoxGeometry) {
  const materials = new Map<string, MeshLambertMaterial>()
  const paint = (color: string) => {
    if (!materials.has(color)) materials.set(color, new MeshLambertMaterial({ color }))
    return materials.get(color)!
  }
  const root = new Group()
  const items = Object.entries(furniture).flatMap(([room, pieces]) =>
    pieces.map(({ corner, needs, blocks }) => {
      const group = new Group()
      for (const [color, width, height, depth, x, y, z] of blocks) {
        const mesh = new Mesh(box, paint(color))
        mesh.scale.set(width, height, depth)
        mesh.position.set(x, y + height / 2 + 0.03, z)
        mesh.castShadow = mesh.receiveShadow = true
        group.add(mesh)
      }
      root.add(group)
      return { room, corner, needs, group }
    }),
  )

  const arrange = (room: RoomId, width: number, length: number) => {
    for (const item of items) {
      const fits = item.room === room && width >= item.needs[0] && length >= item.needs[1]
      item.group.visible = fits
      if (!fits) continue
      item.group.position.set(
        item.corner === 'corner' ? -width / 2 : 0,
        0,
        item.corner === 'middle' ? 0 : -length / 2,
      )
    }
  }

  const tint = (stone: string) => paint(STONE).color.set(stone)

  return { root, arrange, tint }
}
