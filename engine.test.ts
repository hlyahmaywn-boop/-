import assert from "node:assert/strict";
import { buildDeck, canUse, dealTeam, newLobby, reduce, redactFor, remainingMs } from "../src/game/engine";
import { CARDS, DECK_SIZE } from "../src/game/cards";
import type { Action, AppState, CardKey, TeamId } from "../src/game/types";

let passed = 0;
function t(name: string, fn: () => void) {
  fn();
  passed++;
  console.log("  ✓", name);
}

function setup(): AppState {
  let s: AppState = { lobby: newLobby("single", "ABC234"), game: null };
  for (const n of ["علی", "رضا", "مریم", "سارا"]) s = reduce(s, { type: "lobby/addPlayer", name: n });
  s = reduce(s, { type: "lobby/randomize" });
  s = reduce(s, { type: "game/start" });
  return s;
}
function give(s: AppState, team: TeamId, key: CardKey): AppState {
  // کارت موردنظر را (برای تست) از دسته به دست منتقل می‌کند
  const d = structuredClone(s);
  const g = d.game!;
  let c = g.hands[team].find((x) => x.key === key);
  if (c) return d;
  const ri = g.reserves[team].findIndex((x) => x.key === key);
  c = g.reserves[team].splice(ri, 1)[0];
  const out = g.hands[team].pop()!;
  g.reserves[team].push(out);
  g.hands[team].push(c);
  return d;
}
const uidOf = (s: AppState, team: TeamId, key: CardKey) => s.game!.hands[team].find((c) => c.key === key)!.uid;
const use = (s: AppState, team: TeamId, key: CardKey, extra: Partial<Action> = {}) =>
  reduce(s, { type: "card/use", team, uid: uidOf(s, team, key), ...extra } as Action);

console.log("کارت‌ها و توزیع");
t("۱۴ کارت برای هر تیم", () => {
  assert.equal(DECK_SIZE, 14);
  assert.equal(CARDS.length, 13); // ۱۳ نوع (یک تیر و دو نشان دو نسخه)
  assert.equal(buildDeck("red").length, 14);
  assert.equal(buildDeck("blue").length, 14);
  assert.equal(buildDeck("red").filter((c) => c.key === "arrowTwo").length, 2);
  assert.equal(buildDeck("red").filter((c) => c.key === "swap").length, 1);
  assert.equal(CARDS.length + 1, 14);
});
t("۴ کارت در دست و ۱۰ کارت در ذخیره، بدون تکرار", () => {
  for (let i = 0; i < 200; i++) {
    const { hand, reserve } = dealTeam("red");
    assert.equal(hand.length, 4);
    assert.equal(reserve.length, 10);
    assert.equal(new Set([...hand, ...reserve].map((c) => c.uid)).size, 14);
  }
});
t("توزیع منصفانه: احتمال هر کارت در دست ≈ ۴/۱۴ برای هر دو تیم", () => {
  const N = 14000;
  const cnt: Record<TeamId, number> = { red: 0, blue: 0 };
  for (let i = 0; i < N; i++) {
    (["red", "blue"] as TeamId[]).forEach((tm) => {
      if (dealTeam(tm).hand.some((c) => c.key === "swap")) cnt[tm]++;
    });
  }
  const p = 4 / 14;
  for (const tm of ["red", "blue"] as TeamId[]) assert.ok(Math.abs(cnt[tm] / N - p) < 0.02, `${tm}: ${cnt[tm] / N}`);
});
t("بازی: دو دست مستقل ۴ تایی و ۱۰ ذخیره برای هر تیم", () => {
  const s = setup();
  const g = s.game!;
  for (const tm of ["red", "blue"] as TeamId[]) {
    assert.equal(g.hands[tm].length, 4);
    assert.equal(g.reserves[tm].length, 10);
    assert.ok(g.hands[tm].every((c) => c.origin === tm));
  }
  assert.equal(g.empties.remaining, 3);
  assert.equal(g.timer.remainingMs, 60000);
});
t("پنهان‌سازی: دست حریف و دسته‌های ذخیره دیده نمی‌شوند", () => {
  const s = setup();
  const v = redactFor(s, "red");
  assert.ok(v.game!.hands.red.every((c) => c.key !== "hidden"));
  assert.ok(v.game!.hands.blue.every((c) => c.key === "hidden"));
  assert.ok(v.game!.reserves.red.every((c) => c.key === "hidden"));
  assert.ok(v.game!.reserves.blue.every((c) => c.key === "hidden"));
  assert.equal(v.game!.reserves.blue.length, 10);
  const json = JSON.stringify(v.game);
  for (const c of s.game!.hands.blue) assert.ok(!json.includes(c.uid), "uid حریف نباید درز کند");
});

