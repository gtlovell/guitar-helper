# VoicePath

Next.js app for the guitar fretboard visualizer described in [the product spec](initial_spec.md).

## Local development

Use Node.js 22.12 or newer in the 22 LTS series and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home route is in `src/app/page.tsx`.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Run `npm start` to serve the production build locally.

## Starter fretboard

The home screen opens on G7 in `Dm7 → G7 → Cmaj7` with B3 selected at G-string fret 4. Select any string and fret to see the exact note and octave, or focus the selected fret and navigate with the arrow keys.

VoicePath's pitch calculation runs in TypeScript in the browser. Guitar-LM integration is a later roadmap item.
