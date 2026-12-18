import { useSyncExternalStore } from "react";
import { makeCode, newLobby, redactFor, reduce, uid } from "./engine";
import { connectNet, type NetConn, type NetStatus } from "./net";
import type { Action, AppState, TeamId } from "./types";

export interface Session {
  role: "none" | "single" | "host" | "client";
  code: string;
  myPlayerId: string;
  myName: string;
}

export interface Snap {
  app: AppState;
  session: Session;
  net: NetStatus;
  offset: number;
  /** کلاینت هنوز هیچ نمایی از میزبان دریافت نکرده است */
  waiting: boolean;
}

const KEY = "gyp.v1";
const EMPTY_SESSION: Session = { role: "none", code: "", myPlayerId: "", myName: "" };

function load(): { app: AppState; session: Session } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p?.session && p?.app) return p;
    }
  } catch {
    /* نادیده */
  }
  return { app: { lobby: null, game: null }, session: EMPTY_SESSION };
}

let snap: Snap = (() => {
  const l = load();
  const resumable = l.session.role !== "none" && l.app.lobby;
  return {
    app: resumable ? l.app : { lobby: null, game: null },
    session: resumable ? l.session : EMPTY_SESSION,
    net: "off",
    offset: 0,
    waiting: l.session.role === "client" && !l.app.lobby,
  } as Snap;
})();

const listeners = new Set<() => void>();
let conn: NetConn | null = null;
let publishTimer: ReturnType<typeof setTimeout> | null = null;
let joinTimer: ReturnType<typeof setInterval> | null = null;

function persist() {
  try {
    if (snap.session.role === "none") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ app: snap.app, session: snap.session }));
  } catch {
    /* نادیده */
  }
}

function set(patch: Partial<Snap>, save = true) {
  snap = { ...snap, ...patch };
  if (save) persist();
  listeners.forEach((l) => l());
}

export function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export const getSnap = () => snap;
export function useSnap(): Snap {
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}

/** زمان هم‌گام با میزبان */
export function syncedNow() {
  return Date.now() + snap.offset;
}

/* ------------------------------- توابع کمکی ------------------------------- */

export function myTeamOf(s: Snap): TeamId | null {
  return s.app.lobby?.players.find((p) => p.id === s.session.myPlayerId)?.team ?? null;
}
export const isController = (s: Snap) => s.session.role === "single" || s.session.role === "host";

/* ------------------------------- میزبان ------------------------------- */

function schedulePublish() {
  if (snap.session.role !== "host") return;
  if (publishTimer) return;
  publishTimer = setTimeout(() => {
    publishTimer = null;
    publishViews();
  }, 40);
}

function publishViews() {
  if (!conn || !snap.app.lobby) return;
  for (const p of snap.app.lobby.players) {
    if (p.id === snap.session.myPlayerId) continue;
    conn.sendView(p.id, redactFor(snap.app, p.team));
  }
}

function applyLocal(a: Action) {
  const next = reduce(snap.app, a);
  if (next === snap.app) return;
  set({ app: next });
  schedulePublish();
}

function clientAllowed(app: AppState, pid: string, a: Action): boolean {
  const p = app.lobby?.players.find((x) => x.id === pid);
  const g = app.game;
  if (!p || !p.team || !g) return false;
  switch (a.type) {
    case "card/use":
      return a.team === p.team;
    case "timer/start":
    case "timer/pause":
    case "timer/resume":
    case "empty/record":
      return g.turn === p.team;
    default:
      return false;
  }
}

function hostOnMessage(kind: "in" | "view", data: any) {
  if (kind !== "in" || !data) return;
  if (data.t === "join" && typeof data.pid === "string" && typeof data.name === "string") {
    const exists = snap.app.lobby?.players.some((p) => p.id === data.pid);
    applyLocal({ type: "lobby/addPlayer", id: data.pid, name: data.name });
    if (exists) schedulePublish();
  } else if (data.t === "act" && typeof data.pid === "string" && data.action) {
    if (clientAllowed(snap.app, data.pid, data.action as Action)) applyLocal(data.action as Action);
  }
}

function startHostNet() {
  conn?.close();
  conn = connectNet({
    code: snap.session.code,
    role: "host",
    pid: snap.session.myPlayerId,
    onStatus: (s) => {
      set({ net: s }, false);
      if (s === "online") schedulePublish();
    },
    onMessage: hostOnMessage,
  });
}

/* ------------------------------- کلاینت ------------------------------- */

function startClientNet() {
  conn?.close();
  if (joinTimer) clearInterval(joinTimer);
  const sendJoin = () => conn?.sendIn({ t: "join", pid: snap.session.myPlayerId, name: snap.session.myName });
  conn = connectNet({
    code: snap.session.code,
    role: "client",
    pid: snap.session.myPlayerId,
    onStatus: (s) => {
      set({ net: s }, false);
      if (s === "online") sendJoin();
    },
    onMessage: (kind, data) => {
      if (kind !== "view" || !data?.lobby) return;
      const off = data.game?.hostNow ? data.game.hostNow - Date.now() : snap.offset;
      set({ app: data as AppState, waiting: false, offset: off });
    },
  });
  // تا زمانی که میزبان پاسخ نداده، درخواست ورود تکرار می‌شود
  joinTimer = setInterval(() => {
    if (snap.waiting && snap.net === "online") sendJoin();
  }, 3500);
}

/* ------------------------------- API ------------------------------- */

export function createLobby(mode: "single" | "multi", hostName: string) {
  const code = makeCode();
  const lobby = newLobby(mode, code);
  const pid = uid("host");
  let app: AppState = { lobby, game: null };
  if (mode === "multi") app = reduce(app, { type: "lobby/addPlayer", id: pid, name: hostName || "میزبان", isHost: true });
  snap = {
    app,
    session: { role: mode === "single" ? "single" : "host", code, myPlayerId: pid, myName: hostName },
    net: "off",
    offset: 0,
    waiting: false,
  };
  persist();
  listeners.forEach((l) => l());
  if (mode === "multi") startHostNet();
}

export function joinLobby(code: string, name: string) {
  const pid = uid("c");
  snap = {
    app: { lobby: null, game: null },
    session: { role: "client", code: code.trim().toUpperCase(), myPlayerId: pid, myName: name },
    net: "off",
    offset: 0,
    waiting: true,
  };
  persist();
  listeners.forEach((l) => l());
  startClientNet();
}

export function leave() {
  conn?.close();
  conn = null;
  if (joinTimer) clearInterval(joinTimer);
  snap = { app: { lobby: null, game: null }, session: EMPTY_SESSION, net: "off", offset: 0, waiting: false };
  persist();
  listeners.forEach((l) => l());
}

export function dispatch(a: Action) {
  if (snap.session.role === "client") {
    conn?.sendIn({ t: "act", pid: snap.session.myPlayerId, action: a });
    return;
  }
  applyLocal(a);
}

/** بازیابی پس از بارگذاری مجدد صفحه */
export function resume() {
  if (snap.session.role === "host") startHostNet();
  else if (snap.session.role === "client") startClientNet();
}
