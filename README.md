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
npm ci
npx playwright install chromium
npm run validate
```

`npm run validate` runs lint, type checking, unit tests, and a production build, then serves that build for the desktop and phone Playwright projects. After a build, use `npm run test:e2e` to rerun just the browser tests or `npm start` to serve it locally.

## Starter fretboard

The home screen opens on G7 in `Dm7 → G7 → Cmaj7` with B3 selected at G-string fret 4. Select any string and fret to see the exact note and octave, or focus the selected fret and navigate with the arrow keys.

On desktop, set the first and last visible frets. On a phone, use the arrows or range menu to move the six-fret window.

Edit the chord chart to try your own progression. For example, `| Dm7 G7 | Cmaj7 |` puts Dm7 and G7 two beats apart. The timeline keeps the last valid chart visible while you correct an error.

Select a chord to highlight its tones across the fretboard. The selected-note readout shows its chord degree and uses the chord's spelling, such as B-flat in B-flat major.

Filled markers show the current chord, outlined markers show the next chord, and a filled marker with an outer ring appears in both. Select a shared note to inspect both roles and spellings.

Pathway options show up to three recommended destinations for the selected fret. Expand a destination to see alternate positions for that exact pitch, or open More destinations to see the remaining notes and octaves.

VoicePath's pitch calculation runs in TypeScript in the browser. Guitar-LM integration is a later roadmap item.
# guitar-helper
