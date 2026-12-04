import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
export const sha256Bytes = bytes => createHash("sha256").update(bytes).digest("hex");
export const gitBlobHash = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");

export function assetHash(root,path) {
  if(typeof path!=="string"||!path||isAbsolute(path)||!(/^(game-assets|public\/game)\//.test(path))||!(/\.(png|svg|webp|jpe?g)$/i.test(path)))return null;
  try {
    const base=realpathSync(root),file=realpathSync(resolve(base,path)),within=relative(base,file);
    if(!within||within.startsWith("..")||isAbsolute(within)||!statSync(file).isFile())return null;
    return sha256Bytes(readFileSync(file));
  }catch{return null;}
}
