# Cerebrum homo: v1 Specification

> Status: **Draft**. Review and change anything here before building.
> This file describes **what** we are building and **why**. Technical decisions (the **how**) go in `docs/plan.md`; the step-by-step work list goes in `docs/tasks.md`.

---

## 1. Vision

Cerebrum homo is a website that gives people a **sober, evidence-based understanding of the human brain**.

Popular content about the brain is full of myths and hype ("we only use 10% of our brain", "left-brained vs right-brained people"). Cerebrum homo explains what science actually knows, is honest about how strong the evidence is, and clearly says what is still unknown.

The centerpiece is an **interactive 3D brain** that visitors explore themselves by clicking on the structures they are curious about.

## 2. Goals for v1

1. A visitor can **rotate, zoom and explore** a realistic 3D model of the human brain in the browser.
2. A visitor can **click any structure** to learn what it is, what it is involved in, and how strong the evidence for those claims is.
3. A visitor can **find hidden deep structures** (e.g. hippocampus, amygdala) without getting lost.
4. Every claim on the site is **labeled by evidence strength** and **backed by a source**.
5. The site works well in **desktop browsers**. Mobile comes in a later version (see §3).

## 3. Non-goals for v1 (later versions)

- Guided, ordered tours (the content model must allow adding them later; see §7.3)
- Interactive experiments (reaction time, memory, illusions)
- Myth-vs-reality section
- Long-form guide chapters
- AI tutor / claim checker
- User accounts or saving progress across devices
- Mobile-optimized experience and a mobile app (planned for a later version; v1 should still not break badly on a phone, but it is not designed or tested for one)
- Adaptive quality for weak graphics chips: lower the drawing resolution automatically when frames get slow. In v1 the see-through mode drops to about 30 fps at full-HD size on a low-end 2019 laptop (see T5.2 in `docs/tasks.md`); a mobile version will need this too. (Decided by the owner 2026-12-20.)
- Languages other than English
- More structures: the **insula** (insular lobe) and the **limbic lobe** (cingulate and parahippocampal gyri, etc.). The 3D model already has them as separate meshes. Notes for later: the insula is hidden inside the lateral sulcus, so it's reached through the layer control or the list. The limbic lobe would have to leave out the hippocampus (one mesh can belong to only one structure). And "limbic" is a debated concept, so that page needs careful sourcing. (Decided by the owner 2026-12-06.)

## 4. Audience

Curious adults and students with **no neuroscience background**. Text must be understandable without prior knowledge; technical terms are explained the first time they appear.

**Language:** the site is in **English**. Structures also show their **Latin anatomical name** (e.g. *Corpus amygdaloideum* for the amygdala), because Latin names are the standard in anatomy and biology and help visitors connect the site to textbooks.

## 5. Core principles ("sober" rules)

These rules apply to every piece of content, in v1 and beyond:

1. **Every claim has a source.** Prefer textbooks and review papers over news articles or blogs.
2. **Every claim has an evidence level** (see §7.2).
3. **Every structure has a "What we don't know" note.**
4. **No "one region = one function" oversimplification.** Structures are described as being *involved in* functions, working together with other structures in networks.
5. **Educational, not medical.** The site carries a visible note that it does not give medical advice.
6. **Model accuracy matters.** The 3D model comes from a real anatomical source, credited on the site, not an artist's guess.

## 6. Features

### 6.1 3D viewer
- Shows the whole brain on load, slowly rotating until the user interacts.
- Rotate (drag), zoom (scroll / pinch), pan.
- A "reset view" button returns to the starting position.
- Each structure is a separate, selectable part.

### 6.2 Hover labels
- Hovering over a structure highlights it and shows its name.

### 6.3 Info panel
Opens when a structure is selected. Shows:
- Name, Latin name, and common alternative names (if any)
- Short description (2–4 sentences, plain language)
- "Involved in": a list of functions, **each with its evidence label**
- "Works closely with": related structures, each clickable
- "What we don't know"
- Sources

