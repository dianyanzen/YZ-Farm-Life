import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync("experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html","utf8");
const client=readFileSync("src/app/game/game-client.tsx","utf8");
const source=html.match(/\/\* BEGIN CONTEXTUAL PHONE GUIDE \*\/([\s\S]*?)\/\* END CONTEXTUAL PHONE GUIDE \*\//);
assert.ok(source,"HD contextual guide must be defined in the canonical Lab scene");
const note=new Function(source[1]+"\nreturn contextualPhoneNote")();
const fixtures=[
 [{plots:{},seeds:12},/cangkul/],
 [{plots:{p:{stage:-1,wet:false}},seeds:11},/menanam/],
 [{plots:{p:{stage:0,wet:false}},seeds:10},/gembor/],
 [{plots:{p:{stage:0,wet:true}},seeds:10},/beristirahat/],
 [{plots:{p:{stage:3,wet:true},q:{stage:0,wet:false}},seeds:10},/matang/],
 [{plots:{p:{stage:-1,wet:false}},seeds:0},/benih habis/],
 [{plots:{p:{stage:0,wet:false}},seeds:0},/gembor/],
 [{plots:{p:{stage:3,wet:true}},seeds:0},/matang/],
];
for(const [state,expected] of fixtures){
 const before=JSON.stringify(state);
 assert.match(note(state),expected);
 assert.equal(JSON.stringify(state),before,"guide must not mutate the game state");
}
for(const script of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(script[1]);
assert.match(html,/id="game-menu-button" aria-label="Buka YZ Phone"/);
assert.match(html,/id="phone-context"/);
assert.match(html,/function openGameMenu\(\)\{[^\n]*contextualPhoneNote\(s\)[^\n]*gameMenu\.showModal\(\)/);
assert.equal((html.match(/gameMenu\.showModal\(\)/g)||[]).length,1,"phone must only open through its existing explicit menu handler");
assert.match(html,/k==="Escape"\|\|k==="p"/);
assert.doesNotMatch(html,/id="farm-note"/);
assert.doesNotMatch(client,/showHelp|setShowHelp|className="yzg-help"|className="yzg-notif"/);
assert.match(client,/\{phoneTab === "guide" && <>[\s\S]*?<b>Catatan kebun saat ini<\/b>[\s\S]*?\{farming\.next\}/);
assert.match(client,/className="yzg-phone-trigger"/);
assert.match(client,/if \(app\.id === "chat"\) setGame\(g => \(\{ \.\.\.g, phoneRead: true \}\)\)/);
console.log("PASS: eight read-only contextual states, HD script syntax and shared runtime phone-only onboarding guards. Browser QA remains required.");
