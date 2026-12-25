export interface Service {
  slug: string
  title: string
  description: string
  tip: string
  request: string
  letters: string
}

export const services: Service[] = [
  {
    slug: 'alvenaria',
    title: 'Alvenaria',
    description: 'Levanto parede de tijolo cerâmico ou bloco de concreto, para vedação ou estrutural.',
    tip: 'Toque nos tijolos.',
    request: 'Quero um orçamento de alvenaria.',
    letters: 'tijolo',
  },
  {
    slug: 'servicos-gerais',
    title: 'Serviços gerais',
    description: 'Coluna, viga, reboco, rede hidráulica, portas, janelas e reforma de telhado.',
    tip: 'Toque nas telhas.',
    request: 'Quero um orçamento de serviços gerais.',
    letters: 'telha',
  },
  {
    slug: 'azulejo-e-porcelanato',
    title: 'Azulejo e porcelanato',
    description: 'Assento cerâmica, azulejo e porcelanato, no piso e na parede.',
    tip: 'Toque no piso ou no azulejo.',
    request: 'Quero um orçamento para assentar azulejo ou porcelanato.',
    letters: 'azulejo',
  },
  {
    slug: 'acabamento',
    title: 'Acabamento',
    description: 'Bancadas de granito e mármore, instalação de louças e metais.',
    tip: 'Toque na luminária para apagar a luz.',
    request: 'Quero um orçamento de acabamento.',
    letters: 'luz',
  },
]

export const servicesWithPage: Service[] = [
  ...services,
  {
    slug: 'reforma-de-banheiro',
    title: 'Reforma de banheiro',
    description: 'Troco piso, azulejo, canos, bancada, louças e metais.',
    tip: '',
    request: 'Quero um orçamento de reforma de banheiro.',
    letters: 'azulejo',
  },
]
