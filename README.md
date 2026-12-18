# AERIS — Private Jet Charter

A cinematic, scroll-driven private jet charter website combining a frame-accurate cabin-to-sky film hero, choreographed aircraft telemetry and route visualizations, interactive real-time 3D jet rendering, and a precision flight charter inquiry experience.

## Tech Stack

- **React 19** & **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **GSAP** & **ScrollTrigger**
- **Three.js** with **React Three Fiber** & **@react-three/drei**
- **Lucide React**

## Key Features

- **Scroll-Scrubbed Film Hero**: A continuous cabin-to-sky camera move synced frame-by-frame to scroll position with optional procedural spatial cabin/engine soundscapes.
- **Scroll-Drawn Flight Path**: Interactive journey timeline with an animated aircraft trajectory across key charter milestones.
- **Fleet Showcase**: Category carousel highlighting Light, Midsize, Super Midsize, and Heavy jets with specifications and direct pre-selection into the charter form.
- **Interactive Destinations Map**: Route selector featuring direct airport pairs, flight times, and live range comparisons.
- **Synchronized Cabin Tour ("On Board")**: Sticky split-layout tour where imagery, wipes, Ken Burns motion, captions, rail indicators, and editorial typography are driven purely by continuous scroll progress.
- **Validated Charter Request Flow**: Multi-step booking interface with 30+ airport autocomplete validation, passenger/luggage controls, live boarding-pass preview, and full accessibility support.
- **Real-Time 3D Horizon Jet**: Interactive WebGL GLB aircraft flying across the sunset horizon with navigation lights, vapor trails, and progressive non-WebGL fallback.
- **Custom Split-Gate Preloader**: Near-black gate doors parting from the brand seam with real weighted asset/GPU preloading and frame-stability gating.

## Getting Started

```bash
npm install
npm run dev
```

Build and preview for production:

```bash
npm run build
npm run preview
```

Type-check the codebase:

```bash
npm run typecheck
```

## Project Structure

```text
├── components/
│   ├── aeris/          # Core page sections, navigation, footer, and preloader
│   ├── motion/         # Reusable GSAP typography, cursor, magnetic, and scroll-progress utilities
│   ├── three/          # Shared Three.js jet normalizer and horizon flight scene
│   └── ui/             # Scroll-scrubbed cabin-to-sky film hero
├── lib/                # Image registries, preload coordinator, and charter form validation
├── public/             # Static hero film assets and favicon
├── src/                # Entry point, root layout, global styles, and 3D model asset
├── index.html          # Document shell, meta tags, and instant-paint boot overlay
└── vite.config.ts      # Vite build configuration
```

## Credits

- Photography via Unsplash contributors.

Designed and built by Alyan Hassan
