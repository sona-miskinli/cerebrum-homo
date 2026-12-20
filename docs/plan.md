# Cerebrum homo: v1 Technical Plan

> Status: **Draft**. This file describes **how** we build what `docs/spec.md` describes.
> If something here conflicts with the spec, the spec wins, and this plan gets fixed.
> The step-by-step work list is in `docs/tasks.md`.

---

## 1. Tech stack

| Area | Choice | Why |
|------|--------|-----|
| Language | **TypeScript** | Catches mistakes before the code runs; well supported by AI coding tools |
| Build tool | **Vite** | Fast, simple, the standard for modern web projects |
| UI | **React** | The app has a lot of interface (panels, list, search, info); React keeps it organized |
| 3D | **Three.js** via **React Three Fiber** + **drei** | Three.js is the standard for 3D on the web; React Three Fiber lets the 3D scene and the UI share one structure; drei adds ready-made camera controls and helpers |
| State | **Zustand** | A small, simple store for "what is selected, hovered, hidden, explored" |
| Content validation | **Zod** | Checks every content file has the right fields, so mistakes are caught automatically |
| Model processing | **glTF Transform** (CLI and scripts) | Inspects, simplifies and compresses `.glb` files |
| Tests | **Vitest** | Runs checks on content and app logic |
| Code style | **ESLint** + **Prettier** | Consistent, readable code |
| Hosting | **GitHub Pages**, deployed by **GitHub Actions** | Free, lives next to the code, updates automatically on every push to `main` |

**Alternative considered:** plain Three.js without React. Simpler for the 3D part alone, but the UI (list, search, panels, about page) would need to be built by hand. React + React Three Fiber is the better fit for an app that is half 3D, half interface.

## 2. Project structure

```
cerebrum-homo/
├── CLAUDE.md                  ← instructions for Claude sessions
├── README.md
├── docs/
│   ├── spec.md                ← what and why
│   ├── plan.md                ← how (this file)
│   ├── tasks.md               ← work list
│   └── research/              ← research notes (e.g. 3D model sources)
├── content/
│   ├── structures/            ← one JSON file per structure, e.g. hippocampus.json
│   └── overview.json          ← whole-brain overview entry
├── models/
│   ├── SOURCE.md              ← where the original model came from, version, license, download URL
│   └── mapping.json           ← which model meshes belong to which structure
├── public/
│   └── models/brain.glb       ← the optimized model the website loads
├── scripts/
│   ├── inspect-model.ts       ← lists every part in a .glb file
│   └── optimize-model.ts      ← simplifies and compresses the model
├── src/
│   ├── main.tsx               ← app entry point
│   ├── App.tsx                ← page layout
│   ├── scene/                 ← 3D: canvas, brain model, camera, highlighting
│   ├── ui/                    ← panels: info panel, structure list, search, layers, hints, progress, about
│   ├── content/               ← content schema (Zod) and loader
│   └── state/                 ← Zustand store
└── tests/                     ← content and logic tests
```

## 3. The 3D model pipeline

The original model file is **never edited by hand**. Everything is done by scripts, so it can be repeated if the source model is updated.

1. **Download** the HRA brain `.glb` (see `docs/research/3d-model-sources.md`). Record the URL, version, date and license in `models/SOURCE.md`. The original file is **not committed** to Git if it is large; `SOURCE.md` says exactly how to get it again.
2. **Inspect** with `scripts/inspect-model.ts`: list every mesh name and its size. This is how we check that all 9 structures exist.
3. **Map** structures to meshes in `models/mapping.json`. Example:
   ```json
   {
     "frontal-lobe": ["superior frontal gyrus", "middle frontal gyrus", "..."],
     "hippocampus": ["hippocampus head", "hippocampus body", "hippocampus tail"]
   }
   ```
   (Real mesh names will come from step 2.) Meshes that belong to no v1 structure are still shown as part of the brain, but are not clickable.
4. **Optimize** with `scripts/optimize-model.ts`: remove unused data, simplify geometry, compress (Meshopt). Output: `public/models/brain.glb`.
   - Target: **under ~10 MB**, ideally under 5 MB.
   - Check visually that simplification did not distort small structures (amygdala, hippocampus).
5. **Commit** the optimized model and the mapping.

