import { useState } from "react";
import { Field, Logo, NumberStepper, Toggle, fa } from "../components/ui";
import { MAX_PLAYERS, MIN_PLAYERS, TIMER_OPTIONS, teamPlayers } from "../game/engine";
import { dispatch, isController, leave, myTeamOf, useSnap } from "../game/store";
import type { TeamId } from "../game/types";

const PALETTE = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#3b82f6", "#8b5cf6", "#ec4899"];

export function Lobby() {
  const snap = useSnap();
  const lobby = snap.app.lobby;
  const [newName, setNewName] = useState("");
  const [copied, setCopied] = useState(false);
  const ctl = isController(snap);

  if (!lobby) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-300/30 border-t-amber-300" />
        <p className="text-lg font-bold text-amber-100">در انتظار پاسخ میزبان…</p>
        <p className="max-w-sm text-sm leading-7 text-slate-400">
          اتصال: {snap.net === "online" ? "برقرار" : snap.net === "connecting" ? "در حال اتصال" : "قطع"} — اگر میزبان لابی را ساخته باشد و کد درست باشد، به‌زودی
          وارد می‌شوید. در صورت قطع اتصال، به‌صورت خودکار دوباره تلاش می‌شود.
        </p>
        <button className="btn btn-ghost" onClick={leave}>
          انصراف
        </button>
      </div>
    );
  }

  const s = lobby.settings;
  const set = (patch: Partial<typeof s>) => dispatch({ type: "lobby/settings", patch });
  const me = snap.session.myPlayerId;
  const myTeam = myTeamOf(snap);
  const canStart = lobby.players.length >= MIN_PLAYERS;
  const add = () => {
    if (!newName.trim()) return;
    dispatch({ type: "lobby/addPlayer", name: newName });
    setNewName("");
  };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-6xl px-3 pb-24 pt-4">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-2">
          {lobby.mode === "multi" && (
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                background: snap.net === "online" ? "rgba(34,197,94,.18)" : "rgba(239,68,68,.18)",
                color: snap.net === "online" ? "#86efac" : "#fca5a5",
              }}
            >
              ● {snap.net === "online" ? "متصل" : snap.net === "connecting" ? "در حال اتصال…" : "قطع (تلاش مجدد)"}
            </span>
          )}
          <button
            className="btn btn-danger !py-1.5"
            onClick={() => {
              if (confirm("از لابی خارج می‌شوید؟")) leave();
            }}
          >
            خروج
          </button>
        </div>
      </header>

      <section className="panel mb-5 flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <div className="text-xs text-slate-400">{lobby.mode === "multi" ? "لابی خصوصی چنددستگاهی" : "لابی یک‌دستگاهی"} — کد ورود</div>
          <button
            className="gold-text text-4xl font-black tracking-[0.3em]"
            dir="ltr"
            onClick={() => {
              navigator.clipboard?.writeText(lobby.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            title="کپی کد"
          >
            {lobby.code}
          </button>
          <span className="ms-3 text-xs text-emerald-300">{copied ? "کپی شد ✓" : "برای کپی لمس کنید"}</span>
        </div>
        <div className="text-sm text-slate-300">
          بازیکنان: <b className="text-amber-200">{fa(lobby.players.length)}</b> از {fa(MAX_PLAYERS)} (حداقل {fa(MIN_PLAYERS)})
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid content-start gap-5">
          {/* بازیکنان */}
          <section className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-black text-amber-200">بازیکنان</h2>
              {ctl && (
                <button className="btn btn-ghost !py-1.5" onClick={() => dispatch({ type: "lobby/randomize" })} disabled={lobby.players.length < 2}>
                  🎲 تقسیم تصادفی
                </button>
              )}
            </div>
            {ctl && lobby.mode === "single" && (
              <div className="mb-3 flex gap-2">
                <input
                  className="input"
                  placeholder="نام بازیکن جدید"
                  value={newName}
                  maxLength={24}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && add()}
                />
                <button className="btn btn-gold shrink-0" onClick={add} disabled={lobby.players.length >= MAX_PLAYERS}>
                  افزودن
                </button>
              </div>
            )}
            {ctl && lobby.mode === "multi" && (
              <p className="mb-3 rounded-lg bg-white/5 p-2 text-[13px] leading-7 text-slate-300">
                کد بالا را به بقیه بدهید تا با دستگاه خودشان وارد شوند. (می‌توانید بازیکنان بدون دستگاه را هم دستی اضافه کنید.)
                <span className="mt-2 flex gap-2">
                  <input className="input" placeholder="نام بازیکن" value={newName} maxLength={24} onChange={(e) => setNewName(e.target.value)} />
                  <button className="btn btn-ghost shrink-0" onClick={add}>
                    افزودن
                  </button>
                </span>
              </p>
            )}
            {lobby.players.length === 0 && <p className="py-6 text-center text-sm text-slate-400">هنوز بازیکنی ثبت نشده است.</p>}
            <ul className="grid gap-2">
              {lobby.players.map((p) => {
                const isCap = p.team && lobby.teams[p.team].captainId === p.id;
                return (
                  <li key={p.id} className="anim-pop flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {p.name}
                      {p.id === me && <span className="ms-1 text-xs text-emerald-300">(شما)</span>}
                      {p.isHost && <span className="ms-1 text-xs text-amber-300">میزبان</span>}
                    </span>
                    {(["red", "blue"] as TeamId[]).map((t) => (
                      <button
                        key={t}
                        disabled={!ctl}
                        onClick={() => dispatch({ type: "lobby/setTeam", id: p.id, team: p.team === t ? null : t })}
                        className="h-8 min-w-8 rounded-lg border px-2 text-xs font-bold transition"
                        style={{
                          background: p.team === t ? lobby.teams[t].color : "transparent",
                          borderColor: lobby.teams[t].color,
                          color: p.team === t ? "#fff" : lobby.teams[t].color,
                        }}
                        title={lobby.teams[t].name}
                      >
                        {lobby.teams[t].name.replace("تیم ", "").slice(0, 6)}
                      </button>
                    ))}
                    <button
                      disabled={!ctl || !p.team}
                      onClick={() => p.team && dispatch({ type: "lobby/setCaptain", team: p.team, id: p.id })}
                      className="h-8 w-8 rounded-lg text-lg transition disabled:opacity-25"
                      style={{ color: isCap ? "#fbbf24" : "#64748b" }}
                      title="کاپیتان"
                    >
                      {isCap ? "★" : "☆"}
                    </button>
                    {ctl && !p.isHost && (
                      <button className="h-8 w-8 rounded-lg text-red-300 hover:bg-red-500/20" onClick={() => dispatch({ type: "lobby/removePlayer", id: p.id })} title="حذف">
                        ✕
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] text-slate-400">
              بازیکنان بدون تیم هنگام شروع بازی به‌صورت متوازن و تصادفی تقسیم می‌شوند. ستاره‌ی طلایی کاپیتان است.
            </p>
          </section>

          {/* تیم‌ها */}
          <section className="grid gap-4 sm:grid-cols-2">
            {(["red", "blue"] as TeamId[]).map((t) => {
              const info = lobby.teams[t];
              const members = teamPlayers(lobby, t);
              const cap = members.find((m) => m.id === info.captainId);
              return (
                <div key={t} className="panel p-4" style={{ borderColor: `${info.color}99`, boxShadow: `0 0 30px ${info.color}22` }}>
                  {ctl ? (
                    <Field label="نام تیم">
                      <input className="input" value={info.name} maxLength={20} onChange={(e) => dispatch({ type: "lobby/teamInfo", team: t, name: e.target.value })} />
                    </Field>
                  ) : (
                    <div className="text-lg font-black" style={{ color: info.color }}>
                      {info.name}
                    </div>
                  )}
                  {ctl && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PALETTE.map((c) => (
                        <button
                          key={c}
                          aria-label={`رنگ ${c}`}
                          onClick={() => dispatch({ type: "lobby/teamInfo", team: t, color: c })}
                          className="h-6 w-6 rounded-full transition"
                          style={{ background: c, outline: info.color === c ? "2px solid #fff" : "2px solid transparent", outlineOffset: 2 }}
                        />
                      ))}
                    </div>
                  )}
                  <div className="mt-3 text-xs text-slate-300">
                    اعضا ({fa(members.length)}): {members.map((m) => m.name).join("، ") || "—"}
                  </div>
                  <div className="mt-1 text-xs text-amber-200">کاپیتان: {cap?.name ?? "—"}</div>
                  {myTeam === t && <div className="mt-2 text-xs font-bold text-emerald-300">شما در این تیم هستید</div>}
                </div>
              );
            })}
          </section>
        </div>

        {/* تنظیمات */}
        <section className="panel content-start p-4">
          <h2 className="mb-3 text-lg font-black text-amber-200">قوانین بازی</h2>
          <fieldset disabled={!ctl} className="grid gap-3 disabled:opacity-80">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-amber-200/80">زمان هر مرحله (ثانیه)</div>
              <div className="flex flex-wrap gap-2">
                {TIMER_OPTIONS.map((t) => (
                  <button key={t} className={`btn !px-3.5 !py-1.5 ${s.timer === t ? "btn-gold" : "btn-ghost"}`} onClick={() => set({ timer: t })}>
                    {fa(t)}
                  </button>
                ))}
              </div>
            </div>
            <NumberStepper label="تعداد خالی‌بازی در هر مرحله" value={s.empties} min={1} max={4} onChange={(v) => set({ empties: v })} />
            <Field label="نوبت اول">
              <select className="input" value={s.firstTurn} onChange={(e) => set({ firstTurn: e.target.value as TeamId | "random" })}>
                <option value="random">تصادفی</option>
                <option value="red">{lobby.teams.red.name}</option>
                <option value="blue">{lobby.teams.blue.name}</option>
              </select>
            </Field>
            <hr className="border-white/10" />
            <Toggle on={s.scoring} onChange={(v) => set({ scoring: v })} label="امتیازدهی فعال باشد" />
            {s.scoring && (
              <div className="anim-up grid gap-2 rounded-xl bg-black/20 p-3">
                <Field label="شرط برد">
                  <select className="input" value={s.winMode} onChange={(e) => set({ winMode: e.target.value as "target" | "rounds" })}>
                    <option value="target">رسیدن به امتیاز هدف</option>
                    <option value="rounds">بیشترین امتیاز پس از تعداد مرحله</option>
                  </select>
                </Field>
                {s.winMode === "target" ? (
                  <NumberStepper label="امتیاز هدف" value={s.targetScore} min={1} max={99} onChange={(v) => set({ targetScore: v })} />
                ) : (
                  <NumberStepper label="تعداد مراحل" value={s.maxRounds} min={1} max={99} onChange={(v) => set({ maxRounds: v })} />
                )}
                <NumberStepper label="امتیاز گل‌گیری (برای تیم حدس‌زننده)" value={s.catchPoints} min={0} max={20} onChange={(v) => set({ catchPoints: v })} />
                <NumberStepper label="امتیاز مرحله (برای مدافع هنگام خطای حدس)" value={s.roundPoints} min={0} max={20} onChange={(v) => set({ roundPoints: v })} />
              </div>
            )}
            <hr className="border-white/10" />
            <div className="text-xs font-semibold text-amber-200/80">وقتی «گل گرفته نشد» ثبت شود:</div>
            <Field label="شمارنده‌ی خالی‌بازی">
              <select className="input" value={s.emptiesOnMiss} onChange={(e) => set({ emptiesOnMiss: e.target.value as "keep" | "reset" })}>
                <option value="keep">حفظ مقدار باقی‌مانده</option>
                <option value="reset">بازگشت به مقدار اولیه</option>
              </select>
            </Field>
            <Toggle on={s.resetTimerOnMiss} onChange={(v) => set({ resetTimerOnMiss: v })} label="تایمر به زمان کامل بازنشانی شود" />
            <Toggle on={s.refill} onChange={(v) => set({ refill: v })} label="پس از مصرف کارت، یک کارت از دسته‌ی ذخیره‌ی خودی به دست بیاید" />
          </fieldset>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-amber-300/20 bg-[#060a1c]/90 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          {ctl ? (
            <>
              <button className="btn btn-gold flex-1 !py-3.5 text-lg" disabled={!canStart} onClick={() => dispatch({ type: "game/start" })}>
                ▶ شروع بازی
              </button>
              {!canStart && <span className="text-xs text-slate-400">حداقل {fa(MIN_PLAYERS)} بازیکن لازم است</span>}
            </>
          ) : (
            <p className="w-full text-center text-sm text-amber-100">
              <span className="inline-block animate-pulse">●</span> منتظر شروع بازی توسط میزبان…
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
