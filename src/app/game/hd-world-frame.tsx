"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { fieldActors, hdResidents, type FieldActor } from "@/lib/game/hd-residents";
import { warungCounterStaffed, type GameState, type HdPosition, type Direction as HdDirection } from "@/lib/game/model";

import type { FishingPhase } from "@/lib/game/fishing-session";
import type { FishingOutcome, RiverFishId } from "@/lib/game/model";

const CHANNEL = "yz-farm-life-hd-runtime";

export type HdRuntimeSnapshot = { position: HdPosition; hint: string };
export type HdRuntimeAction =
  | { action:"resident"; id:FieldActor; position:HdPosition }
  | { action: "farm"; command: "hoe" | "plant" | "water" | "harvest"; tile: { x: number; y: number }; direction: HdDirection; position: HdPosition }
  | { action: "poultry"; command: "feed" | "collect"; position: HdPosition }
  | { action: "fish" | "nursery"; position: HdPosition }
  | { action: "warung"; position: HdPosition }
  | { action: "irrigate"; position: HdPosition }
  | { action: "enter-home"; position: HdPosition }
  | { action: "enter-shed"; position: HdPosition };

export type HdWorldHandle = {
  animate(key:string):void;
  move(direction: HdDirection, pressed: boolean): void;
  step(direction: HdDirection): void;
  action(): void;
  setTool(tool: string | null): void;
  setRun(enabled: boolean): void;
};

type Props = {
  motionQa:boolean;
  activityId?:string;
  game: GameState;
  paused: boolean;
  fishingPhase?: FishingPhase;
  fishingNotice: {outcome:FishingOutcome;species?:RiverFishId} | null;
  onFishingInput(cancel:boolean):void;
  selectedTool: string | null;
  onReady(): void;
  onSnapshot(snapshot: HdRuntimeSnapshot): void;
  onAction(action: HdRuntimeAction): void;
  onOpenPhone(): void;
  onError(message: string): void;
};

type InboundMessage =
  | { channel: string; type: "ready" }
  | { channel: string; type: "snapshot"; snapshot?: unknown }
  | { channel: string; type: "action"; payload?: unknown }
  | { channel: string; type: "fishing-input"; cancel?: boolean }
  | { channel: string; type: "open-phone" }
  | { channel: string; type: "blocked"; message?: unknown }
  | { channel: string; type: "asset-request"; requestId?: unknown; group?: unknown; path?: unknown };

const directionSet = new Set<HdDirection>(["up", "down", "left", "right"]);

function validPosition(value: unknown): value is HdPosition {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const position = value as Partial<HdPosition>;
  return typeof position.x === "number" && Number.isFinite(position.x) && position.x >= 0 && position.x < 48 &&
    typeof position.y === "number" && Number.isFinite(position.y) && position.y >= 0 && position.y < 24 &&
    directionSet.has(position.dir as HdDirection);
}

function toLabState(game: GameState,motionQa:boolean) {
  return {
    position: game.hdPosition ?? { x: 9, y: 6, dir: "down" as const },
    residents:motionQa ? hdResidents(game) : undefined,
    tool: game.equippedTool,
    day: game.day,
    seeds: game.seeds,
    harvested: game.harvested,
    irrigation: game.irrigationOpen === true,
    warungStaffed: warungCounterStaffed(game.minutes),
    canonicalPlots: game.plots.map(plot => ({
      x: plot.x,
      y: plot.y,
      stage: plot.stage,
      watered: plot.watered,
      harvests: plot.harvests ?? 0,
    })),
  };
}

