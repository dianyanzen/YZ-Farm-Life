import { drawWorld, type WorldArt } from "./draw-world";
import { WORLD, isOutdoorLocation } from "./model";
import { cameraOrigin, screenFraction, pickCanvasTile } from "./world-projection.mjs";
import { Footwork } from "./footwork";
import { FieldAudio } from "./field-audio";
import { type Direction, type FarmTool, type GameState } from "./model";
import { WalkPath, STEP_MS, RUN_STEP_MS } from "./walking";
import { NpcMotion } from "./npc-motion";
import { activityFrame, type ActivityFrame, type CharacterActivity } from "./character-activities";
import type {FishingVisual} from "./fishing-visuals";
import type {FishingPhase} from "./fishing-session";
import type {FishingOutcome,RiverFishId} from "./model";

export type WorldPick = { x: number; y: number; world: { x: number; y: number } };

export type FieldFrame = {
  state: GameState;
  position: { x: number; y: number; dir: Direction };
  pose: number | null;
  running: boolean;
  action: { use: ToolUse; frame: number; effect: number } | undefined;
  camera: { x: number; y: number };
  reducedMotion: boolean;
  ambient: number;
  route?: readonly Direction[];
  plots: GameState["plots"];
  weight: import("./footwork").WeightPose | undefined;
  dust: { x: number; y: number; dir: Direction; phase: number } | undefined;
  fishing: FishingVisual | undefined;
  activity?: ActivityFrame;
};
export type FieldRendererAdapter = { draw(frame: FieldFrame): void };

export type ToolUse = {
  tool: FarmTool; started: number; before: GameState["plots"];
  origin: GameState["player"]; target: { x: number; y: number };
};
type Scene = { game: GameState; art: WorldArt; swing: ToolUse | null; runMode: boolean;
  activity?:CharacterActivity|null;
  fishingSession?:{phase:FishingPhase;phaseAt:number}|null;
  fishingNotice?:{outcome:FishingOutcome;species?:RiverFishId;startedAt:number}|null;
};
const timings = {
  hoe: [135, 275, 420], seed: [90, 170, 290],
  water: [130, 350, 500], harvest: [115, 245, 520],
} as const;

// React supplies accepted commands and save snapshots. The field clock stages
// their visual contact, camera, sound and effects together on the next paint.
export class FieldEngine {
  readonly audio = new FieldAudio();
  readonly held = new Map<string, Direction>();
  shift = false;
  private walk?: WalkPath;
  private feet?: Footwork;
  private scuff?: { x: number; y: number; at: number; dir: Direction };
  private lastScene?: Scene;
  private lastTime = 0;
  private lastAmbient = -1;
  private lastHit?: ToolUse;
  private active = false;
  private camera?: {x:number;y:number};
  private renderer: FieldRendererAdapter | null = null;
  private npcMotion = new NpcMotion();

  setRenderer(renderer: FieldRendererAdapter | null) {
    this.renderer = renderer;
    this.lastScene = undefined;
    this.lastAmbient = -1;
    this.active = true;
  }

  /** Convert phone/desktop canvas taps into the currently visible world tile. */
  pickTile(canvas:HTMLCanvasElement,clientX:number,clientY:number,location:GameState["location"]="field"): WorldPick | null {
    const fraction=screenFraction(canvas.getBoundingClientRect(),{x:clientX,y:clientY},canvas);
    if(!fraction)return null;
    const camera=this.camera??{x:this.walk?.x??12,y:this.walk?.y??10};
    const origin=cameraOrigin(WORLD,canvas,camera,isOutdoorLocation(location)?null:{x:250,y:200});
    return pickCanvasTile(WORLD,canvas,origin,fraction);
  }
  setShift(value: boolean) { this.shift = value; }
  reset(player: GameState["player"]) { this.walk = new WalkPath(player); this.camera=undefined; this.feet=new Footwork(player.dir); this.scuff=undefined; }
  aim(player: GameState["player"]) { this.feet ??= new Footwork(player.dir); this.walk ??= new WalkPath(player); this.walk.aim(player); }
  clear() { this.held.clear(); this.shift=false; this.lastTime=0; }

  get moving() { return this.walk?.moving ?? false; }

