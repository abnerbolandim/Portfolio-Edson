import { defineConfig } from 'astro/config'

const { VERCEL_ENV, VERCEL_URL } = process.env

export default defineConfig({
  site: VERCEL_ENV === 'preview' && VERCEL_URL ? `https://${VERCEL_URL}` : 'https://portfolio-edson.vercel.app',
  vite: { build: { assetsInlineLimit: 0 } },
})
