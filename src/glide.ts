/** حركة الصفحة والضغط المطوّل بالريموت. كل خطوة بعدها رسمة، فما تعلق الشاشة مهما كان الجهاز بطيئًا */
let to: HTMLElement | null = null, rail: HTMLElement | null = null, by = 0, run = 0, last = 0;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scroller = (e: HTMLElement | null): HTMLElement | null => { for (let p = e?.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return p; return null; };
/** جزء من المسافة كل رسمة، وبكسل على الأقل عشان توصل */
const part = (d: number, k: number) => Math.abs(d) < 1.5 ? 0 : Math.sign(d) * Math.max(1, Math.abs(d) * k);
function frame(t: number) {
  const k = still() ? 1 : 1 - Math.exp(-Math.min(50, last ? t - last : 16) / 85); last = t; let dx = 0, dy = by;
  // نقيس مكان العنصر كل مرة، لأن ارتفاع الصفوف يتغير وقت ما تظهر
  if (to) { if (!to.isConnected) return stop(); const r = to.getBoundingClientRect(); dy = (r.top + r.bottom - innerHeight) / 2; if (rail) { const b = rail.getBoundingClientRect(); dx = (r.left + r.right - b.left - b.right) / 2; } }
  const y0 = scrollY, x0 = rail?.scrollLeft ?? 0, sy = part(dy, k), sx = part(dx, k); if (sy) scrollTo(0, y0 + sy); if (rail && sx) rail.scrollLeft = x0 + sx;
  const my = scrollY - y0, mx = (rail?.scrollLeft ?? 0) - x0; if (by) by = my ? by - my : 0;
  run = Math.abs(my) + Math.abs(mx) > .2 && (to || by) ? requestAnimationFrame(frame) : 0;
}
const go = () => { if (!run) { last = 0; run = requestAnimationFrame(frame); } };
export function stop() { cancelAnimationFrame(run); run = 0; to = null; by = 0; }
/** يوصّل العنصر لنص الشاشة، ولو تغيّر الهدف في النص يكمّل من مكانه */
export function glide(e: HTMLElement) { by = 0; to = e; rail = scroller(e); go(); }
export function glideBy(y: number) { to = null; rail = null; by = Math.sign(by) === Math.sign(y) ? Math.sign(y) * Math.min(Math.abs(by + y), innerHeight) : y; go(); }
/* الزر المضغوط: النظام يرسل تكرارات أسرع من الرسم فتتراكم. نخطو على وقتنا لين يرفع إصبعه */
let key = '', beat = 0, turn = 0;
export const HOLD = { first: 130, fast: 78, lost: 420 };
export function hold(k: string, step: () => boolean) {
  beat = performance.now(); if (key === k) return; release(); key = k; let at = 0, n = 0;
  const f = (t: number) => { if (key !== k || performance.now() - beat > HOLD.lost) return release(); if (t - at >= Math.max(HOLD.fast, HOLD.first - n * 9)) { at = t; n++; if (!step()) return release(); } turn = requestAnimationFrame(f); };
  turn = requestAnimationFrame(f);
}
export function release() { cancelAnimationFrame(turn); key = ''; }
addEventListener('keyup', release); addEventListener('blur', release); addEventListener('hashchange', () => { release(); stop(); }); addEventListener('wheel', stop, { passive: true }); addEventListener('pointerdown', stop);
