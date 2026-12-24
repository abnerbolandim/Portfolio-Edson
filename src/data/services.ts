export type ServiceIcon = 'tiles' | 'structure' | 'finishing' | 'bricks'

export interface Service {
  title: string
  description: string
  icon: ServiceIcon
}

export const services: Service[] = [
  {
    title: 'Azulejo e porcelanato',
    description: 'Assentamento de cerâmica, azulejo e porcelanato, no piso e na parede.',
    icon: 'tiles',
  },
  {
    title: 'Serviços gerais',
    description: 'Coluna, viga, parede, reboco, rede hidráulica, portas, janelas e reforma de telhado.',
    icon: 'structure',
  },
  {
    title: 'Acabamento',
    description: 'Bancadas de granito e mármore, instalação de louças e metais.',
    icon: 'finishing',
  },
  {
    title: 'Alvenaria',
    description: 'Tijolo cerâmico ou bloco de concreto, para vedação ou estrutural.',
    icon: 'bricks',
  },
]
