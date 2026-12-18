import { useEffect, useState } from "react";
import { Burst, Logo, Sparkles } from "../components/ui";
import { CardBack, CardFace } from "../components/CardArt";
import { createLobby, joinLobby } from "../game/store";

export function Home({ onLibrary }: { onLibrary: () => void }) {
  const [panel, setPanel] = useState<null | "multi" | "join">(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [installEvt, setInstallEvt] = useState<any>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-5xl flex-col items-center justify-center px-4 py-10">
      <Sparkles n={30} />
      <div className="relative z-10 grid w-full items-center gap-10 md:grid-cols-2">
        <div className="anim-up order-2 md:order-1">
          <Logo size="lg" />
          <h1 className="mt-5 text-2xl font-extrabold leading-10 text-white md:text-3xl">
            دسته‌ی کارت دیجیتال <span className="gold-text">بازی حضوری گل یا پوچ</span>
          </h1>
          <p className="mt-3 text-sm leading-8 text-slate-300">
            گل و دست‌ها واقعی‌اند؛ برنامه فقط کارت‌ها، لابی، تیم‌ها، نوبت، تایمر، خالی‌بازی و امتیازها را مدیریت می‌کند.
            <b className="text-amber-200"> هیچ‌جا ثبت نمی‌شود که گل دست کیست.</b>
          </p>

          <div className="mt-6 grid gap-3">
            <button className="btn btn-gold !py-3.5 text-base" onClick={() => createLobby("single", "")}>
              ◆ ساخت لابی با یک دستگاه مشترک
            </button>
            <button className="btn btn-ghost !py-3.5 text-base" onClick={() => setPanel(panel === "multi" ? null : "multi")}>
              ◇ ساخت لابی چنددستگاهی (میزبان)
            </button>
            {panel === "multi" && (
              <div className="panel anim-pop grid gap-2 p-3">
                <input className="input" placeholder="نام شما (میزبان)" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
                <button className="btn btn-gold" disabled={!name.trim()} onClick={() => createLobby("multi", name.trim())}>
                  ساخت لابی و دریافت کد
                </button>
              </div>
            )}
            <button className="btn btn-ghost !py-3.5 text-base" onClick={() => setPanel(panel === "join" ? null : "join")}>
              ⌘ ورود به لابی با کد
            </button>
            {panel === "join" && (
              <div className="panel anim-pop grid gap-2 p-3">
                <input
                  className="input text-center text-xl font-black tracking-[0.35em]"
                  dir="ltr"
                  placeholder="------"
                  value={code}
                  maxLength={6}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
                <input className="input" placeholder="نام شما" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
                <button className="btn btn-gold" disabled={code.length < 6 || !name.trim()} onClick={() => joinLobby(code, name.trim())}>
                  ورود به لابی
                </button>
              </div>
            )}
            <button className="btn btn-ghost !py-3" onClick={onLibrary}>
              ▤ کتابخانه‌ی کارت‌ها
            </button>
            {installEvt && (
              <button
                className="btn btn-ghost !py-3"
                onClick={async () => {
                  installEvt.prompt();
                  await installEvt.userChoice;
                  setInstallEvt(null);
                }}
              >
                ⬇ نصب برنامه روی دستگاه
              </button>
            )}
          </div>
        </div>

        <div className="relative order-1 mx-auto flex h-[300px] w-full max-w-sm items-center justify-center md:order-2 md:h-[420px]">
          <div className="absolute h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="absolute w-36 -rotate-[16deg] md:w-44" style={{ transform: "translateX(70px) rotate(-16deg)" }}>
            <CardFace k="shield" />
          </div>
          <div className="absolute w-36 rotate-[16deg] md:w-44" style={{ transform: "translateX(-70px) rotate(16deg)" }}>
            <CardFace k="swap" />
          </div>
          <div className="card-hero relative z-10 w-40 md:w-52">
            <CardFace k="goldenChance" />
          </div>
          <div className="absolute -bottom-2 w-20 opacity-90 md:w-24" style={{ transform: "translateX(-130px) rotate(-8deg)" }}>
            <CardBack />
          </div>
          <Burst count={14} power={130} />
        </div>
      </div>
    </div>
  );
}
