// Saves every photograph's real width and height to data/photo-sizes.json,
// so the room walls can lay themselves out before the images arrive.
//
//   npm run sizes      (= node --env-file=.env.local scripts/cld-sizes.mjs)
//
// Uses Cloudinary's public fl_getinfo endpoint, so no API secret is needed.
import { readFile, writeFile } from 'node:fs/promises';

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const prefix = process.env.NEXT_PUBLIC_CLOUDINARY_PREFIX ?? '';
if (!cloud) {
  console.error('NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is not set in .env.local.');
  process.exit(1);
}

const src = await readFile('data/photography.ts', 'utf8');
const ids = [...src.matchAll(/p\(\s*'([^']+)'/g)].map((m) => m[1]);
const out = {};
let blocked = 0;

for (const id of ids) {
  const r = await fetch(`https://res.cloudinary.com/${cloud}/image/upload/fl_getinfo/${prefix}${id}`);
  if (!r.ok) {
    // 401: the account has Strict Transformations on, which blocks fl_getinfo
    if (r.status === 401 || r.status === 403) blocked++;
    console.warn('missing', id, r.status);
    continue;
  }
  const { input } = await r.json();
  out[id] = { w: input.width, h: input.height };
}

await writeFile('data/photo-sizes.json', JSON.stringify(out, null, 2) + '\n');
console.log(`saved ${Object.keys(out).length}/${ids.length} sizes`);

if (blocked > 0) {
  console.log(
    '\nCloudinary refused fl_getinfo (Strict Transformations is probably on for this account).\n' +
      'Type the sizes by hand instead: open each photo in the Media Library, read its width and height,\n' +
      'and add them to data/photo-sizes.json as  "wildlife-leopard-01": { "w": 6000, "h": 4000 }.\n' +
      'Photos without an entry still work: the page measures them once they load.',
  );
}
