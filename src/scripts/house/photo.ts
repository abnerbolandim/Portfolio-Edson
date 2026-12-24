import { phone } from '../phone'

const STRIP = 190
const MARGIN = 56

export function sendPhoto(source: HTMLCanvasElement, room: string, summary: string) {
  const picture = document.createElement('canvas')
  picture.width = source.width
  picture.height = source.height + STRIP
  const context = picture.getContext('2d')!
  context.fillStyle = '#24272b'
  context.fillRect(0, 0, picture.width, picture.height)
  context.drawImage(source, 0, 0)
  context.fillRect(0, source.height, picture.width, STRIP)

  const wide = picture.width - MARGIN * 2
  context.fillStyle = '#f1f1ee'
  context.textBaseline = 'alphabetic'
  context.font = "56px 'Special Gothic Expanded One', sans-serif"
  context.fillText(room, MARGIN, source.height + 84)
  context.textAlign = 'right'
  context.font = "600 38px 'Special Gothic Variable', sans-serif"
  context.fillText(`Edson Bolandim  ${phone()}`, picture.width - MARGIN, source.height + 80, wide * 0.6)
  context.textAlign = 'left'
  context.fillStyle = '#c3c7ca'
  context.font = "34px 'Special Gothic Variable', sans-serif"
  context.fillText(summary, MARGIN, source.height + 142, wide)

  picture.toBlob(
    async (blob) => {
      if (!blob) return
      const file = new File([blob], `${room.toLowerCase()}-edson-bolandim.jpg`, { type: 'image/jpeg' })
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return
        } catch (error) {
          if ((error as Error).name === 'AbortError') return
        }
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 4000)
    },
    'image/jpeg',
    0.9,
  )
}
