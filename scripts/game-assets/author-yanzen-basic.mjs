import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chromium } from "@playwright/test";
import { browserPath } from "../../tests/browser-path.mjs";
import { expectedMotionSlots } from "./motion-frame-contract.mjs";

// Original pixel drawing. Each PNG is painted onto its own transparent canvas.
const slots = expectedMotionSlots().filter(slot => slot.ownerId === "legacy:A01" && slot.action === "basic");
const reviseProfiles = process.argv.includes("--revise-profiles");
const browser = await chromium.launch({ executablePath: await browserPath() });
try {
  const page = await browser.newPage();
  for (const slot of slots) {
    if (reviseProfiles && !["left", "right"].includes(slot.direction)) continue;
    const encoded = await page.evaluate(({ direction, frameIndex }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 24;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      const palette = {
        k:"#21171a", h:"#35242b", H:"#4a3437", g:"#66504a",
        t:"#986648", s:"#ca9365", S:"#eab780", w:"#f6cea0",
        b:"#30282d", B:"#493b40", l:"#6d5851", j:"#352b2b",
        J:"#685045", o:"#a36e49", e:"#e0b483"
      };
      const rect = (color,x,y,width,height=1) => {
        ctx.fillStyle = palette[color];
        ctx.fillRect(direction === "right" ? 24-x-width : x,y,width,height);
      };
      const pixels = (x,y,rows) => rows.forEach((row,dy) => [...row].forEach((p,dx) => {
        if (p !== ".") rect(p,x+dx,y+dy,1);
      }));
      const side = direction === "left" || direction === "right";
      const back = direction === "up";
      const step = frameIndex - 1;

      function shoe(x,y,width) {
        rect("k",x,y,width,2);
        rect("J",x+1,y,width-2);
      }
      function leg(x, lift, color, dx = 0) {
        if (!side) {
          rect("k",x,22,5,5-lift);
          rect(color,x+1,23,3,3-lift);
          rect("k",x+dx,25-lift,4,4);
          rect("B",x+dx+1,25-lift,2,2);
          shoe(x+dx,28-lift,4);
          return;
        }
        const knee = Math.trunc(dx / 2);
        rect("k",x,22,5,3);
        rect(color,x+1,23,3,2);
        rect("k",x+knee,24-lift,5,3);
        rect(color,x+knee+1,25-lift,3,2);
        rect("k",x+dx,26-lift,4,3);
        rect(color,x+dx+1,26-lift,2,2);
        shoe(x+dx-(side?1:0),28-lift,side?5:4);
      }
      if (side) {
        leg(10,step===0?0:2,"b",step===0?1:step*2);
        leg(10,0,"B",-step*3);
      } else {
        leg(7,step>0?2:0,back?"b":"B",step<0?-1:0);
        leg(12,step<0?2:0,"b",step>0?1:0);
      }
      const arm = (x,y,near) => {
        rect("k",x,y,4,7);
        rect(near?"B":"b",x+1,y+1,2,4);
        rect("t",x+1,y+5,2,2);
        rect("S",x+1,y+5,1);
      };
      if (!side) arm(5,15+(back?-step:step),true);
      else if(step!==0) arm(12+step,15-step,false);
      pixels(8,13,[
        "..kkk...",".kttsk..","kBBBBBk.","kBBbBBk.","kBBbBbk.",
        "kBBbBbk.","kBBbBbk.","kBBBBbk.","klllllk.","kjJJJjk.","kkkkkkk."
      ]);
      if (!back && !side) {
        rect("e",10,16,3);
        rect("o",11,17,1,3);
        rect("e",11,22,2);
      } else if (back) {
        rect("l",9,16,5);
        rect("b",10,17,3,4);
      }
      if (side) {
        const elbow = 9 + step;
        const hand = 9 + step * 3;
        rect("k",9,16,4,4);
        rect("B",10,17,2,3);
        rect("k",elbow,19,4,3);
        rect("l",elbow+1,19,2,2);
        rect("k",hand,21-Math.abs(step),4,4);
        rect("t",hand+1,22-Math.abs(step),2,2);
        rect("S",hand+1,22-Math.abs(step),1);
      }
      else arm(15,15+(back?step:-step),false);

      const crown = [
        "......kkkk....","....kkhhHkk...","..kkhHHhhHhk..",".khHHhhhHHhhk.",
        "khHhhhHhHhhhkk","khhhHhhhHhhhhk",".khhHhhhhHhhk."
      ];
      const face = back ? [
        ".khhHhhhHhhhk.","..khhhhhhhHk..","..khhhHhhhhk..",
        "...khhhhhhk...","....khttkk....",".....kkk......"
      ] : side ? [
        ".kSshhhhhhhhk.","kSSwkhhhshhk..","kSSkSshsShk...",
        ".kSSSSsttk....","..ksttttk.....","....kkkk......"
      ] : [
        ".khSshHkSSshk.","..kSSShSSStk..","..kskSSkSStk..",
        "..ksSSwSSstk..","...kssktstk...","....ktttk....."
      ];
      pixels(5,1,[...crown,...face]);
      return canvas.toDataURL("image/png").split(",")[1];
    }, slot);
    const bytes = Buffer.from(encoded, "base64");
    for (const path of [slot.sourceFile, slot.runtimeFile]) {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes, { flag: reviseProfiles ? "w" : "wx" });
    }
  }
} finally {
  await browser.close();
}
