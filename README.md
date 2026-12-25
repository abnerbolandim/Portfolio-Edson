# Edson Bolandim

Website for my dad, a bricklayer with more than 30 years of experience in Santa Bárbara d'Oeste, Americana and Limeira, Brazil.

**Live:** https://portfolio-edson.vercel.app

![3D house with a clay tile roof, a porch and an exposed brick wall](public/obra.webp)

## What it does

- **A house that builds itself.** Scrolling takes it from the foundation to the finished house, and each stage introduces one of his services.
- **A room builder.** Visitors pick the tiles, colors, countertop and floor for a kitchen, a bathroom, a bedroom or a barbecue area. They see the result in 3D and can save a picture of it.
- **A job planner.** Visitors start from a ready-made job or pick a room, and see it in 3D at real size. The planner counts tiles, boxes, bricks and blocks without the doors and windows, and sends the whole plan to WhatsApp. A link shares the plan with family, with the data kept in the link itself.
- **A polite message box.** Swear words get covered with bricks and the plan is only sent after they are gone.
- **A wall to knock down.** Visitors break the old tiles with a sledgehammer and a new wall goes up.
- **Something to touch in every section.** Bricks and roof tiles flip, the front door opens, the lights switch off, and a hard hat climbs the steps of how he works.
- **A light page for each service.** What he does, how much material a job takes and what to send him, with a link that opens the planner ready for that job.
- **A material calculator.** Type the size of a floor or a wall and get the tiles, boxes, bricks or blocks to buy, with the spare ones included.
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
| `src/pages` | Home, services, calculator and privacy pages |
| `src/components` | Page sections |
| `src/data` | Services, contact messages, builder and planner options |
| `src/scripts/house` | The 3D house: geometry, textures, camera and scene |
| `vercel.json` | Security headers |

To add a tile, color, countertop or floor, start with `src/data/builder.ts`. New stones and floors also need a texture in `src/scripts/house/textures.ts`.

## Security

The site is static: there is no database, no server code and no form that sends anything on its own. The headers in `vercel.json` only allow scripts from the site itself and stop other sites from embedding it. The phone number is not in the HTML: visitors solve one of five quick building puzzles before the chat opens or the number shows up.

## Accessibility and privacy

The page works with a keyboard and respects the reduced motion setting. If 3D isn't available, a picture of the house takes its place. There are no cookies or tracking scripts, and a job plan is saved only in the visitor's own browser.

---

Made by [Abner Bolandim](https://abnerbolandim.vercel.app), with much love and affection for my dad <3
