import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
const source=readFileSync('src/app/api/game/a01-runtime-qa/[asset]/route.ts','utf8');
const exports={};
const env={YZ_A01_RUNTIME_QA:'1'};
runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:createRequire(import.meta.url),process:{env},URL,Response,Uint8Array});
const rows=JSON.parse(readFileSync('game-assets/catalog/npc-motion-candidates.json')).candidates;
assert.equal(rows.length,60);
const request=(host='localhost:3000')=>new Request('http://'+host+'/api/game/a01-runtime-qa/test',{headers:{host}});
for(const row of rows){
 const asset=`npc-${row.ownerId.slice(7).toLowerCase()}-basic-${row.direction}-${row.frameIndex}`;
 const response=await exports.GET(request(),{params:Promise.resolve({asset})});
 assert.equal(response.status,200,asset);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),row.qaExportSHA256,asset);
}
const params={params:Promise.resolve({asset:'npc-a03-basic-down-0'})};
assert.equal((await exports.GET(request('example.invalid'),params)).status,404);
env.VERCEL='1';assert.equal((await exports.GET(request(),params)).status,404);delete env.VERCEL;
env.YZ_A01_RUNTIME_QA='0';assert.equal((await exports.GET(request(),params)).status,404);
console.log('PASS: actual QA route serves all 60 pinned NPC exports; nonlocal, Vercel and disabled QA rejected. HTTP/browser rendering NOT RUN.');
