import { useEffect, useState, type CSSProperties } from "react";
import { CARD_MAP } from "../game/cards";
import type { Game, GameEvent, HistoryItem, Lobby } from "../game/types";
import { play } from "../game/sfx";
import { CardFace } from "./CardArt";
import { Burst, Modal, TeamChip, fa } from "./ui";

/** افکت مصرف کارت / تغییر نوبت / نتیجه — خودکار بسته می‌شود */
export function EventOverlay({
  event,
  lobby,
  showReceived,
  onDone,
}: {
  event: GameEvent;
  lobby: Lobby;
  showReceived: boolean;
  onDone: () => void;
}) {
  const teamColor = event.team ? lobby.teams[event.team].color : "#e8c15a";
  const def = event.cardKey ? CARD_MAP[event.cardKey] : null;
  const accent = def?.accent ?? teamColor;
  const long = event.kind === "win" ? 99999 : event.kind === "card" || event.kind === "blocked" ? 3600 : 2600;

  useEffect(() => {
    play(event.kind === "blocked" ? "block" : event.kind === "card" ? "card" : event.kind === "win" ? "win" : "turn");
    if (event.kind === "win") return;
    const t = setTimeout(onDone, long);
    return () => clearTimeout(t);
  }, [event, long, onDone]);

  const got = event.received && event.received.key !== "hidden" && showReceived ? event.received.key : null;

  return (
    <div
      className="anim-fade fixed inset-0 z-[70] flex cursor-pointer items-center justify-center overflow-hidden p-4"
      style={{ background: `radial-gradient(circle at 50% 45%, ${accent}33, rgba(0,0,0,.88) 70%)` }}
      onClick={onDone}
    >
      {event.kind === "turn" || event.kind === "win" ? (
        <>
          <div
            className="pointer-events-none absolute inset-y-0 w-1/2"
            style={{
              background: `linear-gradient(90deg, transparent, ${teamColor}aa, transparent)`,
              animation: "sweep 1.4s ease-in-out both",
              insetInlineStart: "25%",
            }}
          />
          <div className="relative text-center">
            <div className="anim-banner text-sm font-bold tracking-widest text-amber-200">{event.kind === "win" ? "پایان بازی" : "تغییر نوبت"}</div>
            <div
              className="anim-banner mt-2 text-4xl font-black md:text-6xl"
              style={{ color: teamColor, textShadow: `0 0 40px ${teamColor}, 0 0 90px ${teamColor}88` }}
            >
              {event.title}
            </div>
            <div className="anim-up mt-4 text-base text-slate-200">{event.text}</div>
            {event.kind === "win" && (
              <button className="btn btn-gold mt-6" onClick={onDone}>
                ادامه
              </button>
            )}
            <Burst color={teamColor} count={event.kind === "win" ? 70 : 40} power={event.kind === "win" ? 360 : 260} />
          </div>
        </>
      ) : event.kind === "miss" ? (
        <div className="relative text-center">
          <div className="anim-shake text-5xl">🎯</div>
          <div className="anim-pop mt-3 text-3xl font-black text-slate-100">{event.title}</div>
          <div className="mt-2 text-sm text-slate-300">{event.text}</div>
        </div>
      ) : (
        <div className="relative flex w-full max-w-md flex-col items-center text-center">
          {event.cardKey && (
            <div className="relative w-44 md:w-52" style={{ "--accent": accent } as CSSProperties}>
              <div className={event.kind === "blocked" ? "anim-shake" : "anim-pop"} style={event.kind === "blocked" ? { filter: "grayscale(.7) brightness(.8)" } : undefined}>
                <CardFace k={event.cardKey} />
              </div>
              {event.kind === "blocked" && <div className="anim-pop absolute inset-0 flex items-center justify-center text-7xl drop-shadow-[0_0_20px_rgba(96,165,250,.9)]">🛡️</div>}
              <Burst color={accent} count={event.kind === "blocked" ? 24 : 44} power={240} />
            </div>
          )}
          <div className="anim-up mt-5">
            {event.team && <TeamChip name={lobby.teams[event.team].name} color={lobby.teams[event.team].color} />}
            <h3 className="gold-text mt-2 text-3xl font-black">{event.kind === "blocked" ? event.title : `${event.title} اجرا شد`}</h3>
            <p className="mt-2 text-[15px] leading-8 text-slate-100">{event.text}</p>
            {got && (
              <div className="anim-pop mt-3 flex items-center justify-center gap-3 rounded-2xl border border-amber-300/40 bg-black/40 p-2 pe-4">
                <div className="w-14">
                  <CardFace k={got} />
                </div>
                <div className="text-start text-sm text-amber-100">
                  کارت دریافتی: <b>{CARD_MAP[got].name}</b>
                  <div className="text-[11px] text-slate-300">به دست تیم اضافه شد</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResultModal({
  game,
  lobby,
  canAnswer,
  onAnswer,
}: {
  game: Game;
  lobby: Lobby;
  canAnswer: boolean;
  onAnswer: (caught: boolean) => void;
}) {
  const guesser = lobby.teams[game.turn];
  const timeUp = game.timer.remainingMs <= 0;
  const [sent, setSent] = useState(false);
  useEffect(() => setSent(false), [game.round, game.awaitingResult]);
  useEffect(() => {
    if (timeUp) play("end");
  }, [timeUp]);
  return (
    <Modal z={55}>
      <div className="panel anim-pop relative w-full max-w-md overflow-hidden p-6 text-center">
        <div className="mb-1 text-5xl">{timeUp ? "⏰" : "🏁"}</div>
        <div className="text-sm font-bold text-amber-300">{timeUp ? "زمان تمام شد!" : "تلاش تیم به پایان رسید"}</div>
        <h2 className="mt-3 text-2xl font-black leading-10 text-white">
          آیا تیم حدس‌زننده <span style={{ color: guesser.color }}>({guesser.name})</span> گل را گرفت؟
        </h2>
        {canAnswer ? (
          <div className="mt-6 grid gap-3">
            <button
              className="btn btn-gold !py-3.5 text-base"
              disabled={sent}
              onClick={() => {
                setSent(true);
                onAnswer(true);
              }}
            >
              ✔ بله، گل گرفته شد.
            </button>
            <button
              className="btn btn-ghost !py-3.5 text-base"
              disabled={sent}
              onClick={() => {
                setSent(true);
                onAnswer(false);
              }}
            >
              ✖ خیر، گل گرفته نشد.
            </button>
            <p className="mt-1 text-xs leading-6 text-slate-400">
              «بله»: نوبت به {lobby.teams[game.turn === "red" ? "blue" : "red"].name} می‌رسد و نقش‌ها عوض می‌شود. «خیر»: نوبت همین تیم می‌ماند.
            </p>
          </div>
        ) : (
          <p className="mt-6 animate-pulse text-sm text-slate-300">منتظر تعیین نتیجه توسط میزبان…</p>
        )}
      </div>
    </Modal>
  );
}

export function HistoryPanel({
  game,
  lobby,
  onClose,
  onCard,
}: {
  game: Game;
  lobby: Lobby;
  onClose: () => void;
  onCard: (it: HistoryItem, rect: DOMRect) => void;
}) {
  const [tab, setTab] = useState<"all" | "card" | "round">("all");
  const items = game.history
    .filter((h) => (tab === "all" ? true : tab === "card" ? h.kind === "card" || h.kind === "blocked" : h.kind === "round"))
    .slice()
    .reverse();
  const used = game.history.filter((h) => h.kind === "card" || h.kind === "blocked").length;
  return (
    <div className="fixed inset-0 z-[58] flex" style={{ background: "rgba(0,0,0,.6)" }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="panel flex h-full w-full max-w-md flex-col rounded-s-none rounded-e-none" style={{ animation: "slide-in-side .3s both" }}>
        <div className="flex items-center justify-between border-b border-amber-300/20 p-4">
          <div>
            <h2 className="gold-text text-xl font-black">تاریخچه</h2>
            <div className="text-xs text-slate-400">کارت‌های مصرف‌شده: {fa(used)} — مراحل: {fa(game.round - 1)}</div>
          </div>
          <button className="btn btn-ghost !px-3 !py-1.5" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-3">
          {(
            [
              ["all", "همه"],
              ["card", "کارت‌ها"],
              ["round", "مراحل"],
            ] as const
          ).map(([k, t]) => (
            <button key={k} className={`btn !py-1.5 text-sm ${tab === k ? "btn-gold" : "btn-ghost"}`} onClick={() => setTab(k)}>
              {t}
            </button>
          ))}
        </div>
        <ul className="grid flex-1 content-start gap-2 overflow-y-auto p-3 pt-0">
          {items.length === 0 && <li className="py-10 text-center text-sm text-slate-400">موردی ثبت نشده است.</li>}
          {items.map((h) => {
            const clickable = !!h.cardKey;
            const color = h.team ? lobby.teams[h.team].color : "#94a3b8";
            return (
              <li key={h.id}>
                <button
                  disabled={!clickable}
                  onClick={(e) => clickable && onCard(h, e.currentTarget.getBoundingClientRect())}
                  className="flex w-full items-start gap-3 rounded-xl border bg-black/25 p-2.5 text-start transition enabled:hover:bg-white/5"
                  style={{ borderColor: `${color}66` }}
                >
                  {h.cardKey ? (
                    <div className="w-12 shrink-0">
                      <CardFace k={h.cardKey} />
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/5 text-xl">
                      {h.kind === "round" ? "🏁" : h.kind === "empty" ? "◌" : "✦"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>مرحله {fa(h.round)}</span>
                      {h.kind === "blocked" && <span className="text-sky-300">خنثی‌شده</span>}
                    </div>
                    <p className="text-[13px] leading-6 text-slate-100">{h.text}</p>
                    {clickable && <span className="text-[11px] text-amber-300">لمس برای دیدن توضیحات کارت ›</span>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
