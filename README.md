# VoicePath

Next.js app for the guitar fretboard visualizer described in [the product spec](initial_spec.md).

## Local development

Use Node.js 22 LTS and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home route is in `src/app/page.tsx`.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
```

Run `npm start` to serve the production build locally.
