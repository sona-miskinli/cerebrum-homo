# Cerebrum homo

An interactive 3D website that gives people a **sober, evidence-based understanding of the human brain**. Visitors explore a realistic 3D brain by clicking on the structures they're curious about; every claim is labeled by how strong the evidence is and backed by a source.

🚧 Early stage: the project is being built with spec-driven development.

## How to run

You need [Node.js](https://nodejs.org/) 22.12 or newer (version 24 LTS recommended).

```sh
npm install       # install dependencies (once, and after pulling changes to package.json)
npm run dev       # run the site locally, then open http://localhost:5173
npm test          # run the tests
npm run lint      # check code quality (ESLint) and formatting (Prettier)
npm run format    # fix formatting automatically
npm run build     # build the production site into dist/
npm run preview   # serve the production build at http://localhost:4173/cerebrum-homo/
```

> Known issue: with Vite 8.4.1, `npm run preview` answers browsers' script requests with "404 Not Found", so the page stays blank. The build itself is fine (it works on GitHub Pages); use `npm run dev` for local work.

To work with the 3D model, see [`models/SOURCE.md`](models/SOURCE.md) for how to download the original file, then run `npm run model:inspect` to list its meshes. `npm run model:optimize` rebuilds the web version, `public/models/brain.glb`.

## Deployment

Every push to `main` is checked (lint, tests), built and published to GitHub Pages by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):
**https://sona-miskinli.github.io/cerebrum-homo/**

Pull requests run the same checks and build, but don't publish.

## Docs

- [`docs/spec.md`](docs/spec.md): what we're building and why (v1)
- [`docs/plan.md`](docs/plan.md): how we're building it (technical decisions)
- [`docs/tasks.md`](docs/tasks.md): step-by-step work list
- [`docs/research/`](docs/research/): research notes, e.g. comparing 3D model sources
- [`CLAUDE.md`](CLAUDE.md): instructions for Claude when working on the project

## Licenses

- **Code:** MIT (see [`LICENSE`](LICENSE))
- **Written content** (`content/`): CC BY 4.0
- **3D model** (`models/`): CC BY 4.0, from the Human Reference Atlas (HuBMAP / NIH), based on the Allen Human Reference Atlas. See [`models/SOURCE.md`](models/SOURCE.md)

*Educational project. Not medical advice.*
