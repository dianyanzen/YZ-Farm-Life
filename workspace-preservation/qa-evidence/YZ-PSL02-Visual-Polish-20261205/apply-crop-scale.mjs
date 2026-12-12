import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [bundle] = process.argv.slice(2);
assert.ok(bundle, 'Usage: node apply-crop-scale.mjs <PSL-02 review bundle>');
const entry = join(bundle, 'lab', 'psl02', 'index.html');
const original = readFileSync(entry, 'utf8');
const marker = 'ctx.drawImage(crop,x*TILE,y*TILE,TILE,TILE)';
assert.equal(original.split(marker).length, 2);
const revised = original.replace(marker, `const displayScale=[1.06,1.16,1.19,1.20][p.stage];
      const size=TILE*displayScale;
      // The existing 128 px individual crop images share a ground line at row 87.
      const groundAnchor=87/128;
      ctx.drawImage(crop,x*TILE-(size-TILE)/2,y*TILE-(size-TILE)*groundAnchor,size,size)`.replaceAll('\n', original.includes('\r\n') ? '\r\n' : '\n'));
new Function(revised.match(/<script>([\s\S]+)<\/script>/)[1]);
writeFileSync(entry, revised);
console.log(JSON.stringify({status:'PSL02_CROP_SCALE_APPLIED',entry}));

