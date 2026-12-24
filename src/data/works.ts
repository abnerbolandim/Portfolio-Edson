import type { ImageMetadata } from 'astro'

export interface Work {
  image: ImageMetadata
  alt: string
}

export const works: Work[] = []