console.log("کارت جابجایی");
t("جابجایی درست کار می‌کند", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = give(s, team, "swap");
  const g0 = s.game!;
  const give0 = g0.hands[team].find((c) => c.key !== "swap")!;
  const oppHand0 = g0.hands[opp].map((c) => c.uid).sort();
  const oppReserveUids0 = new Set(g0.reserves[opp].map((c) => c.uid));
  const s2 = use(s, team, "swap", { giveUid: give0.uid });
  const g = s2.game!;
  assert.ok(g !== g0);
  assert.equal(g.hands[team].some((c) => c.key === "swap"), false, "کارت جابجایی مصرف شود");
  assert.equal(g.hands[team].some((c) => c.uid === give0.uid), false, "کارت داده‌شده خارج شود");
  assert.equal(g.hands[team].length, 3);
  assert.equal(g.reserves[opp].length, 10);
  assert.ok(g.reserves[opp].some((c) => c.uid === give0.uid), "کارت وارد دسته ذخیره حریف شود");
  const got = g.hands[team].filter((c) => oppReserveUids0.has(c.uid));
  assert.equal(got.length, 1, "یک کارت از ذخیره حریف دریافت شود");
  assert.deepEqual(g.hands[opp].map((c) => c.uid).sort(), oppHand0, "دست حریف دست‌نخورده");
  assert.equal(g.history.at(-1)!.cardKey, "swap");
  assert.ok(!g.history.at(-1)!.text.includes(give0.uid));
  // کارت دریافتی برای حریف پنهان
  const v = redactFor(s2, opp);
  assert.equal(v.game!.event!.received!.key, "hidden");
  const mine = redactFor(s2, team);
  assert.notEqual(mine.game!.event!.received!.key, "hidden");
});
t("جابجایی با دسته ذخیره خالی ممکن نیست", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = give(s, team, "swap");
  s.game!.reserves[opp] = [];
  assert.equal(canUse(s, team, uidOf(s, team, "swap")).ok, false);
});
t("جابجایی بدون انتخاب کارت اعمال نمی‌شود", () => {
  let s = setup();
  const team = s.game!.turn;
  s = give(s, team, "swap");
  const s2 = use(s, team, "swap", {});
  assert.equal(s2, s);
});

console.log("کارت‌های دیگر");
t("فرصت طلایی: +۱۰ ثانیه با سقف ۷۰", () => {
  let s = setup();
  const team = s.game!.turn;
  s = give(s, team, "goldenChance");
  s = reduce(s, { type: "timer/start" });
  assert.equal(canUse(s, team, uidOf(s, team, "goldenChance")).ok, true);
  const s2 = use(s, team, "goldenChance");
  const r = remainingMs(s2.game!.timer, Date.now());
  assert.ok(r > 69000 && r <= 70000, String(r));
  // سقف: وقتی زمان باقی‌مانده ≥ ۷۰ ثانیه است کارت قابل استفاده نیست
  let s3 = reduce(setup(), { type: "timer/duration", sec: 90 });
  const tm = s3.game!.turn;
  s3 = give(s3, tm, "goldenChance");
  assert.equal(canUse(s3, tm, uidOf(s3, tm, "goldenChance")).ok, false);
});
t("ذخیره خالی‌بازی با سقف ۴", () => {
  let s = setup();
  const team = s.game!.turn;
  s = give(s, team, "saveEmpty");
  s = use(s, team, "saveEmpty");
  assert.equal(s.game!.empties.remaining, 4);
  assert.equal(s.game!.empties.capacity, 4);
  assert.equal(s.game!.hands[team].some((c) => c.key === "saveEmpty"), false);
});
t("سپر کارت حریف را خنثی می‌کند", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = give(s, opp, "shield");
  s = give(s, team, "saveEmpty");
  s = use(s, opp, "shield");
  assert.ok(s.game!.active.some((a) => a.key === "shield" && a.team === opp));
  const before = s.game!.empties.remaining;
  s = use(s, team, "saveEmpty");
  assert.equal(s.game!.empties.remaining, before, "اثر خنثی شود");
  assert.equal(s.game!.active.some((a) => a.key === "shield"), false);
  assert.equal(s.game!.history.at(-1)!.kind, "blocked");
  assert.equal(s.game!.hands[team].some((c) => c.key === "saveEmpty"), false, "کارت مصرف شود");
});
t("مکث تاکتیکی ۸ ثانیه و یک‌بار", () => {
  let s = setup();
  const team = s.game!.turn;
  s = give(s, team, "tacticalPause");
  assert.equal(canUse(s, team, uidOf(s, team, "tacticalPause")).ok, false, "تایمر نایستاده");
  s = reduce(s, { type: "timer/start" });
  s = use(s, team, "tacticalPause");
  assert.equal(s.game!.timer.status, "tactical");
  assert.equal(s.game!.tacticalUsed[team], true);
});
t("حرکت اضافه فقط برای مدافع و پیش از شروع", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = give(s, opp, "extraMove");
  s = give(s, team, "extraMove");
  assert.equal(canUse(s, team, uidOf(s, team, "extraMove")).ok, false);
  assert.equal(canUse(s, opp, uidOf(s, opp, "extraMove")).ok, true);
  const s2 = reduce(s, { type: "timer/start" });
  assert.equal(canUse(s2, opp, uidOf(s2, opp, "extraMove")).ok, false);
});
t("تعویض کاپیتان", () => {
  let s = setup();
  const team = s.game!.turn;
  s = give(s, team, "captainSwap");
  const cap = s.lobby!.teams[team].captainId;
  const other = s.lobby!.players.find((p) => p.team === team && p.id !== cap)!;
  const s2 = use(s, team, "captainSwap", { playerId: other.id });
  assert.equal(s2.game!.decider[team], other.id);
  assert.equal(use(s, team, "captainSwap", { playerId: cap! }), s, "همان کاپیتان مجاز نیست");
});

