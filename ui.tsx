import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const fa = (n: number | string) => String(n).replace(/\d/g, (d) => FA[+d]);

export function fmtTime(ms: number) {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return fa(`${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`);
}

export function useNow(active: boolean, every = 100) {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setN(Date.now());
    const id = setInterval(() => setN(Date.now()), every);
    return () => clearInterval(id);
  }, [active, every]);
  return n;
}

/** انفجار ذرات درخشان */
export function Burst({ color = "#f3d57c", count = 36, power = 220 }: { color?: string; count?: number; power?: number }) {
  const ps = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = power * (0.35 + Math.random() * 0.75);
        return {
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          t: 0.8 + Math.random() * 0.9,
          c: Math.random() > 0.35 ? color : "#fff3c4",
          s: 4 + Math.random() * 7,
        };
      }),
    [count, color, power]
  );
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {ps.map((p, i) => (
        <span
          key={i}
          className="burst-p"
          style={
            {
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
              "--t": `${p.t}s`,
              background: p.c,
              width: p.s,
              height: p.s,
              boxShadow: `0 0 10px 2px ${p.c}`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Sparkles({ n = 22 }: { n?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: n }, () => ({
        l: Math.random() * 100,
        t: Math.random() * 100,
        d: Math.random() * 4,
        s: 0.6 + Math.random() * 1.2,
      })),
    [n]
  );
  return (
    <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden>
      {items.map((p, i) => (
        <span key={i} className="sparkle" style={{ left: `${p.l}%`, top: `${p.t}%`, animationDelay: `${p.d}s`, transform: `scale(${p.s})` }} />
      ))}
    </div>
  );
}

export function Modal({
  children,
  onClose,
  z = 50,
  className = "",
}: {
  children: ReactNode;
  onClose?: () => void;
  z?: number;
  className?: string;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div
      className={`anim-fade fixed inset-0 flex items-center justify-center p-3 ${className}`}
      style={{ zIndex: z, background: "radial-gradient(circle at 50% 40%, rgba(10,18,48,.86), rgba(0,0,0,.93))" }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      {children}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-1.5 text-start"
    >
      <span className="text-sm text-slate-200">{label}</span>
      <span
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
        style={{ background: on ? "linear-gradient(135deg,#e8c15a,#b8861b)" : "rgba(255,255,255,.14)" }}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: on ? "1.35rem" : "0.15rem" }}
        />
      </span>
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-amber-200/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export function NumberStepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm text-slate-200">{label}</span>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost !px-3 !py-1" onClick={() => onChange(Math.max(min, value - 1))} aria-label="کم کردن">
          −
        </button>
        <span className="w-8 text-center font-bold text-amber-200">{fa(value)}</span>
        <button className="btn btn-ghost !px-3 !py-1" onClick={() => onChange(Math.min(max, value + 1))} aria-label="زیاد کردن">
          +
        </button>
      </div>
    </div>
  );
}

export function TeamChip({ name, color, className = "" }: { name: string; color: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${className}`}
      style={{ background: `${color}26`, border: `1px solid ${color}88`, color: "#fff" }}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
      {name}
    </span>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 48 48" className={size === "lg" ? "h-14 w-14" : "h-9 w-9"}>
        <defs>
          <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe7a1" />
            <stop offset=".5" stopColor="#e8c15a" />
            <stop offset="1" stopColor="#b8861b" />
          </linearGradient>
        </defs>
        <path d="M24 2 46 24 24 46 2 24z" fill="#0a1230" stroke="url(#lg1)" strokeWidth="2.5" />
        <circle cx="24" cy="24" r="6" fill="url(#lg1)" />
        <circle cx="24" cy="24" r="12" fill="none" stroke="url(#lg1)" strokeWidth="1.2" strokeDasharray="2 3" />
      </svg>
      <div className="leading-tight">
        <div className={`gold-text font-black ${size === "lg" ? "text-4xl" : "text-lg"}`}>گل یا پوچ</div>
        <div className={`text-slate-400 ${size === "lg" ? "text-sm" : "text-[10px]"}`}>مدیریت کارت‌های دیجیتال</div>
      </div>
    </div>
  );
}