export const HdWorldFrame = forwardRef<HdWorldHandle, Props>(function HdWorldFrame(
  { game, motionQa, activityId, paused, fishingPhase, fishingNotice, onFishingInput, selectedTool, onReady, onSnapshot, onAction, onOpenPhone, onError },
  forwardedRef,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const onReadyRef = useRef(onReady);
  const onSnapshotRef = useRef(onSnapshot);
  const onFishingInputRef = useRef(onFishingInput);
  useEffect(() => { onFishingInputRef.current = onFishingInput; }, [onFishingInput]);
  const onActionRef = useRef(onAction);
  const onOpenPhoneRef = useRef(onOpenPhone);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);
  useEffect(() => { onSnapshotRef.current = onSnapshot; }, [onSnapshot]);
  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  useEffect(() => { onOpenPhoneRef.current = onOpenPhone; }, [onOpenPhone]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const post = useCallback((message: Record<string, unknown>) => {
    const child = iframeRef.current?.contentWindow;
    if (!child || typeof window === "undefined") return;
    // The frame has an opaque origin (sandbox without allow-same-origin).
    child.postMessage({ channel: CHANNEL, ...message }, "*");
  }, []);

  useImperativeHandle(forwardedRef, () => ({
    animate(key){ post({type:"animate",key}); },
    move(direction, pressed) {
      if (!directionSet.has(direction)) return;
      post({ type: "input", phase: pressed ? "down" : "up", direction });
    },
    step(direction) {
      if (!directionSet.has(direction)) return;
      post({ type: "step", direction });
    },
    action() {
      post({ type: "action" });
    },
    setTool(tool) {
      post({ type: "tool", tool: tool === "water" ? "water" : tool === "hoe" ? "hoe" : "hand" });
    },
    setRun(enabled) {
      post({ type: "run", enabled });
    },
  }), [post]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (!readyRef.current) onErrorRef.current("Kebun HD belum merespons. Periksa koneksi lalu coba lagi.");
    }, 45000);
    const receive = async (event: MessageEvent<InboundMessage>) => {
      if (event.origin !== "null" || event.source !== iframeRef.current?.contentWindow) return;
      const message = event.data;
      if (!message || message.channel !== CHANNEL || typeof message.type !== "string") return;
      if (message.type === "asset-request") {
        const source = event.source as WindowProxy | null;
        const requestId = message.requestId;
        const group = message.group;
        const path = message.path;
        if (!source || typeof requestId !== "string" || !/^\d{1,12}$/.test(requestId) ||
            typeof group !== "string" || !["motion", "characters", "codex", "environment", "frames", "irrigation", "procedural"].includes(group) ||
            typeof path !== "string" || path.length > 180 || !/^[A-Za-z0-9_.\/-]+$/.test(path) ||
            path.split("/").some(part => !part || part === "." || part === "..")) return;
        if (group === "motion" && (!motionQa || !/^(index\.json|[A-Za-z0-9-]+\.png)$/.test(path))) return;
        if (group === "characters" && path !== "C08/idle/south/warung-counter.png") return;
        try {
          const response = await fetch(`/game/hd-psl02/assets/${group}/${path}`, {
            cache: "no-cache", credentials: "omit", redirect: "error",
          });
          if (!response.ok) throw new Error("asset response failed");
          const declaredLength = Number(response.headers.get("content-length") ?? 0);
          if (declaredLength > 4 * 1024 * 1024) throw new Error("asset exceeds transfer limit");
          const bytes = await response.arrayBuffer();
          if (!bytes.byteLength || bytes.byteLength > 4 * 1024 * 1024) throw new Error("asset exceeds transfer limit");
          source.postMessage({ channel: CHANNEL, type: "asset-response", requestId, bytes }, "*", [bytes]);
        } catch {
          source.postMessage({ channel: CHANNEL, type: "asset-response", requestId, error: "Aset HD tidak dapat dimuat." }, "*");
        }
        return;
      }
      if (message.type === "ready") {
        readyRef.current = true;
        setReady(true);
        onReadyRef.current();
        return;
      }
      if (message.type === "blocked") {
        onErrorRef.current(typeof message.message === "string" ? message.message : "Aset HD belum berhasil dimuat.");
        return;
      }
      if (!readyRef.current) return;
      if (message.type === "snapshot") {
        const snapshot = message.snapshot as { position?: unknown; hint?: unknown } | null;
        if (snapshot && validPosition(snapshot.position)) onSnapshotRef.current({ position: snapshot.position, hint: typeof snapshot.hint==="string" ? snapshot.hint : "" });
      } else if (message.type === "action") {
        const payload = message.payload as HdRuntimeAction | null;
        if (payload && typeof payload === "object" && "position" in payload && validPosition(payload.position) &&
            ((payload.action === "resident" && motionQa && fieldActors.includes(payload.id)) ||
             (payload.action === "farm" && ["hoe", "plant", "water", "harvest"].includes(payload.command) &&
              Number.isInteger(payload.tile?.x) && Number.isInteger(payload.tile?.y) && directionSet.has(payload.direction)) ||
             (payload.action === "poultry" && ["feed", "collect"].includes(payload.command)) ||
             payload.action === "warung" || payload.action === "nursery" || payload.action === "fish" ||
             payload.action === "irrigate" || payload.action === "enter-home" || payload.action === "enter-shed")) {
          onActionRef.current(payload);
        }
      } else if (message.type === "fishing-input" && typeof message.cancel === "boolean") {
        onFishingInputRef.current(message.cancel);
      } else if (message.type === "open-phone") {
        onOpenPhoneRef.current();
      }
    };
    window.addEventListener("message", receive);
    return () => { window.clearTimeout(timeout); window.removeEventListener("message", receive); };
  }, [motionQa]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "sync", state: toLabState(game,motionQa) });
  }, [ready, game, post, motionQa]);

  useEffect(()=>{
    if(ready && motionQa && activityId)post({type:"animate",key:activityId});
  },[ready,motionQa,activityId,post]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "tool", tool: selectedTool === "water" ? "water" : selectedTool === "hoe" ? "hoe" : "hand" });
  }, [ready, selectedTool, post]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "pause", paused });
  }, [ready, paused, post]);

  useEffect(() => {
    if (!ready) return;
    post({type:"fishing", phase:fishingPhase, outcome:fishingNotice?.outcome, species:fishingNotice?.species});
  }, [ready, fishingPhase, fishingNotice, post]);

  const style: CSSProperties = { border: 0, display: "block", width: "100%", height: "100%", background: "transparent" };
  return (
    <iframe
      ref={iframeRef}
      className="yzg-hd-world-frame"
      src="/game/hd-psl02/index.html?embedded=1&view=hd-only"
      title="Kebun Yanzen HD"
      aria-label="Peta HD Kebun Yanzen"
      data-runtime-ready={ready ? "true" : "false"}
      allow="fullscreen"
      referrerPolicy="same-origin"
      sandbox="allow-scripts"
      style={style}
      onError={() => onErrorRef.current("Peta HD tidak dapat dibuka.")}
    />
  );
});
