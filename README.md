# Aquarium Auto Scheduler

A static, browser-based aquarium staffing scheduler prepared for Vercel.

## Local preview

```bash
npm run dev
```

Then open the URL printed in the terminal. It starts at
`http://127.0.0.1:3000` and chooses the next available port if 3000 is busy.
Local preview does not require a Vercel account or project.

## Deploy

```bash
npm run deploy
```

The first deployment will prompt you to create or link a Vercel project. That
is expected; it is the point at which the app is deployed to Vercel.

Vercel serves `index.html` directly. Schedule data is maintained in the browser.
The deployment command pins the Vercel project name to avoid issues when the
local repository directory uses different letter casing.

## Structure

- `src/components/` contains the custom web components for each page section.
- `src/router.js` manages the Setup, Presentations, and Schedule pages without
  reloading the app or discarding the current schedule.
- `src/scheduler.js` contains the shared scheduling behavior and calculation
  logic used by those components.
- `src/styles/` contains feature-specific styles and the CSS entry point.
- `src/main.js` initializes the component shell and scheduler.
