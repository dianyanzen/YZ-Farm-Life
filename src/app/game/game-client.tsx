"use client";
import { IYAN_QUEST_TITLE, POULTRY, eggsAvailableForIyan, interactPoultry, poultryStock } from "@/lib/game/model";
import { WARUNG_PRODUCT_ICONS } from "@/lib/game/merchant-product-assets";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { castAtRiver,castRod,finishFishingAttempt,marketTrade,isMarketMerchant,FISH_IDS,FISH_MARKET,hasSluiceMemory,type MarketMerchant,type MarketItem,type RiverFishId,type FishingOutcome } from "@/lib/game/model";
import HdRoom from "./hd-room";
import { planTapRoute } from "@/lib/game/tap-navigation";
import { movePlayer, getActionContext, acceptOrder, GameState, FarmTool, meetNpc,
  atMarketCounter, atWarungCounter, buyWarungItem, WARUNG_MENU, type WarungItem, HOME, SHED, warungCounterStaffed, newGame, nextDay, NPCS, NPC_SOULS, npcHere, npcWhere, areaTitle, AREAS, ROUTE_BARRIERS, weatherForDay, timeGreeting, safeLoad, interactDoor, canSleep, chooseSocial, bondLevel, bondLabel, playerLevel, applyFarmTool, Direction, chapterJournal,
  choosePhoto, irrigateGarden, farmOverview, sellableCucumbers, equipFarmTool, cycleFarmTool, transferTool, upgradeToolBag, bagCapacity, TOOL_CATALOG, toolName, formatGameRupiah, advanceOutdoorSteps, type NpcId, type ToolId, type PhotoChoice, type SocialChoice, type Dialogue } from "@/lib/game/model";
