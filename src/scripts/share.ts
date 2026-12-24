export const say = (button: HTMLElement, text: string) => {
  button.dataset.label ??= button.textContent!
  button.textContent = text
  setTimeout(() => (button.textContent = button.dataset.label!), 2200)
}

export const shareLink = async (button: HTMLElement, data: ShareData & { url: string }) => {
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) await navigator.share(data)
    else {
      await navigator.clipboard.writeText(data.url)
      say(button, 'Link copiado')
    }
  } catch (error) {
    if ((error as Error).name !== 'AbortError') say(button, 'Não deu para compartilhar')
  }
}
