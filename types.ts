export type TeamId = "red" | "blue";

export type CardKey =
  | "antenna"
  | "duel"
  | "removeHand"
  | "emptyAgain"
  | "freeStone"
  | "arrowTwo"
  | "goldenChance"
  | "shield"
  | "extraMove"
  | "captainSwap"
  | "tacticalPause"
  | "saveEmpty"
  | "swap";

/** یک نمونه‌ی فیزیکی از کارت. key = hidden یعنی هویت کارت پنهان است. */
export interface CardInst {
  uid: string;
  key: CardKey | "hidden";
  /** تیمی که این کارت در ابتدا متعلق به مجموعه‌ی آن بوده است */
  origin: TeamId;
}

export interface Player {
  id: string;
  name: string;
  team: TeamId | null;
  isHost?: boolean;
}

export interface TeamInfo {
  name: string;
  color: string;
  captainId: string | null;
}

export interface Settings {
  timer: number;
  empties: number;
  scoring: boolean;
  winMode: "target" | "rounds";
  targetScore: number;
  maxRounds: number;
  catchPoints: number;
  roundPoints: number;
  emptiesOnMiss: "keep" | "reset";
  resetTimerOnMiss: boolean;
  refill: boolean;
  firstTurn: TeamId | "random";
}

export interface Lobby {
  code: string;
  mode: "single" | "multi";
  players: Player[];
  teams: Record<TeamId, TeamInfo>;
  settings: Settings;
}

export type TimerStatus = "idle" | "running" | "paused" | "tactical" | "ended";

export interface TimerState {
  status: TimerStatus;
  duration: number; // ثانیه
  remainingMs: number;
  endsAt: number;
  tacticalEndsAt: number;
}

export interface ActiveEffect {
  key: CardKey;
  team: TeamId;
  uid: string;
}

export interface HistoryItem {
  id: number;
  ts: number;
  round: number;
  kind: "card" | "blocked" | "round" | "empty" | "system";
  team?: TeamId;
  cardKey?: CardKey;
  text: string;
}

export interface GameEvent {
  id: number;
  kind: "card" | "blocked" | "turn" | "miss" | "win" | "info";
  team?: TeamId;
  cardKey?: CardKey;
  title: string;
  text: string;
  received?: { team: TeamId; key: CardKey | "hidden" };
}

export interface Game {
  phase: "playing" | "ended";
  round: number;
  turn: TeamId;
  scores: Record<TeamId, number>;
  hands: Record<TeamId, CardInst[]>;
  reserves: Record<TeamId, CardInst[]>;
  timer: TimerState;
  empties: { remaining: number; capacity: number };
  awaitingResult: boolean;
  active: ActiveEffect[];
  tacticalUsed: Record<TeamId, boolean>;
  decider: Record<TeamId, string | null>;
  activeIdx: Record<TeamId, number>;
  history: HistoryItem[];
  event: GameEvent | null;
  winner: TeamId | "draw" | null;
  seq: number;
  hostNow: number;
}

export interface AppState {
  lobby: Lobby | null;
  game: Game | null;
}

export type Action =
  | { type: "lobby/addPlayer"; id?: string; name: string; isHost?: boolean }
  | { type: "lobby/removePlayer"; id: string }
  | { type: "lobby/setTeam"; id: string; team: TeamId | null }
  | { type: "lobby/randomize" }
  | { type: "lobby/setCaptain"; team: TeamId; id: string }
  | { type: "lobby/teamInfo"; team: TeamId; name?: string; color?: string }
  | { type: "lobby/settings"; patch: Partial<Settings> }
  | { type: "game/start" }
  | { type: "game/stop" }
  | { type: "timer/start" }
  | { type: "timer/pause" }
  | { type: "timer/resume" }
  | { type: "timer/reset" }
  | { type: "timer/expire" }
  | { type: "timer/tacticalEnd" }
  | { type: "timer/duration"; sec: number }
  | { type: "attempt/end" }
  | { type: "empty/record" }
  | { type: "empty/adjust"; delta: number }
  | { type: "score/adjust"; team: TeamId; delta: number }
  | {
      type: "card/use";
      team: TeamId;
      uid: string;
      giveUid?: string;
      playerId?: string;
    }
  | { type: "round/result"; caught: boolean };

export const OTHER: Record<TeamId, TeamId> = { red: "blue", blue: "red" };
