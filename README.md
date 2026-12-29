# Startup Idea Scorecard

Project Zero 2027 prototype for Monday Lin Paing Kee. Local demo only. Do not submit this zip from this packaging step.

Project Zero asks builders to go from zero to a startup-shaped prototype in 36 hours. This scorecard helps a solo builder compare ideas before writing code: problem clarity, a reachable user, 36-hour feasibility, demo strength, and whether the idea could live past the weekend.

## Requirements

- Node.js 18 or newer
- No paid API key
- No database server

## Run locally

From the unzipped folder:

```bash
cd 12-project-zero-startup-idea-scorecard
npm install
npm start
```

`npm install` is optional because this project uses only the Node.js standard library.

Then open:

- URL: http://127.0.0.1:3012
- Port: 3012

To use another port:

```bash
PORT=4012 npm start
```

## Seeded demo data

On first start the server copies `data/seed.json` to `data/state.json`. Four sample ideas are already scored, including a campus refill map and a clinic follow-up tracker.

Use **Reset demo data** to restore the seed.

## Main workflow

1. Open http://127.0.0.1:3012
2. Read the ranked list of seeded ideas
3. Open **Campus Refill Map** and change a score
4. Add a new idea and score it
5. Confirm the ranking updates from the weighted total

## Scoring

Each criterion is scored from 1 to 5. Weights:

- Problem clarity: 20%
- Reachable user: 15%
- 36-hour feasibility: 20%
- Differentiation: 15%
- Demo strength: 15%
- Could become a startup: 15%

The total is shown out of 100.

## What this prototype does not do

- It does not give funding, incubation, or investment advice
- Project Zero itself does not provide startup funding
- It is a local prototype, not a submitted hackathon entry

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/startup-idea-scorecard/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.
