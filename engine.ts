import { CARDS, CARD_MAP, HAND_SIZE } from "./cards";
import {
  OTHER,
  type Action,
  type ActiveEffect,
  type AppState,
  type CardInst,
  type CardKey,
  type Game,
  type HistoryItem,
  type Lobby,
  type Settings,
  type TeamId,
  type TimerState,
} from "./types";

export const MAX_PLAYERS = 20;
export const MIN_PLAYERS = 2;
export const TIMER_OPTIONS = [30, 45, 60, 90, 120];
export const EMPTY_CAP = 4;
export const TIME_CAP_MS = 70_000;
export const TACTICAL_MS = 8_000;

export const DEFAULT_SETTINGS: Settings = {
  timer: 60,
  empties: 3,
  scoring: true,
  winMode: "target",
  targetScore: 10,
  maxRounds: 10,
  catchPoints: 2,
  roundPoints: 1,
  emptiesOnMiss: "keep",
  resetTimerOnMiss: true,
  refill: false,
  firstTurn: "random",
};

/* ---------------------------------- تصادف ---------------------------------- */

export function randInt(n: number): number {
  if (n <= 1) return 0;
  const c: Crypto | undefined = (globalThis as { crypto?: Crypto }).crypto;
  if (c && c.getRandomValues) {
    const limit = Math.floor(0xffffffff / n) * n;
    const buf = new Uint32Array(1);
    for (;;) {
      c.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % n;
    }
  }
  return Math.floor(Math.random() * n);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function uid(prefix = "p"): string {
  return prefix + "_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_CHARS[randInt(CODE_CHARS.length)];
  return s;
}

/* ---------------------------------- کارت‌ها ---------------------------------- */

/** ۱۴ کارت اختصاصی یک تیم */
export function buildDeck(team: TeamId): CardInst[] {
  const deck: CardInst[] = [];
  for (const def of CARDS) {
    for (let i = 0; i < def.copies; i++) {
      deck.push({ uid: `${team}-${def.key}-${i}`, key: def.key, origin: team });
    }
  }
  return deck;
}

export function dealTeam(team: TeamId): { hand: CardInst[]; reserve: CardInst[] } {
  const d = shuffle(buildDeck(team));
  return { hand: d.slice(0, HAND_SIZE), reserve: d.slice(HAND_SIZE) };
}

/* ---------------------------------- لابی ---------------------------------- */

export function newLobby(mode: "single" | "multi", code: string): Lobby {
  return {
    code,
    mode,
    players: [],
    teams: {
      red: { name: "تیم قرمز", color: "#ef4444", captainId: null },
      blue: { name: "تیم آبی", color: "#3b82f6", captainId: null },
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function teamPlayers(lobby: Lobby, team: TeamId) {
  return lobby.players.filter((p) => p.team === team);
}

function fixCaptains(l: Lobby) {
  (["red", "blue"] as TeamId[]).forEach((t) => {
    const members = teamPlayers(l, t);
    const cap = l.teams[t].captainId;
    if (!cap || !members.some((m) => m.id === cap)) {
      l.teams[t].captainId = members[0]?.id ?? null;
    }
  });
}

function normalizeTeams(l: Lobby) {
  const un = shuffle(l.players.filter((p) => !p.team));
  for (const p of un) {
    const r = teamPlayers(l, "red").length;
    const b = teamPlayers(l, "blue").length;
    p.team = r < b ? "red" : b < r ? "blue" : randInt(2) ? "red" : "blue";
  }
  for (const t of ["red", "blue"] as TeamId[]) {
    if (teamPlayers(l, t).length === 0) {
      const o = teamPlayers(l, OTHER[t]);
      if (o.length >= 2) o[o.length - 1].team = t;
    }
  }
  fixCaptains(l);
}

/* ---------------------------------- تایمر ---------------------------------- */

export function freshTimer(duration: number): TimerState {
  return { status: "idle", duration, remainingMs: duration * 1000, endsAt: 0, tacticalEndsAt: 0 };
}

export function remainingMs(t: TimerState, now: number): number {
  if (t.status === "running") return Math.max(0, t.endsAt - now);
  return Math.max(0, t.remainingMs);
}

function setRemaining(t: TimerState, ms: number, now: number) {
  t.remainingMs = ms;
  if (t.status === "running") t.endsAt = now + ms;
}

/* ---------------------------------- کمکی‌ها ---------------------------------- */

export function hasActive(g: Game, team: TeamId, key: CardKey): boolean {
  return g.active.some((a) => a.team === team && a.key === key);
}
function removeActive(g: Game, team: TeamId, key: CardKey) {
  const i = g.active.findIndex((a) => a.team === team && a.key === key);
  if (i >= 0) g.active.splice(i, 1);
}
function countActive(g: Game, team: TeamId, key: CardKey) {
  return g.active.filter((a) => a.team === team && a.key === key).length;
}

function pushHistory(g: Game, item: Omit<HistoryItem, "id" | "ts" | "round">) {
  g.seq += 1;
  g.history.push({ ...item, id: g.seq, ts: Date.now(), round: g.round });
}
function setEvent(g: Game, e: Omit<NonNullable<Game["event"]>, "id">) {
  g.seq += 1;
  g.event = { ...e, id: g.seq };
}

export function deciderOf(app: AppState, team: TeamId): string | null {
  if (!app.lobby || !app.game) return null;
  return app.game.decider[team] ?? app.lobby.teams[team].captainId;
}

/** بازیکن فعال تیم (چرخشی میان اعضا) */
export function activePlayerOf(app: AppState, team: TeamId) {
  if (!app.lobby || !app.game) return null;
  const members = teamPlayers(app.lobby, team);
  if (!members.length) return null;
  const forced = app.game.decider[team];
  if (forced) return members.find((m) => m.id === forced) ?? members[0];
  return members[app.game.activeIdx[team] % members.length];
}

/* ---------------------------------- شروع بازی ---------------------------------- */

function startGame(lobby: Lobby): Game {
  const s = lobby.settings;
  const red = dealTeam("red");
  const blue = dealTeam("blue");
  const turn: TeamId = s.firstTurn === "random" ? (randInt(2) ? "red" : "blue") : s.firstTurn;
  const g: Game = {
    phase: "playing",
    round: 1,
    turn,
    scores: { red: 0, blue: 0 },
    hands: { red: red.hand, blue: blue.hand },
    reserves: { red: red.reserve, blue: blue.reserve },
    timer: freshTimer(s.timer),
    empties: { remaining: s.empties, capacity: s.empties },
    awaitingResult: false,
    active: [],
    tacticalUsed: { red: false, blue: false },
    decider: { red: null, blue: null },
    activeIdx: { red: 0, blue: 0 },
    history: [],
    event: null,
    winner: null,
    seq: 0,
    hostNow: Date.now(),
  };
  pushHistory(g, { kind: "system", text: `بازی شروع شد. نوبت ${lobby.teams[turn].name}.` });
  setEvent(g, {
    kind: "turn",
    team: turn,
    title: `نوبت ${lobby.teams[turn].name}`,
    text: "بازی آغاز شد؛ موفق باشید!",
  });
  return g;
}

/* ---------------------------------- شرایط استفاده ---------------------------------- */

export function canUse(app: AppState, team: TeamId, cardUid: string): { ok: boolean; reason: string } {
  const g = app.game;
  const l = app.lobby;
  const no = (reason: string) => ({ ok: false, reason });
  if (!g || !l) return no("بازی در جریان نیست.");
  if (g.phase !== "playing") return no("بازی به پایان رسیده است.");
  if (g.awaitingResult) return no("ابتدا باید نتیجه‌ی مرحله تعیین شود.");
  const card = g.hands[team].find((c) => c.uid === cardUid);
  if (!card || card.key === "hidden") return no("این کارت در دست تیم نیست.");
  const def = CARD_MAP[card.key];
  const guesser = g.turn === team;
  if (def.side === "guesser" && !guesser) return no("این کارت فقط برای تیم حدس‌زننده است.");
  if (def.side === "defender" && guesser) return no("این کارت فقط برای تیم مدافع است.");
  const now = Date.now();
  const opp = OTHER[team];
  switch (card.key) {
    case "emptyAgain":
      if (hasActive(g, team, "emptyAgain")) return no("یک خالی‌بازی رایگان از قبل فعال است.");
      break;
    case "freeStone":
      if (hasActive(g, team, "freeStone")) return no("این کارت در این مرحله فعال شده است.");
      break;
    case "goldenChance":
      if (g.timer.status === "ended") return no("زمان مرحله تمام شده است.");
      if (remainingMs(g.timer, now) >= TIME_CAP_MS) return no("زمان باقی‌مانده به سقف ۷۰ ثانیه رسیده است.");
      break;
    case "shield":
      if (hasActive(g, team, "shield")) return no("سپر تیم شما از قبل فعال است.");
      break;
    case "extraMove":
      if (g.timer.status !== "idle") return no("فقط پیش از شروع زمان مرحله قابل استفاده است.");
      if (hasActive(g, team, "extraMove")) return no("حرکت اضافه از قبل فعال است.");
      break;
    case "captainSwap":
      if (teamPlayers(l, team).length < 2) return no("تیم باید حداقل دو بازیکن داشته باشد.");
      break;
    case "tacticalPause":
      if (g.timer.status !== "running") return no("تایمر باید در حال اجرا باشد.");
      if (g.tacticalUsed[team]) return no("در هر مرحله فقط یک‌بار قابل استفاده است.");
      break;
    case "saveEmpty":
      if (g.empties.remaining >= EMPTY_CAP) return no("ظرفیت خالی‌بازی به سقف ۴ رسیده است.");
      break;
    case "swap":
      if (g.reserves[opp].length === 0) return no("دسته‌ی ذخیره‌ی تیم مقابل خالی است.");
      if (g.hands[team].length < 2) return no("برای تعویض باید کارت دیگری در دست داشته باشید.");
      break;
    default:
      break;
  }
  return { ok: true, reason: "" };
}

/* ---------------------------------- کاهنده ---------------------------------- */

function endAttempt(g: Game, now: number) {
  const t = g.timer;
  if (t.status === "running" || t.status === "tactical") {
    t.remainingMs = remainingMs(t, now);
  }
  t.status = "ended";
  g.awaitingResult = true;
}

function refillHand(g: Game, lobby: Lobby, team: TeamId) {
  if (!lobby.settings.refill) return;
  if (g.hands[team].length < HAND_SIZE && g.reserves[team].length) {
    const i = randInt(g.reserves[team].length);
    g.hands[team].push(g.reserves[team].splice(i, 1)[0]);
  }
}

export function reduce(app: AppState, a: Action): AppState {
  const now = Date.now();
  const d: AppState = structuredClone(app);
  const l = d.lobby;
  if (!l) return app;
  const g = d.game;

  /* ---- لابی ---- */
  switch (a.type) {
    case "lobby/addPlayer": {
      const name = a.name.trim().slice(0, 24);
      if (!name) return app;
      const id = a.id ?? uid("p");
      const ex = l.players.find((p) => p.id === id);
      if (ex) {
        ex.name = name;
        return d;
      }
      if (l.players.length >= MAX_PLAYERS) return app;
      l.players.push({ id, name, team: null, isHost: a.isHost });
      return d;
    }
    case "lobby/removePlayer": {
      if (g) return app;
      l.players = l.players.filter((p) => p.id !== a.id);
      fixCaptains(l);
      return d;
    }
    case "lobby/setTeam": {
      if (g) return app;
      const p = l.players.find((x) => x.id === a.id);
      if (!p) return app;
      p.team = a.team;
      fixCaptains(l);
      return d;
    }
    case "lobby/randomize": {
      if (g) return app;
      const sh = shuffle(l.players);
      let t: TeamId = randInt(2) ? "red" : "blue";
      sh.forEach((p) => {
        p.team = t;
        t = OTHER[t];
      });
      l.teams.red.captainId = null;
      l.teams.blue.captainId = null;
      fixCaptains(l);
      return d;
    }
    case "lobby/setCaptain": {
      if (g) return app;
      const p = l.players.find((x) => x.id === a.id);
      if (!p || p.team !== a.team) return app;
      l.teams[a.team].captainId = a.id;
      return d;
    }
    case "lobby/teamInfo": {
      if (a.name !== undefined) l.teams[a.team].name = a.name.trim().slice(0, 20) || l.teams[a.team].name;
      if (a.color) l.teams[a.team].color = a.color;
      return d;
    }
    case "lobby/settings": {
      l.settings = { ...l.settings, ...a.patch };
      const s = l.settings;
      s.empties = Math.min(EMPTY_CAP, Math.max(1, Math.round(s.empties)));
      s.targetScore = Math.max(1, Math.round(s.targetScore));
      s.maxRounds = Math.max(1, Math.round(s.maxRounds));
      s.catchPoints = Math.max(0, Math.round(s.catchPoints));
      s.roundPoints = Math.max(0, Math.round(s.roundPoints));
      return d;
    }
    case "game/start": {
      if (g && g.phase === "playing") return app;
      if (l.players.length < MIN_PLAYERS) return app;
      normalizeTeams(l);
      if (teamPlayers(l, "red").length < 1 || teamPlayers(l, "blue").length < 1) return app;
      d.game = startGame(l);
      return d;
    }
    case "game/stop": {
      d.game = null;
      return d;
    }
    default:
      break;
  }

  if (!g) return app;
  if (g.phase === "ended") return app;

  switch (a.type) {
    /* ---- تایمر ---- */
    case "timer/start": {
      if (g.awaitingResult || g.timer.status !== "idle") return app;
      g.timer.status = "running";
      g.timer.endsAt = now + g.timer.remainingMs;
      return d;
    }
    case "timer/pause": {
      if (g.timer.status !== "running") return app;
      g.timer.remainingMs = remainingMs(g.timer, now);
      g.timer.status = "paused";
      return d;
    }
    case "timer/resume": {
      if (g.timer.status !== "paused") return app;
      g.timer.status = "running";
      g.timer.endsAt = now + g.timer.remainingMs;
      return d;
    }
    case "timer/reset": {
      if (g.awaitingResult || g.timer.status === "tactical") return app;
      g.timer = freshTimer(g.timer.duration);
      return d;
    }
    case "timer/duration": {
      if (g.awaitingResult) return app;
      g.timer.duration = a.sec;
      if (g.timer.status === "idle") g.timer.remainingMs = a.sec * 1000;
      l.settings.timer = a.sec;
      return d;
    }
    case "timer/expire": {
      if (g.timer.status !== "running" || g.timer.endsAt - now > 300) return app;
      g.timer.remainingMs = 0;
      g.timer.status = "ended";
      g.awaitingResult = true;
      return d;
    }
    case "timer/tacticalEnd": {
      if (g.timer.status !== "tactical" || g.timer.tacticalEndsAt - now > 300) return app;
      g.timer.status = "running";
      g.timer.endsAt = now + g.timer.remainingMs;
      return d;
    }
    case "attempt/end": {
      if (g.awaitingResult) return app;
      endAttempt(g, now);
      return d;
    }

    /* ---- خالی‌بازی ---- */
    case "empty/record": {
      if (g.awaitingResult || g.empties.remaining <= 0) return app;
      const team = g.turn;
      if (hasActive(g, team, "emptyAgain")) {
        removeActive(g, team, "emptyAgain");
        pushHistory(g, {
          kind: "empty",
          team,
          text: `خالی‌بازی رایگان (کارت خالی‌بازی مجدد) برای ${l.teams[team].name} ثبت شد. باقی‌مانده: ${g.empties.remaining} از ${g.empties.capacity}.`,
        });
      } else {
        g.empties.remaining -= 1;
        pushHistory(g, {
          kind: "empty",
          team,
          text: `خالی‌بازی برای ${l.teams[team].name} ثبت شد. باقی‌مانده: ${g.empties.remaining} از ${g.empties.capacity}.`,
        });
      }
      return d;
    }
    case "empty/adjust": {
      const v = Math.min(EMPTY_CAP, Math.max(0, g.empties.remaining + a.delta));
      if (v === g.empties.remaining) return app;
      g.empties.remaining = v;
      g.empties.capacity = Math.max(g.empties.capacity, v);
      pushHistory(g, { kind: "system", text: `میزبان شمارنده‌ی خالی‌بازی را به ${v} تغییر داد.` });
      return d;
    }
    case "score/adjust": {
      g.scores[a.team] = Math.max(0, g.scores[a.team] + a.delta);
      pushHistory(g, {
        kind: "system",
        team: a.team,
        text: `میزبان امتیاز ${l.teams[a.team].name} را به ${g.scores[a.team]} تغییر داد.`,
      });
      return d;
    }

    /* ---- کارت‌ها ---- */
    case "card/use": {
      const chk = canUse(d, a.team, a.uid);
      if (!chk.ok) return app;
      const team = a.team;
      const opp = OTHER[team];
      const hand = g.hands[team];
      const idx = hand.findIndex((c) => c.uid === a.uid);
      const card = hand[idx];
      if (card.key === "hidden") return app;
      const key = card.key;
      const def = CARD_MAP[key];
      const tn = l.teams[team].name;

      // اعتبارسنجی پیش‌نیازهای انتخابی
      if (key === "swap") {
        if (!a.giveUid || a.giveUid === a.uid || !hand.some((c) => c.uid === a.giveUid)) return app;
      }
      if (key === "captainSwap") {
        const cur = g.decider[team] ?? l.teams[team].captainId;
        const target = l.players.find((p) => p.id === a.playerId);
        if (!target || target.team !== team || target.id === cur) return app;
      }

      hand.splice(idx, 1);

      // سپر حریف
      if (key !== "shield" && hasActive(g, opp, "shield")) {
        removeActive(g, opp, "shield");
        pushHistory(g, {
          kind: "blocked",
          team,
          cardKey: key,
          text: `${tn} کارت «${def.name}» را بازی کرد، اما سپر ${l.teams[opp].name} اثر آن را پیش از اجرا خنثی کرد.`,
        });
        setEvent(g, {
          kind: "blocked",
          team: opp,
          cardKey: key,
          title: "سپر فعال شد!",
          text: `اثر کارت «${def.name}» خنثی شد.`,
        });
        refillHand(g, l, team);
        return d;
      }

      let text = `${tn} کارت «${def.name}» را بازی کرد. ${def.done}`;
      let received: { team: TeamId; key: CardKey | "hidden" } | undefined;
      const addActive = () => g.active.push({ key, team, uid: card.uid } as ActiveEffect);

      switch (key) {
        case "antenna":
        case "duel":
        case "removeHand":
        case "emptyAgain":
        case "freeStone":
        case "arrowTwo":
        case "shield":
        case "extraMove":
          addActive();
          break;
        case "goldenChance": {
          const r = remainingMs(g.timer, now);
          setRemaining(g.timer, Math.min(TIME_CAP_MS, r + 10_000), now);
          break;
        }
        case "captainSwap": {
          g.decider[team] = a.playerId!;
          const p = l.players.find((x) => x.id === a.playerId);
          text += ` بازیکن تصمیم‌گیرنده: ${p?.name ?? ""}.`;
          addActive();
          break;
        }
        case "tacticalPause": {
          g.timer.remainingMs = remainingMs(g.timer, now);
          g.timer.status = "tactical";
          g.timer.tacticalEndsAt = now + TACTICAL_MS;
          g.tacticalUsed[team] = true;
          break;
        }
        case "saveEmpty": {
          g.empties.remaining = Math.min(EMPTY_CAP, g.empties.remaining + 1);
          g.empties.capacity = Math.max(g.empties.capacity, g.empties.remaining);
          text += ` خالی‌بازی باقی‌مانده: ${g.empties.remaining} از ${g.empties.capacity}.`;
          break;
        }
        case "swap": {
          const give = hand.splice(
            hand.findIndex((c) => c.uid === a.giveUid),
            1
          )[0];
          const ri = randInt(g.reserves[opp].length);
          const got = g.reserves[opp].splice(ri, 1)[0];
          g.reserves[opp].push(give);
          hand.push(got);
          received = { team, key: got.key };
          text = `${tn} کارت «جابجایی» را بازی کرد: یک کارت از دست خود را با یک کارت تصادفی از دسته‌ی ذخیره‌ی ${l.teams[opp].name} عوض کرد.`;
          break;
        }
        default:
          break;
      }

      pushHistory(g, { kind: "card", team, cardKey: key, text });
      setEvent(g, { kind: "card", team, cardKey: key, title: def.name, text: def.done, received });
      refillHand(g, l, team);
      return d;
    }

    /* ---- نتیجه‌ی مرحله ---- */
    case "round/result": {
      if (!g.awaitingResult) return app;
      const s = l.settings;
      const guesser = g.turn;
      const defender = OTHER[guesser];
      let gain = "";
      if (a.caught) {
        const bonus = countActive(g, guesser, "arrowTwo");
        if (s.scoring) {
          const pts = s.catchPoints + bonus;
          g.scores[guesser] += pts;
          gain = ` (+${pts} امتیاز${bonus ? ` شامل ${bonus} جایزه‌ی «یک تیر و دو نشان»` : ""})`;
        }
        pushHistory(g, {
          kind: "round",
          team: guesser,
          text: `مرحله ${g.round}: ${l.teams[guesser].name} گل را گرفت${gain}. نوبت به ${l.teams[defender].name} منتقل شد.`,
        });
      } else {
        if (s.scoring) {
          if (hasActive(g, guesser, "freeStone")) {
            gain = " (کارت «سنگ مفت، گنجشک مفت» جریمه را لغو کرد)";
          } else {
            g.scores[defender] += s.roundPoints;
            gain = ` (+${s.roundPoints} امتیاز برای ${l.teams[defender].name})`;
          }
        }
        pushHistory(g, {
          kind: "round",
          team: guesser,
          text: `مرحله ${g.round}: ${l.teams[guesser].name} گل را نگرفت${gain}. نوبت همان تیم می‌ماند.`,
        });
      }

      // پایان بازی؟
      let winner: Game["winner"] = null;
      if (s.scoring) {
        const { red, blue } = g.scores;
        if (s.winMode === "target") {
          if (red >= s.targetScore || blue >= s.targetScore) {
            winner = red === blue ? null : red > blue ? "red" : "blue";
          }
        } else if (g.round >= s.maxRounds && red !== blue) {
          winner = red > blue ? "red" : "blue";
        }
      }

      const prevRemaining = remainingMs(g.timer, now);
      g.activeIdx[guesser] += 1;
      g.active = [];
      g.tacticalUsed = { red: false, blue: false };
      g.decider = { red: null, blue: null };
      g.awaitingResult = false;
      g.round += 1;

      if (a.caught) {
        g.turn = defender;
        g.empties = { remaining: s.empties, capacity: s.empties };
        g.timer = freshTimer(g.timer.duration);
      } else {
        if (s.emptiesOnMiss === "reset") g.empties = { remaining: s.empties, capacity: s.empties };
        g.timer = freshTimer(g.timer.duration);
        if (!s.resetTimerOnMiss && prevRemaining > 0) g.timer.remainingMs = prevRemaining;
      }

      if (winner) {
        g.phase = "ended";
        g.winner = winner;
        pushHistory(g, { kind: "system", team: winner, text: `بازی تمام شد. برنده: ${l.teams[winner].name}.` });
        setEvent(g, {
          kind: "win",
          team: winner,
          title: `${l.teams[winner].name} برنده شد!`,
          text: `امتیاز نهایی ${g.scores.red} - ${g.scores.blue}`,
        });
      } else if (a.caught) {
        setEvent(g, {
          kind: "turn",
          team: g.turn,
          title: `نوبت ${l.teams[g.turn].name}`,
          text: `${l.teams[guesser].name} گل را گرفت؛ نقش‌ها عوض شد.`,
        });
      } else {
        setEvent(g, {
          kind: "miss",
          team: guesser,
          title: "گل گرفته نشد",
          text: `نوبت همچنان با ${l.teams[guesser].name} است.`,
        });
      }
      return d;
    }
    default:
      return app;
  }
}

/* ---------------------------------- پنهان‌سازی اطلاعات ---------------------------------- */

const HIDDEN = (team: TeamId, n: number): CardInst => ({ uid: `h-${team}-${n}`, key: "hidden", origin: team });

/**
 * نمای امن برای یک بازیکن: دست تیم مقابل و همه‌ی دسته‌های ذخیره پنهان می‌شوند.
 */
export function redactFor(app: AppState, team: TeamId | null): AppState {
  const d: AppState = structuredClone(app);
  if (!d.game) return d;
  const g = d.game;
  g.hostNow = Date.now();
  (["red", "blue"] as TeamId[]).forEach((t) => {
    if (t !== team) g.hands[t] = g.hands[t].map((_, i) => HIDDEN(t, i));
    g.reserves[t] = g.reserves[t].map((_, i) => HIDDEN(t, 100 + i));
  });
  if (g.event?.received && g.event.received.team !== team) {
    g.event.received = { team: g.event.received.team, key: "hidden" };
  }
  return d;
}