The selected structure stays highlighted; the camera smoothly turns to face it.

### 6.4 Layers / revealing deep structures
- A control to **fade or hide the outer brain** so deep structures become visible and clickable. "Outer brain" means the four lobes plus everything else in the forebrain around the deep structures (insula, limbic gyri, white matter, basal ganglia, ventricles…); fading only the lobes would leave the white matter covering the deep structures. The thalamus, hippocampus, amygdala, cerebellum and brainstem stay solid. (Decided by the owner 2026-12-11.)
- Selecting a structure (from any route: a related-structure link, the list, search, the hint) makes sure it can be seen. The thalamus, hippocampus or amygdala turn a solid outer brain see-through. A lobe turns a see-through or hidden outer brain solid again, because a faded lobe is hard to see. The cerebellum and brainstem change nothing. These changes fade gradually while the camera glides slowly to the structure, so both move together. Choosing a mode in the layer control switches at once, with no fade. (Decided by the owner 2026-12-20.)
- Individual structures can be hidden/shown from the structure list (§6.5).

### 6.5 Structure list and search
- A side panel listing all structures, grouped (e.g. "Lobes", "Deep structures", "Hindbrain").
- A search box filters the list as you type, matching both English and Latin names.
- The search forgives small spelling mistakes ("amigdala", "talamus") and spellings that sound alike ("gipokampus", as the word is often written when taken from Russian): when nothing matches exactly, it shows the closest structures under "Did you mean:", so visitors also see the correct spelling. (Decided by the owner 2026-12-20.)
- Clicking a list item selects the structure exactly as clicking it in 3D does: highlight, camera move, info panel.
- Explored structures are marked in the list.

### 6.6 Starting hints
- First-time visitors see a short, dismissible hint, e.g. *"Click any part of the brain to learn about it. Not sure where to start? Try the hippocampus."*
- The hint's suggested structure links directly to that structure.
- While the outer brain is see-through or hidden, its lobes can't be clicked (only what is inside can). Selecting a deep structure fades it on its own, so a second hint, just above the layer control, says the lobes can't be clicked and to choose **Solid** to click them again. It stays away once the visitor closes it or chooses Solid themselves. (Decided by the owner 2026-12-20.)

### 6.7 Progress
- A small indicator: "You've explored X of N structures."
- Stored only in the visitor's browser (no account). Losing it is acceptable.

### 6.8 About / credits page
- What the project is and its "sober" principles
- Evidence-level legend
- Credits and license for the 3D model source
- "Not medical advice" note
- Licenses for code and content

## 7. Content

### 7.1 Structures in v1

| # | Structure | Latin name | Group |
|---|-----------|------------|-------|
| 1 | Frontal lobe | Lobus frontalis | Lobes |
| 2 | Parietal lobe | Lobus parietalis | Lobes |
| 3 | Temporal lobe | Lobus temporalis | Lobes |
| 4 | Occipital lobe | Lobus occipitalis | Lobes |
| 5 | Cerebellum | Cerebellum | Hindbrain |
| 6 | Brainstem | Truncus encephali | Hindbrain |
| 7 | Thalamus | Thalamus | Deep structures |
| 8 | Hippocampus | Hippocampus | Deep structures |
| 9 | Amygdala | Corpus amygdaloideum | Deep structures |

Latin names follow *Terminologia Anatomica*, the international standard for anatomical terms.

Plus a **whole-brain overview** entry shown when nothing is selected.

### 7.2 Evidence levels

| Label | Meaning |
|-------|---------|
| 🟢 Well established | Consistent findings across many studies and methods; textbook consensus |
| 🟡 Supported, still debated | Good evidence, but details or interpretation are actively debated |
| 🟠 Early or weak evidence | Few studies, small samples, or mostly indirect evidence |
| 🔴 Myth | Contradicted by the evidence |

Colors must never be the only signal: every label also shows its text.

### 7.3 Content format

All content lives in data files under `content/structures/`, **one file per structure**, separate from the code. Adding or editing a structure must never require changing code.

