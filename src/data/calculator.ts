export const kinds = [
  { id: 'piso', name: 'Piso' },
  { id: 'azulejo', name: 'Azulejo' },
  { id: 'parede', name: 'Tijolo ou bloco' },
] as const

export const pieces = [
  [20, 20],
  [30, 60],
  [30, 90],
  [45, 45],
  [60, 60],
  [80, 80],
  [90, 90],
  [20, 120],
  [60, 120],
].map(([width, length]) => ({ id: `${width}x${length}`, name: `${width} × ${length} cm`, area: (width * length) / 10000 }))

const JOINT = 1

export const bricks = [
  { type: 'Tijolo', many: 'tijolos', size: [9, 14, 19] },
  { type: 'Tijolo', many: 'tijolos', size: [9, 19, 19] },
  { type: 'Tijolo', many: 'tijolos', size: [9, 19, 24] },
  { type: 'Tijolo', many: 'tijolos', size: [9, 19, 29] },
  { type: 'Tijolo', many: 'tijolos', size: [11.5, 14, 24] },
  { type: 'Tijolo', many: 'tijolos', size: [14, 19, 29] },
  { type: 'Bloco de concreto', many: 'blocos', size: [9, 19, 39] },
  { type: 'Bloco de concreto', many: 'blocos', size: [14, 19, 39] },
  { type: 'Bloco de concreto', many: 'blocos', size: [19, 19, 39] },
].map(({ type, many, size }) => ({
  id: size.join('x'),
  type,
  many,
  size: `${size.map((side) => side.toLocaleString('pt-BR')).join(' × ')} cm`,
  perMeter: 10000 / ((size[1] + JOINT) * (size[2] + JOINT)),
}))

export interface Sum {
  kind: string
  width: number
  length: number
  openings: number
  piece: string
  brick: string
  diagonal: boolean
  box: number
}

export const example: Sum = {
  kind: 'piso',
  width: 3,
  length: 4,
  openings: 0,
  piece: '60x60',
  brick: '9x19x19',
  diagonal: false,
  box: 0,
}

export const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

const roundUp = (value: number) => Math.ceil(value - 0.001)

const tenth = (value: number) => roundUp(value * 10) / 10

export const estimate = ({ kind, width, length, openings, piece, brick, diagonal, box }: Sum) => {
  const area = width * length - (kind === 'piso' ? 0 : openings)
  if (area <= 0) return undefined
  const place = `${format(width)} × ${format(length)} m`

  if (kind === 'parede') {
    const { type, many, size, perMeter } = bricks.find(({ id }) => id === brick)!
    const units = roundUp(area * perMeter * 1.1).toLocaleString('pt-BR')
    return {
      main: `${units} ${many}`,
      rows: [
        ['Área da parede', `${format(area)} m²`],
        ['Sobra para as quebras', '10%'],
      ],
      message: `Olá, Edson! Fiz a conta no site: parede de ${place}, ${type.toLowerCase()} de ${size}, ${units} ${many}. Quero um orçamento.`,
    }
  }

  const { name, area: size } = pieces.find(({ id }) => id === piece)!
  const turned = kind === 'piso' && diagonal
  const buy = tenth(area * (turned ? 1.15 : 1.1))
  const boxes = box ? roundUp(buy / box) : 0
  return {
    main: `${format(buy)} m² de ${kind}`,
    rows: [
      [kind === 'piso' ? 'Área do chão' : 'Área da parede', `${format(area)} m²`],
      ['Sobra para os recortes', turned ? '15%' : '10%'],
      ['Peças', roundUp(buy / size).toLocaleString('pt-BR')],
      ...(boxes ? [['Caixas', boxes.toLocaleString('pt-BR')]] : []),
    ],
    message: `Olá, Edson! Fiz a conta no site: ${kind} em ${place}, peça de ${name}${turned ? ' na diagonal' : ''}, ${format(buy)} m² com a sobra. Quero um orçamento.`,
  }
}