If the HRA model is missing a structure, see the fallback in `docs/research/3d-model-sources.md` (BodyParts3D). Any added mesh must be aligned to the HRA brain's position and scale.

## 4. Content system

### 4.1 Format
- **JSON**, one file per structure in `content/structures/`, following the fields in spec §7.3.
- JSON is loaded directly by Vite with no extra tools, and Zod checks it.
- Long text fields (`summary`, `unknowns`) are plain strings. Simple Markdown (bold, italics) is allowed inside them.

### 4.2 Example file (shape only, not real content)

```json
{
  "id": "hippocampus",
  "name": "Hippocampus",
  "latinName": "Hippocampus",
  "altNames": [],
  "group": "Deep structures",
  "summary": "…",
  "involvedIn": [
    { "function": "…", "evidence": "established", "sourceIds": ["purves-2018"] }
  ],
  "relatedStructures": ["amygdala", "thalamus"],
  "unknowns": "…",
  "sources": [
    { "id": "purves-2018", "citation": "…", "url": "…" }
  ]
}
```

`evidence` is one of: `established`, `debated`, `weak`, `myth` (spec §7.2). IDs (of structures and of sources) are lowercase words joined by hyphens. A source's `url` is optional. There is no `meshIds` field: the meshes of each structure are listed in `models/mapping.json`.

### 4.3 Automatic checks (Vitest)
Run with `npm test`. They fail if:
- a file is missing a required field or has a wrong type
- an `evidence` value is not one of the four allowed values
- an `involvedIn` item has no `sourceIds`, or points to a source that is not listed
- a `relatedStructures` entry points to a structure that doesn't exist
- a file's `id` doesn't match its file name, or isn't a structure in `models/mapping.json`
- a field is unknown (e.g. a misspelling), a text is empty, a source `url` is not a web link, or a source id is used twice

The checks live in `src/content/check.ts` (`checkStructureFile`) and run from `tests/content.test.ts`; each problem is one line naming the file and field.

The overview (`content/overview.json`, spec §7.3) has its own schema (`overviewSchema`) and check (`checkOverviewFile`): the same shape and source rules, with `claims` in place of `involvedIn` and no structure-only fields.

### 4.4 How content gets written
Content is where the learning happens, so it follows a fixed process:
1. Claude drafts the structure's content **only from sources that can be checked** (textbooks, review articles, reputable open educational resources), with real citations.
2. Every claim gets an evidence label, using spec §7.2.
3. The project owner reads it, asks questions, and approves or changes it.
4. Only then is the file committed.

Exception (decided by the owner 2026-12-19): T3.7–T3.12 skip step 3. Claude checks every source itself (DOIs in Crossref, key abstracts in PubMed, web pages loaded) and commits once the checks pass; the owner may read and change the files later.

**Claude never invents a source, a citation, a page number or a URL.** If a claim can't be backed by a real source, it is removed or marked as an open question.

## 5. App architecture

### 5.1 State (Zustand store)
| State | Meaning |
|-------|---------|
| `selectedId` | Structure whose info panel is open (or none = overview) |
| `hoveredId` | Structure under the mouse |
| `hiddenIds` | Structures hidden from the list |
| `cortexOpacity` | 1 = solid, 0 = hidden (layer control) |
| `cortexFade` | Whether the latest `cortexOpacity` change fades (selecting a structure) or switches at once (layer control) |
| `exploredIds` | Structures the visitor has opened; saved in `localStorage` |
| `hintDismissed` | Whether the starting hint was closed (or any structure selected); saved in `localStorage` |
| `layerHintDismissed` | Whether the "choose Solid" layer hint was closed (or Solid chosen in the layer control); saved in `localStorage` |

Selecting from the 3D view, the list, search, a related-structure link or the hint all call the **same** `select(id)` action, so they always behave the same way.

