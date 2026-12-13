/**
 * Makes the web version of the brain model: public/models/brain.glb.
 *
 * Usage:
 *   npm run model:optimize
 *
 * Reads the original HRA model (see models/SOURCE.md), never changes it, and:
 *   1. removes unused data and merges identical vertices,
 *   2. simplifies every mesh separately, allowing only a tiny shape error
 *      measured against that mesh's own size, so small structures such as the
 *      amygdala keep their shape as well as the big lobes do,
 *   3. compresses the geometry with Meshopt (quantization + EXT_meshopt_compression),
 *      which three.js / drei decode in the browser. Normals (the direction a surface
 *      faces, used only for lighting) are stored compactly; see MESHOPT_LEVEL.
 * Mesh (node) names are kept, because models/mapping.json refers to them.
 * Prints a short summary, with triangle counts per structure.
 */
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname } from 'node:path';

const inputPath = 'models/original/3d-vh-m-allen-brain.glb';
const outputPath = 'public/models/brain.glb';

/**
 * Largest allowed simplification error, as a fraction of each mesh's radius:
 * 0.005 = 0.5 %, i.e. well under a millimeter even for the biggest gyri.
 * Chosen in task T1.2 by comparing preview pictures of 0.2 %, 0.5 % and 1 %:
 * at 1 % the cerebellum and thalamus look faceted, at 0.5 % they don't.
 * Try another value with: npm run model:optimize -- 0.002
 */
const simplifyError = Number(process.argv[2] ?? 0.005);

/**
 * How Meshopt stores the geometry. The two levels differ only in the normals; positions
 * and triangles come out bit-for-bit the same either way.
 *   'medium': each normal is 3 numbers in 16 bits each.
 *   'high':   each normal is a direction on a sphere, written as 2 numbers of 8 bits
 *             ("octahedral" encoding). Normals shift by under 1.2° and the lighting looks
 *             the same, but they shrink from 43 % of the file to 21 %: the download goes
 *             from 1.43 MB to 0.96 MB.
 */
const MESHOPT_LEVEL = 'high';

const mapping = JSON.parse(readFileSync('models/mapping.json', 'utf8')) as Record<string, string[]>;

/** Triangles per node name. */
function trianglesByNode(doc: Document): Map<string, number> {
  const counts = new Map<string, number>();
  for (const node of doc.getRoot().listNodes()) {
    let n = 0;
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      n += (prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION')?.getCount() ?? 0) / 3;
    }
    if (node.getMesh()) counts.set(node.getName(), n);
  }
  return counts;
}

const sum = (counts: Map<string, number>, names: string[]) =>
  names.reduce((total, name) => total + (counts.get(name) ?? 0), 0);
const total = (counts: Map<string, number>) => sum(counts, [...counts.keys()]);
const fmt = (n: number) => n.toLocaleString('en-US');
const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(2);

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

const doc = await io.read(inputPath);
const before = trianglesByNode(doc);

await doc.transform(
  dedup(),
  prune(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: simplifyError }),
  meshopt({ encoder: MeshoptEncoder, level: MESHOPT_LEVEL }),
);

const after = trianglesByNode(doc);
const missing = [...before.keys()].filter((name) => !after.has(name));
if (missing.length) throw new Error(`Meshes lost during optimization: ${missing.join(', ')}`);

mkdirSync(dirname(outputPath), { recursive: true });
await io.write(outputPath, doc);

console.log(`Simplification error limit: ${simplifyError * 100} % of each mesh's radius`);
console.log(
  `File size: ${mb(statSync(inputPath).size)} MB -> ${mb(statSync(outputPath).size)} MB (${outputPath})`,
);
console.log(
  `Triangles: ${fmt(total(before))} -> ${fmt(total(after))} (${((100 * total(after)) / total(before)).toFixed(0)} % kept)`,
);
console.log(`Meshes kept: ${after.size} of ${before.size}`);
console.log('\nTriangles per structure (both sides):');
for (const [id, meshes] of Object.entries(mapping)) {
  const [b, a] = [sum(before, meshes), sum(after, meshes)];
  console.log(
    `  ${id.padEnd(15)} ${fmt(b).padStart(8)} -> ${fmt(a).padStart(8)} (${((100 * a) / b).toFixed(0)} %)`,
  );
}
