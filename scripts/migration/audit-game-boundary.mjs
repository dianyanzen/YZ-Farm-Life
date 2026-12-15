#!/usr/bin/env node
// Read-only migration audit. Reports potential dependencies; never deletes files.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const root=process.cwd();
const norm=p=>path.relative(root,p).split(path.sep).join('/');
function walk(dir){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()?[path.join(dir,e.name)]:[]);
}
const files=walk(path.join(root,'src')).filter(p=>/\.(tsx?|jsx?|mjs|cjs)$/.test(p));
const candidate=p=>/^(src\/app\/(?:actions\.ts|anggaran\/|dashboard\/|home\/|keuangan\/|pertanian\/|wawasan\/)|src\/components\/(?:farm-account-bar\.tsx|farm-bottom-nav\.tsx|farm-template\.tsx|farm-ui\.tsx|farm\/)|src\/lib\/(?:farm\/|timun-budget\.ts|xlsx-export\.ts))/.test(p);
const retained=files.filter(p=>!candidate(norm(p)));
const candidates=files.filter(p=>candidate(norm(p)));
const config=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile);
if(config.error)throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText,'\n'));
const options=ts.parseJsonConfigFileContent(config.config,ts.sys,root).options;
const blocked=new Map();
const add=(target,from,kind)=>{
 const list=blocked.get(target)||[];
 if(!list.some(x=>x.from===from&&x.kind===kind))list.push({from,kind});
 blocked.set(target,list);
};
for(const p of retained){
 const src=fs.readFileSync(p,'utf8'), ast=ts.createSourceFile(p,src,ts.ScriptTarget.Latest,true);
 const inspect=(specifier,kind)=>{
  const resolution=ts.resolveModuleName(specifier,p,options,ts.sys).resolvedModule;
  if(resolution&&candidate(norm(resolution.resolvedFileName)))add(norm(resolution.resolvedFileName),norm(p),kind);
 };
 function visit(n){
  if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteralLike(n.moduleSpecifier))inspect(n.moduleSpecifier.text,'static-import');
  if(ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference)&&n.moduleReference.expression&&ts.isStringLiteralLike(n.moduleReference.expression))inspect(n.moduleReference.expression.text,'import-equals');
  if(ts.isCallExpression(n)&&n.arguments.length&&ts.isStringLiteralLike(n.arguments[0])&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&n.expression.text==='require')))inspect(n.arguments[0].text,'dynamic-literal');
  ts.forEachChild(n,visit);
 }
 visit(ast);
}
const consumers=[...walk(path.join(root,'tests')).filter(p=>/^game-/.test(path.basename(p))),...walk(path.join(root,'scripts'))].filter(p=>/\.(mjs|cjs|js|ts|py|sh)$/.test(p)&&path.resolve(p)!==path.resolve(process.argv[1]));
for(const p of consumers){
 const src=fs.readFileSync(p,'utf8').replaceAll('\\','/');
 for(const file of candidates){const target=norm(file),stem=target.replace(/\.(tsx?|jsx?|mjs|cjs)$/,'');if(src.includes(target)||src.includes(stem))add(target,norm(p),'test/script-text-reference');}
}
const routes=files.map(norm).filter(p=>/^src\/app\/.*(?:page|route)\.(tsx?|jsx?)$/.test(p));
// This catch-all is restricted to allowlisted Supabase Auth paths, methods, and origins;
// tests/supabase-auth-proxy.mjs verifies that boundary. It is not a farm/admin route.
const explicitlyAllowedRoutes=new Set(['src/app/page.tsx','src/app/login/page.tsx','src/app/supabase/[...path]/route.ts']);
const unexpected=routes.filter(p=>!explicitlyAllowedRoutes.has(p)&&!/^src\/app\/(?:game\/|api\/(?:auth|game)\/)/.test(p));
const report={routeCount:routes.length,unexpectedRoutes:unexpected,sharedKeep:['src/lib/supabase/**','src/components/farm-icon.tsx','src/components/brand-logo.tsx','src/app/*.css','src/app/login/**','src/app/supabase/[...path]/route.ts','src/proxy.ts','supabase/migrations/**','public/game/**','game-assets/**'],candidates:candidates.map(p=>({path:norm(p),status:blocked.has(norm(p))?'KEEP_DEPENDENCY':'REVIEW_FOR_REMOVAL',references:blocked.get(norm(p))||[]})),limitations:['Computed paths, CSS references, scripts, tests outside the game prefix and runtime behavior require review. A missing direct reference is not proof a file is safe to delete. No database files or assets are deleted.']};
console.log(JSON.stringify(report,null,2));
if(unexpected.length){console.error('Unexpected farm/admin route found');process.exitCode=1;}