  paint(canvas: HTMLCanvasElement, scene: Scene, now: number, reduced: boolean,
        nextMovement?: (game: GameState) => GameState | undefined, route?: readonly Direction[]) {
    const walk=this.walk;
    if (!walk) return;
    const running=scene.runMode || this.shift, stepMs=running?RUN_STEP_MS:STEP_MS;
    const dt=this.lastTime?Math.max(0,Math.min(60,now-this.lastTime)):0;
    this.lastTime=now;
    const wasMoving=walk.moving, stride=running?1.8:1.35;
    let game = scene.game;
    const previousBeat=Math.floor(walk.distance*2/stride);
    const before = walk.distance;
    walk.advance(dt, false, stepMs, nextMovement && (() => {
      const next = nextMovement(game);
      if (!next) return undefined;
      game = next;
      return next.player;
    }));
    const travelled = walk.distance-before;
    const weight = this.feet?.update(now, walk.dir, travelled, running, (this.held.size>0 || !!nextMovement) && (wasMoving || walk.moving), reduced);
    if (wasMoving && previousBeat!==Math.floor(walk.distance*2/stride)) {
      const stone=game.location==="pasar" && walk.x>=3 && walk.x<=21 && walk.y>=6 && walk.y<=14;
      this.audio.hit(stone?"langkah-batu":"langkah-tanah",running?.35:.23);
      if (running && isOutdoorLocation(game.location) && !stone && !(game.location==="sungai" && walk.x<8) && !reduced) this.scuff={ x:walk.x, y:walk.y, at:now, dir:walk.dir };
    }
    const dust = this.scuff && now-this.scuff.at < 140 && !reduced
      ? { ...this.scuff, phase:(now-this.scuff.at)/140 } : undefined;
    const phase=walk.distance/stride;
    const pose=!reduced && (walk.moving || (wasMoving && this.held.size)) ? Math.floor(phase*6)%6 : null;
    const swing=scene.swing, age=swing?now-swing.started:Infinity;
    const [impact,recovery,end]=timings[swing?.tool??"hoe"];
    if (swing && age>=impact && this.lastHit!==swing) {
      this.lastHit=swing;
      if (age<end) this.audio.hit(swing.tool,.56);
    }
    const visible=swing && age<end && !reduced;
    const action=visible ? { use:swing, frame:age<impact?0:age<recovery?1:2,
      effect:age<impact?-1:Math.min(3,Math.floor((age-impact)*4/(end-impact))) } : undefined;
    const camera=this.camera??={x:walk.x,y:walk.y};
    const previousX=camera.x,previousY=camera.y;
    // Small dead zone keeps the scenery still during a short step or reversal.
    const follow=(c:number,p:number,zone:number)=> c+Math.sign(p-c)*Math.max(0,Math.abs(p-c)-zone)*(reduced?1:1-Math.exp(-dt/48));
    // A smaller camera dead-zone follows short walks without sudden late pans.
    camera.x=follow(camera.x,walk.x,.30);camera.y=follow(camera.y,walk.y,.28);
    const pan=Math.abs(camera.x-previousX)+Math.abs(camera.y-previousY)>.001;
    const ambient=reduced?0:Math.floor(now/170);
    const fishing: FishingVisual | undefined = scene.fishingSession || scene.fishingNotice ? {
      session:scene.fishingSession?{phase:scene.fishingSession.phase,elapsed:now-scene.fishingSession.phaseAt}:undefined,
      popup:scene.fishingNotice?{outcome:scene.fishingNotice.outcome,species:scene.fishingNotice.species,
        elapsed:now-scene.fishingNotice.startedAt}:undefined
    }:undefined;
    const activity=scene.activity ? activityFrame(scene.activity,now,reduced,game.player.dir) : undefined;
    const npcSteps = this.renderer ? undefined : this.npcMotion.update(game, now, reduced);
    const active=!!activity || wasMoving || walk.moving || travelled > 0 || !!action || !!weight || !!dust || pan || !!fishing || !!npcSteps?.size;
    const position = { x: walk.x, y: walk.y, dir: walk.dir };
    if (active || this.active || scene!==this.lastScene || ambient!==this.lastAmbient) {
      const plots = swing && age<impact && !reduced ? swing.before : game.plots;
      if (this.renderer) {
        this.renderer.draw({
          state: game, position,
          pose, running, action, camera: { ...camera }, reducedMotion: reduced, ambient, route, plots, weight, dust, fishing, activity
        });
      } else {
        drawWorld(canvas,game,scene.art,position,pose,running,action,camera,ambient,plots,weight,dust,fishing,activity,npcSteps);
      }
      if (ambient!==this.lastAmbient || scene!==this.lastScene) this.audio.mix(walk.x,walk.y,game);
    }
    this.lastScene=scene;this.lastAmbient=ambient;this.active=active;
  }
}
