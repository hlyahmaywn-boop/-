// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, act, cleanup, within } from "@testing-library/react";
import App from "../src/App";
import { getSnap } from "../src/game/store";
import { CARDS } from "../src/game/cards";
import { canUse } from "../src/game/engine";

beforeAll(() => {
  (Element.prototype as any).animate = () => ({});
  (window as any).confirm = () => true;
});

const click = (t: string | RegExp) => fireEvent.click(screen.getByText(t));
const clickBtn = (name: RegExp | string) => fireEvent.click(screen.getByRole("button", { name }));

describe("جریان کامل برنامه", () => {
  it("لابی → بازی → کارت → تایمر → نتیجه → تاریخچه", async () => {
    render(<App />);
    click(/ساخت لابی با یک دستگاه مشترک/);
    for (const n of ["علی", "رضا", "مریم", "سارا"]) {
      fireEvent.change(screen.getByPlaceholderText("نام بازیکن جدید"), { target: { value: n } });
      clickBtn("افزودن");
    }
    click(/تقسیم تصادفی/);
    clickBtn(/▶ شروع بازی/);

    const g0 = getSnap().app.game!;
    expect(g0.hands.red.length).toBe(4);
    expect(g0.reserves.red.length).toBe(10);
    expect(screen.getAllByText(/نوبت تیم/).length).toBeGreaterThan(0);
    // هیچ مفهومی از دارنده‌ی گل در رابط نباشد
    expect(document.body.textContent).not.toMatch(/دارنده.{0,3}گل|گل.{0,10}دست کیست.*ثبت کنید/);

    // دست‌ها پشت‌رو هستند و باید با دکمه نمایش داده شوند
    expect(screen.queryAllByLabelText("کارت پشت‌رو").length).toBe(8);
    click(/نمایش دست تیم قرمز/);
    const redHand = getSnap().app.game!.hands.red;
    const names = redHand.map((c) => CARDS.find((d) => d.key === c.key)!.name);
    for (const n of names) expect(screen.getAllByLabelText(n).length).toBeGreaterThan(0);
    // دست آبی همچنان پشت‌رو
    expect(screen.queryAllByLabelText("کارت پشت‌رو").length).toBe(4);

    // لمس کارت → پنجره‌ی توضیحات، بدون مصرف
    fireEvent.click(screen.getAllByLabelText(names[0])[0]);
    expect(screen.getByText("عملکرد کارت")).toBeTruthy();
    expect(screen.getByText("شرایط استفاده")).toBeTruthy();
    expect(screen.getByText("محدودیت‌ها")).toBeTruthy();
    expect(screen.getByText("زمان مناسب استفاده")).toBeTruthy();
    expect(screen.getByText("تأثیر کارت")).toBeTruthy();
    clickBtn("بازگشت");
    expect(getSnap().app.game!.hands.red.length).toBe(4); // مصرف نشده

    // تایمر
    click(/▶ شروع/);
    expect(getSnap().app.game!.timer.status).toBe("running");
    click(/⏸ توقف/);
    expect(getSnap().app.game!.timer.status).toBe("paused");
    click(/▶ ادامه/);
    click(/ثبت خالی‌بازی/);
    expect(getSnap().app.game!.empties.remaining).toBe(2);
    expect(screen.getByText(/خالی‌بازی باقی‌مانده/).textContent).toContain("۲");

    // پایان تلاش و پاسخ «بله»
    const turnBefore = getSnap().app.game!.turn;
    click(/پایان تلاش و تعیین نتیجه/);
    expect(screen.getByText(/آیا تیم حدس‌زننده/)).toBeTruthy();
    click(/خیر، گل گرفته نشد/);
    expect(getSnap().app.game!.turn).toBe(turnBefore);
    expect(getSnap().app.game!.empties.remaining).toBe(2);
    click(/پایان تلاش و تعیین نتیجه/);
    click(/بله، گل گرفته شد/);
    expect(getSnap().app.game!.turn).not.toBe(turnBefore);
    expect(getSnap().app.game!.empties.remaining).toBe(3);

    // تاریخچه
    click(/تاریخچه/);
    expect(screen.getAllByText(/گل را گرفت|گل را نگرفت/).length).toBeGreaterThan(0);
    cleanup();
  });

  it("استفاده‌ی واقعی از کارت از طریق رابط + مصرف فقط پس از تأیید", () => {
    cleanup();
    render(<App />);
    const snap = getSnap();
    const g = snap.app.game!;
    const team = g.turn;
    const usable = g.hands[team].find((c) => c.key !== "hidden" && c.key !== "swap" && c.key !== "captainSwap" && canUse(snap.app, team, c.uid).ok);
    if (!usable) return; // دست تصادفی ممکن است کارت قابل‌استفاده نداشته باشد
    const nm = CARDS.find((d) => d.key === usable.key)!.name;
    const label = (team === "red" ? "نمایش دست تیم قرمز" : "نمایش دست تیم آبی");
    fireEvent.click(screen.getByText(new RegExp(snap.app.lobby!.teams[team].name.slice(-3) === "" ? label : label)));
    fireEvent.click(screen.getAllByLabelText(nm)[0]);
    expect(getSnap().app.game!.hands[team].length).toBe(g.hands[team].length);
    clickBtn("استفاده از کارت");
    const g2 = getSnap().app.game!;
    expect(g2.hands[team].some((c) => c.uid === usable.uid)).toBe(false);
    expect(g2.history.at(-1)!.cardKey).toBe(usable.key);
    expect(screen.getByText(/اجرا شد/)).toBeTruthy();
  });

  it("کتابخانه همه‌ی ۱۳ کارت را نشان می‌دهد", () => {
    cleanup();
    render(<App />);
    fireEvent.click(screen.getByTitle("کتابخانه‌ی کارت‌ها"));
    for (const c of CARDS.filter((x) => x.category === "base")) expect(screen.getAllByText(c.name).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/عملکرد:/).length).toBe(6);
    fireEvent.click(screen.getByText(/کارت‌های اختصاصی/));
    for (const c of CARDS.filter((x) => x.category === "special")) expect(screen.getAllByText(c.name).length).toBeGreaterThan(0);
    expect(within(document.body).getAllByText(/شرایط استفاده:/).length).toBe(7);
  });
});
