# Guns N' Roses: unofficial fan tribute (concept slice)

> **Unofficial fan tribute. Not affiliated with Guns N' Roses.**
> No official logos, band photos, artwork, recordings or lyrics are used. All figures, type and words are original fan work.
> For tour dates and tickets go to the official site: <https://www.gunsnroses.com/>.

A scroll story with 3D moments. It has a smoky stage hero, pinned chapters, a tour-city marquee and a rotating ring of collectible-figure band members. Each member links to a story page.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173 (home) and /member.html?id=slash
npm run build     # production build in dist/
npm run preview   # serve dist/
```

Stack: Vite (multi-page) + plain ES modules + GSAP/ScrollTrigger + Lenis + Three.js. No framework.

## Layout

```
index.html              home: hero stage, Origins, marquee, Live, member ring, footer
member.html             one template for every member: member.html?id=<id>
public/
  fonts/anton.typeface.json   3D title glyphs (generated from OFL Anton, see scripts/)
  models/                     drop <id>.glb files here (see below)
scripts/make-typeface.mjs     regenerates the 3D typeface (npm run font:3d)
src/
  main.js / member.js         page entry points
  data/members.js             names, roles, years, looks, histories and sources
  figures/
    kit.js                    shared toy-figure parts (body, hair, hats, shades, guitars…)
    <id>.js                   one per member: createFigure() + signatureMove(group, timeline)
    index.js                  registry
    loader.js                 uses public/models/<id>.glb if present, else the code figure
  three/
    stage.js                  hero: fog, mic stand, spotlights + light cones, embers, smoke, chrome title
    ring.js                   member ring (auto-turn, drag/swipe/scroll inertia, snap, keyboard)
    figureScene.js            the pinned figure on member pages
    post.js                   bloom + grain (desktop only)
    rust.js                   procedural rusted-chrome textures
  lib/                        Lenis setup, split-flap nav, slam headlines, amp transition, env flags
  styles/main.css
```

## Swapping in a real model (.glb)

1. Export the member as glTF binary and name it after the member id, e.g. `public/models/slash.glb`
   (ids: `axl slash izzy duff steven dizzy fortus reese carpenter`).
2. That's all: no code changes. `vite.config.js` lists `public/models/*.glb` at dev/build time
   (the `virtual:models` module) and `src/figures/loader.js` loads the model instead of the code figure.
   It scales the model to the ring height (feet on the floor, about 2.3 units tall). Export it facing +Z (front).
3. Model figures play a generic hop-and-spin as their signature move. For a custom move, export named parts
   and extend `loader.js`. In dev, adding or removing a .glb reloads the page; for production, rebuild.

## Members data

Members with `chapters` get a full story page. The others show "Story coming soon" with their look.
Histories are drafted from public sources, listed in `sources`, and stay `status: "draft-for-review"`
until approved.

## Phones and accessibility

- Phones (≤820px or coarse pointer): no bloom, fewer embers, lower pixel ratio, no shadows.
- `prefers-reduced-motion`: no Lenis smoothing, no ring auto-turn, no signature moves and no amp transition.
  Pinned chapters become normal scrolling.
- The ring is focusable: ←/→ turn it, Home/End jump, Enter/Space opens the front member. A polite live region announces
  who is at the front. The full member list is also plain links under the ring.
- Every 3D canvas sits in a container with a text description (`role="img"` + `aria-label`).

## Fonts

Anton (display) and IBM Plex Mono (text) are self-hosted via Fontsource. Both use the SIL Open Font License 1.1.
