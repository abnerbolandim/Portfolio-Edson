export const rooms = [
  { id: 'sala', name: 'Sala', size: [4, 5] },
  { id: 'quarto', name: 'Quarto', size: [3.5, 3.5] },
  { id: 'cozinha', name: 'Cozinha', size: [4, 3] },
  { id: 'banheiro', name: 'Banheiro', size: [1.6, 2.6] },
  { id: 'area', name: 'Área gourmet', size: [5, 4] },
  { id: 'lavanderia', name: 'Lavanderia', size: [2.5, 2] },
  { id: 'varanda', name: 'Varanda', size: [4, 2.5] },
  { id: 'garagem', name: 'Garagem', size: [3, 5.5] },
  { id: 'corredor', name: 'Corredor', size: [1.2, 4] },
] as const

export type RoomId = (typeof rooms)[number]['id']

export const jobs = [
  { id: 'piso', name: 'Piso novo', message: 'piso novo' },
  { id: 'azulejo', name: 'Azulejo na parede', message: 'azulejo na parede' },
  { id: 'reboco', name: 'Reboco', message: 'reboco' },
  { id: 'parede', name: 'Levantar parede', message: 'levantar parede' },
  { id: 'viga', name: 'Coluna e viga', message: 'coluna e viga' },
  { id: 'cano', name: 'Rede hidráulica', message: 'rede hidráulica' },
  { id: 'porta', name: 'Porta e janela', message: 'porta e janela' },
  { id: 'bancada', name: 'Bancada', message: 'bancada' },
  { id: 'louca', name: 'Louças e metais', message: 'louças e metais' },
  { id: 'telhado', name: 'Telhado', message: 'telhado' },
] as const

export const states = [
  { id: 'nova', name: 'Obra nova', message: 'obra nova' },
  { id: 'contrapiso', name: 'No contrapiso', message: 'está no contrapiso' },
  { id: 'velho', name: 'Já tem revestimento', message: 'já tem revestimento antigo' },
] as const

interface Starter {
  id: string
  name: string
  room: RoomId
  state: string
  height: number
  jobs: (typeof jobs)[number]['id'][]
}

export const starters: Starter[] = [
  { id: 'piso', name: 'Trocar o piso', room: 'sala', state: 'velho', height: 1.5, jobs: ['piso'] },
  {
    id: 'banheiro',
    name: 'Reformar o banheiro',
    room: 'banheiro',
    state: 'velho',
    height: 2.7,
    jobs: ['piso', 'azulejo', 'cano', 'bancada', 'louca'],
  },
  {
    id: 'cozinha',
    name: 'Reformar a cozinha',
    room: 'cozinha',
    state: 'velho',
    height: 1.5,
    jobs: ['piso', 'azulejo', 'cano', 'bancada', 'louca'],
  },
  {
    id: 'quarto',
    name: 'Construir um quarto',
    room: 'quarto',
    state: 'nova',
    height: 1.5,
    jobs: ['piso', 'reboco', 'parede', 'viga', 'porta', 'telhado'],
  },
  {
    id: 'area',
    name: 'Fazer uma área gourmet',
    room: 'area',
    state: 'nova',
    height: 1.5,
    jobs: ['piso', 'azulejo', 'parede', 'viga', 'cano', 'bancada', 'telhado'],
  },
]

export const bricks = [
  { id: 'tijolo', name: 'Tijolo 9 × 19 × 19', many: 'tijolos', perMeter: 25 },
  { id: 'bloco', name: 'Bloco 14 × 19 × 39', many: 'blocos de concreto', perMeter: 12.5 },
] as const

export const pieces = [45, 60, 80] as const

export const layouts = [
  { id: 'reto', name: 'Reto' },
  { id: 'diagonal', name: 'Diagonal' },
] as const

export const sides = [
  { id: 'todas', name: 'Todas as paredes' },
  { id: 'uma', name: 'Só a do fundo' },
] as const

export const buildings = [
  { id: 'casa', name: 'Casa', message: 'uma casa' },
  { id: 'apartamento', name: 'Apartamento', message: 'um apartamento' },
  { id: 'empresa', name: 'Empresa', message: 'uma empresa' },
  { id: 'condominio', name: 'Condomínio', message: 'um condomínio' },
] as const

export const materials = [
  { id: 'tenho', name: 'Já comprei', message: 'Já comprei o material.' },
  { id: 'falta', name: 'Ainda não comprei', message: 'Ainda não comprei o material.' },
] as const

export const starts = [
  { id: 'logo', name: 'O quanto antes', message: 'Quero começar o quanto antes.' },
  { id: 'meses', name: 'Nos próximos meses', message: 'Quero começar nos próximos meses.' },
  { id: 'pesquisa', name: 'Ainda estou vendo', message: 'Ainda estou vendo quando começar.' },
] as const

export const tones: Record<string, string> = {
  claro: '#d9d3c8',
  cinza: '#a7aaab',
  grafite: '#5a5e63',
  madeira: '#a87c54',
  terracota: '#b8674a',
}

export const stoneTones: Record<string, string> = {
  marmore: '#e9e9e6',
  preto: '#24262a',
  verde: '#33493d',
  cinza: '#85888b',
  marrom: '#5f4435',
  bege: '#c9b592',
}