### 5.2 3D scene
- **Loading:** the model loads once; while it loads, a simple progress message is shown.
- **Picking:** each mesh knows which structure it belongs to (from `mapping.json`). Hover and click use raycasting provided by React Three Fiber.
- **Highlighting:** hovered and selected structures get a brighter color / glow; other structures stay normal. A selected structure stays highlighted until something else is selected.
- **Camera:** drei's `CameraControls`. On select, the camera smoothly fits the selected structure's bounding box. "Reset view" returns to the start position. Auto-rotate runs until the first interaction.
- **Layers:** the outer-brain meshes (the four lobes and all unmapped meshes; everything except thalamus, hippocampus, amygdala, cerebellum and brainstem) use transparent materials whose opacity follows `cortexOpacity`. The control has three steps: solid (1), see-through (0.15) and hidden (0). The outer brain only catches hover and clicks while solid, so deep structures seen through it or under it can be clicked. `select(id)` sets `cortexOpacity` so the structure can be seen (deep structure → see-through if solid; lobe → solid if faded) and sets `cortexFade: true`; the layer control sets `cortexFade: false`. With `cortexFade`, the scene fades over 0.5 s on an ease in-out curve (`fadeOpacity` in `src/scene/layers.ts`), otherwise it switches at once. While gliding to a selected structure the camera uses a slower `smoothTime` (0.4 s instead of 0.25 s; 95 % of the way after about 1 s); zooming keeps the normal speed. The timing matters: the camera covers most of its distance early, so the fade must be mostly done before the camera passes through the brain surface into a deep structure (about 0.7 s in), or the move looks like a jump. Above opacity 0.5 the faded outer brain still writes depth (`SEE_OWN_BACK_BELOW`), so the far side of the brain doesn't suddenly show through when a fade starts.
- **Hiding single structures:** the hide/show buttons of the structure list set `hiddenIds`; `applyHidden` (`src/scene/hiding.ts`) takes those structures' meshes off every three.js layer, so they are neither drawn nor picked (three.js picking ignores `visible`). Unmapped meshes are never hidden this way; the layer control covers them.
- **Drawing only when needed:** the canvas uses `frameloop="demand"`: it draws a frame only when something changes (camera move, auto-rotate, hover, highlight, fade), never while the brain sits still. Anything that changes the scene without moving the camera must call `invalidate()`. Constant redrawing made scrolling the info panel stutter. Because the clock keeps running between frames, each frame's time step is capped at 1/30 s (`limitFrameTime` in `src/scene/frameTime.ts`); otherwise the first frame after a pause makes the camera glide jump to its end.
- **Hover labels:** an HTML label that follows the mouse (drei `Html` or a simple overlay).

### 5.3 UI layout (desktop)
```
┌─────────────────────────────────────────────────────────┐
│ Cerebrum homo          [progress: 3 / 9]     [About]   │
├───────────────┬───────────────────────┬─────────────────┤
│ Search        │                       │ Info panel      │
│ Structure list│      3D brain         │ (when something │
│  (grouped)    │                       │  is selected)   │
│               │ [Layers] [Reset view] │                 │
└───────────────┴───────────────────────┴─────────────────┘
```
- **About** opens as a full-page overlay (no router needed in v1).
- All controls are reachable with the keyboard (Tab, Enter, Escape closes panels).

## 6. Quality checks

| Check | How |
|-------|-----|
| Content correctness | Zod schema + tests (§4.3), plus owner review |
| Code quality | ESLint, Prettier, TypeScript strict mode |
| It works | Manual checks against spec §9 acceptance criteria in Chrome, Firefox, Safari, Edge |
| Performance | Browser DevTools: load time and frame rate on an average laptop (spec §8) |
| Accessibility | Keyboard-only walkthrough; contrast check |

## 7. Deployment

- A GitHub Actions workflow builds the site and publishes it to GitHub Pages on every push to `main`.
- Site address: `https://sona-miskinli.github.io/cerebrum-homo/` (a custom domain can be added later).

## 8. Risks and how we handle them

| Risk | Plan |
|------|------|
| HRA model missing a structure | Check first (task T0.1); fall back to BodyParts3D for that part |
| Model too heavy | Simplify and compress (§3.4); split cortex and deep structures into separate files if needed |
| Transparent cortex looks messy (sorting glitches) | Use depth settings that work for transparency, or hide the cortex fully instead of fading |
| Content contains errors | Sources required for every claim, evidence labels, owner review, automatic checks |
| Scope grows | Anything not in spec §6 goes to "later versions" in the spec, not into v1 |

## 9. Decisions in this plan (resolving spec §10 "Still open")

- **Framework:** React + React Three Fiber (§1)
- **Content format:** JSON (§4.1)
- **Hosting:** GitHub Pages (§7)
- **Project name:** "Cerebrum homo" (chosen by the owner 2026-12-06; the project was first called "Brain Explorer")
