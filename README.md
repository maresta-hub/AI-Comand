# JARVIS · Chief Brain

A frontend-only, interactive command-center study built with Next.js App Router, React, TypeScript, Tailwind CSS, Three.js, React Three Fiber and Web Audio. The seven application views share one set of typed fixtures. The review player is a separate presentation utility.

## Local setup

Use Node.js 24 LTS and npm. The verification scripts use Node's built-in TypeScript stripping. WebGL 2 is required for the main artwork. Enable hardware acceleration for smoother rendering.

```sh
npm ci
npm run build
npm run preview
```

Visit http://127.0.0.1:4192/ and keep the terminal running. On Windows, double-click Buka-Jarvis.cmd after installing dependencies. The launcher opens a running local instance or starts the existing build. If a build is absent it uses development mode. For live editing use `npm run dev -- --port 4193` at http://127.0.0.1:4193/. To update a production preview, stop it with Ctrl+C, rebuild, and restart. A blank canvas on a stale tab may require Ctrl+Shift+R.

No .env file, account, cloud service, API key or database is needed. The synthetic WAV is included in public. Regenerate it with `node tools/voice-demo.mjs`.

## Functional review

| Route | What to verify |
| --- | --- |
| / | Open the top-left navigation. Try Idle, Listening, Processing, Speaking, focus mode, field controls and health. Click the field to emit a pulse. |
| /network | Hover, select or focus any of nine agents. Inspect its animated connection, changing workload and latency. Pause or resume the simulation. |
| /approvals | Filter by status. Try approving or denying a synthetic request. Cancel or confirm. Undo a decision or reset the demo. |
| /finance | Inspect spend, allocation and cost history. Switch between hourly and daily data. Open the flagged record. |
| /knowledge | Search the index, filter by status and inspect research records. |
| /security | Inspect the synthetic inventory, expiry notice and access check history. No secret entry or storage. |
| /voice | Review demo levels and play the local sample. Its voice trace reflects measured audio. |
| /review | Play a 33-second guided tour. Record tour creates a local presentation from the canvas, demo audio and rendered panel snapshots. Watch or save before leaving. It does not capture the desktop or browser chrome. |

The tour uses the current viewport. A desktop sized at 1366 × 860 or larger shows more of the operational controls. Keep the tab visible and avoid resizing it while recording. MediaRecorder, canvas capture and browser support for SVG foreignObject are required for export. The artwork-only recording is also available through Audio source on the home screen.

## Verification

Run `npm run lint`, `npx tsc --noEmit`, `npm run check:data` and `npm run build`. With the production preview running, run `npm run check:routes` in another terminal to check every page, JavaScript responses and the built-in WAV. The route probe checks HTTP output. Use a WebGL-capable browser to check the visual result.

## Deployment

On a Node.js host use `npm ci`, `npm run build` and `npm run start` with the host-provided PORT. Keep HTTPS enabled for optional microphone access. Include the public directory, lockfile, Next config, production dependencies and .next build on the host. The preview command intentionally listens on loopback. Review asset rights and remove any personal or third-party material before publishing.

See HANDOVER.md for the data boundaries, rendering decisions and limits. See CHIEF-BRAIN.md for the Indonesian quick start.
