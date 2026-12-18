import { useState } from "react";
import { CARDS, type CardDef } from "../game/cards";
import { CardFace } from "../components/CardArt";
import { CardModal } from "../components/CardModal";
import { Logo, fa } from "../components/ui";

export function Library({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<"base" | "special">("base");
  const [sel, setSel] = useState<{ def: CardDef; rect: DOMRect } | null>(null);
  const list = CARDS.filter((c) => c.category === tab);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-5xl px-3 pb-16 pt-4">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Logo />
        <button className="btn btn-ghost" onClick={onBack}>
          → بازگشت
        </button>
      </div>
      <h1 className="gold-text mb-1 text-2xl font-black">کتابخانه‌ی کارت‌ها</h1>
      <p className="mb-4 text-sm leading-7 text-slate-300">
        هر تیم یک مجموعه‌ی مستقل ۱۴ کارتی دارد (۷ کارت پایه + ۷ کارت اختصاصی). در شروع بازی ۴ کارت تصادفی به دست تیم می‌رسد و ۱۰ کارت در دسته‌ی ذخیره‌ی
        مخفی می‌ماند. روی هر کارت بزنید تا بزرگ شود.
      </p>
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-amber-300/20 bg-black/30 p-1.5">
        {(["base", "special"] as const).map((t) => (
          <button
            key={t}
            className={`btn ${tab === t ? "btn-gold" : "!bg-transparent text-slate-300"}`}
            onClick={() => setTab(t)}
          >
            {t === "base" ? `کارت‌های پایه (${fa(CARDS.filter((c) => c.category === "base").reduce((s, c) => s + c.copies, 0))})` : `کارت‌های اختصاصی (${fa(CARDS.filter((c) => c.category === "special").reduce((s, c) => s + c.copies, 0))})`}
          </button>
        ))}
      </div>

      <div className="grid gap-5">
        {list.map((c) => (
          <article key={c.key} className="panel anim-up grid gap-4 p-4 sm:grid-cols-[170px_1fr]">
            <button
              className="hand-card live mx-auto w-40 sm:w-full"
              onClick={(e) => setSel({ def: c, rect: e.currentTarget.getBoundingClientRect() })}
              aria-label={`نمایش ${c.name}`}
            >
              <CardFace k={c.key} />
            </button>
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h2 className="gold-text text-xl font-black">{c.name}</h2>
                <span className="rounded-full bg-black/30 px-2 py-0.5 text-[11px] text-amber-100">تعداد برای هر تیم: {fa(c.copies)}</span>
              </div>
              <dl className="grid gap-2 text-[13.5px] leading-7">
                <Row t="عملکرد" v={c.what} />
                <Row t="شرایط استفاده" v={c.condition} />
                <Row t="محدودیت‌ها" v={c.limits} />
                <Row t="زمان مناسب" v={c.when} />
                <Row t="تأثیر" v={c.target} />
              </dl>
            </div>
          </article>
        ))}
      </div>
      {sel && <CardModal cardKey={sel.def.key} origin={sel.rect} mode="view" onClose={() => setSel(null)} />}
    </div>
  );
}

function Row({ t, v }: { t: string; v: string }) {
  return (
    <div>
      <dt className="inline font-bold text-amber-300">{t}: </dt>
      <dd className="inline text-slate-200">{v}</dd>
    </div>
  );
}
