export const phone = '(19) 98985-9294'

export const whatsappLink = (message: string) =>
  'https://wa.me/5519989859294?text=' + encodeURIComponent(message)

export const cityLink = (city: string) =>
  whatsappLink(`Olá, Edson! Quero pedir um orçamento. A obra é em ${city}.`)

export const whatsappUrl = whatsappLink('Olá, Edson! Quero pedir um orçamento.')

export const cities = ["Santa Bárbara d'Oeste", 'Americana', 'Limeira']

export const phoneUrl = 'tel:+5519989859294'

export const links = [
  { href: '/#servicos', label: 'Serviços' },
  { href: '/#como-funciona', label: 'Como funciona' },
  { href: '/#sobre', label: 'Sobre' },
  { href: '/#contato', label: 'Contato' },
]