Each structure file contains:

| Field | Description |
|-------|-------------|
| `id` | Unique ID, e.g. `hippocampus` |
| `name` | Display name (English) |
| `latinName` | Latin anatomical name |
| `altNames` | Other common names (optional) |
| `group` | Group in the structure list |
| `summary` | 2–4 sentence plain-language description |
| `involvedIn` | List of `{ function, evidence, sourceIds }` |
| `relatedStructures` | List of structure `id`s |
| `unknowns` | "What we don't know" text |
| `sources` | List of `{ id, citation, url }`. `url` is optional: only a real, checkable link (DOI, free online edition, publisher page) |

Which parts of the 3D model belong to a structure is not stored in its content file but in `models/mapping.json`, the one place for that (decided 2026-12-11, T3.1).

The **whole-brain overview** lives in `content/overview.json`. It has the same fields as a structure file except `id`, `group`, `altNames` and `relatedStructures`, and it lists `claims` (`{ claim, evidence, sourceIds }`) instead of `involvedIn`, because the whole brain is involved in everything and its claims can also be popular myths. (Decided by the owner 2026-12-16, T3.3.)

A future guided tour will simply be an ordered list of structure `id`s, using the same files.

## 8. Non-functional requirements

- **Performance:** first view interactive within ~5 seconds on an average laptop on a normal home connection. The model is optimized (reduced polygons, compressed) anyway, which also prepares it for mobile later.
- **Smoothness:** rotation feels smooth (target ~60 fps on an average laptop).
- **Accessibility:** structure list and info panel are usable with keyboard only; text meets contrast standards; the list offers a non-3D way to reach all content.
- **Browsers:** current desktop versions of Chrome, Safari, Firefox and Edge.
- **Screen sizes:** designed for screens 1280 px wide and up; smaller screens should remain usable but are not optimized in v1.
- **Hosting:** static website (no server required for v1).

## 9. Acceptance criteria (v1 is done when…)

- [ ] The 3D brain loads and can be rotated, zoomed and reset in all four desktop browsers.
- [ ] All 9 structures can be selected both by clicking in 3D and from the list.
- [ ] Hippocampus, amygdala and thalamus can be revealed and selected using the layer control.
- [ ] Every structure's info panel shows all fields from §6.3, including its Latin name.
- [ ] Every `involvedIn` item has an evidence label and at least one source.
- [ ] Related structures in the info panel are clickable and select that structure.
- [ ] Search filters the list correctly.
- [ ] Progress indicator updates and survives a page reload.
- [ ] About/credits page exists with model credit, licenses and the medical note.
- [ ] Meets the performance target in §8 on an average laptop.

## 10. Decisions and open questions

### Decided
- **Language:** English only for v1, with Latin anatomical names shown alongside (§4).
- **Platform:** desktop browsers first; mobile and a mobile app in later versions (§3).
- **3D model source:** the Human Reference Atlas (HRA) *3D Reference Organ for Brain, Male* v1.3, built from the Allen Human Reference Atlas, CC BY 4.0. All 9 structures are present as separate meshes (checked in task T0.1, confirmed by the owner 2026-12-06). Details: `models/SOURCE.md` and `docs/research/hra-model-check.md`. Backup if ever needed: BodyParts3D (CC BY 4.0).

- **Project name:** "Cerebrum homo" (chosen by the owner 2026-12-06, replacing the working name "Brain Explorer"). Site: `https://sona-miskinli.github.io/cerebrum-homo/`.

- **Framework, content format, hosting:** React + React Three Fiber, JSON content files, GitHub Pages. See `docs/plan.md` §9.

### Still open
Nothing at the moment. (A custom domain can still be added later.)

## 11. Licenses (planned)

- **Code:** MIT (see `LICENSE`)
- **Written content** (`content/`): CC BY 4.0 (confirmed by the owner 2026-12-20)
- **3D model** (`models/`): CC BY 4.0, with credit to the HRA / HuBMAP and the Allen Institute (credit line in `models/SOURCE.md`)
