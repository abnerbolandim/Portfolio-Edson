import type { ImageMetadata } from 'astro'
import acabamentoTall from '../assets/acabamento-celular.webp'
import acabamento from '../assets/acabamento.webp'
import alvenariaTall from '../assets/alvenaria-celular.webp'
import alvenaria from '../assets/alvenaria.webp'
import azulejoTall from '../assets/azulejo-e-porcelanato-celular.webp'
import azulejo from '../assets/azulejo-e-porcelanato.webp'
import banheiroTall from '../assets/reforma-de-banheiro-celular.webp'
import banheiro from '../assets/reforma-de-banheiro.webp'
import geraisTall from '../assets/servicos-gerais-celular.webp'
import gerais from '../assets/servicos-gerais.webp'
import { bricks } from './planner'

interface Page {
  heading: string
  image: ImageMetadata
  tall: ImageMetadata
  alt: string
  jobs: { id: string; name: string; text: string }[]
  advice: { title: string; text: string; count?: { amount: string; name: string }[]; kind?: string }
  send: string[]
}

const WALL = 4 * 2.7
const BATH = 1.6 * 2.6
const SPARE = 1.1
const DIAGONAL = 1.15

const number = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

export const servicePages: Record<string, Page> = {
  alvenaria: {
    heading: 'Pedreiro para levantar parede',
    image: alvenaria,
    tall: alvenariaTall,
    alt: 'Desenho em 3D de uma casa em obra, com as paredes de tijolo levantadas sobre a base de concreto.',
    jobs: [
      {
        id: 'parede',
        name: 'Parede de vedação',
        text: 'Fecha e divide os espaços da casa. Pode ser de tijolo cerâmico ou de bloco de concreto.',
      },
      {
        id: 'parede',
        name: 'Parede estrutural',
        text: 'Segura o peso da casa, por isso precisa de projeto. Se você já tem o seu, mande junto.',
      },
    ],
    advice: {
      title: 'Quanto material vai',
      kind: 'parede',
      text: `Uma parede de 4 m por 2,7 m tem ${number(WALL)} m². Já com 10% de sobra para as quebras, ela leva:`,
      count: bricks.map(({ name, many, perMeter }) => ({
        amount: `${Math.ceil(WALL * perMeter * SPARE)} ${many}`,
        name: `${name} cm`,
      })),
    },
    send: [
      'Uma foto do lugar onde a parede vai ficar',
      'A largura e a altura, mesmo que sejam aproximadas',
      'Quantas portas e janelas ela vai ter',
      'O projeto, se você já tiver',
    ],
  },
  'servicos-gerais': {
    heading: 'Pedreiro para telhado e reforma',
    image: gerais,
    tall: geraisTall,
    alt: 'Desenho em 3D de uma casa com telhado de barro, paredes rebocadas, porta e janela.',
    jobs: [
      { id: 'telhado', name: 'Reforma de telhado', text: 'Mande foto das telhas e conte onde pinga quando chove.' },
      { id: 'reboco', name: 'Reboco', text: 'A massa que deixa a parede reta para receber pintura ou azulejo.' },
      { id: 'viga', name: 'Coluna e viga', text: 'A parte que segura a casa. Aqui o projeto também é importante.' },
      { id: 'cano', name: 'Rede hidráulica', text: 'Os canos da cozinha, do banheiro e da lavanderia.' },
      { id: 'porta', name: 'Portas e janelas', text: 'Meça a largura e a altura do vão antes de comprar.' },
    ],
    advice: {
      title: 'O que fazer primeiro',
      text: 'Se você vai mexer em mais de uma coisa, a ordem evita quebrar o que já ficou pronto. Primeiro o telhado, para a água não entrar. Depois os canos, que ficam dentro da parede. Em seguida o reboco e, por último, o piso e a pintura.',
    },
    send: [
      'Fotos do lugar, de perto e de longe',
      'Há quanto tempo o problema aparece',
      'O que você quer mudar além do conserto',
      'A cidade e o bairro da obra',
    ],
  },
  'azulejo-e-porcelanato': {
    heading: 'Pedreiro azulejista',
    image: azulejo,
    tall: azulejoTall,
    alt: 'Desenho em 3D de uma cozinha com a parede de azulejo azul e branco e o piso claro já assentado.',
    jobs: [
      { id: 'piso', name: 'Piso novo', text: 'Cerâmica ou porcelanato, assentado reto ou na diagonal.' },
      { id: 'azulejo', name: 'Azulejo na parede', text: 'Só no fundo da pia, até a metade da parede ou até o teto.' },
    ],
    advice: {
      title: 'Quanto piso comprar',
      kind: 'piso',
      text: `Um banheiro de 1,6 m por 2,6 m tem ${number(BATH)} m². Por causa dos recortes, compre um pouco mais. E confira se todas as caixas são do mesmo lote, porque a cor pode mudar de um lote para outro.`,
      count: [
        { amount: `${number(BATH * SPARE)} m²`, name: 'Piso reto, com 10% de sobra' },
        { amount: `${number(BATH * DIAGONAL)} m²`, name: 'Piso na diagonal, com 15% de sobra' },
      ],
    },
    send: [
      'Uma foto do cômodo inteiro',
      'A largura, o comprimento e a altura do azulejo',
      'O tamanho da peça que você escolheu',
      'Se já existe piso ou azulejo antigo no lugar',
    ],
  },
  acabamento: {
    heading: 'Pedreiro de acabamento',
    image: acabamento,
    tall: acabamentoTall,
    alt: 'Desenho em 3D de uma cozinha pronta, com bancada de pedra, cuba, torneira e luminárias acesas.',
    jobs: [
      { id: 'bancada', name: 'Bancada de granito ou mármore', text: 'Para cozinha, banheiro, lavanderia ou área gourmet.' },
      { id: 'louca', name: 'Louças e metais', text: 'Instalação de pia, cuba, vaso sanitário e torneira.' },
    ],
    advice: {
      title: 'Granito ou mármore',
      text: 'O granito aguenta melhor o dia a dia da cozinha. O mármore é mais delicado e pode manchar com limão e vinagre, por isso costuma ir melhor no banheiro. Escolha a cuba e a torneira antes de cortar a pedra, porque os furos dependem delas.',
    },
    send: [
      'Uma foto do lugar onde a bancada vai ficar',
      'O comprimento e a profundidade',
      'O modelo da cuba e da torneira',
      'Uma foto de uma bancada que você achou bonita',
    ],
  },
  'reforma-de-banheiro': {
    heading: 'Reforma de banheiro',
    image: banheiro,
    tall: banheiroTall,
    alt: 'Desenho em 3D de um banheiro com azulejo azul de losangos, chuveiro, vaso sanitário, bancada e espelho redondo.',
    jobs: [
      { id: 'cano', name: 'Canos', text: 'A troca é feita antes do azulejo, porque o cano fica dentro da parede.' },
      { id: 'azulejo', name: 'Azulejo na parede', text: 'Só no box, até a metade da parede ou até o teto.' },
      { id: 'piso', name: 'Piso novo', text: 'O chão do box precisa de caída, para a água ir para o ralo.' },
      { id: 'bancada', name: 'Bancada', text: 'De granito ou mármore, com a cuba que você escolher.' },
      { id: 'louca', name: 'Louças e metais', text: 'Vaso sanitário, cuba e torneira. É a última parte.' },
    ],
    advice: {
      title: 'Antes de começar',
      text: 'Combine onde a família vai tomar banho durante a obra. Compre o piso, o azulejo, a cuba e a torneira antes, porque a posição dos canos e o corte da pedra dependem deles. Se for apartamento, veja as regras do condomínio para reforma.',
    },
    send: [
      'Fotos das quatro paredes e do chão',
      'A largura, o comprimento e a altura do banheiro',
      'O que fica e o que você quer trocar',
      'Se é casa ou apartamento',
    ],
  },
}
