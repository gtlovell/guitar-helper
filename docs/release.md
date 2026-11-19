# VoicePath MVP release

The release candidate is commit `bcd01df`. The Vercel project is `voicepath` in `garrett-lovells-projects` and uses Node.js 22. The staging deployment serves the [protected playtest preview](https://voicepath-dds5tkb4x-garrett-lovells-projects.vercel.app/). The intended production URL is [voicepath-pied.vercel.app](https://voicepath-pied.vercel.app/). The project protects all URLs while the playtest is open.

## Five-minute guitar playtest

1. Open the preview on a laptop and a phone. Load Jazz, then use **Compare C4** and **Compare B3** to hear the same G7 → Cmaj7 change twice.
2. Play one of the moves on guitar against the backing or repeat the comparison. For the C4 landing, start on G-string fret 4 and move to fret 5. For the hold, stay on fret 4. Ask the player to explain which move they chose and what they heard.
3. Load Pop and try the same process on G → Am. Start at high E fret 3 and try moving to fret 5. Ask what carried over from the Jazz example.
4. Record the device, the move played, the player's explanation, and any point where they needed help finding a note, auditioning a move, or playing along. Link fixes and retest the affected flow on the new preview. [Playtest ticket](https://linear.app/garrettlovell/issue/LOV-198/run-a-guitar-in-hand-test-on-the-release-preview)

## Publish and smoke-test

After the playtest and any launch fixes, check out the approved release commit in a clean directory and run the validation suite.

```sh
npm ci
npx playwright install chromium
CI=1 npm run validate
```

With an authenticated Vercel CLI, link that checkout to the existing project and stage a production deployment without assigning its public domain.

```sh
vercel link --project voicepath --scope garrett-lovells-projects
vercel deploy --prod --skip-domain --scope garrett-lovells-projects
```

Check the resulting deployment URL on desktop and phone while signed in. Promote that exact deployment using `vercel promote <deployment-url> --scope garrett-lovells-projects`. Switch the project to Standard Protection so the production domain can serve players without an account. Check the production site in fresh browser contexts.

```sh
VOICEPATH_BASE_URL=https://voicepath-pied.vercel.app npm run test:e2e -- workspace.spec.ts comparison.spec.ts
```

Record the production URL, deployment ID, approved commit, and browser results in the [release ticket](https://linear.app/garrettlovell/issue/LOV-199/publish-and-smoke-test-the-mvp-web-app).

## Roll back

Run `vercel rollback <previous-approved-production-url> --scope garrett-lovells-projects` and rerun the production smoke tests. For a first release with no earlier approved deployment, switch the project back to All Deployments protection. Verify that a fresh browser can no longer reach the production app until the fix is ready.
