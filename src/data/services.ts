export interface Service {
  title: string
  description: string
  tip: string
}

export const services: Service[] = [
  {
    title: 'Alvenaria',
    description: 'Levanto parede de tijolo cerâmico ou bloco de concreto, para vedação ou estrutural.',
    tip: 'Toque nos tijolos.',
  },
  {
    title: 'Serviços gerais',
    description: 'Coluna, viga, reboco, rede hidráulica, portas, janelas e reforma de telhado.',
    tip: 'Toque nas telhas.',
  },
  {
    title: 'Azulejo e porcelanato',
    description: 'Assento cerâmica, azulejo e porcelanato, no piso e na parede.',
    tip: 'Toque no piso ou no azulejo.',
  },
  {
    title: 'Acabamento',
    description: 'Bancadas de granito e mármore, instalação de louças e metais.',
    tip: 'Toque na luminária para apagar a luz.',
  },
]
