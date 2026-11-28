import { readFileSync } from "node:fs";
import { classifyDuplicates, summarizeGroups } from "./asset-preservation.mjs";
const read=name=>JSON.parse(readFileSync(new URL("../../game-assets/catalog/"+name,import.meta.url),"utf8"));
const inventory=read("asset-database.json"),registry=read("atomic-assets.json");
const assets=[...registry.assets,...registry.imports.flatMap(name=>read(name).assets)];
const groups=classifyDuplicates(inventory,assets);
const summary=summarizeGroups(groups);
if(summary.duplicateCopies!==inventory.stats.duplicateCopies) throw new Error("Inventory duplicate count mismatch");
console.log(JSON.stringify({summary,groups},null,2));
