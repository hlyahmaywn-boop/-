import type { CSSProperties } from "react";
import { CARD_MAP } from "../game/cards";
import type { CardKey } from "../game/types";

const A = "var(--accent)";

/** تصویر اختصاصی هر کارت (SVG) */
export function CardArt({ k }: { k: CardKey }) {
  const common = {
    viewBox: "0 0 100 100",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (k) {
    case "antenna":
      return (
        <svg {...common}>
          <path d="M50 44 38 90M50 44l12 46M42 74h16" />
          <path d="M50 44V30" />
          <circle cx="50" cy="26" r="5.5" fill={A} stroke="none" />
          <path d="M37 18a18 18 0 0 0 0 16M63 18a18 18 0 0 1 0 16" />
          <path d="M28 11a30 30 0 0 0 0 30M72 11a30 30 0 0 1 0 30" opacity=".7" />
        </svg>
      );
    case "duel":
      return (
        <svg {...common}>
          <path d="M25 75 75 25M75 75 25 25" />
          <path d="M30 58l12 12M70 58 58 70" strokeWidth="4.5" />
          <path d="M20 80l8-8M80 80l-8-8" strokeWidth="5" />
          <circle cx="50" cy="50" r="6" fill={A} stroke="none" />
          <path d="M50 8l2.5 6 6 2.5-6 2.5L50 25l-2.5-6-6-2.5 6-2.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "removeHand":
      return (
        <svg {...common}>
          <rect x="29" y="30" width="9" height="32" rx="4.5" />
          <rect x="40" y="20" width="9" height="42" rx="4.5" />
          <rect x="51" y="18" width="9" height="44" rx="4.5" />
          <rect x="62" y="28" width="9" height="34" rx="4.5" />
          <path d="M29 58 20 48M29 62v6a20 20 0 0 0 20 20h4a18 18 0 0 0 18-18V62" />
          <path d="M16 16 84 84" stroke={A} strokeWidth="6" />
        </svg>
      );
    case "emptyAgain":
      return (
        <svg {...common}>
          <path d="M76 38A28 28 0 0 0 24 40" />
          <path d="M24 22v18h18" />
          <path d="M24 62a28 28 0 0 0 52-2" />
          <path d="M76 78V60H58" />
          <circle cx="50" cy="50" r="10" strokeDasharray="3 5" stroke={A} />
        </svg>
      );
    case "freeStone":
      return (
        <svg {...common}>
          <path d="M14 82l6-12 14-5 14 6 5 11z" fill={A} fillOpacity=".4" />
          <path d="M26 66Q38 46 56 46" strokeDasharray="3 6" />
          <ellipse cx="64" cy="42" rx="15" ry="9" fill={A} fillOpacity=".25" />
          <circle cx="80" cy="35" r="6" />
          <path d="M86 35l7 2-7 3M50 40Q58 20 72 26M49 45 36 52" />
          <circle cx="81" cy="34" r="1.2" fill="currentColor" />
        </svg>
      );
    case "arrowTwo":
      return (
        <svg {...common}>
          <path d="M10 50h54M54 40l10 10-10 10M10 50l-5-8M10 50l-5 8M18 50l-5-8M18 50l-5 8" />
          <path d="M64 50 74 34M64 50l10 16" strokeDasharray="2 5" />
          <circle cx="82" cy="28" r="10" />
          <circle cx="82" cy="28" r="4" fill={A} stroke="none" />
          <circle cx="82" cy="72" r="10" />
          <circle cx="82" cy="72" r="4" fill={A} stroke="none" />
        </svg>
      );
    case "goldenChance":
      return (
        <svg {...common}>
          <path d="M28 14h44M28 86h44" strokeWidth="5" />
          <path d="M33 14c0 22 17 26 17 36S33 64 33 86M67 14c0 22-17 26-17 36s17 14 17 36" />
          <path d="M40 78h20l-5-9h-10z" fill={A} stroke="none" />
          <path d="M38 22h24c-2 9-12 12-12 17 0-5-10-8-12-17z" fill={A} fillOpacity=".55" stroke="none" />
          <path d="M82 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="currentColor" stroke="none" />
          <path d="M16 38l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M50 10 82 22v26c0 21-14 34-32 42C32 82 18 69 18 48V22z" fill={A} fillOpacity=".28" />
          <path d="M50 20 72 28v20c0 15-10 25-22 31-12-6-22-16-22-31V28z" opacity=".55" />
          <path d="m36 50 10 10 19-22" strokeWidth="5.5" />
        </svg>
      );
    case "extraMove":
      return (
        <svg {...common}>
          <path d="M14 38h58M60 26l12 12-12 12" />
          <path d="M86 64H28M40 52 28 64l12 12" />
          <path d="M82 8v16M74 16h16" stroke={A} strokeWidth="5" />
          <circle cx="50" cy="88" r="3" fill={A} stroke="none" />
        </svg>
      );
    case "captainSwap":
      return (
        <svg {...common}>
          <path d="M18 70 12 30l22 17 16-27 16 27 22-17-6 40z" fill={A} fillOpacity=".3" />
          <path d="M18 80h64" strokeWidth="5" />
          <circle cx="12" cy="28" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="50" cy="17" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="88" cy="28" r="3.5" fill="currentColor" stroke="none" />
          <path d="M30 92h40M62 86l8 6-8 6" opacity=".8" />
        </svg>
      );
    case "tacticalPause":
      return (
        <svg {...common}>
          <circle cx="50" cy="50" r="34" fill={A} fillOpacity=".14" />
          <path d="M50 8v8M50 84v8M8 50h8M84 50h8" />
          <rect x="37" y="35" width="9" height="30" rx="2.5" fill={A} stroke="none" />
          <rect x="54" y="35" width="9" height="30" rx="2.5" fill={A} stroke="none" />
          <path d="M76 20l5-5M24 20l-5-5" />
        </svg>
      );
    case "saveEmpty":
      return (
        <svg {...common}>
          <path d="M20 74v8c0 5 13 9 30 9s30-4 30-9v-8" />
          <ellipse cx="50" cy="74" rx="30" ry="9" fill={A} fillOpacity=".35" />
          <path d="M22 58v8c0 4 12 8 28 8s28-4 28-8v-8" />
          <ellipse cx="50" cy="58" rx="28" ry="8" fill={A} fillOpacity=".3" />
          <ellipse cx="50" cy="43" rx="26" ry="7.5" fill={A} fillOpacity=".25" />
          <path d="M50 8v22M39 19h22" strokeWidth="5.5" />
        </svg>
      );
    case "swap":
      return (
        <svg {...common}>
          <rect x="12" y="28" width="32" height="46" rx="5" transform="rotate(-12 28 51)" fill={A} fillOpacity=".25" />
          <rect x="56" y="26" width="32" height="46" rx="5" transform="rotate(12 72 49)" fill="currentColor" fillOpacity=".12" />
          <path d="M70 14H32M42 6l-10 8 10 8" />
          <path d="M30 88h38M58 80l10 8-10 8" />
          <circle cx="50" cy="50" r="4" fill={A} stroke="none" />
        </svg>
      );
  }
}

export function CardFace({ k, className = "" }: { k: CardKey; className?: string }) {
  const def = CARD_MAP[k];
  return (
    <div className={`gcard ${className}`} style={{ "--accent": def.accent } as CSSProperties}>
      <div className="gcard-frame">
        <div className="gcard-inner">
          <div className="gcard-tag">{def.category === "base" ? "کارت پایه" : "کارت اختصاصی"}</div>
          <div className="gcard-art">
            <CardArt k={k} />
          </div>
          <div className="gcard-name">{def.name}</div>
          <div className="gcard-short">{def.short}</div>
          <div className="gcard-shine" />
        </div>
      </div>
    </div>
  );
}

export function CardBack({ className = "" }: { className?: string }) {
  return (
    <div className={`gcard ${className}`}>
      <div className="gcard-frame">
        <div className="gcard-inner" style={{ padding: 0 }}>
          <div className="gcard-back-pattern" />
          <div className="absolute inset-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" style={{ width: "52%" }} fill="none" stroke="#e8c15a" strokeWidth="2.4">
              <path d="M50 6 94 50 50 94 6 50z" fill="rgba(5,8,25,.8)" />
              <path d="M50 18 82 50 50 82 18 50z" />
              <circle cx="50" cy="50" r="9" fill="#e8c15a" stroke="none" />
            </svg>
          </div>
          <div className="gcard-shine" />
        </div>
      </div>
    </div>
  );
}

/** کارتی که با انیمیشن سه‌بعدی می‌چرخد */
export function FlipCard({ faceUp, k, className = "" }: { faceUp: boolean; k: CardKey | "hidden"; className?: string }) {
  return (
    <div className={`flip ${className}`} style={{ aspectRatio: "2 / 3", width: "100%" }}>
      <div className={`flip-inner ${faceUp && k !== "hidden" ? "" : "down"}`}>
        <div className="flip-face">{k !== "hidden" ? <CardFace k={k} /> : <CardBack />}</div>
        <div className="flip-face flip-back">
          <CardBack />
        </div>
      </div>
    </div>
  );
}