import { activityDuration, type ActivityAnchor, type CharacterActivity, type CharacterActivityId } from "@/lib/game/character-activities";
import { marketItemAssets } from "@/lib/game/market-art";
import { START_LOCATION } from "@/lib/game/bandung-locations";
import WorldRegionDirectory from "./world-region-directory";
import { FieldAudio } from "@/lib/game/field-audio";
import CharacterGallery from "./character-gallery";
import PhoneChronicle from "./phone-chronicle";
import GameDialog from "./game-dialog";
import type { ResidentProfile } from "@/lib/game/resident-profile";
import {approvedLegacyId,conservativeDisplayMatch} from "@/lib/game/legacy-identity";
import { questObjective, questTalk, questTalks, tales, followUpTales, reportHdFollowUp, hdFollowUpStatus } from "@/lib/game/personal-quests";
import DialoguePanel, { A01PhonePortrait, A01ProfileFace, A01SpecialPortrait, Portrait, ResidentPortrait } from "./dialogue-panel";
import ToolWarehouse from "./tool-warehouse";
import SluiceCutscene from "./sluice-cutscene";
import {FishingScene} from "./fishing-scene";
import { facingResident } from "@/lib/game/hd-residents";
import { HdWorldFrame, type HdRuntimeSnapshot, type HdRuntimeAction, type HdWorldHandle } from "./hd-world-frame";
import { psl02FarmProjection } from "@/lib/game/farm-projection.mjs";
import { applyHdPoultryAction } from "@/lib/game/hd-poultry";
import { buyHdWarungItem, interactHdWarung, sellHdEggsToInggit } from "@/lib/game/hd-warung";
import {planFishingSession,fishingCatchSucceeds,FISHING_CAST_MS,FISHING_BITE_WINDOW_MS,FISHING_REEL_MS,type FishingPhase,type FishingPlan} from "@/lib/game/fishing-session";
import "./game.css";
type PhoneTab = "apps" | "chat" | "farm" | "chronicle" | "memories" | "ikd" | "map" | "friends" | "stats" | "characters" | "guide";
type SaveStatus = "loading" | "ready" | "saving" | "saved" | "error";
type ActiveFishing=FishingPlan & {id:number;phase:FishingPhase;phaseAt:number};
type FishingNotice={outcome:FishingOutcome;species?:RiverFishId;startedAt:number};
const APPS: { id: PhoneTab; name: string; icon: string }[] = [
  { id: "chat", name: "Pesan", icon: "✉" },
  { id: "farm", name: "Kebunku", icon: "✿" },
  { id: "chronicle", name: "Kronik", icon: "☷" },
  { id: "memories", name: "Kenangan", icon: "▣" },
  { id: "ikd", name: "IKD", icon: "▣" },
  { id: "map", name: "Jelajah", icon: "⌖" },
  { id: "friends", name: "Kedekatan", icon: "♡" },
  { id: "stats", name: "Statistik", icon: "▤" },
  { id: "characters", name: "Warga", icon: "☷" },
  { id: "guide", name: "Panduan", icon: "?" },
];
function timeLabel(minutes: number) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}
type WalkInput = (id: string, direction: Direction) => void;
function DirectionButton({ direction, label, symbol, press, release, step }: {
  direction: Direction; label: string; symbol: string; press: WalkInput;
  release: (id: string) => void; step: (dir: Direction) => void;
}) {
  const id = "pad:" + direction;
  return <button className={direction} aria-label={label}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      press(id, direction);
    }}
    onPointerMove={event => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const pad = event.currentTarget.parentElement!.getBoundingClientRect();
      const x = (event.clientX-pad.left)/pad.width*2-1;
      const y = (event.clientY-pad.top)/pad.height*2-1;
      if (Math.max(Math.abs(x),Math.abs(y)) < .2 || Math.max(Math.abs(x),Math.abs(y)) > 1.25) {
        release(id);
        return;
      }
      press(id, Math.abs(x)>Math.abs(y) ? (x<0?"left":"right") : (y<0?"up":"down"));
    }}
    onPointerUp={() => release(id)} onPointerCancel={() => release(id)}
    onLostPointerCapture={() => release(id)}
    onClick={event => { if (event.detail === 0) step(direction); }}><span aria-hidden="true" className="yzg-arrow">{symbol}</span></button>;
}
// Use the shared interaction checks without switching to a second world renderer.
function atFacility(game:GameState,location:"home"|"shed"):GameState {
  const target=location==="home"?HOME.bed:SHED.rack;
  return {...game,location,player:{x:target.x,y:target.y+1,dir:"up"}};
}
function restoreField(game:GameState,result:GameState):GameState {
  return {...result,location:game.location,player:game.player};
}
const hdPrompts: Record<string, [string,string]> = {
  home:["Masuk rumah","MASUK"], shed:["Masuk gudang","MASUK"],
  faucet:["Periksa keran irigasi","KERAN"], nursery:["Periksa persemaian","CEK"],
  feeder:["Beri makan ayam","PAKAN"], coop:["Periksa telur","AMBIL"],
  fish:["Lempar kail","PANCING"], hoe:["Cangkul tanah","CANGKUL"],
  water:["Siram tanaman","SIRAM"], plant:["Tanam benih","TANAM"],
  harvest:["Panen tanaman","PANEN"], farm:["Pilih alat untuk petak ini","ALAT"],
};
export default function GameClient({ residents = [], hdMotionQa = false }: {
  residents?: readonly ResidentProfile[];
  hdMotionQa?: boolean;
}) {
  const router = useRouter();
  const screenRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState("");
  const toggleFullscreen = useCallback(async () => {
    try {
      setScreenError("");
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (screenRef.current?.requestFullscreen) await screenRef.current.requestFullscreen();
      else setScreenError("Browser ini belum mendukung fullscreen. Gunakan mode layar penuh browser.");
    } catch {
      setScreenError("Fullscreen belum dapat dibuka. Coba tombol Layar penuh kembali.");
    }
  }, []);
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === screenRef.current);
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !event.altKey || event.repeat) return;
      event.preventDefault();
      void toggleFullscreen();
    };
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", shortcut);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("keydown", shortcut);
    };
  }, [toggleFullscreen]);
  const [audio] = useState(() => new FieldAudio());
  const [sound, setSound] = useState(true);
  const [runMode, setRunMode] = useState(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const saveLockedRef = useRef(false);
  const resetInFlightRef = useRef(false);
  const saveRevisionRef = useRef<string | null>(null);
  const [game, setGame] = useState<GameState>(() => newGame());
  const [hdHint,setHdHint] = useState("");
  const [hdAttempt,setHdAttempt] = useState(0);
  const [hdMapError, setHdMapError] = useState("");
  const [hdMapReady, setHdMapReady] = useState(false);
  const hdFrameRef = useRef<HdWorldHandle>(null);
  const hdHeldRef = useRef(new Map<string, Direction>());
  const [userId, setUserId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("loading");
  const [worldPresented, setWorldPresented] = useState(false);
  const readyToPresent = saveStatus === "ready" || saveStatus === "saving" || saveStatus === "saved";
  useEffect(() => {
    if (!readyToPresent) return;
    let next = 0;
    const first = requestAnimationFrame(() => {
      next = requestAnimationFrame(() => setWorldPresented(true));
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(next); };
  }, [readyToPresent]);
  const [errorText, setErrorText] = useState("");
  const [saveConflict, setSaveConflict] = useState(false);
  const [storageOpen, setStorageOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>("apps");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [selectedCitizen, setSelectedCitizen] = useState<string|null>(null);
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  const [cutscene, setCutscene] = useState<"sluice-open"|"sluice-replay"|null>(null);
  const [toast, setToast] = useState("");
  useEffect(() => {
    let active = true;
    (async () => {
      const authResponse = await fetch("/api/auth/session", { cache: "no-store" });
      if (!active) return;
      if (authResponse.status === 401) { router.replace("/login"); return; }
      if (!authResponse.ok) {
        setErrorText("Akunmu belum bisa dibuka. Coba periksa sambungan ke server permainan.");
        setSaveStatus("error"); saveLockedRef.current = true;
        return;
      }
      const authData: unknown = await authResponse.json();
      if (!active) return;
      if (!authData || typeof authData !== "object" || !("user" in authData) ||
          !authData.user || typeof authData.user !== "object" || !("id" in authData.user) ||
          typeof authData.user.id !== "string") {
        throw new Error("Respons autentikasi lokal tidak valid.");
      }
      const id = authData.user.id;
      const saveResponse = await fetch("/api/game/save", { cache: "no-store" });
      if (!active) return;
      if (!saveResponse.ok) {
        setErrorText("Catatan permainanmu belum bisa dibuka. Coba lagi tanpa menghapus progres lama.");
        setSaveStatus("error"); saveLockedRef.current = true;
        return;
      }
      const saveData: unknown = await saveResponse.json();
      if (!saveData || typeof saveData !== "object" || !("data" in saveData)) {
        throw new Error("Respons penyimpanan game tidak valid.");
      }
      saveRevisionRef.current = "updatedAt" in saveData && typeof saveData.updatedAt === "string"
        ? saveData.updatedAt : null;
      if (saveData.data) {
        const loaded = safeLoad(saveData.data);
        if (!loaded) {
          setErrorText("Catatan permainan lama belum terbaca. Menyimpan sementara dimatikan supaya catatanmu tidak tertimpa.");
          setSaveStatus("error"); saveLockedRef.current = true;
          return;
        }
        setGame(loaded);
      }
      setUserId(id); setSaveStatus("ready");
    })().catch(e => {
      if(active){console.error("[game] Cannot load save",e);setErrorText("Catatan perjalananmu belum bisa dibuka. Progres lama tetap aman; coba masuk lagi.");setSaveStatus("error"); saveLockedRef.current = true;}
    });
    return () => { active = false; };
  }, [router]);
  const persist = useCallback((snapshot: GameState) => {
    if (!userId || saveLockedRef.current || resetInFlightRef.current) return;
    const next = queueRef.current.then(async () => {
      if (saveLockedRef.current || resetInFlightRef.current) return;
      setSaveStatus("saving");
      const response = await fetch("/api/game/save", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: snapshot, expectedUpdatedAt: saveRevisionRef.current }),
      });
      if (!response.ok) {
        if (response.status === 409) throw new Error("SAVE_STALE");
        const result: unknown = await response.json().catch(() => null);
        const message = result && typeof result === "object" && "error" in result &&
          typeof result.error === "string" ? result.error : "PostgreSQL menolak penyimpanan.";
        throw new Error(message);
      }
      const saved: unknown = await response.json().catch(() => null);
      if (saved && typeof saved === "object" && "updatedAt" in saved && typeof saved.updatedAt === "string") {
        saveRevisionRef.current = saved.updatedAt;
      }
      setSaveStatus("saved");
    }).catch(e => {
      saveLockedRef.current = true;
      setSaveStatus("error");
      console.error("[game] Cannot persist save", e);
      const stale = e instanceof Error && e.message === "SAVE_STALE";
      setSaveConflict(stale);
      setErrorText(stale
        ? "Permainan ini sudah berubah di tab atau perangkat lain. Muat ulang untuk melihat progres terbaru; catatan lama tidak ditimpa."
        : "Perjalananmu belum tersimpan. Periksa koneksi sebelum melanjutkan.");
    });
    queueRef.current = next;
    return next;
  }, [userId]);
  // Fishing timers exist only while a cast is active. A reload never restores
  // a hooked fish; the cost of the bait and total attempts remain in the save.
  const gameRef=useRef(game);
  const fishingRef=useRef<ActiveFishing|null>(null);
  const fishingId=useRef(0);
  const [fishingSession,setFishingSession]=useState<ActiveFishing|null>(null);
  const [fishingNotice,setFishingNotice]=useState<FishingNotice|null>(null);
  const finishFishing=useCallback((id:number,outcome:FishingOutcome,species?:RiverFishId)=>{
    if(fishingRef.current?.id!==id)return; // timer, skip and duplicate inputs are idempotent
    fishingRef.current=null;
    setFishingSession(null);
    const next=finishFishingAttempt(gameRef.current,outcome,species);
    if(next!==gameRef.current){gameRef.current=next;setGame(next);void persist(next);}
    setFishingNotice({outcome,species:outcome==="caught"?species:undefined,startedAt:performance.now()});
    // The catch/result appears above Yanzen, never in a viewport-centered toast.
    setToast("");
  },[persist]);
  const setFishingPhase=useCallback((id:number,phase:FishingPhase)=>{
    const active=fishingRef.current;
    if(!active||active.id!==id)return;
    const next={...active,phase,phaseAt:performance.now()};
    fishingRef.current=next;
    setFishingSession(next);
  },[]);
  useEffect(()=>{
    if(!fishingSession)return;
    const {id,phase}=fishingSession;
    const delay=phase==="casting"?FISHING_CAST_MS:phase==="waiting"?fishingSession.waitMs:
      phase==="bite"?FISHING_BITE_WINDOW_MS:FISHING_REEL_MS;
    const timeout=window.setTimeout(()=>{
      if(fishingRef.current?.id!==id)return;
      if(phase==="casting")setFishingPhase(id,"waiting");
      else if(phase==="waiting"){
        if(fishingRef.current.willBite){audio.hit("water",.35);setFishingPhase(id,"bite");}
        else finishFishing(id,"no_bite");
      }else if(phase==="bite")finishFishing(id,"late");
      else {const landed=fishingCatchSucceeds(Math.random());if(landed)audio.hit("harvest",.3);finishFishing(id,landed?"caught":"escaped",fishingRef.current.species);}
    },delay);
    return ()=>window.clearTimeout(timeout);
  },[fishingSession,finishFishing,setFishingPhase,audio]);
  useEffect(()=>{
    if(!fishingNotice)return;
    const t=window.setTimeout(()=>setFishingNotice(null),2900);
    return ()=>window.clearTimeout(t);
  },[fishingNotice]);
  useEffect(()=>{
    const cancelHidden=()=>{
      if(document.hidden&&fishingRef.current)finishFishing(fishingRef.current.id,"cancelled");
    };
    document.addEventListener("visibilitychange",cancelHidden);
    return ()=>document.removeEventListener("visibilitychange",cancelHidden);
  },[finishFishing]);
  const logout = useCallback(async () => {
    try {
      if (userId) {
        await persist(game);
        if (saveLockedRef.current) return;
      }
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Server menolak permintaan keluar.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Local account logout failed:", error);
      setErrorText("Gagal keluar. Sesi tetap aktif sampai masalah penyimpanan diperbaiki.");
      setSaveStatus("error");
      saveLockedRef.current = true;
    }
  }, [game, persist, router, userId]);
  const resetGame = useCallback(async () => {
    if (!userId || resetInFlightRef.current || saveLockedRef.current ||
        saveStatus === "loading" || saveStatus === "saving" || saveStatus === "error") return;
    resetInFlightRef.current = true;
    setResetBusy(true);
    setResetError("");
    try {
      // Wait for any already-running save so it cannot restore old progress after reset.
      await queueRef.current;
      if (saveLockedRef.current) throw new Error("Penyimpanan lama belum selesai.");
      const response = await fetch("/api/game/save", { method: "POST" });
      if (!response.ok) throw new Error("Permintaan reset ditolak.");
      // Tell any other open game tabs to reload before they try to autosave stale state.
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("yz-farm-progress");
        channel.postMessage({ type: "reset", userId });
        channel.close();
      }
      // Reload all runtime state (world, NPCs, inventory and phone), not just React game state.
      window.location.reload();
    } catch (error) {
      console.error("[game] Reset failed:", error);
      setResetError("Permainan belum berhasil diulang. Progres lama tetap tersimpan. Periksa koneksi lalu coba lagi.");
      setResetBusy(false);
      resetInFlightRef.current = false;
    }
  }, [userId, saveStatus]);
  useEffect(() => {
    if (!userId || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("yz-farm-progress");
    channel.onmessage = event => {
      if (event.data?.type !== "reset" || event.data.userId !== userId) return;
      saveLockedRef.current = true;
      window.location.reload();
    };
    return () => channel.close();
  }, [userId]);
  useEffect(() => {
    if (!userId || saveLockedRef.current || resetInFlightRef.current) return;
    const t = window.setTimeout(() => { void persist(game); }, 1300);
    return () => window.clearTimeout(t);
  }, [game, userId, persist]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 4600);
    return () => window.clearTimeout(t);
  }, [toast]);
  const [wakingDay,setWakingDay]=useState<number|null>(null);
  useEffect(()=>{
    if(wakingDay===null)return;
    const id=window.setTimeout(()=>setWakingDay(null),1800);
    return ()=>window.clearTimeout(id);
  },[wakingDay]);
  const [activity,setActivity]=useState<CharacterActivity|null>(null);
  const activityTimer=useRef<number|null>(null);
  useEffect(()=>()=>{if(activityTimer.current!==null)window.clearTimeout(activityTimer.current);},[]);
  const playActivity=useCallback((id:CharacterActivityId, anchor?:ActivityAnchor, onEnd?:()=>void, origin?:ActivityAnchor)=>{
    if(activityTimer.current!==null)return false;
    setActivity({id,anchor,origin,started:performance.now()});
    activityTimer.current=window.setTimeout(()=>{
      activityTimer.current=null;
      setActivity(null);
      onEnd?.();
    },activityDuration(id));
    return true;
  },[]);
  const showHdWorld = game.location === "field";
  const inRoom = hdMotionQa && (game.location==="home" || game.location==="shed");
  const controlsLocked = !!activity || wakingDay!==null || !worldPresented || (!showHdWorld && !inRoom) || storageOpen || phoneOpen || !!dialogue || !!cutscene || saveStatus === "loading" || saveStatus === "error" || (showHdWorld && !hdMapReady);
  const movementLocked=controlsLocked || !!fishingSession;
  const [roomShift,setRoomShift]=useState(false);
  const roomRunning=runMode || roomShift;
  useEffect(()=>{
    if(!inRoom || movementLocked)return;
    const shift=(e:KeyboardEvent)=>{if(e.key==="Shift")setRoomShift(e.shiftKey);};
    const reset=()=>setRoomShift(false);
    window.addEventListener("keydown",shift);
    window.addEventListener("keyup",shift);
    window.addEventListener("blur",reset);
    return ()=>{
      window.removeEventListener("keydown",shift);
      window.removeEventListener("keyup",shift);
      window.removeEventListener("blur",reset);
      reset();
    };
  },[inRoom,movementLocked]);
  const roomTimer = useRef<number|null>(null);
  const roomInput = useRef<string|null>(null);
  const stopRoom = useCallback(()=>{
    if(roomTimer.current!==null)window.clearTimeout(roomTimer.current);
    roomTimer.current=null;
    roomInput.current=null;
  },[]);
  useEffect(()=>{
    if(!inRoom || movementLocked)stopRoom();
    return stopRoom;
  },[inRoom,movementLocked,stopRoom]);
  const walkRoom = useCallback((direction:Direction)=>{
    const current=gameRef.current;
    if(current.location!=="home" && current.location!=="shed")return;
    const next=movePlayer(current,direction);
    gameRef.current=next;
    setGame(next);
  },[]);
  const step = useCallback((direction: Direction) => {
    if (movementLocked) return;
    if (inRoom) {stopRoom();walkRoom(direction);return;}
    if (showHdWorld) hdFrameRef.current?.step(direction);
  }, [movementLocked, showHdWorld, inRoom, stopRoom, walkRoom]);
  const press = useCallback<WalkInput>((id, dir) => {
    if (movementLocked) return;
    if(inRoom){
      stopRoom();
      roomInput.current=id;
      const tick=()=>{
        walkRoom(dir);
        roomTimer.current=window.setTimeout(tick,roomRunning?145:225);
      };
      tick();
      return;
    }
    if (showHdWorld) {
      if (hdHeldRef.current.get(id) === dir) return;
      hdHeldRef.current.set(id, dir);
      hdFrameRef.current?.move(dir, true);
      return;
    }
  }, [movementLocked, showHdWorld,inRoom,roomRunning,stopRoom,walkRoom]);
  const release = useCallback((id: string) => {
    if(roomInput.current===id)stopRoom();
    const direction = hdHeldRef.current.get(id);
    if (direction) {
      hdFrameRef.current?.move(direction, false);
      hdHeldRef.current.delete(id);
    }
  }, [stopRoom]);
  useLayoutEffect(()=>{ gameRef.current=game; },[game]);
  useEffect(()=>{
    const unlock=()=>audio.unlock();
    const up=(event:KeyboardEvent)=>release(event.key.toLowerCase());
    const clear=()=>{
      stopRoom();
      for(const id of hdHeldRef.current.keys())release(id);
      audio.pause();
    };
    window.addEventListener("keyup",up);
    window.addEventListener("blur",clear);
    window.addEventListener("keydown",unlock);
    window.addEventListener("pointerdown",unlock);
    document.addEventListener("visibilitychange",clear);
    return ()=>{
      window.removeEventListener("keyup",up);
      window.removeEventListener("blur",clear);
      window.removeEventListener("keydown",unlock);
      window.removeEventListener("pointerdown",unlock);
      document.removeEventListener("visibilitychange",clear);
      clear();
      audio.dispose();
    };
  },[audio,release,stopRoom]);
  const equip=useCallback((next:ToolId)=>{
    if(movementLocked||!game.carriedTools.includes(next))return;
    setGame(current=>equipFarmTool(current,next));
    setToast("Sekarang kamu memegang "+toolName(next)+(TOOL_CATALOG[next].status==="planned"?" · Alat ini belum bisa dipakai di sini.":""));
  },[movementLocked,game.carriedTools]);
  const swapTool=useCallback((direction:1|-1)=>{
    if(movementLocked)return;
    const next=cycleFarmTool(game.equippedTool,direction,game.carriedTools);
    if(next)equip(next);
    else setToast("Tasmu kosong. Coba ambil alat di gudang.");
  },[movementLocked,game.equippedTool,game.carriedTools,equip]);
  const transfer=(id:ToolId,direction:"store"|"take")=>{
    if(saveStatus==="loading"||saveStatus==="error")return;
    const room=inRoom?game:atFacility(game,"shed");
    const result=transferTool(room,id,direction);
    if(result.state!==room){const next=restoreField(game,result.state);setGame(next);void persist(next);}
    setToast(result.message);
  };
  const upgrade=()=>{
    if(saveStatus==="loading"||saveStatus==="error")return;
    const room=inRoom?game:atFacility(game,"shed");
    const result=upgradeToolBag(room);
    if(result.state!==room){const next=restoreField(game,result.state);setGame(next);void persist(next);}
    setToast(result.message);
  };
  const inspectNursery = useCallback((state:GameState) => {
      const wet=state.plots.filter(p=>p.watered && p.stage>=0).length;
      setDialogue({title:"Meja semai",lines:[wet?"Tanah sampel terasa lembap. Ada "+wet+" petak tanaman tersiram.":"Tanah sampel masih kering. Tanam lalu siram satu petak hidup sebelum melapor kepada Nani.", "Catatan Nani: sentuh permukaannya sebelum menyiram lagi. Akar juga memerlukan udara."]});
      if(wet && state.personalQuests?.C01?.phase===2){const next={...state,nurseryChecked:true};gameRef.current=next;setGame(next);void persist(next);}
  },[persist]);
  const beginFishing = useCallback((state:GameState,hd:boolean) => {
      if(fishingRef.current)return;
      const next=hd ? castAtRiver(state) : castRod(state);
      if(next===state)setToast("Umpan habis atau joran belum siap. Beli pelet dari Widi.");
      else{
        const plan=planFishingSession(Math.random(),Math.random(),Math.random());
        const session:ActiveFishing={...plan,id:++fishingId.current,phase:"casting",phaseAt:performance.now()};
        fishingRef.current=session;
        setFishingSession(session);
        setFishingNotice(null);
        audio.hit("water",.16);
        gameRef.current=next;
        setGame(next);
        void persist(next);
        setToast("");
      }
  },[audio,persist]);
  const handleMarketTrade = useCallback((merchant:NpcId|undefined,item:MarketItem) => {
    if(!merchant || !isMarketMerchant(merchant))return;
    const current=gameRef.current;
    const result=marketTrade(current,merchant,item);
    if(result.state!==current){gameRef.current=result.state;setGame(result.state);void persist(result.state);}
    setDialogue(currentDialogue=>currentDialogue?{...currentDialogue,title:"Lapak pasar",lines:[result.message],choices:undefined,emotions:undefined}:currentDialogue);
  },[persist]);
  const handleHdFollowUpReport = useCallback((id:NpcId) => {
    const current=gameRef.current;
    const next=reportHdFollowUp(current,id);
    if(!next)return;
    gameRef.current=next.state;
    setGame(next.state);
    void persist(next.state);
    setDialogue(next);
  },[persist]);
  const handleHdAction = useCallback((action: HdRuntimeAction) => {
    if (controlsLocked || fishingRef.current || !showHdWorld) return;
    const current = gameRef.current;
    const withPosition: GameState = { ...current, hdPosition: action.position };
    let next = withPosition;
    let message = "";
    if (action.action === "resident") {
      const person = facingResident(current,action.position);
      if (!hdMotionQa || !person || person.id !== action.id) return;
      const result = meetNpc(withPosition,person.id);
      setDialogue(result);
      next = result.state;
    } else if (action.action === "nursery") {
      inspectNursery(withPosition);
      return;
    } else if (action.action === "fish") {
      beginFishing(withPosition,true);
      return;
    } else if (action.action === "farm") {
      let tile: {x:number;y:number};
      try { tile = psl02FarmProjection.toLegacy(action.tile); }
      catch { setToast("Petak HD tidak cocok dengan tata kebun yang tersimpan."); return; }
      const delta: Record<Direction, {x:number;y:number}> = {
        up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0},
      };
      const behind = delta[action.direction];
      const simulated: GameState = { ...withPosition, location:"field", player:{x:tile.x-behind.x,y:tile.y-behind.y,dir:action.direction} };
      const farmTool: FarmTool = action.command === "plant" ? "seed" : action.command;
      const result = applyFarmTool(simulated, farmTool);
      message = result.message;
      if (result.state !== simulated && hdMotionQa) hdFrameRef.current?.animate(farmTool);
      if (result.state !== simulated) next = { ...result.state, location:current.location, player:current.player, hdPosition:action.position };
    } else if (action.action === "irrigate") {
      const simulated: GameState = { ...withPosition, location:"field", player:{x:3,y:8,dir:"left"} };
      const result = irrigateGarden(simulated);
      if (result.state !== simulated && hdMotionQa) playActivity("faucet");
      message = result.message;
      if (result.state !== simulated) next = { ...result.state, location:current.location, player:current.player, hdPosition:action.position };
    } else if (action.action === "poultry") {
      const result = applyHdPoultryAction(current, action.command);
      if (hdMotionQa && action.command==="collect" && result.state!==current) playActivity("take");
      message = result.message;
      next = { ...result.state, hdPosition:action.position };
    } else if (action.action === "warung") {
      const result = interactHdWarung(withPosition);
      message = result.message;
      next = { ...result.state, hdPosition:action.position };
      if (result.dialogue) setDialogue(result.dialogue);
    } else {
      const isHome = action.action === "enter-home";
      const simulated: GameState = {
        ...withPosition, location:"field",
        player:isHome ? {x:HOME.door.x,y:HOME.door.y+1,dir:"up"} : {x:11,y:5,dir:"up"},
      };
      const transitioned = interactDoor(simulated);
      if (transitioned.location !== "field") {
        if(hdMotionQa){
          hdHeldRef.current.clear();
          setHdMapReady(false);
          setHdHint("");
          next=transitioned;
        }else if(isHome)setDialogue({title:"Rumah Yanzen",sleep:true,lines:["Tidur sampai besok pagi? Tanaman yang sudah disiram akan tumbuh."]});
        else setStorageOpen(true);
      }
      else message = isHome ? "Dekati pintu rumah untuk masuk." : "Dekati pintu gudang untuk masuk.";
    }
    if (next !== current) {
      gameRef.current = next;
      setGame(next);
      void persist(next);
    }
    if (message) setToast(message);
  }, [controlsLocked, persist, inspectNursery, beginFishing, showHdWorld, hdMotionQa, playActivity]);
  const handleHdSnapshot = useCallback(({position,hint}: HdRuntimeSnapshot) => {
    setHdHint(hint);
    setGame(current => {
      const previous = current.hdPosition;
      if (previous && previous.x === position.x && previous.y === position.y && previous.dir === position.dir) return current;
      const tilesWalked = previous ? Math.abs(Math.floor(position.x) - Math.floor(previous.x)) +
        Math.abs(Math.floor(position.y) - Math.floor(previous.y)) : 0;
      const clocked = tilesWalked ? advanceOutdoorSteps(current, tilesWalked) : current;
      const next = { ...clocked, hdPosition:position };
      gameRef.current = next;
      return next;
    });
  }, [setHdHint]);
  const onHdError = useCallback((message: string) => {
    setHdMapError(message);
    setHdMapReady(false);
    hdHeldRef.current.clear();
  }, []);
  useEffect(() => {
    if (!showHdWorld || !hdMapReady || movementLocked) return;
    const restore = () => hdFrameRef.current?.setRun(runMode);
    const shift = (e:KeyboardEvent) => {
      if (e.key==="Shift" && !e.repeat) hdFrameRef.current?.setRun(runMode || e.shiftKey);
    };
    restore();
    window.addEventListener("keydown",shift);
    window.addEventListener("keyup",shift);
    window.addEventListener("blur",restore);
    return () => {
      window.removeEventListener("keydown",shift);
      window.removeEventListener("keyup",shift);
      window.removeEventListener("blur",restore);
    };
  }, [showHdWorld, hdMapReady, movementLocked, runMode]);
  const roomAction=useCallback((current:GameState)=>{
    stopRoom();
    const target=getActionContext(current);
    if(target.kind==="door"){
      const next=interactDoor(current);
      setHdMapReady(false);
      gameRef.current=next;
      setGame(next);
      void persist(next);
    }else if(target.kind==="storage")setStorageOpen(true);
    else if(target.kind==="sleep")setDialogue({title:"Rumah Yanzen",sleep:true,lines:["Tidur sampai besok pagi? Tanaman yang sudah disiram akan tumbuh."]});
    else if(target.kind==="inspect")setToast(target.text);
    else setToast("Hadap ke benda yang ingin kamu gunakan.");
  },[stopRoom,persist]);
  const roomTap=(x:number,y:number)=>{
    if(!inRoom||movementLocked)return;
    stopRoom();
    const path=planTapRoute(gameRef.current,x,y);
    if(!path){setToast("Jalur terhalang.");return;}
    const advance=()=>{
      const dir=path.steps.shift();
      if(dir){
        walkRoom(dir);
        roomTimer.current=window.setTimeout(advance,roomRunning?145:225);
        return;
      }
      const current=gameRef.current;
      const next=path.face?{...current,player:{...current.player,dir:path.face}}:current;
      gameRef.current=next;
      setGame(next);
      if(path.interact)roomAction(next);
    };
    advance();
  };
  const action=useCallback(()=>{
    if(controlsLocked) return;
    if(inRoom){roomAction(gameRef.current);return;}
    if(showHdWorld && !fishingRef.current) {
      hdFrameRef.current?.action();
      return;
    }
    if(fishingRef.current){
      const session=fishingRef.current;
      if(session.phase==="waiting")finishFishing(session.id,"early");
      else if(session.phase==="bite")setFishingPhase(session.id,"reeling");
      return;
    }
  },[controlsLocked,showHdWorld,finishFishing,setFishingPhase,inRoom,roomAction]);
  const togglePhone = useCallback(() => {
    if (activity || wakingDay!==null || dialogue || storageOpen || fishingRef.current || saveStatus === "loading" || saveStatus === "error") return;
    setPhoneOpen(o => !o); setPhoneTab("apps"); setSelectedCitizen(null);
  }, [dialogue, storageOpen, saveStatus,wakingDay,activity]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      const element = e.target as HTMLElement | null;
      if (element && ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)) return;
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.defaultPrevented) return;
      if (key === "p" && phoneOpen && !e.repeat) {
        e.preventDefault();
        setPhoneOpen(false);
        return;
      }
      if (dialogue || phoneOpen || storageOpen) return;
      if (key==="escape" && fishingRef.current){
        e.preventDefault();finishFishing(fishingRef.current.id,"cancelled");return;
      }
      if (element?.closest("button, a, summary") && (key === " " || key === "enter")) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "enter", "p", "e", "q", "r",
           "w", "a", "s", "d"].includes(key)) e.preventDefault();
      if (key === "p") { if (!e.repeat) togglePhone(); return; }
      const dirs: Record<string, Direction> = {
        w: "up", arrowup: "up", s: "down", arrowdown: "down",
        a: "left", arrowleft: "left", d: "right", arrowright: "right"
      };
      if (dirs[key] && !e.repeat) press(key, dirs[key]);
      if (!e.repeat && (key==="q" || key==="r")) { swapTool(key==="q"?-1:1); return; }
      if(!e.repeat && /^[1-9]$/.test(key)) {
        const id=game.carriedTools[Number(key)-1];
        if(id)equip(id);
        return;
      }
      if ((key === " " || key === "enter" || key === "e") && !e.repeat) action();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [press, action, togglePhone, phoneOpen, dialogue, storageOpen, equip, swapTool, game.carriedTools, finishFishing]);
  const rest = () => {
    if (phoneOpen || unavailable || !dialogue?.sleep || wakingDay!==null) return;
    const room=inRoom?game:atFacility(game,"home");
    if (!canSleep(room)) return;
    const next = restoreField(game,nextDay(room));
    if(!playActivity("sleep",{x:HOME.bed.x,y:HOME.bed.y-.45},()=>{
      setWakingDay(next.day);
      setGame(next); void persist(next);
      setToast("Pagi di Pasirluyu. Cuaca "+weatherForDay(next.day)+". Tanaman yang kemarin disiram mulai tumbuh.");
    },game.player))return;
    setDialogue(null);
  };
  const orderAtWarung = (item:WarungItem) => {
    if(saveStatus==="loading"||saveStatus==="error"||activityTimer.current!==null)return;
    const result=showHdWorld?buyHdWarungItem(game,item):buyWarungItem(game,item);
    if(result.state===game){
      setDialogue(current=>current?{...current,lines:[result.message]}:null);
      return;
    }
    if(showHdWorld){
      if(hdMotionQa && !playActivity(item))return;
      setDialogue(null);
      setGame(result.state);void persist(result.state);
      setToast(result.message);
      return;
    }
    if(!playActivity(item))return;
    setDialogue(null);
    const next:GameState={...result.state,player:{...result.state.player,dir:"down"}};
    setGame(next);void persist(next);
    setToast(result.message);
  };
  const respond = (choice: SocialChoice) => {
    if (saveStatus === "loading" || saveStatus === "error" || !dialogue?.npcId) return;
    const result = chooseSocial(game, dialogue.npcId, choice);
    setGame(result.state); setDialogue(result);
    if (result.state !== game) void persist(result.state);
  };
  const markOrder = () => {
    if (saveStatus === "loading" || saveStatus === "error") return;
    const next = acceptOrder(game);
    setGame(next); void persist(next);
    setToast("Inggit menunggu empat timun segar di warung.");
  };
  const decidePhoto = (choice: PhotoChoice) => {
    if (saveStatus === "loading" || saveStatus === "error") return;
    const next = choosePhoto(game, choice);
    if (next === game) return;
    setGame(next); void persist(next);
    setDialogue({ title: "Bab 1 selesai · Empat Timun dan Satu Nama", photo: true, lines: [
      choice === "nani" ? "Nani menyelipkan foto asli ke amplop. Ia akan menyiapkan kisah dengan suaranya sendiri; kamu tidak perlu membagikannya sebelum ia siap." :
        "Nani menyimpan foto asli dan menitipkan salinan di warung. Inggit menyiapkan tempat untuk nama-nama yang diingat warga.",
      "Keputusanmu tersimpan di jurnal. Kalau bertemu Nani atau Inggit lagi, tanyakan kabar mereka. Jalan ke Cimincrang masih tertutup."] });
  };
  const planted = game.plots.filter(p => p.stage >= 0).length;
  const readyCrops = game.plots.filter(p => p.stage === 3).length;
  const unread = !game.story.orderAccepted && !game.phoneRead;
  const minutes = timeLabel(game.minutes);
  const journal = chapterJournal(game);

  const farming = farmOverview(game);
  // An ID collision never authorizes replacing a legacy NPC's dialogue or face.
  const approvedByLegacyId=new Map(residents.flatMap(resident=>{
    const oldId=approvedLegacyId(resident);
    return oldId?[[oldId,resident] as const]:[];
  }));
  const visualByLegacyId=new Map(NPCS.flatMap(npc=>{
    const match=conservativeDisplayMatch(npc,residents);
    return match?[[npc.id,match] as const]:[];
  }));
  // Visible names/faces follow a verified two-field display match, while story
  // and relationship transfer still require independent manual approval.
  const activeNames=new Map(NPCS.map(npc=>[npc.name,
    approvedByLegacyId.get(npc.id)?.name??visualByLegacyId.get(npc.id)?.name??npc.name]));
  const namePattern=new RegExp("\\b("+[...activeNames.keys()]
    .sort((a,b)=>b.length-a.length).join("|")+")\\b","g");
  const display=(message:string)=>message.replace(namePattern,name=>activeNames.get(name)??name);
  const nearby = showHdWorld && hdMotionQa ? npcHere(game).find(n=>n.id===hdHint) : undefined;
  const hdPrompt = nearby ? ["Bicara dengan "+display(nearby.name),"BICARA"] :
    hdHint==="warung" ? (warungCounterStaffed(game.minutes) ? ["Bicara dengan Inggit","BICARA"] : ["Warung Inggit tutup","CEK"]) :
    Object.hasOwn(hdPrompts,hdHint) ? hdPrompts[hdHint] : undefined;
  const roomTarget=inRoom?getActionContext(game):null;
  const actionLabel = roomTarget ? (roomTarget.kind==="none"?"Dekati pintu atau perabot":roomTarget.label) : fishingSession?
    fishingSession.phase==="bite"?"Tarik sekarang!":
    fishingSession.phase==="waiting"?"Tunggu sambaran":
    fishingSession.phase==="reeling"?"Sedang menarik ikan":"Melempar kail":
    showHdWorld ? hdPrompt?.[0] ?? (game.equippedTool==="fishing_rod" ? "Hadap ke sungai untuk memancing" : "Hadapkan ke petak atau objek lalu gunakan aksi") :
    "Kembali ke kebun HD";
  const actionVerb = roomTarget ? (roomTarget.kind==="door"?"KELUAR":roomTarget.kind==="sleep"?"TIDUR":roomTarget.kind==="storage"?"GUDANG":"CEK") : fishingSession ? (fishingSession.phase==="bite"?"TARIK":fishingSession.phase==="waiting"?"TUNGGU":fishingSession.phase==="reeling"?"MENARIK":"LEMPAR") : hdPrompt?.[1] ?? "AKSI";
  const hdFollowUpNpcId=dialogue?.choices&&dialogue.npcId?dialogue.npcId:null;
  const hdFollowUpProgress=hdFollowUpNpcId?hdFollowUpStatus(game,hdFollowUpNpcId):"locked";
  const unavailable = saveStatus === "loading" || saveStatus === "error";
  return <main ref={screenRef} className="yzg-page yzg-page--hd">
    <header className="yzg-header">
      <div>
        <span className="yzg-eyebrow">BAB 1 · EMPAT TIMUN DAN SATU NAMA</span>
        <h1>YZ <span>Farm Life</span></h1>
      </div>
    </header>
    <section className="yzg-shell" aria-label="Permainan YZ Farm Life">
      <div className="yzg-headsup">
        <span>{weatherForDay(game.day)==="hujan"?"☂":weatherForDay(game.day)==="berawan"?"☁":game.minutes>=1080?"☾":"☀"} Hari {game.day} · {minutes} · {game.minutes>=1080?"Malam":game.minutes>=960?"Sore":game.minutes<660?"Pagi":"Siang"} · {weatherForDay(game.day)}</span>
        <span>◈ {formatGameRupiah(game.coins)}</span>
        <span>Timun {game.harvested} · Bibit {game.seeds}</span>
        <span>Lv. {playerLevel(game)} · {areaTitle(game.location)}</span>
        <span className={saveStatus === "error" ? "yzg-bad" : ""}>▣ {saveStatus === "loading" ? "Memuat" : saveStatus === "ready" ? "Siap" : saveStatus === "saving" ? "Menyimpan" : saveStatus === "saved" ? "Tersimpan" : "Belum tersimpan"}</span>
      </div>
      <section className="yzg-objective" aria-label="Tujuan cerita">
        <div><b>{journal.stage === 5 ? "Bab 1 selesai" : "Tujuan berikutnya"}</b><p>{display(journal.objective)}</p></div>
        <button onClick={() => { setPhoneOpen(true); setPhoneTab("farm"); }} disabled={unavailable || !!dialogue}>Buka jurnal</button>
      </section>
      <div className="yzg-viewport yzg-viewport--hd" tabIndex={-1} data-game-focus>
        {inRoom && worldPresented && <HdRoom running={roomRunning} game={game} onTile={roomTap}/>}
        {showHdWorld && worldPresented && !hdMapError && <HdWorldFrame key={hdAttempt}
          ref={hdFrameRef}
          motionQa={hdMotionQa}
          activityId={activity?.id}
          game={game}
          paused={movementLocked}
          fishingPhase={fishingSession?.phase}
          fishingNotice={fishingNotice}
          onFishingInput={cancel => {
            if (!fishingRef.current) return;
            if (cancel) finishFishing(fishingRef.current.id,"cancelled");
            else action();
          }}
          selectedTool={game.equippedTool}
          onReady={() => { setHdMapError(""); setHdMapReady(true); }}
          onSnapshot={handleHdSnapshot}
          onAction={handleHdAction}
          onOpenPhone={togglePhone}
          onError={onHdError}
        />}
        {fishingSession&&<FishingScene phase={fishingSession.phase} onCancel={()=>finishFishing(fishingSession.id,"cancelled")}/>}
        {/* Fishing notifications are rendered over the character in both world engines. */}
        {cutscene!==null && <SluiceCutscene onDone={()=>{const newMemory=cutscene==="sluice-open";setCutscene(null);if(newMemory)setToast("Kenangan tersimpan di YZ Phone.");}}/>}
        {wakingDay!==null && <div className="yzg-sleep-scene" role="status"><strong>Hari {wakingDay}</strong><small>Pagi di rumah Yanzen</small></div>}
        {(!worldPresented || (showHdWorld && !hdMapReady && !hdMapError)) && <div className="yzg-loading" aria-busy={saveStatus !== "error"}>
          <div className="yzg-loading-copy">
            <strong>YZ Farm Life</strong>
            {saveStatus !== "error" && <span role="status">Memuat kebun dan progres...</span>}
          </div>
        </div>}
        {worldPresented && !inRoom && (!showHdWorld || hdMapError) && <div className="yzg-loading">
          <div className="yzg-loading-copy yzg-hd-recovery" role="alert">
            <strong>{showHdWorld ? hdMapError : "Lokasi tersimpan belum tersedia dalam HD."}</strong>
            {showHdWorld ? <button type="button" onClick={()=>{
              setHdMapReady(false);setHdAttempt(v=>v+1);setHdMapError("");
            }}>Coba lagi</button> : <button type="button" disabled={unavailable} onClick={()=>{
              const next={...game,location:"field" as const,player:newGame().player};
              setHdMapReady(false);setGame(next);void persist(next);
            }}>Kembali ke kebun HD</button>}
          </div>
        </div>}
        {worldPresented && toast && <div className="yzg-toast" role="status">{display(toast)}</div>}
        {dialogue && <GameDialog className="yzg-dialog yzg-chapter-dialog" aria-label={display(dialogue.title)}
          focusKey={dialogue.title + dialogue.lines.join("|")} onBack={() => setDialogue(null)}>
          <DialoguePanel key={dialogue.title + dialogue.lines.join("|")} dialogue={{ ...dialogue, title: display(dialogue.title) }} game={game}
            resident={dialogue.npcId ? visualByLegacyId.get(dialogue.npcId) : undefined}>
          {dialogue.poultryShop && (!poultryStock(game).quest || poultryStock(game).quest==="report") &&
            <button type="button" disabled={unavailable} onClick={()=>{
              const result=interactPoultry(game,poultryStock(game).quest==="report"?"report-quest":"accept-quest");
              if(result.state!==game){setGame(result.state);void persist(result.state);}
              setDialogue({...dialogue,lines:[result.message],emotions:undefined,emotion:result.state===game?"worried":"happy"});
            }}>{poultryStock(game).quest==="report"?"Kabari Iyan soal telur":"Ambil misi · "+IYAN_QUEST_TITLE}</button>}
          {dialogue.poultryShop && <details className="yzg-market" open>
            <summary><strong>Lapak pakan Iyan</strong><small>Beli pakan unggas atau jual telur ayam</small></summary>
            <div className="yzg-market-grid">
              <button className="yzg-market-item" type="button" disabled={unavailable} onClick={()=>{
                const result=interactPoultry(game,"buy-feed");
                if(result.state!==game){setGame(result.state);void persist(result.state);}
                setDialogue({...dialogue,lines:[result.message],emotions:undefined,emotion:result.state===game?"worried":"happy"});
              }}><img className="yzg-market-product-icon" src="/game/assets/market/iyan/pakan-ayam.png" alt="" aria-hidden="true"/><span className="yzg-market-item-text"><strong>Beli {POULTRY.feedPack} porsi pakan · {formatGameRupiah(POULTRY.feedPrice)}</strong>
                <small>Stok di tas: {poultryStock(game).feed} porsi</small></span>
              </button>
              <button className="yzg-market-item" type="button" disabled={unavailable || !eggsAvailableForIyan(game)} onClick={()=>{
                const result=interactPoultry(game,"sell-eggs-to-iyan");
                if(result.state!==game){setGame(result.state);void persist(result.state);}
                setDialogue({...dialogue,lines:[result.message],emotions:undefined,emotion:result.state===game?"worried":"happy"});
              }}>
                <img className="yzg-market-product-icon" src="/game/assets/market/iyan/telur-ayam.png" alt="" aria-hidden="true"/>
                <span className="yzg-market-item-text">
                  <strong>Jual telur ke Iyan · {formatGameRupiah(POULTRY.eggPrice)}/butir</strong>
                  <small>{eggsAvailableForIyan(game)} siap dijual{poultryStock(game).quest==="sell" && poultryStock(game).eggs>0 ? " · 1 untuk Inggit" : ""}</small>
                </span>
              </button>
            </div>
          </details>}
          {dialogue.npcId==="C08" && (showHdWorld ? warungCounterStaffed(game.minutes) : atWarungCounter(game)) && poultryStock(game).eggs>0 &&
            <button type="button" disabled={unavailable} onClick={()=>{
              const result=showHdWorld?sellHdEggsToInggit(game):interactPoultry(game,"sell-eggs");
              if(result.state!==game){setGame(result.state);void persist(result.state);}
              setDialogue({...dialogue,lines:[result.message],choices:undefined,emotions:undefined});
            }} className="yzg-market-item yzg-market-egg-sale"><img className="yzg-market-product-icon" src="/game/assets/market/inggit/telur.png" alt="" aria-hidden="true"/><span className="yzg-market-item-text"><strong>Jual {poultryStock(game).eggs} telur</strong><small>{formatGameRupiah(POULTRY.eggPrice)}/butir</small></span></button>}
          {dialogue.npcId==="C08" && (showHdWorld ? warungCounterStaffed(game.minutes) : atWarungCounter(game)) && (
            <details className="yzg-market">
              <summary><strong>Menu Warung Inggit</strong><small>Pesan untuk dinikmati di sini</small></summary>
              <div className="yzg-market-grid">
                {(Object.entries(WARUNG_MENU) as [WarungItem,(typeof WARUNG_MENU)[WarungItem]][]).map(([id,item])=>
                  <button key={id} className="yzg-market-item" type="button" disabled={unavailable}
                    onClick={()=>orderAtWarung(id)}>
                    <img className="yzg-market-product-icon" src={WARUNG_PRODUCT_ICONS[id]} alt="" aria-hidden="true"/><span className="yzg-market-item-text"><strong>{item.name}</strong><small>{formatGameRupiah(item.price)}</small></span>
                  </button>
                )}
              </div>
            </details>
          )}
          {dialogue.npcId && isMarketMerchant(dialogue.npcId) && atMarketCounter(game,dialogue.npcId) && (
            <details className="yzg-market" open={dialogue.title==="Lapak pasar"}>
              <summary>
                <strong>{dialogue.npcId==="C07"?"Lapak pancing Widi":"Lapak benih Ayu"}</strong>
                <small>{dialogue.npcId==="C07"?"Beli umpan atau jual hasil pancing":"Beli bibit atau jual hasil kebun"}</small>
              </summary>
              <div className="yzg-market-grid">
                {(dialogue.npcId==="A04" ? ["seeds","cucumber"] as const :
                  ["bait",...FISH_IDS.filter(id=>game.fishing.fish[id]>0)] as const).map(item=>{
                  const fish=FISH_IDS.includes(item as keyof typeof FISH_MARKET)?FISH_MARKET[item as keyof typeof FISH_MARKET]:null;
                  const quantity=fish?game.fishing.fish[item as keyof typeof FISH_MARKET]:0;
                  const itemName=item==="bait"?"Beli 5 pelet":item==="seeds"?"Beli 5 bibit":
                    item==="cucumber"?"Jual hasil timun":"Jual "+fish!.name;
                  const detail=item==="bait"?formatGameRupiah(15)+" · Stok: "+game.fishing.bait:
                    item==="seeds"?formatGameRupiah(40)+" · 5 bibit":item==="cucumber"?sellableCucumbers(game)+" timun tersedia · "+formatGameRupiah(25)+"/timun":
                    quantity+" ekor · "+formatGameRupiah(fish!.price)+"/ekor";
                  return <button key={item} className="yzg-market-item" disabled={unavailable} onClick={()=>handleMarketTrade(dialogue.npcId,item)}>
                    <NextImage className="yzg-market-sprite" src={"/game/assets/"+marketItemAssets[item]}
                      width={56} height={56} unoptimized alt="" aria-hidden="true"/>
                    <span className="yzg-market-item-text"><strong>{itemName}</strong><small>{detail}</small></span>
                  </button>;
                })}
              </div>
              {dialogue.npcId==="C07" && FISH_IDS.every(id=>game.fishing.fish[id]===0) &&
                <p className="yzg-market-empty">Belum ada ikan di tasmu. Kalau dapat, bawa ke sini, ya.</p>}
            </details>
          )}
          {dialogue.photo && <figure className="yzg-story-photo"><NextImage src="/game/assets/story/foto-saluran.png" width={1536} height={1024} sizes="(max-width: 640px) 90vw, 580px" alt="Foto cerita fiktif: dua garis pada batu di samping pintu air dan jembatan kebun."/><figcaption>{display("Foto pintu air · koleksi Nani · ilustrasi fiktif")}</figcaption></figure>}
          {dialogue.choosePhoto && <div className="yzg-photo-choices" aria-label="Pilih tempat foto">
            <button onClick={() => decidePhoto("nani")} disabled={unavailable}>{display("Percayakan foto asli kepada Nani")}<small>Kisah disimpan bersama keluarga.</small></button>
            <button onClick={() => decidePhoto("warung")} disabled={unavailable}>Titip salinan di warung<small>Warga dapat menambahkan nama.</small></button>
          </div>}
          {dialogue.npcId && dialogue.choices && questTalks(game,dialogue.npcId).map(id=>
            <button key={id} disabled={unavailable} onClick={()=>{
              const next=questTalk(game,dialogue.npcId!,id);
              if(next.state!==game){setGame(next.state);void persist(next.state);}
              setDialogue(next);
            }}>{game.personalQuests?.[id]?"Bahas misi":"Terima misi"} ? {tales[id].title}</button>)}
          {hdFollowUpNpcId && hdFollowUpProgress==="deferred" &&
            <p role="status">Lokasi permintaan ini belum tersedia di peta HD. {game.followUpQuests?.[hdFollowUpNpcId]?"Progresmu tetap tersimpan.":"Permintaan belum dapat diambil."}</p>}
          {hdFollowUpNpcId && hdFollowUpProgress==="report" &&
            <button type="button" disabled={unavailable} onClick={()=>handleHdFollowUpReport(hdFollowUpNpcId)}>Laporkan hasil: {followUpTales[hdFollowUpNpcId].title}</button>}
          {dialogue.choices && <div className="yzg-response-list" aria-label="Pilih jawaban">{dialogue.choices.map(choice => {
            const locked = bondLevel(game.bonds[dialogue.npcId!].points) < (choice.minLevel || 0);
            return <button key={choice.id} disabled={unavailable || locked} onClick={() => respond(choice.id)}>{choice.label}{locked && <small>Terbuka pada kedekatan Lv. {choice.minLevel}</small>}</button>;
          })}</div>}
          {dialogue.sleep && <button onClick={rest} disabled={unavailable}>Tidur sampai pagi</button>}
          <button onClick={() => setDialogue(null)}>{dialogue.sleep ? "Belum tidur" : dialogue.choosePhoto ? "Putuskan nanti" : "Akhiri percakapan"}</button>
          </DialoguePanel>
        </GameDialog>}
        {storageOpen && <ToolWarehouse game={atFacility(game,"shed")} disabled={unavailable}
          onClose={()=>setStorageOpen(false)} onTransfer={transfer} onUpgrade={upgrade}/>}
        {phoneOpen && <GameDialog className="yzg-phone-backdrop" aria-label="YZ Phone" focusKey={phoneTab + ":" + (selectedCitizen ?? "list")}
          onBack={() => resetOpen ? (!resetBusy && setResetOpen(false)) : phoneTab === "characters" && selectedCitizen ? setSelectedCitizen(null) : phoneTab === "apps" ? setPhoneOpen(false) : setPhoneTab("apps")}
          onClick={e => { if (e.target === e.currentTarget && !resetOpen) setPhoneOpen(false); }}>
          <section className="yzg-phone" onClick={e => e.stopPropagation()} aria-label="Smartphone YZ Phone">
            <div className="yzg-phone-notch"/>
            <div className="yzg-phone-time"><span>{minutes}</span><span>●●●  ▰</span></div>
            <div className="yzg-phone-top">
              <button aria-label="Kembali" data-dialog-start={phoneTab !== "apps" ? "" : undefined} onClick={() => phoneTab === "characters" && selectedCitizen ? setSelectedCitizen(null) : phoneTab === "apps" ? setPhoneOpen(false) : setPhoneTab("apps")}>‹</button>
              <b>{phoneTab === "apps" ? "YZ PHONE" : phoneTab === "chat" ? "Pesan" : phoneTab === "farm" ? "Kebunku" : phoneTab === "chronicle" ? "Kronik" : phoneTab === "memories" ? "Kenangan" : phoneTab === "ikd" ? "IKD" : phoneTab === "friends" ? "Kedekatan" : phoneTab === "stats" ? "Statistik" : phoneTab === "characters" ? "Warga" : phoneTab === "guide" ? "Panduan" : "Jelajah"}</b>
              <button aria-label="Tutup ponsel" onClick={() => setPhoneOpen(false)}>×</button>
            </div>
            <div className="yzg-phone-content" data-dialog-scroll>
              {phoneTab === "apps" && <>
                <A01PhonePortrait/>
                <div className="yzg-phone-greeting">{timeGreeting(game.minutes).toUpperCase()}, YANZEN <strong>Ada kabar dari kebun dan tetangga.</strong><small>Hari {game.day} · Cuaca {weatherForDay(game.day)} · {areaTitle(game.location)}</small></div>
                <div className="yzg-app-grid">{APPS.map(app => <button key={app.id} data-dialog-start={app.id === "chat" ? "" : undefined} onClick={() => {

                  setPhoneTab(app.id);
                  setSelectedCitizen(null);
                  if (app.id === "chat") setGame(g => ({ ...g, phoneRead: true }));
                }}><span>{app.icon}{app.id === "chat" && unread && <i/>}</span><b>{app.name}</b></button>)}</div>
                <div className="yzg-phone-card"><b>Warga di sekitarmu</b><p>{npcHere(game).filter(n=>hdMotionQa || (n.id==="C08" && warungCounterStaffed(game.minutes))).map(n=>display(n.name)).join(", ") || "Belum ada warga di dekatmu."}</p><button onClick={()=>setPhoneTab("characters")}>Lihat warga</button></div>
                <div className="yzg-phone-card"><b>Tujuan berikutnya</b><p>{display(journal.objective)}</p><button type="button" onClick={()=>setPhoneTab("chronicle")}>Lihat perjalananmu</button></div>
              </>}
              {phoneTab === "chat" && <>
                <div className="yzg-phone-card"><b>{display("✉ Inggit · Pemilik warung")}</b><p>&ldquo;Halo, Yanzen! Bisa bantu sediakan empat timun segar untuk warungku? Aku bayar {formatGameRupiah(160)} saat kamu antar.&rdquo;</p>
                  {!game.story.orderAccepted && <button onClick={markOrder}>Terima pesanan 4 timun</button>}
                  {game.story.orderAccepted && <small>{game.story.orderDone ? "✓ Pesanan selesai. Terima kasih!" : display("Pesanan diterima. Temui Inggit setelah panen.")}</small>}
                </div>
                {(game.seeds<=2 || sellableCucumbers(game)>0) && <div className="yzg-phone-card">
                  <b>{display("✉ Ayu · Lapak benih")}</b>
                  {game.seeds<=2 && <p>Bibit timunmu hampir habis? Mampir ke lapakku di Pasar Warga. Aku siapkan sebungkus isi lima seharga {formatGameRupiah(40)}.</p>}
                  {sellableCucumbers(game)>0 && <p>Kalau ada timun lebih dari pesanan Inggit, bawa ke lapakku. Aku terima hasil kebunmu seharga {formatGameRupiah(25)} per timun.</p>}
                  <small>Pembelian bibit dan penjualan timun dilakukan langsung di lapak Ayu.</small>
                </div>}
                <div className="yzg-phone-card"><b>{display("✉ Ryan")}</b><p>&ldquo;Kalau lewat dekat saluran nanti, panggil aku. Ada yang ingin kutunjukkan.&rdquo;</p></div>
              </>}
              {phoneTab === "farm" && <>
                <div className="yzg-phone-card"><b>Ringkasan kebun</b>
                  <div className="yzg-phone-stats"><span>Pakan ayam<strong>{poultryStock(game).feed}</strong></span><span>Telur di tas<strong>{poultryStock(game).eggs}</strong></span><span>Telur di sarang<strong>{poultryStock(game).nest}</strong></span><span>Tanaman aktif<strong>{planted}</strong></span><span>Siap panen<strong>{readyCrops}</strong></span><span>Perlu disiram<strong>{farming.needsWater}</strong></span><span>Sudah disiram<strong>{farming.watered}</strong></span><span>Hasil panen<strong>{game.harvested}</strong></span><span>Saldo<strong>{formatGameRupiah(game.coins)}</strong></span></div>
                  <p>{farming.next}</p>
                  {showHdWorld && <p>Periksa kelembapan tanah di meja semai, tepat di atas petak kebun.</p>}
                  {game.seeds <= 2 && (game.location === "field" || game.location === "gang") &&
                    <button type="button" onClick={() => {  setPhoneTab("map"); }}>
                      Lihat rute ke Pasar Warga untuk beli bibit
                    </button>}
                </div>
                <div className="yzg-phone-card"><b>Misi warga</b>
                  {NPCS.map(n=><details key={n.id}><summary>{display(n.name)} · {tales[n.id].title}</summary>
                    <p>{display(questObjective(game,n.id))}</p></details>)}
                </div>
                <div className="yzg-phone-card"><b>Jurnal · Bab 1</b><p>{display(journal.objective)}</p>
                  <ol className="yzg-journal">{journal.entries.map(entry => <li key={entry.title}>{entry.done ? "Selesai: " : "Belum: "}{display(entry.title)}</li>)}</ol>
                  {game.story.photoSeen && <figure className="yzg-story-photo"><NextImage src="/game/assets/story/foto-saluran.png" width={1536} height={1024} sizes="300px" alt={display("Foto lama pintu air milik Nani, dengan dua garis pada batu.")}/><figcaption>Petunjuk: Cimincrang</figcaption></figure>}
                  {game.story.photoChoice && <p><b>Keputusan hari {game.story.completedDay}</b><br/>{game.story.photoChoice === "nani" ? display("Foto asli dipercayakan kepada Nani; kisah keluarga disiapkan dengan suaranya sendiri.") : display("Salinan foto dititipkan di warung; warga dapat menambahkan nama. Foto asli tetap bersama Nani.")}</p>}
                </div>
              </>}
              {phoneTab === "ikd" && <>
                <div className="yzg-phone-card yzg-id">
                  <span className="yzg-id-eyebrow">IKD · IDENTITAS KARAKTER DIGITAL</span>
                  <div className="yzg-id-portrait"><A01SpecialPortrait variant="profession"/></div>
                  <strong>YANZEN</strong>
                  <p className="yzg-id-subtitle">Warga Pasirluyu</p>
                  <dl>
                    <div><dt>ID Game</dt><dd>YZF-{(userId || "000001").slice(0, 6).toUpperCase()}</dd></div>
                    <div><dt>Domisili</dt><dd>Pasirluyu, Regol, Kota Bandung</dd></div>
                    <div><dt>Pekerjaan</dt><dd>Petani urban</dd></div>
                    <div><dt>Tahun tinggal</dt><dd>{game.day > 0 ? "Tahun 1" : "Baru pindah"}</dd></div>
                    <div><dt>Hari bermain</dt><dd>{game.day}</dd></div>
                  </dl>
                  <small className="yzg-id-disclaimer">Identitas ini hanya untuk cerita YZ Farm Life, bukan identitas kependudukan resmi.</small>
                </div>
                <div className="yzg-phone-card yzg-account">
                  <h3>Akun permainan</h3>
                  <p>Keluar tidak akan menghapus perjalananmu. Kamu bisa melanjutkan lagi saat masuk.</p>
                  <div className="yzg-account-actions">
                    <button type="button" className="yzg-account-logout" onClick={() => void logout()}
                      disabled={resetBusy || saveStatus === "loading" || saveStatus === "saving" || saveStatus === "error"}>
                      Keluar akun
                    </button>
                    <button type="button" className="yzg-account-reset" onClick={() => { setResetError(""); setResetOpen(true); }}
                      disabled={resetBusy || !userId || saveStatus === "loading" || saveStatus === "saving" || saveStatus === "error"}>
                      Reset akun
                    </button>
                  </div>
                </div>
              </>}
              {phoneTab === "characters" && <CharacterGallery game={game} residents={residents} selectedId={selectedCitizen} onSelect={setSelectedCitizen}/>}
              {phoneTab === "chronicle" && <PhoneChronicle game={game} residents={residents} displayName={display} onOpenWarga={id=>{setSelectedCitizen(id);setPhoneTab("characters");}}/>}
              {phoneTab === "memories" && <div className="yzg-phone-card yzg-memory-album">
                <b>Album Kenangan</b>
                <p>Beberapa momen layak disimpan lebih lama dari satu hari. Kamu bisa melihatnya kembali di sini.</p>
                <div className="yzg-memory-entry">
                  <div className={"yzg-memory-cover"+(hasSluiceMemory(game)?" unlocked":" locked")} aria-hidden="true">
                    {hasSluiceMemory(game)?"":"?"}
                  </div>
                  <div>
                    <strong>{hasSluiceMemory(game)?"Pintu Air Pasirluyu":"Kenangan yang belum terbuka"}</strong>
                    <small>{hasSluiceMemory(game)?"Roda yang lama diam kembali bergerak.":"Lanjutkan perjalanan dan bantu warga."}</small>
                    {hasSluiceMemory(game) && <button type="button" onClick={()=>{
                      setPhoneOpen(false);setToast("");setCutscene("sluice-replay");
                    }}>Putar ulang adegan</button>}
                  </div>
                </div>
              </div>}
              {phoneTab === "guide" && <>
                <div className="yzg-phone-card">
                  <b>Catatan kebun saat ini</b>
                  <p>{farming.next}</p>
                  {game.seeds <= 2 && (game.location === "field" || game.location === "gang") &&
                    <button type="button" onClick={() => {  setPhoneTab("map"); }}>
                      Lihat rute ke Pasar Warga untuk beli bibit
                    </button>}
                  <small>Kalau ingin melihat perjalananmu, buka Kronik.</small>
                </div>
                <div className="yzg-phone-card"><b>Gerak & interaksi</b>
                  <p>PC: WASD atau tombol panah untuk berjalan. E atau Enter untuk berinteraksi, P untuk membuka YZ Phone, Alt+Enter untuk layar penuh.</p>
                  <p>Di menu, gunakan panah atau Tab untuk memilih, Enter untuk membuka, dan Esc untuk kembali.</p>
                  <p>HP: gunakan tombol arah atau ketuk jalan dan objek. Tombol A untuk berinteraksi. Aktifkan Lari agar bergerak lebih cepat.</p>
                </div>
                <div className="yzg-phone-card"><b>Alat & bertani</b>
                  <p>PC: Q/R mengganti alat, 1–9 memilih alat. Gunakan cangkul untuk mengolah tanah, tanam bibit, siram dengan gembor, dan panen saat matang.</p>
                  <p>Buka gudang dari pintu bangunan untuk mengambil dan menyimpan alat.</p>
                </div>
                <div className="yzg-phone-card"><b>Memancing di sungai</b>
                  {showHdWorld && <p>Di kebun, pilih joran lalu hadap ke air dari tepi sungai. Jangan berdiri di atas jembatan.</p>}
                  <p>Ambil joran dari gudang dan beli pelet di lapak Widi. Berdirilah di tepi sungai menghadap air, lalu tekan A atau E untuk melempar kail.</p>
                  <p>Tunggu pelampung tenggelam sebelum menarik. Kalau terlalu cepat atau terlambat, ikan bisa lolos. Bahkan ketika tarikannya tepat, belum tentu berhasil setiap kali.</p>
                  <p>Tekan Esc di PC atau Angkat joran pada layar HP untuk berhenti. Catatan hasil pancingmu ada di Statistik.</p>
                </div>
                <div className="yzg-phone-card"><b>Waktu & progres</b>
                  <p>Kalau sudah malam, pulang ke rumah, hadap ranjang, lalu pilih Tidur. Perjalananmu akan tersimpan.</p>
                  <p>Kenali warga lewat percakapan. Lihat kabarnya di Warga, dan perjalanan kalian di Kronik.</p>
                </div>
              </>}
              {phoneTab === "friends" && <>

                <div className="yzg-phone-card"><b>Warga Pasirluyu</b><p>Kedekatan tumbuh dari percakapan. Kamu bisa mengenal seseorang sedikit demi sedikit.</p></div>
                {NPCS.map(npc => {
                  const bond = game.bonds[npc.id], level = bondLevel(bond.points);
                  const place=npcWhere(game,npc.id),soul=NPC_SOULS[npc.id];
                  return <div className="yzg-phone-card yzg-bond-card" key={npc.id}>
                    {visualByLegacyId.has(npc.id) ? <ResidentPortrait resident={visualByLegacyId.get(npc.id)!}/> : <Portrait npcId={npc.id} emotion={bond.mood}/>}
                    <div><b>{display(npc.name)}</b><small>{npc.role} · {soul.work}</small><p>{bondLabel(bond.points)}</p>
                    <p className="yzg-npc-where">Lokasi: {areaTitle(place.location)} · {display(place.activity)}</p>
                    {level>=1&&<small>Kebiasaan: {soul.habit}</small>}
                    {level>=2&&<small>Harapan: {soul.desire}</small>}
                    {level>=3&&<small>Hal yang dikhawatirkan: {soul.fear}</small>}
                    {level>=2&&<small>Hubungan warga: {display(soul.connection)}</small>}
                    <meter min={0} max={1000} value={bond.points} aria-label={"Kedekatan " + display(npc.name)}/><small>{bond.talks?`Sudah ${bond.talks} kali berbincang`:"Belum pernah berbincang"}</small>
                    <small>{bond.lastTalkDay === game.day ? "Kalian sudah mengobrol hari ini" : "Mungkin ada cerita lain saat kalian bertemu lagi"}</small></div>
                  </div>;
                })}
              </>}
              {phoneTab === "stats" && <>
                <A01ProfileFace/>
                <div className="yzg-phone-card"><b>YANZEN · Lv. {playerLevel(game)}</b><p>Petani urban · Hari {game.day}</p>
                  <p>Berjalan, bertani dan berinteraksi tanpa batas energi. Tidur di rumah untuk berganti hari dan menumbuhkan tanaman.</p>
                  <div className="yzg-phone-stats">
                    <span>Pengalaman<strong>{game.stats.xp} XP</strong></span><span>Aksi bertani<strong>{game.stats.actions}</strong></span>
                    <span>Total panen<strong>{game.stats.harvests}</strong></span><span>Percakapan<strong>{game.stats.conversations}</strong></span>
                    <span>Malam beristirahat<strong>{game.stats.nights}</strong></span><span>Saldo<strong>{formatGameRupiah(game.coins)}</strong></span>
                  </div>
                </div>
                <div className="yzg-phone-card">
                  <b>Catatan memancing</b>
                  <div className="yzg-phone-stats">
                    <span>Lemparan<strong>{game.fishing.stats.casts}</strong></span>
                    <span>Sambaran<strong>{game.fishing.stats.bites}</strong></span>
                    <span>Berhasil<strong>{game.fishing.caught}</strong></span>
                    <span>Meleset<strong>{game.fishing.stats.missed}</strong></span>
                    <span>Ikan lepas<strong>{game.fishing.stats.escaped}</strong></span>
                    <span>Tanpa sambaran<strong>{game.fishing.stats.noBite}</strong></span>
                  </div>
                  <p>Hasil dari sungai:</p>
                  <div className="yzg-fishing-species-grid">
                    {(["lele","nila"] as const).map(id=><div key={id}>
                      <img src={"/game/assets/fish/"+id+".png"} alt={FISH_MARKET[id].name}/>
                      <strong>{FISH_MARKET[id].name}</strong>
                      <small>Tertangkap {game.fishing.stats.caughtBySpecies[id]} kali · di tas {game.fishing.fish[id]}</small>
                    </div>)}
                  </div>
                </div>
              </>}
              {phoneTab === "map" && <>
                <div className="yzg-phone-card"><b>Lokasi kamu sekarang</b>
                  <p>{areaTitle(game.location)} · {START_LOCATION.village}, {START_LOCATION.district}<br/>{START_LOCATION.city}</p>
                  <div className="yzg-local-map yzg-master-minimap" aria-label="Denah jalur empat kawasan">
                    <div className={game.location==="pasar" ? "current" : ""}>Pasar Warga</div>
                    <div className={["field","home","shed"].includes(game.location) ? "current" : ""}>Kebun Yanzen</div>
                    <div className={game.location==="gang" ? "current" : ""}>Gang Pasirluyu</div>
                    <div className={game.location==="sungai" ? "current" : ""}>Bantaran Sungai</div>
                  </div>
                  <p>Saat ini kamu bisa menjelajahi Kebun Yanzen.</p>
                  <details className="yzg-road-closure-info">
                    <summary>{ROUTE_BARRIERS.length} jalan yang belum terbuka — lihat alasannya</summary>
                    {ROUTE_BARRIERS.map(b=><p key={b.id}><b>{b.label}</b>
                      <small>{AREAS[b.location].name} → {b.future}. {display(b.message)}</small></p>)}
                  </details>
                  {(["field","gang","pasar","sungai"] as const).map(id=><p key={id}><b>{id===game.location?"● ":"○ "}{AREAS[id].name}</b><small>{display(AREAS[id].description)}</small></p>)}
                  <small>Nama wilayah mengikuti Bandung. Jalan, kebun, dan tokoh di sini adalah bagian dari cerita.</small>
                </div>
                <WorldRegionDirectory/>
              </>}
            </div>
            <div className="yzg-phone-bottom"><button onClick={() => setPhoneTab("apps")} aria-label="Beranda YZ Phone">●</button></div>
            {resetOpen && <div className="yzg-reset-overlay" role="alertdialog" aria-modal="true"
              aria-labelledby="yzg-reset-title" aria-describedby="yzg-reset-description"
              onClick={event => { if (event.target === event.currentTarget && !resetBusy) setResetOpen(false); }}>
              <div className="yzg-reset-dialog">
                <h3 id="yzg-reset-title">Mulai lagi dari awal?</h3>
                <p id="yzg-reset-description">
                  Semua progres permainan akan hilang: hari bermain, kebun, uang, barang,
                  hubungan dengan warga, statistik, serta cerita dan misi yang sudah kamu jalani.
                </p>
                <p className="yzg-reset-warning">Progres yang direset tidak bisa dikembalikan. Akun untuk masuk tetap ada.</p>
                {resetError && <p role="alert" className="yzg-reset-error">{resetError}</p>}
                <div className="yzg-reset-actions">
                  <button type="button" autoFocus onClick={() => setResetOpen(false)} disabled={resetBusy}>Batal, simpan progres</button>
                  <button type="button" className="yzg-reset-confirm" onClick={() => void resetGame()}
                    disabled={resetBusy || saveStatus === "error"}>
                    {resetBusy ? "Mengulang permainan…" : "Ya, reset semua progres"}
                  </button>
                </div>
              </div>
            </div>}
          </section>
        </GameDialog>}
      </div>
      <div className="yzg-controls">
        <div className="yzg-action-context">
          {showHdWorld || inRoom ? <button type="button" className="yzg-context-button" onClick={action} disabled={controlsLocked} aria-keyshortcuts="E">
            <kbd>E</kbd><span>{actionLabel}</span>
          </button> : <span className="yzg-place-name">{areaTitle(game.location)}</span>}
        </div>
        {game.location==="field" && <div className="yzg-farm-guidance" aria-label="Panduan dan kondisi kebun">
          <div className="yzg-farm-counts">
            <strong>KEBUN</strong>
            <span>Siap panen {farming.ready}</span>
            <span>Perlu air {farming.needsWater}</span>
            <span>Sudah disiram {farming.watered}</span>
            <span>Siap tanam {farming.tilled}</span>
          </div>
        </div>}
        <div className="yzg-toolbelt" aria-label="Tas peralatan">
          <div className="yzg-tool-status" aria-live="polite">Alat di tangan: <strong>{toolName(game.equippedTool)}</strong>
            <small>Tas {game.carriedTools.length}/{bagCapacity(game.bagTier)} · Lv. {game.bagTier} · Q/R tukar</small></div>
          <div className="yzg-tool-switch">
            <button type="button" onClick={() => swapTool(-1)} disabled={controlsLocked||!game.carriedTools.length} aria-label="Alat sebelumnya" title="Alat sebelumnya · Q">‹</button>
            <button type="button" onClick={() => swapTool(1)} disabled={controlsLocked||!game.carriedTools.length} aria-label="Alat berikutnya" title="Alat berikutnya · R">›</button>
          </div>
          <div className="yzg-tools" role="toolbar" aria-label="Pilih alat yang dibawa">
            {game.carriedTools.length===0?<small>Tas kosong. Kunjungi gudang.</small>:game.carriedTools.map((id,index)=>
              <button key={id} type="button" className={game.equippedTool===id?"active":""} aria-label={"Pilih "+toolName(id)}
                aria-pressed={game.equippedTool===id} disabled={controlsLocked} onClick={()=>equip(id)}>
                <span>{index+1}</span>{toolName(id)}
              </button>)}
          </div>
        </div>
        <div className="yzg-buttons">
          <button onClick={() => void toggleFullscreen()} aria-pressed={fullscreen}>{fullscreen ? "Keluar layar penuh" : "Layar penuh"}<span className="yzg-key-tip"> · Alt+Enter</span></button>
          {screenError && <span role="alert">{screenError}</span>}
          <button aria-pressed={sound} onClick={() => { audio.toggle(!sound); setSound(!sound); }}>Suara {sound ? "aktif" : "mati"}</button>
          <button className="yzg-phone-trigger" onClick={togglePhone}>▣ YZ Phone {unread ? "•" : ""}</button>
          <button onClick={() => void persist(game)} disabled={saveStatus === "loading" || saveStatus === "error"}>☁ Simpan</button>
        </div>
      </div>
      <div className="yzg-touch">
        <div className="yzg-dpad" aria-label="Kontrol bergerak">
          <DirectionButton direction="up" label="Atas" symbol="▲" step={step} press={press} release={release} />
          <DirectionButton direction="left" label="Kiri" symbol="◀" step={step} press={press} release={release} />
          <DirectionButton direction="down" label="Bawah" symbol="▼" step={step} press={press} release={release} />
          <DirectionButton direction="right" label="Kanan" symbol="▶" step={step} press={press} release={release} />
        </div>
        <button className="yzg-run" aria-pressed={runMode} disabled={controlsLocked} onClick={() => setRunMode(value => !value)}>Lari</button>
        <button className="yzg-action" onClick={action} aria-label="Aksi" title={actionLabel}>A <small>{actionVerb}</small></button>
      </div>
      {saveStatus === "error" && <div className="yzg-error" role="alert">
        <b>{saveConflict ? "Konflik penyimpanan" : "Penyimpanan bermasalah"}</b><p>{errorText}</p>
        {saveConflict && <p>Perubahan yang belum tersimpan di tab ini akan hilang saat dimuat ulang.</p>}
        {!saveConflict && userId && <p>Progres sementara masih di layar. Coba simpan kembali sebelum menutup game.</p>}
        <button onClick={() => {
          if (saveConflict || !userId) { window.location.reload(); return; }
          saveLockedRef.current = false; setErrorText(""); void persist(game);
        }}>{saveConflict ? "Muat progres terbaru" : userId ? "Coba simpan kembali" : "Coba muat progres kembali"}</button>
      </div>}
    </section>
  </main>;
}
