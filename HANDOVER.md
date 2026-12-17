# JARVIS frontend handover

## Review scope

This is a local interactive frontend prototype. Run the commands in README.md from the extracted folder. All sample data and the synthetic voice clip are included. A reviewer needs no account, keys, additional files or remote services.

Start at [Chief Brain](http://127.0.0.1:4192/). Open the upper-left menu to navigate. Use [Guided demo](http://127.0.0.1:4192/review) for an automatic overview. Leave the tour with the lower-left link to interact with the current screen. The tour itself is read-only.

## What a reviewer can test

| Area | Functional in the browser | Simulated or limited |
| --- | --- | --- |
| Chief Brain | Full-viewport shader and particles, four voice states, pointer pulses, eight visual adjustments, reset and focus mode. | The assistant has no conversational model. Listening is a visual preview until microphone input is explicitly enabled. Processing is a visual state. |
| Audio | The demo, a user-selected clip or permitted microphone input drive local Web Audio analysis. Selecting Idle releases the input. | Only the supplied sample has timed captions. There is no speech recognition or live transcription. |
| System health | Frame rate, render dimensions and voice state reflect the local component state. | Service health and event records are illustrative. |
| Agent Network | Select any of nine modules, inspect details, follow pulsing connections and pause or resume. | Module labels, workload changes, latency and statuses represent a fictional installation. |
| Approval Queue | Choose a pending item, request a decision, cancel or confirm, filter results, undo or reset. | Decisions are confined to the tab session. No transaction, permission change, credential rotation or audit write occurs. |
| Finance, Knowledge, Security and Voice | Open alert details, inspect log entries, switch chart windows and filter records. Voice includes local playback. | Balances, histories, research entries, service metrics and credential metadata are fixtures. No secret is collected. |

## Visual and audio implementation

The main field in `src/components/plasma/shaders/continuum.ts` splits the lateral wave into upper and lower paths around a circular core. A softer violet layer and a separate particle shader follow the same contour. `PlasmaField.tsx` interpolates the state, adjusts resolution under load and accounts for reduced motion.

`useSignal.ts` measures signal amplitude and energy in two frequency bands, 70–520 Hz and 1,150–4,800 Hz. Short peaks and a decaying envelope drive ribbon displacement and brightness. This is an acoustic response to a signal. It does not identify words or classify individual syllables. The source audio stays in the browser.

## Data integration map

1. Start with the exported types in `src/types/index.ts` and sample values in `src/mocks/index.ts`. The schema in `schemas/demo-data.schema.json` describes the fixture bundle. Run `npm run check:data` to verify it and its cross-references.
2. For a future connected version, resolve data at the route or container boundary. Pass validated view models to the existing presentation components. Keep `/review` isolated from private records and production commands.
3. Replace simulated agent updates and tab-scoped approval decisions with authenticated service responses and server-side authorization. Only display sanitized credential metadata. Handle loading, stale data and failures when a service contract is available.

There are no backend endpoints, authentication workflows, API connections, real approvals, external agent actions or database migrations in this package.

## Review evidence and limits

- The production build, TypeScript, ESLint, fixture validation and HTTP smoke checks passed locally. All seven screens and the presentation route returned HTTP 200. The probe also checked referenced JavaScript assets and the local WAV.
- Visual checks included a narrow 390 × 844 browser viewport, a 1366 × 860 desktop viewport and Chrome on the laptop. This covers responsive layout in a browser. Physical phone testing, microphone capture and personal audio files remain unverified.
- The guided timeline runs for about 33 seconds. The downloadable recording combines the animated canvas, sample audio and rendered dashboard snapshots. It excludes the desktop, browser toolbar and cursor. Use the live dashboard to verify navigation and controls. Encoded duration and smoothness depend on the device.
- The live field requires WebGL 2. Hardware acceleration is recommended. Frame rate depends on the GPU and viewport. Browser support for MediaRecorder and SVG panel capture affects export. Review playback was checked in Chrome.
- The visual reference available for comparison was a small 160 × 110 preview. The implementation follows its composition and written motion direction. Exact reference matching and client acceptance have not been verified.

The archive contains the active source, tools, synthetic WAV, schema and setup guides. Generated builds, dependency folders, local history, dormant visual experiments and machine-specific settings are excluded. No public deployment or client repository transfer is included.
