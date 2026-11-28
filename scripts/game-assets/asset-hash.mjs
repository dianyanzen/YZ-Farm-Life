import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
export function assetHash(root,path) {
  if(typeof path!=="string"||!path||isAbsolute(path)||!(/^(game-assets|public\/game)\//.test(path))||!(/\.(png|svg|webp|jpe?g)$/i.test(path)))return null;
  try {
    const base=realpathSync(root),file=realpathSync(resolve(base,path)),within=relative(base,file);
    if(!within||within.startsWith("..")||isAbsolute(within)||!statSync(file).isFile())return null;
    return createHash("sha256").update(readFileSync(file)).digest("hex");
  }catch{return null;}
}
