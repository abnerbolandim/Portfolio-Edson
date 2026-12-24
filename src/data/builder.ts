export const rooms = [
  { id: 'cozinha', name: 'Cozinha', message: 'uma cozinha' },
  { id: 'banheiro', name: 'Banheiro', message: 'um banheiro' },
  { id: 'quarto', name: 'Quarto', message: 'um quarto' },
  { id: 'gourmet', name: 'Gourmet', message: 'uma área gourmet' },
]

export const patterns = [
  {
    id: 'curvas',
    name: 'Curvas',
    message: 'de curvas',
    path: 'M84 0h92A176 176 0 0 1 0 176V84A84 84 0 0 0 84 0ZM256 194v62h-62a62 62 0 0 1 62-62Z',
  },
  {
    id: 'losangos',
    name: 'Losangos',
    message: 'de losangos',
    path: 'M128 14 242 128 128 242 14 128ZM128 74 74 128l54 54 54-54ZM0 0h44L0 44ZM256 0v44L212 0ZM256 256h-44l44-44ZM0 256v-44l44 44Z',
  },
  { id: 'triangulos', name: 'Triângulos', message: 'de triângulos', path: 'M0 0h256L0 256Z' },
  { id: 'faixas', name: 'Faixas', message: 'de faixas', path: 'M0 96 96 0h64L0 160ZM96 256 256 96v64l-96 96Z' },
  { id: 'xadrez', name: 'Xadrez', message: 'xadrez', path: 'M0 0h128v128H0ZM128 128h128v128H128Z' },
  { id: 'liso', name: 'Liso', message: 'liso', path: 'M0 0h256v256H0Z' },
]

export const colors = [
  { id: 'azul', name: 'Azul', ink: '#1b4797', base: '#eceff1' },
  { id: 'verde', name: 'Verde', ink: '#1f6b52', base: '#eceff1' },
  { id: 'amarelo', name: 'Amarelo', ink: '#c78a1e', base: '#f1ede4' },
  { id: 'terracota', name: 'Terracota', ink: '#a14a2e', base: '#f1ebe6' },
  { id: 'rosa', name: 'Rosa', ink: '#b8747c', base: '#f3eeee' },
  { id: 'preto', name: 'Preto', ink: '#25282c', base: '#eceff1' },
  { id: 'branco', name: 'Branco', ink: '#f2f4f4', base: '#bcc4c7' },
]

export const walls = [
  { id: 'tijolinho', name: 'Tijolinho à vista', message: 'tijolinho à vista' },
  { id: 'madeira', name: 'Porcelanato amadeirado', message: 'porcelanato amadeirado' },
  { id: 'cinza', name: 'Porcelanato cinza', message: 'porcelanato cinza' },
  { id: 'grafite', name: 'Porcelanato grafite', message: 'porcelanato grafite' },
  { id: 'terracota', name: 'Cerâmica terracota', message: 'cerâmica terracota' },
  { id: 'reboco', name: 'Reboco liso', message: 'reboco liso' },
]

export const stones = [
  { id: 'marmore', name: 'Mármore branco', message: 'mármore branco' },
  { id: 'preto', name: 'Granito preto', message: 'granito preto' },
  { id: 'verde', name: 'Granito verde', message: 'granito verde' },
  { id: 'cinza', name: 'Granito cinza', message: 'granito cinza' },
  { id: 'marrom', name: 'Granito marrom', message: 'granito marrom' },
  { id: 'bege', name: 'Granito bege', message: 'granito bege' },
]

export const floors = [
  { id: 'claro', name: 'Porcelanato claro', message: 'porcelanato claro' },
  { id: 'cinza', name: 'Porcelanato cinza', message: 'porcelanato cinza' },
  { id: 'grafite', name: 'Porcelanato grafite', message: 'porcelanato grafite' },
  { id: 'madeira', name: 'Porcelanato amadeirado', message: 'porcelanato amadeirado' },
  { id: 'terracota', name: 'Cerâmica terracota', message: 'cerâmica terracota' },
]
