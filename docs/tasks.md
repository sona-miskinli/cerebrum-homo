# Cerebrum homo: v1 Tasks

> Work through these **in order**, one task at a time. Each task is small enough to finish and check in one session.
> When a task is done: tick its box, commit, and note anything important under it.
> Based on `docs/spec.md` (what) and `docs/plan.md` (how).
>
> 👤 = needs the project owner (review, decision or approval)

---

## Phase 0: Foundations

- [x] **T0.1 Verify the 3D model**
  Download the HRA brain `.glb` (NIH 3D entry 3DPX-020960). Write `scripts/inspect-model.ts` and list every mesh. Check that all 9 v1 structures exist as separate meshes (lobes may be groups of gyri). Record file size and polygon count. Write `models/SOURCE.md`.
  *Done when:* a list of meshes is saved, each of the 9 structures is matched to meshes or marked missing, and 👤 the owner confirms the model choice. Then update spec §10 from "proposed" to "decided" (or apply the fallback).
  > *Note:* HRA brain v1.3 confirmed. 283 meshes (141 per side + optic chiasm), 11.4 MB, 656k triangles. The model is a parcellation: thalamus and amygdala are a "rest" mesh plus separate nucleus meshes, so every structure is a group of meshes. Three cortex meshes (`frontal_pole`, `frontomarginal_gyrus`, `perirhinal_gyrus...`) are not where their names say; proposal for T1.1: leave them unmapped. See `docs/research/hra-model-check.md`.

- [x] **T0.2 Set up the project**
  Create the Vite + React + TypeScript app with ESLint, Prettier, Vitest, Zustand, React Three Fiber and drei (plan §1). Folder layout as in plan §2. Add "How to run" to README.
  *Done when:* `npm run dev` shows an empty page, and `npm run lint` and `npm test` pass.
  > *Note:* Vite 8 + React 19 + TypeScript 6.0 (strict). TypeScript 7 is out, but `typescript-eslint` doesn't support it yet, so we stay on 6.0 to keep ESLint as planned (the Vite template now ships oxlint instead). One smoke test renders the page; Prettier skips Markdown so hand-written docs keep their layout. Three.js, React Three Fiber, drei and Zustand are installed but not used yet.

- [x] **T0.3 Automatic deployment**
  GitHub Actions workflow that builds and publishes to GitHub Pages on every push to `main`.
  *Done when:* the empty site is live at `https://sona-miskinli.github.io/cerebrum-homo/`.
  > *Note:* Workflow `.github/workflows/deploy.yml` runs lint, tests and build on every PR and push to `main`; only pushes to `main` publish. Pages source is set to "GitHub Actions". Production builds use base `/cerebrum-homo/`. Added `.gitattributes` (LF everywhere) because Windows checkouts with CRLF broke the Prettier check. Vite 8.4.1's `npm run preview` 404s on browser script requests; use `npm run dev` locally.

## Phase 1: The 3D brain on screen

- [x] **T1.1 Structure-to-mesh mapping**
  Create `models/mapping.json` from the T0.1 mesh list.
  *Done when:* all 9 structures are mapped, and 👤 the owner has seen which gyri make up each lobe.
  > *Note:* Approved by the owner 2026-12-06. Lobes follow the Allen atlas ontology (structure graph 16), the same source the model was drawn from. That ontology has six lobes, so the insular and limbic lobes stay unclickable. The three misplaced meshes are left out, `white_matter_of_hindbrain` counts as cerebellum, and the thalamus means the thalamus proper. All decisions and preview pictures are in `models/mapping.md`; `npm run model:preview` redraws the pictures, and `tests/mapping.test.ts` checks the mapping against `models/mesh-list.md`.

