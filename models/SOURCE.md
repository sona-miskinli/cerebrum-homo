# 3D model source

## What it is

**3D Reference Organ for Brain, Male, v1.3** from the **Human Reference Atlas (HRA)**, HuBMAP / NIH.

It was built from the **Allen Human Reference Atlas – 3D, 2020** (Ding et al., 2016), an expert-drawn map of one brain hemisphere on an MRI template. HRA mirrored the 141 structures of that half to make a whole brain, and resized it to fit the Visible Human bodies. **Both hemispheres are therefore exact mirror images**: real brains are not perfectly symmetric. The About page must say this (task T4.7).

| | |
|---|---|
| Creators | Kristen Browne, Heidi Schlehlein |
| Version | v1.3 (HRA digital object dated 2026-06-08) |
| DOI | https://doi.org/10.48539/HBM929.XKCL.339 |
| License | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (since v1.3; earlier versions had a different license) |
| Landing page | https://lod.humanatlas.io/ref-organ/brain-male/v1.3 |
| NIH 3D entry | https://3d.nih.gov/entries/3DPX-020960 (lists an older version) |
| Underlying atlas | Ding S-L et al. (2016), "Comprehensive cellular-resolution atlas of the adult human brain", *Journal of Comparative Neurology*. https://doi.org/10.1002/cne.24080 |

## Credit line (for the About page)

> 3D brain model: *3D Reference Organ for Brain, Male v1.3* by Kristen Browne and Heidi Schlehlein, Human Reference Atlas (HuBMAP, NIH), https://doi.org/10.48539/HBM929.XKCL.339, licensed CC BY 4.0. Based on the Allen Human Reference Atlas – 3D, 2020 (Ding et al., 2016). Modified: simplified and compressed for the web.

## How to get the original file again

The original file is **not committed** (about 11.4 MB; `models/original/` is in `.gitignore`).

```sh
mkdir -p models/original
curl -L -o models/original/3d-vh-m-allen-brain.glb \
  https://cdn.humanatlas.io/digital-objects/ref-organ/brain-male/v1.3/assets/3d-vh-m-allen-brain.glb
```

Check it is the same file we used:

| | |
|---|---|
| File | `3d-vh-m-allen-brain.glb` |
| Size | 11,977,312 bytes |
| SHA-256 | `2b9ad5b53e40e9f0936da74f7be38d2eed15604e26358c3870a0ea13499b9a35` |
| Downloaded | 2026-12-06 |

(`sha256sum models/original/3d-vh-m-allen-brain.glb` in Git Bash, or `Get-FileHash` in PowerShell.)

## What's inside

Run `npm run model:inspect` to list every mesh. The result is saved in [`mesh-list.md`](mesh-list.md).

- 283 meshes: 141 per hemisphere (`..._L` / `..._R`) + the optic chiasm (`VH_M_optic_chiasm`)
- 656,268 triangles, 324,855 vertices; 2 materials, no textures, no compression
- Units are **meters**. Axes: +x = the body's right, +y = up, +z = front (anterior). The model sits about 0.82 m above the origin, because it is placed where the brain is in the Visible Human body.
- Mesh names come from the Allen atlas, in English. One name has a typo in the source: `ingulo_parahippocampal_isthmus` (should be *cingulo-*).

The structure-by-structure check for v1 is in [`docs/research/hra-model-check.md`](../docs/research/hra-model-check.md).

## Changes we make

None by hand. The web version (`public/models/brain.glb`) is produced only by `scripts/optimize-model.ts` (`npm run model:optimize`, task T1.2):

- Unused data removed and identical vertices merged.
- Every mesh simplified on its own, with a shape error of at most **0.5 % of that mesh's size**, so small structures are treated as carefully as big ones. This smooths away the fine "staircase" lines of the original (left over from the MRI slices it was drawn on) and does not add or move any structure.
- Geometry compressed with **Meshopt** (`EXT_meshopt_compression`). The site must load the file with the Meshopt decoder (drei's `useGLTF` does this by default).
- Normals (the direction each point of the surface faces, used only for lighting) stored compactly: 8-bit "octahedral" encoding, Meshopt's `high` level. They shift by under 1.2°, which doesn't show in the lighting; positions and triangles are not affected. Three vertices of the white matter of the forebrain, where its surface folds back on itself, have no normal in the original (zero length); they now get a fixed direction instead, which is visible only as a faint patch in see-through mode. Before/after pictures: [`docs/research/normal-compression.png`](../docs/research/normal-compression.png).
- All 283 mesh names are kept, so `mapping.json` still applies. `tests/optimized-model.test.ts` checks this.

Result: **1.5 MB** (from 11.4 MB; 0.96 MB to download, as GitHub Pages compresses it further) and **216,271 triangles** (33 % of 656,268). The hippocampus keeps 94 % of its triangles, the amygdala 91 %, the lobes 25–36 %. Pictures of the result, drawn the same way as the mapping pictures, are in [`docs/research/optimized-preview/`](../docs/research/optimized-preview/); compare them with [`docs/research/mapping-preview/`](../docs/research/mapping-preview/).
