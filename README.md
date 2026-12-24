# Edson Bolandim

Website for my dad, a bricklayer with more than 30 years of experience in Santa Bárbara d'Oeste, Americana and Limeira, Brazil.

**Live:** https://portfolio-edson.vercel.app

![3D house with a clay tile roof, a porch and an exposed brick wall](public/obra.webp)

## What it does

- **A house that builds itself.** Scrolling takes it from the foundation to the finished house, and each stage introduces one of his services.
- **A room builder.** Visitors pick the tiles, colors, countertop and floor for a kitchen, a bathroom, a bedroom or a barbecue area, and see the result in 3D.
- **Something to touch in every section.** Bricks and roof tiles flip, the front door opens, the lights switch off, and a hard hat climbs the steps of how he works.
- **Quotes on WhatsApp.** The button opens a chat with the chosen options and city already written in the message.

The site is in Portuguese, for his clients.

## Built with

- [Astro](https://astro.build) for the pages, delivered as static HTML
- [Three.js](https://threejs.org) for the 3D house, modeled in code
- TypeScript and plain CSS

## Running locally

Requires Node 22.23.4 or newer.

```bash
npm install
npm run dev
```

`npm run build` writes the final site to `dist`, and `npm run preview` serves it.

## Where things are

| Path | Contents |
| --- | --- |
| `src/pages` | Home and privacy page |
| `src/components` | Page sections |
| `src/data` | Services, contact details and builder options |
| `src/scripts/house` | The 3D house: geometry, textures, camera and scene |

To add a tile, color, countertop or floor, start with `src/data/builder.ts`. New stones and floors also need a texture in `src/scripts/house/textures.ts`.

## Accessibility and privacy

The page works with a keyboard and respects the reduced motion setting. If 3D isn't available, a picture of the house takes its place. There are no cookies or tracking scripts, and nothing a visitor picks is stored.

---

Made by [Abner Bolandim](https://abnerbolandim.vercel.app), with much love and affection for my dad <3
