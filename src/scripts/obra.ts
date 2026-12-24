const root = document.querySelector<HTMLElement>('[data-obra]')

const showPhoto = () => {
  if (root) root.dataset.still = ''
}

if (root) {
  import('./house/scene')
    .then(({ startHouse }) => startHouse(root))
    .catch(showPhoto)
}
