## my personal website

[williamrrsalas.com](https://williamrrsalas.com)

## tech used

- react + typescript
- vite
- less
- prettier
- github pages
- github actions
- cloudflare workers (btc prices)
- python (scheduled data jobs)
- vitest + react testing library

## running locally

needs node 22.12 or newer (CI uses 22)

```bash
npm install
npm run dev
```

then open http://localhost:5173

the homepage is a fishing game in plain typescript (`src/fish`). the react app is at http://localhost:5173/about (recent github activity) and http://localhost:5173/btc (btc visualizer).

## other commands

```bash
npm run build     # type-check + production build
npm run preview   # preview production build
npm test          # run tests
npm run lint      # check formatting
npm run format    # fix formatting

bash scripts/check.sh   # everything CI runs: lint, js + python tests, build (needs python 3)
```

## how it's published

- a push to `main` deploys the site to github pages
- cloudflare deploys the btc price worker in `workers/` from `main`
- two scheduled github actions refresh the cached data in `public/data/`

## docs

- [design principles](docs/DESIGN.md)
- [glossary](GLOSSARY.md) for the fishing game
- [threat model](docs/THREAT_MODEL.md)
- [why the game doesn't use react or an engine](docs/adr/0001-fishing-game-without-react-or-an-engine.md)

## using github codespaces for PR VMs

- spin up a PR
- in the top right of the page, click on code -> codespaces -> create it
- the codespace will take some time to build
- after build is done, the dev server starts automatically on port 5173
- if VM didnt open in browser:
  - `shift + command + p in vs code`
  - -> View: Toggle Ports
  - -> right click the address in the Forwarded Address column and open in browser
