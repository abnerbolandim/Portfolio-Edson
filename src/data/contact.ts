const chatPath = '/whatsapp'

export const whatsappLink = (message: string) => `${chatPath}?text=${encodeURIComponent(message)}`

export const cityLink = (city: string) =>
  whatsappLink(`Olá, Edson! Quero pedir um orçamento. A obra é em ${city}.`)

export const whatsappUrl = whatsappLink('Olá, Edson! Quero pedir um orçamento.')

export const cities = ["Santa Bárbara d'Oeste", 'Americana', 'Limeira']

export const links = [
  { href: '/#servicos', label: 'Serviços' },
  { href: '/#como-funciona', label: 'Como funciona' },
  { href: '/#planejar', label: 'Planejar' },
  { href: '/#sobre', label: 'Sobre' },
  { href: '/#contato', label: 'Contato' },
]
