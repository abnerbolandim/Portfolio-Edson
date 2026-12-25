import type { APIRoute } from 'astro'
import { cities } from '../data/contact'
import { questions } from '../data/questions'
import { servicePages } from '../data/service-pages'
import { servicesWithPage } from '../data/services'
import { steps } from '../data/steps'

export const GET: APIRoute = ({ site }) => {
  const link = (path: string) => new URL(path, site).href
  const places = `${cities.slice(0, -1).join(', ')} e ${cities.at(-1)}`
  const lines = [
    '# Edson Bolandim, pedreiro',
    '',
    `> Pedreiro em ${places}, no interior de São Paulo. Mais de 30 anos de experiência em obras e reformas para residências, empresas e condomínios.`,
    '',
    `O contato é pelo WhatsApp, no botão "Pedir orçamento" do site: ${link('/')}`,
    '',
    '## Serviços',
    '',
    ...servicesWithPage.map(
      ({ slug, title, description }) =>
        `- [${title}](${link(`/servicos/${slug}/`)}): ${description} Inclui ${servicePages[slug].jobs.map(({ name }) => name.toLowerCase()).join(', ')}.`,
    ),
    '',
    '## Como funciona',
    '',
    ...steps.map(({ title, description }, index) => `${index + 1}. ${title}: ${description}`),
    '',
    '## Perguntas comuns',
    '',
    ...questions.flatMap(({ question, answer }) => [`### ${question}`, '', answer, '']),
    '## Páginas',
    '',
    `- [Início](${link('/')}): apresentação, serviços e contato`,
    `- [Calculadora](${link('/calculadora/')}): conta quanto comprar de piso, azulejo, tijolo e bloco, com a sobra`,
    `- [Planejador de obra](${link('/#planejar')}): monta o cômodo em 3D e calcula piso, azulejo, tijolo e bloco`,
    `- [Privacidade](${link('/privacidade/')}): como o site trata os dados`,
    '',
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
