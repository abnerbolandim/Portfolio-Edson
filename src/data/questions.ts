import { services } from './services'

interface Question {
  question: string
  answer: string
  links?: { href: string; label: string }[]
}

export const questions: Question[] = [
  {
    question: 'Você atende a minha cidade?',
    answer:
      "Sou pedreiro em Santa Bárbara d'Oeste, Americana e Limeira. Se a obra for em outra cidade da região, pergunte no WhatsApp.",
  },
  {
    question: 'Que tipo de serviço você faz?',
    answer:
      'Obra nova e reforma, do geral ao acabamento: parede, reboco, telhado, rede hidráulica, piso, azulejo, porcelanato e bancada.',
    links: services.map(({ slug, title }) => ({ href: `/servicos/${slug}`, label: title })),
  },
  {
    question: 'Como eu peço um orçamento?',
    answer:
      'Me chame no WhatsApp e conte o que você precisa. Pode mandar foto. Depois eu vou até o local, tiro as medidas e passo um preço justo.',
  },
  {
    question: 'Você trabalha para empresa e condomínio?',
    answer: 'Trabalho sim. Atendo residências, empresas e condomínios.',
  },
  {
    question: 'Dá para saber quanto material eu vou gastar?',
    answer:
      'Dá para ter uma boa ideia. O planejador do site conta piso, azulejo, tijolo e bloco, já com a sobra. A medida certa eu tiro na visita.',
    links: [{ href: '/#planejar', label: 'Abrir o planejador' }],
  },
]
