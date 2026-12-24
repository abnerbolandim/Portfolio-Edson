import { sealed } from '../data/manners'

export interface Spot {
  start: number
  end: number
}

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' }
const TOKEN = /[\p{L}\p{M}\p{N}@$*]+/gu

const squeeze = (word: string) => word.replace(/([a-z])\1+/g, '$1')

const open = (text: string) =>
  text.replace(/[a-z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 84) % 26) + 97))

const words = [...new Set(open(sealed).split(/\s+/).map(squeeze))]
const known = new Set(words)

const plain = (text: string) =>
  squeeze(
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[013457@$]/g, (sign) => LOOKALIKES[sign]),
  )

const isRude = (token: string) => {
  if (!/^[\p{L}@$]/u.test(token)) return false
  if (!token.includes('*')) return known.has(plain(token))
  const shape = new RegExp(`^${plain(token).replaceAll('*', '[a-z]')}$`)
  return token.length > 2 && words.some((word) => shape.test(word))
}

export const findRude = (text: string): Spot[] => {
  const tokens = [...text.matchAll(TOKEN)].map((match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))
  const spots: Spot[] = []
  for (let index = 0; index < tokens.length; index++) {
    const { start, end } = tokens[index]
    if (isRude(tokens[index].text)) {
      spots.push({ start, end })
      continue
    }
    let last = index
    while (tokens[last]?.text.length === 1 && tokens[last + 1]?.text.length === 1 && tokens[last + 1].start - tokens[last].end < 3) last++
    if (last - index < 2) continue
    const letters = tokens.slice(index, last + 1)
    if (isRude(letters.map((token) => token.text).join(''))) spots.push({ start, end: letters.at(-1)!.end })
    index = last
  }
  return spots
}

export const tidy = (text: string) =>
  findRude(text)
    .reduceRight((clean, { start, end }) => clean.slice(0, start) + clean.slice(end), text)
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/ +([,.!?])/g, '$1')
    .trim()
