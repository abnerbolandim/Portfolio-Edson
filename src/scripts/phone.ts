const area = 19
const parts = [98985, 9294]

export const phone = () => `(${area}) ${parts.join('-')}`

const digits = () => ['55', area, ...parts].join('')

document.querySelectorAll<HTMLAnchorElement>('[data-phone]').forEach((link) => {
  link.textContent = phone()
  link.href = `tel:+${digits()}`
})

const goStraight = (event: Event) => {
  const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href^="/whatsapp?"]')
  if (link) link.href = `https://wa.me/${digits()}${link.search}`
}

document.addEventListener('click', goStraight, true)
document.addEventListener('auxclick', goStraight, true)
