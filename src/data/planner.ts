export const rooms = [
  { id: 'sala', name: 'Sala', size: [4, 5] },
  { id: 'quarto', name: 'Quarto', size: [3.5, 3.5] },
  { id: 'cozinha', name: 'Cozinha', size: [4, 3] },
  { id: 'banheiro', name: 'Banheiro', size: [1.6, 2.6] },
  { id: 'area', name: 'Área gourmet', size: [5, 4] },
] as const

export type RoomId = (typeof rooms)[number]['id']

export const jobs = [
  { id: 'piso', name: 'Piso novo', message: 'piso novo' },
  { id: 'azulejo', name: 'Azulejo na parede', message: 'azulejo na parede' },
  { id: 'reboco', name: 'Reboco', message: 'reboco' },
  { id: 'parede', name: 'Levantar parede', message: 'levantar parede' },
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
