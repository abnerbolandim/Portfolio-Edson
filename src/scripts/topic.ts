export const topicLink = () => {
  const middle = innerHeight / 2
  return [...document.querySelectorAll<HTMLElement>('[data-topic]')].find((element) => {
    const { top, bottom } = element.getBoundingClientRect()
    return top <= middle && bottom > middle
  })?.dataset.topic
}