- [x] **T1.2 Optimize the model**
  Write `scripts/optimize-model.ts` (plan §3.4). Output `public/models/brain.glb`.
  *Done when:* the file is under ~10 MB and small structures still look correct.
  > *Note:* 11.4 MB → 1.9 MB, 656k → 216k triangles. Each mesh is simplified on its own with at most 0.5 % shape error (of that mesh's size), then Meshopt-compressed. At 0.2 % the meshes barely shrink; at 1 % the cerebellum and thalamus look faceted; 0.5 % is in between. Hippocampus and amygdala keep 91–94 % of their triangles. All 283 mesh names are kept (checked by `tests/optimized-model.test.ts`). **For T1.3:** the file needs the Meshopt decoder (`useGLTF` has it on by default), and the brain sits about 0.82 m above the origin, so the scene must center it. `npm run model:preview` now also takes a model path and output folder; pictures of the result are in `docs/research/optimized-preview/`. Details in `models/SOURCE.md`.

- [x] **T1.3 Show the brain**
  Load the model in a 3D canvas. Rotate, zoom, pan. Slow auto-rotate until the first interaction. "Reset view" button. Loading message.
  *Done when:* spec §6.1 works in Chrome.
  > *Note:* `src/scene/BrainViewer.tsx` (canvas, lights, drei `CameraControls`, auto-rotate, reset, loading message) and `src/scene/BrainModel.tsx` (loads and centers the model). Every mesh gets one neutral material for now; per-structure colors come with highlighting in T2.2. Auto-rotate turns about once per 40 s and stops for good at the first drag, scroll, pinch or reset. Users whose system asks for reduced motion get no auto-rotation. The model URL uses Vite's `BASE_URL`, so it works both locally and under `/cerebrum-homo/`. The JS bundle is 344 kB gzipped (mostly Three.js) and Vite warns about chunk size; look at that in T5.2.

## Phase 2: Interacting with structures

- [x] **T2.1 Store**
  Zustand store with the state from plan §5.1 and a single `select(id)` action.
  *Done when:* tests cover select, hide/show and explored tracking.
  > *Note:* `src/state/store.ts` (state and actions) and `src/state/structures.ts` (the 9 structure ids, checked against `models/mapping.json` by `tests/store.test.ts`). `select(id)` marks the structure explored and un-hides it if it was hidden; `select(null)` goes back to the overview. Other actions: `setHovered`, `setHidden`, `setCortexOpacity` (kept between 0 and 1), `dismissHint`. Only `exploredIds` and `hintDismissed` are saved, in `localStorage` under the key `cerebrum-homo`; saved data is checked on load, so unknown ids or broken data are ignored. Lists are plain arrays rather than `Set`s so they can be saved as JSON. Components read state with `useAppStore((s) => s.selectedId)`; tests use `createAppStore()` with an in-memory storage.

- [x] **T2.2 Hover**
  Hovering a mapped structure highlights it and shows its name (spec §6.2).
  *Done when:* every one of the 9 structures shows the right name on hover; unmapped meshes don't react.
  > *Note:* `src/scene/meshMapping.ts` turns a mesh into its structure id (`findStructure`, tested in `tests/mesh-mapping.test.ts`). Each structure has its own material, so the whole structure lights up with a warm glow (emissive color) when hovered; all structures keep the same tissue color otherwise. Only the nearest mesh under the mouse counts, so an unmapped mesh in front blocks the structure behind it. `src/scene/HoverLabel.tsx` shows the name next to the pointer; names live in `STRUCTURE_NAMES` (`src/state/structures.ts`) until the content files exist. Hover is also re-checked whenever the camera moves (auto-rotate, gliding after a drag), otherwise the label kept the old name under a still mouse. Touch input is ignored for hover. Checked in Chrome with the real mouse for all 9; the deep three were checked with the other meshes hidden from the console, since the cortex layer control comes in T2.4. **For T2.3:** `materialsByScene` / `highlight()` in `BrainModel.tsx` is where the selected structure's highlight goes; a pointer cursor fits there too, once clicking does something.

- [x] **T2.3 Select and focus**
  Clicking a structure selects it, keeps it highlighted, and smoothly moves the camera to it.
  *Done when:* works for all 9 structures; clicking empty space clears the selection.
  > *Note:* A click selects the structure under the pointer (`onClick` in `BrainModel.tsx`); a press that moves more than 4 px is a drag to rotate, not a click. Clicks on unmapped meshes do nothing; a click on empty space clears the selection (`onPointerMissed`). The selected structure glows more strongly than a hovered one (`src/scene/highlight.ts`), and the cursor becomes a pointer over structures. The camera move lives in `FocusOnSelect` (`BrainViewer.tsx`), which reacts to `selectedId`, so the list, search and links will get the same move for free. `src/scene/focus.ts` decides where to go: look at the middle of the whole structure (both halves), from outside the half on the camera's side, at the distance where the structure just fits, never steeper than 60° from above or below (otherwise the brainstem is seen end-on from straight below). Selecting stops the auto-rotation. Checked in Chrome with real clicks on all 9; the deep three were clicked with the cortex meshes removed from the console. **For T2.4:** three.js raycasting ignores `visible = false`, so a hidden cortex still catches clicks and hover. Hidden meshes must also be left out of picking (e.g. `raycast` turned off, or removed). Also: selecting a deep structure while the cortex is solid (later from the list) shows a close-up of the cortex surface in front of it; T2.4 or T4.3 could fade the cortex in that case, which would need the owner's OK.

- [x] **T2.4 Layers**
  Control to fade/hide the cortex (spec §6.4).
  *Done when:* with the cortex hidden, thalamus, hippocampus and amygdala can be hovered and selected.
  > *Note:* Fading only the four lobes was not enough: one white-matter mesh per side fills almost the whole hemisphere, and the basal ganglia and ventricles sit around the deep structures. The owner decided (2026-12-11) that the control fades the whole "outer brain": everything except thalamus, hippocampus, amygdala, cerebellum and brainstem (spec §6.4 and plan §5.2 updated). `src/ui/LayerControl.tsx` is a three-step control under the brain: *Solid* / *See-through* (opacity 0.15) / *Hidden*. `src/scene/layers.ts` decides which meshes fade and how (tested in `tests/layers.test.ts`). Faded materials stop writing depth, so they tint what is behind them instead of hiding it. While see-through or hidden, the outer brain is taken out of picking (`raycast` replaced by a no-op), so hover and clicks reach the structures inside; in Solid mode the lobes work as before. Checked in Chrome with real hover and clicks on all three deep structures. Close-ups in See-through mode look foggy, because the camera is inside the faded cortex; Hidden gives the clean view. `hiddenIds` (hiding single structures from the list) is not drawn yet; that comes with the list in T4.3.

## Phase 3: Content system and content

- [x] **T3.1 Content schema and checks**
  Zod schema (plan §4) and Vitest checks (plan §4.3). Add one placeholder structure file to prove it works.
  *Done when:* a deliberately broken file makes `npm test` fail with a clear message.
  > *Note:* The owner decided (2026-12-11) that content files have **no `meshIds`**: `models/mapping.json` stays the one place for meshes, and the check only makes sure each file's `id` is a structure there. A source's `url` is **optional**, so textbooks don't need a weak link. Spec §7.3 and plan §4 updated. Zod 4 is the new dependency. `src/content/schema.ts` holds the shape (strict, so a misspelled field fails), `src/content/check.ts` turns problems into one-line messages like `hippocampus.json: involvedIn[0].evidence is "proven", but must be one of …`, and `src/content/files.ts` loads every file in `content/structures/` with Vite's `import.meta.glob`. `tests/content.test.ts` checks every real file and covers each rule with a deliberately broken example. Checks run in two rounds: shape problems first, and only once the shape is right the links between fields (sources, related structures, id). `content/structures/hippocampus.json` is a marked placeholder citing Ding et al. 2016 (already checked in `models/SOURCE.md`); T3.11 replaces it. **For T3.3:** the overview has no schema yet (it has no Latin name or group); define it there. **For T4.1:** `STRUCTURE_NAMES` in `src/state/structures.ts` should then come from the content files.

- [x] **T3.2 Evidence labels**
  A small component showing an evidence label: colored marker + text (spec §7.2).
  *Done when:* all four labels display, readable without color.
  > *Note:* `src/ui/EvidenceLabel.tsx` takes a `level` and shows a colored dot plus the label text from spec §7.2; hovering shows the level's meaning (as a `title` tooltip). The texts live in `src/content/evidence.ts` (`EVIDENCE_TEXT`), because a component file may only export components (fast-refresh lint rule). The dot is hidden from screen readers, so they read only the text. Colors are set per level in `index.css` (`data-evidence` attribute). `tests/evidence-label.test.tsx` checks that every level renders its own text with no other text around it. Checked by eye in light mode, dark mode and grayscale. Not on the page yet: **For T4.1 (info panel):** use `<EvidenceLabel level={item.evidence} />` next to each `involvedIn` item. The `title` tooltip doesn't work on touch screens; the evidence legend of the about page (T4.7) can reuse `EVIDENCE_TEXT` for the meanings.

- [x] **T3.3 Content: whole-brain overview** 👤
  > *Note:* Approved by the owner 2026-12-16. `content/overview.json`: name *The human brain* (*Encephalon*), summary, 5 established claims and 3 myths (10 % of the brain, left-/right-brained people, 10 glia per neuron), unknowns and 8 sources, all checked (DOIs in Crossref, the book in Open Library, the OpenStax page loaded). The owner decided the overview format: like a structure but without `id`, `group`, `altNames` and `relatedStructures`, and with `claims` (`{ claim, evidence, sourceIds }`) instead of `involvedIn` (spec §7.3, plan §4.3). `overviewSchema` and `checkOverviewFile` share the source checks with structures; `overviewFile` is exported from `src/content/files.ts`. The "86 billion neurons" figure is labeled established, but its small sample (4 brains) is mentioned under unknowns. **For T4.1:** the panel shows the overview when nothing is selected; render `claims` like `involvedIn`, with `<EvidenceLabel>`.
- [x] **T3.4 Content: frontal lobe** 👤
  > *Note:* Approved by the owner 2026-12-19. `content/structures/frontal-lobe.json`: 9 claims (6 established, 2 debated, 1 myth) and 16 sources, all DOIs checked in Crossref (Bechara 2000's authors in PubMed) and the OpenStax page loaded. Broca's area is split into an established claim (involved in producing speech, within a wider language network) and a debated one (what exactly it does). The myth is "the frontal lobe finishes developing at exactly 25". The owner added smell and flavor (orbitofrontal cortex). Phineas Gage is left out because much of his popular story is exaggerated; lab studies of patients back the decision-making claim instead. Semendeferi 2002 is cited only for the unknowns (great apes have a frontal lobe of similar relative size).
- [x] **T3.5 Content: parietal lobe** 👤
  > *Note:* Approved by the owner 2026-12-19. `content/structures/parietal-lobe.json`: 9 claims (5 established, 3 debated, 1 weak) and 16 sources, all DOIs checked in Crossref (several abstracts read in PubMed) and the OpenStax page loaded. The "two visual streams" idea is split into an established claim (the parietal lobe guides reaching and grasping) and a debated one (how separate the streams are). "Einstein's genius came from his parietal lobes" is labeled weak, not myth: one brain can't support it, but nothing contradicts it either. Karnath 2001 (neglect may come from the temporal, not the parietal lobe) and Culham & Kanwisher 2001 are cited only for the unknowns. Out-of-body experiences (temporo-parietal junction, mostly one patient) were left out; they may fit T3.6.
- [x] **T3.6 Content: temporal lobe** 👤
  > *Note:* Approved by the owner 2026-12-19. `content/structures/temporal-lobe.json`: 10 claims (6 established, 2 debated, 1 weak, 1 myth) and 23 sources, all DOIs checked in Crossref (key abstracts read in PubMed) and the OpenStax page loaded. Wernicke's area and the fusiform face area are each split into an established claim and a debated one (Binder 2015: Wernicke's area may matter more for producing words; Gauthier 2000: expertise, not only faces). The "God helmet" is labeled myth after a double-blind replication found no effect (Granqvist 2005). Out-of-body experiences (temporo-parietal junction, from the T3.5 note) are labeled weak. Memory is mentioned only briefly and left for T3.11. The parahippocampal gyrus is limbic in our model, which the unknowns say. Moerel 2014, Geschwind 1968 and Shapleske 1999 are cited only for the unknowns.
- [x] **T3.7 Content: occipital lobe**
  > *Note:* `content/structures/occipital-lobe.json`: 10 claims (6 established, 4 debated) and 21 sources, all DOIs checked in Crossref, key abstracts read in PubMed (Horton & Hoyt 1991's second author and Weiskrantz 1974's issue number 4 taken from PubMed, where Crossref is incomplete) and the OpenStax page loaded. Close calls: the migraine aura is labeled established (decades of theory, but the direct imaging is from three people); the "color center" (V4), the visual word form area, blindsight and visual imagery are debated. The motion area is established mainly from imaging, since the classic patient (Zihl 1983) is a single case. Left out: Gegenfurtner 2003 (no abstract to check) and details of the motion-blind patient's daily life that the abstract doesn't cover. No myth was found that is both popular and well sourced.
- [x] **T3.8 Content: cerebellum**
  > *Note:* `content/structures/cerebellum.json`: 11 claims (6 established, 4 debated, 1 myth) and 22 sources, all DOIs checked in Crossref, key abstracts read in PubMed (Schmahmann & Sherman 1998's second author taken from PubMed, where Crossref lists only the first) and both OpenStax pages loaded (13.2, and 16.5 for ataxia, alcohol and the sobriety test). Close calls: "the cerebellum only deals with movement" is labeled a myth (anatomy, imaging and patient studies contradict "only", though OpenStax 16.5 still says its functions point to the motor system); the cerebellar cognitive affective syndrome is debated because it rests mainly on small patient groups; eyeblink conditioning is established, but the key study is in rabbits; the neuron share is "most" rather than a number, because the abstracts give 19 % in the cerebral cortex and a 3.6 to 1 cerebellum-to-cortex ratio but no cerebellum count. Internal models (with the tickle study), timing and autism are debated. Left out: Holmes 1939 (no abstract in PubMed); "the cerebellum controls the same side of the body" (no checked source states it); the cerebellar theory of dyslexia (the critical review has no abstract to check); details from letters about the syndrome that have no abstract. T3.8–T3.10 were written at the same time by three agents in separate Orca workspaces, then reviewed side by side for overlaps; all 48 DOIs of the three files were re-checked against Crossref (title, year, first author).
- [x] **T3.9 Content: brainstem**
  > *Note:* `content/structures/brainstem.json`: 13 claims (11 established, 1 debated, 1 myth) and 16 sources, all DOIs checked in Crossref, key abstracts read in PubMed (Laureys 2005's pages and Parvizi 2003's second author taken from PubMed, where Crossref is wrong or incomplete; Cesario 2020's abstract read in Crossref, since it is not in PubMed) and three OpenStax pages loaded (13.2, 13.4, 14.3). Covers the brain–body pathways and the pyramidal decussation, cranial nerves, breathing (preBötzinger complex), heart and blood pressure, swallowing, wakefulness and coma, the locus coeruleus, REM sleep paralysis, the colliculi, the substantia nigra and Parkinson's, pain control, locked-in syndrome and the "reptilian brain" myth. Close calls: REM sleep paralysis is established although the circuit comes mostly from cats and rats; breathing is established although the preBötzinger complex was shown in rats and only identified anatomically in humans (Schwarzacher 2011); the locus coeruleus "adaptive gain" theory is debated. The heart and blood pressure claim rests only on OpenStax. Left out: Guyenet 2006, Peever & Fuller 2017 and Ossipov 2010 (their abstracts don't name the brainstem region the claim needed), Moruzzi & Magoun 1949 (no abstract; cited through the Taran 2023 review), and claims with no checked source. In review, the locked-in claim's opening was changed from "consciousness does not live in the brainstem alone" to what the syndrome actually shows: the movement pathways (front of the pons) and wakefulness (back part) can be separated.
- [x] **T3.10 Content: thalamus**
  > *Note:* `content/structures/thalamus.json`: 10 claims (7 established, 2 debated, 1 weak) and 17 sources, all DOIs checked in Crossref, key abstracts read in PubMed and two OpenStax pages loaded (13.2 for the relay role, smell as the exception and the basal ganglia loop; 14.2 for the sensory pathways). Schiff 2007's author list follows PubMed (Biondi T was added by an erratum missing from Crossref), and so does Benabid 1991's author order. Close calls: memory is established (thalamic amnesia, 83-patient review), but which nuclei matter is debated; "more than a relay" is debated (the 5–10 % retinal input figure is solid, the cortex-thalamus-cortex theory is not settled); sleep spindles are established, though the reticular nucleus as pacemaker comes from cats, and the "7–14 per second" figure is from Steriade 1993, which leans on cat work, so it is worth checking against a human EEG source later; central thalamic stimulation for disorders of consciousness is weak (one patient). Left out: the name "Dejerine–Roussy syndrome" (no checked abstract supports it), language and neglect after thalamic stroke (to keep the file focused). "The thalamus is just a relay" was not made a myth, because it is a textbook simplification more than a popular belief.
- [x] **T3.11 Content: hippocampus**
  > *Note:* `content/structures/hippocampus.json` replaces the T3.1 placeholder: 14 claims (8 established, 5 debated, 1 weak) and 26 sources, all DOIs checked in Crossref, key abstracts read in PubMed (Aggleton & Brown 1999 found by title, since PubMed has no DOI for it) and the full text of Squire & Wixted 2011 read in PMC for H.M.'s mirror drawing, digit span, famous-faces test and patient R.B. H.M.'s claim says his surgery also removed most of the amygdala and entorhinal cortex and that some hippocampal tissue was left (Corkin 1997, Annese 2014), so his case shows what the inner temporal lobe as a whole does. The network claim matches the thalamus file (fornix, mammillary bodies, anterior thalamus); the emotion link is one sentence pointing to `amygdala` (McGaugh 2004). Close calls: consolidation is split into an established claim (older memories come to rely less on the hippocampus) and a debated one (whether it stays needed for vivid personal memories; Nadel & Moscovitch 1997); stress is established, though most detail comes from animals; replay (three rats), the London taxi drivers (small samples) and the PTSD twin study are debated; imagining new experiences is weak (one small patient group, Hassabis 2007); adult neurogenesis is debated (Eriksson 1998 and Spalding 2013 against Sorrells 2018, with Moreno-Jiménez 2019). O'Keefe & Dostrovsky 1971 has no abstract in PubMed, so the place-cell description rests on Moser 2008 and Ekstrom 2003. Left out: Ding 2016 (the placeholder's source, not needed), Lupien 2009 and Scheltens 2021 (abstracts don't mention the hippocampus), Squire 2009 and Corkin 2002 (abstracts too thin), Duvernoy's book (head, body and tail stay in the summary, matching `models/mapping.md`), and details no abstract supports. No myth was found that is both popular and well sourced; "the memory center" is avoided through the network wording.
- [x] **T3.12 Content: amygdala**
  > *Note:* `content/structures/amygdala.json`: 11 claims (6 established, 3 debated, 1 weak, 1 myth) and 26 sources, all DOIs checked in Crossref, key abstracts read in PubMed (Siebert 2003's co-authors and Bickart's issue year 2011 taken from PubMed) and the OpenStax Psychology 2e page 3.4 loaded. Covers threat detection and fear conditioning (animals, then humans: LaBar 1995, Bechara 1995), feeling fear (patient SM), emotional memory strengthening (McGaugh 2004, Phelps 2004), emotion in faces with Urbach–Wiethe disease, reward and value, noticing emotional stimuli, the "low road", social judgments, anxiety disorders and the "fear center" myth. Close calls: "feeling fear" is debated, because SM is one patient and three patients with damage to both amygdalae still felt fear and panic when breathing CO₂ (Feinstein 2013); face emotion recognition is established, but the "she doesn't look at the eyes" explanation rests on SM alone; reward is established, though Murray 2007 says the amygdala is needed for only part of reward learning; anxiety disorders is established only for the imaging link, with no claim that the amygdala causes them; social judgments are weak (three patients, one patient and a correlation); the "low road" is debated, with the one cited review (Pessoa & Adolphs 2010) arguing against it in humans. "The amygdala is the fear center" is labeled a myth on two grounds: it also handles rewards (Baxter & Murray 2002, Sergerie 2008), and fear doesn't depend on it alone (Feinstein 2013, Lindquist 2012, LeDoux 2014). Left out for lack of a checkable abstract: Adolphs 1994, Cahill 1995 and Davis 1992 (the first two are covered by Adolphs 2005 and McGaugh 2004). T3.11 and T3.12 were written at the same time in separate Orca workspaces with an agreed split (memory and space for the hippocampus, emotion for the amygdala), then reviewed side by side; all 51 DOIs were re-checked against Crossref, and the Urbach–Wiethe "more than half" figure against the Siebert 2003 abstract.

  For each content task, follow plan §4.4: draft only from real, checkable sources → evidence label for every claim → check every source (DOIs in Crossref, key abstracts in PubMed, web pages loaded) → commit.
  *Done when:* the file passes `npm test` and lint, and every source has been checked.
  > *Note:* The owner decided (2026-12-19) that T3.7–T3.12 no longer wait for the owner's approval: Claude drafts, checks, ticks and commits them on its own, one task per session, and says at the end what to read first (labels that were a close call, claims left out). The sober content rules in `CLAUDE.md` still apply in full. The owner may read and change the files later.

## Phase 4: Interface

- [x] **T4.1 Info panel**
  Shows all fields from spec §6.3 for the selected structure; overview when nothing is selected.
  *Done when:* every structure's panel shows name, Latin name, summary, functions with evidence labels, related structures, unknowns and sources.
  > *Note:* `src/ui/InfoPanel.tsx` is a scrolling column right of the 3D view. It shows the selected structure (name, Latin name, other names, summary, "Involved in", "Works closely with", "What we don't know", numbered sources) or, with nothing selected, the overview, whose claims appear under "Facts and myths". Each claim has its `<EvidenceLabel>` and numbered links ("Sources 2, 3") that jump to the source list; source links open in a new tab. A "← The whole brain" button goes back to the overview (the camera stays where it is), and the panel scrolls to the top on every new selection. `src/content/content.ts` parses all content files once with the Zod schemas (`STRUCTURES`, `OVERVIEW`, `structureName`); `STRUCTURE_NAMES` is gone, so hover labels now take names from the content files too. `src/ui/Markdown.tsx` renders the `**bold**` and `*italic*` used in content texts, as React elements, never raw HTML. `tests/info-panel.test.tsx` checks every field of all 9 structures and the overview. Checked in Chrome. **For T4.2:** the related structures are plain pills in `StructureInfo`; turn them into buttons that call `select(id)`. **For T5.1:** the Latin name has `lang="la"`; Escape to go back is not wired yet.

- [ ] **T4.2 Related structures**
  Related structures in the info panel are clickable and select that structure.
  *Done when:* every related link works.

- [ ] **T4.3 Structure list**
  Grouped list (spec §6.5); clicking selects; explored items marked; hide/show per structure.
  *Done when:* every structure can be reached from the list.

- [ ] **T4.4 Search**
  Filters the list by English and Latin names.
  *Done when:* searching "amygdaloideum" or "amyg" finds the amygdala.

- [ ] **T4.5 Starting hint**
  Dismissible hint with a link to the hippocampus (spec §6.6).
  *Done when:* it shows on the first visit only.

- [ ] **T4.6 Progress**
  "You've explored X of 9 structures", saved in the browser (spec §6.7).
  *Done when:* the count survives a page reload.

- [ ] **T4.7 About page** 👤
  Spec §6.8: project, sober principles, evidence legend, model credits and license, medical note, licenses. Mention that the model is mirrored from one hemisphere.
  *Done when:* 👤 the owner approves the text.

## Phase 5: Finishing v1

- [ ] **T5.1 Keyboard and accessibility pass**
  *Done when:* the whole app can be used with the keyboard only; contrast is checked.

- [ ] **T5.2 Performance check**
  *Done when:* spec §8 targets are met on an average laptop.

- [ ] **T5.3 Cross-browser check**
  *Done when:* everything works in Chrome, Firefox, Safari and Edge.

- [ ] **T5.4 Acceptance review** 👤
  Go through spec §9 line by line together.
  *Done when:* every box in spec §9 is ticked.

- [ ] **T5.5 Launch v1** 👤
  Final README, version tag `v1.0.0`, share the link.