console.log("خالی‌بازی، تایمر و نوبت");
t("شمارنده خالی‌بازی و خالی‌بازی مجدد", () => {
  let s = setup();
  const team = s.game!.turn;
  s = reduce(s, { type: "empty/record" });
  assert.equal(s.game!.empties.remaining, 2);
  s = give(s, team, "emptyAgain");
  s = use(s, team, "emptyAgain");
  s = reduce(s, { type: "empty/record" });
  assert.equal(s.game!.empties.remaining, 2, "رایگان");
  s = reduce(s, { type: "empty/record" });
  s = reduce(s, { type: "empty/record" });
  assert.equal(s.game!.empties.remaining, 0);
  assert.equal(reduce(s, { type: "empty/record" }), s, "کمتر از صفر نشود");
  s = reduce(s, { type: "empty/adjust", delta: 5 });
  assert.equal(s.game!.empties.remaining, 4);
});
t("تایمر: شروع، توقف، ادامه، بازنشانی", () => {
  let s = setup();
  s = reduce(s, { type: "timer/start" });
  assert.equal(s.game!.timer.status, "running");
  s = reduce(s, { type: "timer/pause" });
  assert.equal(s.game!.timer.status, "paused");
  s = reduce(s, { type: "timer/resume" });
  assert.equal(s.game!.timer.status, "running");
  s = reduce(s, { type: "timer/reset" });
  assert.equal(s.game!.timer.status, "idle");
  assert.equal(s.game!.timer.remainingMs, 60000);
  s = reduce(s, { type: "timer/duration", sec: 30 });
  assert.equal(s.game!.timer.remainingMs, 30000);
});
t("اتمام زمان → درخواست نتیجه", () => {
  let s = setup();
  s = reduce(s, { type: "timer/duration", sec: 30 });
  s = reduce(s, { type: "timer/start" });
  s.game!.timer.endsAt = Date.now() - 10;
  s = reduce(s, { type: "timer/expire" });
  assert.equal(s.game!.awaitingResult, true);
  assert.equal(s.game!.timer.status, "ended");
});
t("پاسخ «بله»: نوبت عوض، خالی‌بازی و تایمر بازنشانی، امتیاز و تاریخچه", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = reduce(s, { type: "empty/record" });
  s = reduce(s, { type: "attempt/end" });
  const hl = s.game!.history.length;
  s = reduce(s, { type: "round/result", caught: true });
  const g = s.game!;
  assert.equal(g.turn, opp);
  assert.equal(g.round, 2);
  assert.equal(g.empties.remaining, 3);
  assert.equal(g.timer.status, "idle");
  assert.equal(g.timer.remainingMs, 60000);
  assert.equal(g.scores[team], 2);
  assert.ok(g.history.length > hl);
  assert.equal(g.awaitingResult, false);
});
t("پاسخ «خیر»: نوبت می‌ماند، خالی‌بازی طبق قانون (حفظ)، تایمر بازنشانی", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = reduce(s, { type: "empty/record" });
  s = reduce(s, { type: "attempt/end" });
  s = reduce(s, { type: "round/result", caught: false });
  const g = s.game!;
  assert.equal(g.turn, team);
  assert.equal(g.empties.remaining, 2);
  assert.equal(g.timer.remainingMs, 60000);
  assert.equal(g.scores[opp], 1);
  s = reduce(s, { type: "lobby/settings", patch: { emptiesOnMiss: "reset" } });
  s = reduce(s, { type: "attempt/end" });
  s = reduce(s, { type: "round/result", caught: false });
  assert.equal(s.game!.empties.remaining, 3);
});
t("سنگ مفت: جریمه‌ی خطا لغو می‌شود", () => {
  let s = setup();
  const team = s.game!.turn;
  const opp: TeamId = team === "red" ? "blue" : "red";
  s = give(s, team, "freeStone");
  s = use(s, team, "freeStone");
  s = reduce(s, { type: "attempt/end" });
  s = reduce(s, { type: "round/result", caught: false });
  assert.equal(s.game!.scores[opp], 0);
});
t("پایان بازی با رسیدن به امتیاز هدف", () => {
  let s = setup();
  s = reduce(s, { type: "lobby/settings", patch: { targetScore: 2 } });
  s = reduce(s, { type: "attempt/end" });
  s = reduce(s, { type: "round/result", caught: true });
  assert.equal(s.game!.phase, "ended");
  assert.ok(s.game!.winner);
});
t("هیچ فیلدی برای دارنده‌ی گل وجود ندارد", () => {
  const s = setup();
  const json = JSON.stringify(s).toLowerCase();
  assert.ok(!/holder|flowerhand|flowerowner/.test(json));
});

console.log(`\n${passed} آزمون موفق بود.`);
