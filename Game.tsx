import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CARD_MAP } from "../game/cards";
import { TIMER_OPTIONS, activePlayerOf, canUse, remainingMs, teamPlayers } from "../game/engine";
import { play, setSound, soundEnabled } from "../game/sfx";
import { dispatch, isController, leave, myTeamOf, useSnap } from "../game/store";
import { HAND_SIZE } from "../game/cards";
import { OTHER, type CardInst, type CardKey, type GameEvent, type HistoryItem, type TeamId } from "../game/types";
import { CardBack, FlipCard } from "../components/CardArt";
import { CardModal, type UsePayload } from "../components/CardModal";
import { EventOverlay, HistoryPanel, ResultModal } from "../components/Overlays";
import { Burst, Logo, Modal, Sparkles, fa, fmtTime, useNow } from "../components/ui";

interface Sel {
  team: TeamId;
  card: CardInst;
  rect: DOMRect;
}

export function Game({ onLibrary }: { onLibrary: () => void }) {
  const snap = useSnap();
  const app = snap.app;
  const lobby = app.lobby!;
  const g = app.game!;
  const ctl = isController(snap);
  const myTeam = myTeamOf(snap);
  const single = lobby.mode === "single";
  const s = lobby.settings;

  const ticking = g.timer.status === "running" || g.timer.status === "tactical";
  const raw = useNow(ticking, 100);
  const now = (ticking ? raw : Date.now()) + snap.offset;
  const rem = remainingMs(g.timer, now);
  const secs = Math.ceil(rem / 1000);

  const [sel, setSel] = useState<Sel | null>(null);
  const [hsel, setHsel] = useState<{ key: CardKey; rect: DOMRect; note: string } | null>(null);
  const [revealed, setRevealed] = useState<TeamId | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [snd, setSnd] = useState(soundEnabled());
  const [evt, setEvt] = useState<GameEvent | null>(null);
  const seen = useRef<number>(g.round === 1 && g.history.length <= 1 ? 0 : g.event?.id ?? 0);
  const [endDismissed, setEndDismissed] = useState(false);

  /* پایان خودکار زمان / مکث تاکتیکی (فقط میزبان) */
  useEffect(() => {
    if (!ctl) return;
    if (g.timer.status === "running" && rem <= 0) dispatch({ type: "timer/expire" });
    if (g.timer.status === "tactical" && now >= g.timer.tacticalEndsAt) dispatch({ type: "timer/tacticalEnd" });
  });

  /* هشدار ۱۰ ثانیه‌ی پایانی */
  const lastSec = useRef(-1);
  useEffect(() => {
    if (g.timer.status !== "running") {
      lastSec.current = -1;
      return;
    }
    if (secs !== lastSec.current) {
      lastSec.current = secs;
      if (secs <= 10 && secs > 0) play(secs <= 3 ? "warn" : "tick");
    }
  }, [secs, g.timer.status]);

  /* رویدادهای عمومی بازی */
  useEffect(() => {
    if (g.event && g.event.id !== seen.current) {
      seen.current = g.event.id;
      setEvt(g.event);
    }
  }, [g.event]);
  const closeEvt = useCallback(() => setEvt(null), []);

  /* پنهان‌سازی خودکار دست در حالت یک دستگاه */
  useEffect(() => {
    if (!revealed || sel) return;
    const t = setTimeout(() => setRevealed(null), 20000);
    return () => clearTimeout(t);
  }, [revealed, sel]);

  const guesser = g.turn;
  const defender = OTHER[guesser];
  const gInfo = lobby.teams[guesser];
  const activeP = activePlayerOf(app, guesser);
  const capP = lobby.players.find((p) => p.id === gInfo.captainId);
  const canTimer = ctl || myTeam === guesser;
  const warn = secs <= 10 && (g.timer.status === "running" || g.timer.status === "paused") && !g.awaitingResult;
  const total = Math.max(g.timer.duration * 1000, rem, 1);
  const frac = Math.min(1, rem / total);
  const R = 88;
  const C = 2 * Math.PI * R;
  const tactical = g.timer.status === "tactical";
  const ringColor = tactical ? "#2dd4bf" : warn ? "#ef4444" : gInfo.color;

  const openCard = (team: TeamId, card: CardInst, rect: DOMRect) => {
    if (card.key === "hidden") return;
    setSel({ team, card, rect });
  };

  const doUse = (p: UsePayload) => {
    if (!sel) return;
    dispatch({ type: "card/use", team: sel.team, uid: sel.card.uid, ...p });
    setSel(null);
    if (single) setRevealed(null);
  };

  const selCheck = sel ? canUse(app, sel.team, sel.card.uid) : undefined;
  const selDecider = sel ? g.decider[sel.team] ?? lobby.teams[sel.team].captainId : null;

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-7xl px-3 pb-12 pt-3">
      <Sparkles n={18} />

      {/* نوار بالا */}
      <header className="relative z-10 mb-3 flex items-center justify-between gap-2">
        <Logo />
        <div className="flex items-center gap-1.5">
          {!single && (
            <span className="hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline" style={{ background: snap.net === "online" ? "rgba(34,197,94,.18)" : "rgba(239,68,68,.2)", color: snap.net === "online" ? "#86efac" : "#fca5a5" }}>
              ● {snap.net === "online" ? "متصل" : "قطع — در حال بازیابی"}
            </span>
          )}
          <button
            className="btn btn-ghost !px-3 !py-2"
            title="صدا"
            onClick={() => {
              setSound(!snd);
              setSnd(!snd);
            }}
          >
            {snd ? "🔊" : "🔇"}
          </button>
          <button className="btn btn-ghost !px-3 !py-2" onClick={onLibrary} title="کتابخانه‌ی کارت‌ها">
            ▤
          </button>
          <button className="btn btn-ghost !py-2" onClick={() => setShowHistory(true)}>
            ⌛ تاریخچه
            <span className="rounded-full bg-amber-300/20 px-1.5 text-xs">{fa(g.history.length)}</span>
          </button>
        </div>
      </header>

      {/* جدول امتیاز */}
      <section className="panel relative z-10 mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-2.5 sm:p-3" aria-label="جدول امتیازات">
        {(["red", "blue"] as TeamId[]).map((t, i) => {
          const info = lobby.teams[t];
          return (
            <div
              key={t}
              className="flex items-center gap-3 rounded-xl px-3 py-1.5"
              style={{ order: i === 0 ? 0 : 2, background: `${info.color}1f`, border: `1px solid ${info.color}${g.turn === t ? "ff" : "55"}`, boxShadow: g.turn === t ? `0 0 22px ${info.color}66` : undefined }}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold" style={{ color: info.color }}>
                  {info.name}
                </div>
                <div className="text-[10px] text-slate-400">{g.turn === t ? "تیم حدس‌زننده" : "تیم مدافع"}</div>
              </div>
              <div key={g.scores[t]} className={`anim-bump text-3xl font-black text-white ${s.scoring ? "" : "opacity-30"}`}>
                {fa(g.scores[t])}
              </div>
            </div>
          );
        })}
        <div className="order-1 px-1 text-center">
          <div className="text-[11px] text-slate-400">مرحله</div>
          <div className="gold-text text-xl font-black">{fa(g.round)}</div>
          <div className="text-[10px] text-slate-400">
            {s.scoring ? (s.winMode === "target" ? `هدف: ${fa(s.targetScore)}` : `از ${fa(s.maxRounds)} مرحله`) : "بدون امتیاز"}
          </div>
        </div>
      </section>

      <div className="relative z-10 grid gap-4 lg:grid-cols-[1fr_minmax(340px,430px)_1fr]">
        {/* مرکز */}
        <main className="order-1 grid content-start gap-4 lg:order-2">
          {/* نوبت */}
          <div
            key={g.turn + g.round}
            className="anim-banner panel relative overflow-hidden p-4 text-center"
            style={{ borderColor: `${gInfo.color}aa`, boxShadow: `0 0 40px ${gInfo.color}33, inset 0 0 40px ${gInfo.color}14` }}
          >
            <div className="text-xs font-semibold text-slate-300">نوبت حدس‌زدن</div>
            <div className="text-3xl font-black md:text-4xl" style={{ color: gInfo.color, textShadow: `0 0 26px ${gInfo.color}` }}>
              نوبت {gInfo.name}
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-slate-200">
              <span>
                بازیکن فعال: <b className="text-white">{activeP?.name ?? "—"}</b>
              </span>
              <span>
                کاپیتان: <b className="text-amber-200">{capP?.name ?? "—"}</b>
              </span>
              <span>
                مدافع: <b style={{ color: lobby.teams[defender].color }}>{lobby.teams[defender].name}</b>
              </span>
            </div>
            {g.decider[guesser] && <div className="mt-1 text-[12px] text-fuchsia-300">تصمیم‌گیرنده‌ی جایگزین برای این مرحله فعال است</div>}
          </div>

          {/* تایمر */}
          <div className="panel p-4">
            <div className="relative mx-auto aspect-square w-full max-w-[250px]" style={warn ? { animation: "warn-pulse 1s infinite" } : undefined}>
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                <circle cx="100" cy="100" r={R} fill="rgba(3,6,18,.55)" stroke="rgba(255,255,255,.08)" strokeWidth="10" />
                <circle
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - frac)}
                  style={{ transition: "stroke .3s", filter: `drop-shadow(0 0 8px ${ringColor})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-black tabular-nums text-white md:text-5xl" style={{ color: warn ? "#fca5a5" : undefined }}>
                  {fmtTime(rem)}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {tactical
                    ? `⏸ مکث تاکتیکی (${fa(Math.max(0, Math.ceil((g.timer.tacticalEndsAt - now) / 1000)))})`
                    : g.timer.status === "idle"
                      ? "آماده‌ی شروع"
                      : g.timer.status === "running"
                        ? warn
                          ? "⚠ ده ثانیه‌ی پایانی"
                          : "در حال اجرا"
                        : g.timer.status === "paused"
                          ? "متوقف شد"
                          : "تمام شد"}
                </div>
              </div>
              {g.timer.status === "ended" && <Burst color="#ef4444" count={18} power={120} />}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {g.timer.status === "idle" && (
                <button className="btn btn-gold !py-3" disabled={!canTimer || g.awaitingResult} onClick={() => dispatch({ type: "timer/start" })}>
                  ▶ شروع
                </button>
              )}
              {g.timer.status === "running" && (
                <button className="btn btn-gold !py-3" disabled={!canTimer} onClick={() => dispatch({ type: "timer/pause" })}>
                  ⏸ توقف
                </button>
              )}
              {g.timer.status === "paused" && (
                <button className="btn btn-gold !py-3" disabled={!canTimer} onClick={() => dispatch({ type: "timer/resume" })}>
                  ▶ ادامه
                </button>
              )}
              {(tactical || g.timer.status === "ended") && (
                <button className="btn btn-gold !py-3" disabled>
                  {tactical ? "مکث تاکتیکی…" : "پایان زمان"}
                </button>
              )}
              <button className="btn btn-ghost !py-3" disabled={!ctl || tactical || g.awaitingResult} onClick={() => dispatch({ type: "timer/reset" })}>
                ↺ بازنشانی
              </button>
              {ctl && (
                <button className="btn btn-danger col-span-2 !py-2.5" disabled={g.awaitingResult} onClick={() => dispatch({ type: "attempt/end" })}>
                  ⚑ پایان تلاش و تعیین نتیجه
                </button>
              )}
            </div>
          </div>

          {/* خالی‌بازی */}
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-400">شمارنده‌ی خالی‌بازی</div>
                <div className="text-base font-black text-white md:text-lg">
                  خالی‌بازی باقی‌مانده:{" "}
                  <span key={g.empties.remaining} className="anim-bump inline-block text-amber-300">
                    {fa(g.empties.remaining)}
                  </span>{" "}
                  از {fa(g.empties.capacity)}
                </div>
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: g.empties.capacity }).map((_, i) => (
                  <span
                    key={i}
                    className="h-5 w-5 rotate-45 rounded-[4px] transition-all duration-500"
                    style={
                      i < g.empties.remaining
                        ? { background: "linear-gradient(135deg,#fbe7a1,#b8861b)", boxShadow: "0 0 12px rgba(232,193,90,.8)" }
                        : { border: "1.5px solid rgba(232,193,90,.35)", background: "transparent", transform: "rotate(45deg) scale(.7)" }
                    }
                  />
                ))}
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                className="btn btn-gold flex-1"
                disabled={!canTimer || g.empties.remaining <= 0 || g.awaitingResult}
                onClick={() => dispatch({ type: "empty/record" })}
              >
                {g.active.some((a) => a.team === guesser && a.key === "emptyAgain") ? "ثبت خالی‌بازی (رایگان)" : "ثبت خالی‌بازی"}
              </button>
              {ctl && (
                <>
                  <button className="btn btn-ghost !px-4" onClick={() => dispatch({ type: "empty/adjust", delta: -1 })} aria-label="کم کردن دستی">
                    −
                  </button>
                  <button className="btn btn-ghost !px-4" onClick={() => dispatch({ type: "empty/adjust", delta: 1 })} aria-label="زیاد کردن دستی">
                    +
                  </button>
                </>
              )}
            </div>
            {g.empties.remaining === 0 && <p className="mt-2 text-center text-xs text-red-300">خالی‌بازی‌ها تمام شده‌اند.</p>}
          </div>

          {/* اثر کارت‌های فعال */}
          {g.active.length > 0 && (
            <div className="panel anim-pop p-3">
              <div className="mb-2 text-xs font-bold text-amber-200">کارت‌های فعال این مرحله</div>
              <div className="flex flex-wrap gap-2">
                {g.active.map((a, i) => (
                  <span
                    key={a.uid + i}
                    className="anim-pop rounded-full px-3 py-1 text-xs font-bold"
                    style={{ background: `${lobby.teams[a.team].color}30`, border: `1px solid ${lobby.teams[a.team].color}`, color: "#fff" }}
                  >
                    {a.key === "shield" ? "🛡 " : "✦ "}
                    {CARD_MAP[a.key].name} · {lobby.teams[a.team].name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* پنل میزبان */}
          {ctl && (
            <details className="panel p-3">
              <summary className="cursor-pointer text-sm font-bold text-amber-200">⚙ پنل میزبان</summary>
              <div className="mt-3 grid gap-3">
                <div>
                  <div className="mb-1 text-xs text-slate-400">زمان هر مرحله</div>
                  <div className="flex flex-wrap gap-1.5">
                    {TIMER_OPTIONS.map((t) => (
                      <button key={t} className={`btn !px-3 !py-1 text-sm ${g.timer.duration === t ? "btn-gold" : "btn-ghost"}`} onClick={() => dispatch({ type: "timer/duration", sec: t })}>
                        {fa(t)}
                      </button>
                    ))}
                  </div>
                </div>
                {s.scoring && (
                  <div className="grid gap-2">
                    {(["red", "blue"] as TeamId[]).map((t) => (
                      <div key={t} className="flex items-center justify-between text-sm">
                        <span style={{ color: lobby.teams[t].color }}>امتیاز {lobby.teams[t].name}</span>
                        <span className="flex items-center gap-2">
                          <button className="btn btn-ghost !px-3 !py-0.5" onClick={() => dispatch({ type: "score/adjust", team: t, delta: -1 })}>
                            −
                          </button>
                          <b className="w-6 text-center">{fa(g.scores[t])}</b>
                          <button className="btn btn-ghost !px-3 !py-0.5" onClick={() => dispatch({ type: "score/adjust", team: t, delta: 1 })}>
                            +
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    if (confirm("بازی متوقف و به لابی بازگردانده شود؟ دست‌ها و دسته‌های ذخیره بازنشانی می‌شوند.")) dispatch({ type: "game/stop" });
                  }}
                >
                  ■ توقف بازی و بازگشت به لابی
                </button>
              </div>
            </details>
          )}
          {!ctl && (
            <button
              className="btn btn-ghost text-sm"
              onClick={() => {
                if (confirm("از بازی خارج می‌شوید؟ (می‌توانید با همان کد دوباره وارد شوید)")) leave();
              }}
            >
              خروج از لابی
            </button>
          )}
        </main>

        {/* دست‌ها */}
        {(["red", "blue"] as TeamId[]).map((t, i) => (
          <TeamPanel
            key={t}
            team={t}
            order={i === 0 ? "order-2 lg:order-1" : "order-3"}
            revealed={revealed}
            setRevealed={setRevealed}
            single={single}
            myTeam={myTeam}
            onCard={openCard}
          />
        ))}
      </div>

      {/* پنجره‌ها */}
      {sel && sel.card.key !== "hidden" && (
        <CardModal
          cardKey={sel.card.key}
          origin={sel.rect}
          mode="use"
          check={selCheck}
          otherHand={g.hands[sel.team].filter((c) => c.uid !== sel.card.uid)}
          candidates={teamPlayers(lobby, sel.team).filter((p) => p.id !== selDecider)}
          onUse={doUse}
          onClose={() => setSel(null)}
        />
      )}
      {hsel && <CardModal cardKey={hsel.key} origin={hsel.rect} mode="view" note={hsel.note} onClose={() => setHsel(null)} />}
      {showHistory && (
        <HistoryPanel
          game={g}
          lobby={lobby}
          onClose={() => setShowHistory(false)}
          onCard={(it: HistoryItem, rect) => it.cardKey && setHsel({ key: it.cardKey, rect, note: `ثبت در تاریخچه: ${it.text}` })}
        />
      )}
      {g.awaitingResult && g.phase === "playing" && (
        <ResultModal game={g} lobby={lobby} canAnswer={ctl} onAnswer={(c) => dispatch({ type: "round/result", caught: c })} />
      )}
      {evt && <EventOverlay event={evt} lobby={lobby} showReceived={single || evt.received?.team === myTeam} onDone={closeEvt} />}
      {g.phase === "ended" && !evt && !endDismissed && (
        <Modal z={65}>
          <div className="panel anim-pop relative w-full max-w-md p-7 text-center">
            <div className="text-6xl">🏆</div>
            <h2 className="mt-2 text-3xl font-black" style={{ color: g.winner && g.winner !== "draw" ? lobby.teams[g.winner].color : "#fff" }}>
              {g.winner && g.winner !== "draw" ? `${lobby.teams[g.winner].name} برنده شد!` : "بازی مساوی شد"}
            </h2>
            <p className="mt-2 text-lg text-slate-200">
              {fa(g.scores.red)} - {fa(g.scores.blue)}
            </p>
            <Burst count={50} power={280} />
            <div className="mt-6 grid gap-2">
              {ctl ? (
                <button className="btn btn-gold !py-3" onClick={() => dispatch({ type: "game/stop" })}>
                  بازگشت به لابی (بازی دوباره)
                </button>
              ) : (
                <p className="text-sm text-slate-300">منتظر میزبان برای بازی دوباره…</p>
              )}
              <button className="btn btn-ghost" onClick={() => setEndDismissed(true)}>
                مشاهده‌ی صفحه‌ی بازی
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------- */

function TeamPanel({
  team,
  order,
  revealed,
  setRevealed,
  single,
  myTeam,
  onCard,
}: {
  team: TeamId;
  order: string;
  revealed: TeamId | null;
  setRevealed: (t: TeamId | null) => void;
  single: boolean;
  myTeam: TeamId | null;
  onCard: (team: TeamId, card: CardInst, rect: DOMRect) => void;
}) {
  const snap = useSnap();
  const lobby = snap.app.lobby!;
  const g = snap.app.game!;
  const info = lobby.teams[team];
  const hand = g.hands[team];
  const reserveN = g.reserves[team].length;
  const faceUp = single ? revealed === team : myTeam === team;
  const interactive = faceUp;
  const isTurn = g.turn === team;
  const slots = Array.from({ length: HAND_SIZE });

  return (
    <section
      className={`panel relative p-3 ${order}`}
      style={{ borderColor: `${info.color}88`, boxShadow: isTurn ? `0 0 34px ${info.color}33` : undefined, "--glow": `${info.color}88` } as CSSProperties}
      aria-label={`دست کارت ${info.name}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ background: info.color, boxShadow: `0 0 10px ${info.color}` }} />
          <h3 className="font-black" style={{ color: info.color }}>
            {info.name}
          </h3>
        </div>
        <span className="rounded-full bg-black/30 px-2 py-0.5 text-[11px] text-slate-300">{isTurn ? "حدس‌زننده" : "مدافع"}</span>
      </div>

      <div className="relative">
        <div className="scroll-hide flex snap-x gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible">
          {slots.map((_, i) => {
            const c: CardInst | undefined = hand[i];
            if (!c)
              return (
                <div key={i} className="flex aspect-[2/3] w-[34vw] max-w-[150px] shrink-0 snap-center items-center justify-center rounded-xl border-2 border-dashed border-white/15 text-center text-[11px] text-slate-500 md:w-auto md:max-w-none">
                  جایگاه خالی
                  <br />
                  (مصرف شد)
                </div>
              );
            return (
              <button
                key={c.uid}
                disabled={single ? false : !interactive}
                className={`hand-card ${interactive ? "live" : ""} w-[34vw] max-w-[150px] shrink-0 snap-center md:w-auto md:max-w-none`}
                onClick={(e) => {
                  if (single && revealed !== team) {
                    setRevealed(team);
                    play("click");
                    return;
                  }
                  if (interactive) onCard(team, c, e.currentTarget.getBoundingClientRect());
                }}
                aria-label={faceUp && c.key !== "hidden" ? CARD_MAP[c.key].name : "کارت پشت‌رو"}
              >
                <FlipCard faceUp={faceUp} k={c.key} />
              </button>
            );
          })}
        </div>
        {single && revealed !== team && (
          <button
            className="btn btn-gold absolute inset-x-6 top-1/2 -translate-y-1/2 shadow-2xl"
            onClick={() => {
              setRevealed(team);
              play("click");
            }}
          >
            👁 نمایش دست {info.name}
          </button>
        )}
      </div>
      {single && revealed === team && (
        <button className="btn btn-ghost mt-2 w-full !py-1.5 text-sm" onClick={() => setRevealed(null)}>
          🙈 پنهان‌سازی دست
        </button>
      )}
      {!single && myTeam !== team && <p className="mt-2 text-center text-[11px] text-slate-400">دست تیم مقابل پنهان است.</p>}

      <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/25 p-2">
        <div className="relative h-14 w-11 shrink-0">
          {[2, 1, 0].map((k) => (
            <div key={k} className="absolute w-9" style={{ top: k * 3, insetInlineStart: k * 3, opacity: reserveN > k ? 1 : 0.2 }}>
              <CardBack />
            </div>
          ))}
        </div>
        <div className="text-sm">
          <div className="text-xs text-slate-400">دسته‌ی ذخیره (پشت‌رو و مخفی)</div>
          <div className="font-bold text-white">
            <span key={reserveN} className="anim-bump inline-block text-amber-300">
              {fa(reserveN)}
            </span>{" "}
            کارت
          </div>
        </div>
      </div>
    </section>
  );
}
