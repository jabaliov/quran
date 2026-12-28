// تنقل بالأسهم: يختار أقرب عنصر في الاتجاه حسب مكانه على الشاشة
import { glide, glideBy, hold, stop } from './glide';
const PICK = 'a[href],button:not([disabled]),input,[tabindex="0"]';
const items = (near?: (e: HTMLElement) => boolean) => { const no = document.documentElement.dataset.tv ? '[inert],.rail h2' : '[inert]'; return [...document.querySelectorAll<HTMLElement>(PICK)].filter(e => (!near || near(e)) && !e.closest(no) && e.offsetParent !== null); };
const last = new Map<string, string>();
type Dir = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';
/** الصفوف البعيدة ما نقيس اللي داخلها: قياسها يجبر المتصفح يرسمها كلها، وهذا اللي كان يعلّق الشاشة */
function close(a: DOMRect): (e: HTMLElement) => boolean { const seen = new Map<Element, boolean>(), h = innerHeight * 1.6; return e => { const r = e.closest('.rail,.shelf'); if (!r) return true; let ok = seen.get(r); if (ok === undefined) { const b = r.getBoundingClientRect(); seen.set(r, ok = b.bottom > a.top - h && b.top < a.bottom + h); } return ok; }; }
export const move = (dir: Dir, held = false) => step(dir, true) || !held && step(dir, false);
function step(dir: Dir, near: boolean): boolean {
  const from = document.activeElement as HTMLElement | null;
  if (!from || from === document.body) { focusFirst(); return true; }
  const a = from.getBoundingClientRect(), horizontal = dir === 'ArrowLeft' || dir === 'ArrowRight', sign = dir === 'ArrowLeft' || dir === 'ArrowUp' ? -1 : 1;
  const row = from.closest('[data-row]');
  let best: HTMLElement | null = null, cost = Infinity; const by = close(a);
  for (const e of items(near ? by : undefined)) {
    if (e === from) continue;
    const r = e.getBoundingClientRect();
    const main = horizontal ? sign * ((r.left + r.right) - (a.left + a.right)) / 2 : sign > 0 ? r.top - a.bottom + 4 : a.top - r.bottom + 4;
    if (main <= 0) continue;
    if (horizontal && (r.bottom < a.top + 6 || r.top > a.bottom - 6)) continue;
    const side = horizontal ? Math.abs((r.top + r.bottom) - (a.top + a.bottom)) / 2 : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)) + Math.abs((r.left + r.right) - (a.left + a.right)) / 40;
    const c = main + side * (horizontal ? 3 : 1.2) - (horizontal && row && row.contains(e) ? 50 : 0);
    if (c < cost) { cost = c; best = e; }
  }
  if (!best && horizontal && from.closest('.keys')) best = document.querySelector<HTMLElement>('.finds a,.finds button');
  if (!best && dir === 'ArrowLeft' && !from.closest('.screen')) best = document.querySelector<HTMLElement>('.screen.mini .btn');
  if (!best) return false;
  focus(best); return true;
}
export function focus(e: HTMLElement) { e.focus({ preventScroll: true }); glide(e); }
/** قفزة بعيدة: بدون حركة، ومرتين لأن ارتفاع الصفوف المخفية يتغير لما تظهر */
export function jump(e: HTMLElement | null) { if (!e) return; stop(); const go = () => e.scrollIntoView({ block: 'center', behavior: 'auto' }); e.focus({ preventScroll: true }); go(); setTimeout(go, 80); }
export function focusFirst() { const e = document.querySelector<HTMLElement>('[data-start=first]') ?? document.querySelector<HTMLElement>('[data-start]') ?? document.querySelector<HTMLElement>('main a[href],main button') ?? items()[0]; if (e) e.focus({ preventScroll: true }); }
export const remember = (route: string) => { const h = (document.activeElement as HTMLElement)?.getAttribute?.('href'); if (h) last.set(route, h); };
export function restore(route: string) { const h = last.get(route); const e = h && [...document.querySelectorAll<HTMLElement>('main a')].find(x => x.getAttribute('href') === h); if (e) focus(e); else focusFirst(); }
export function install(back: () => void) {
  // لما يرجع من يوتيوب أو من البحث الصوتي، النظام يرمي التحديد لأول الصفحة، فنرجّعه مكانه
  let spot: Element | null = null; addEventListener('quranpause', () => { const e = document.activeElement; if (e && e !== document.body) spot = e; });
  (window as any).quranWake = () => { dispatchEvent(new Event('quranwake')); if (spot?.isConnected) focus(spot as HTMLElement); if (!document.activeElement || document.activeElement === document.body) focusFirst(); };
  addEventListener('keydown', ev => {
    const t = ev.target as HTMLElement, typing = t instanceof HTMLInputElement && t.type !== 'range';
    if (ev.key.startsWith('Arrow')) {
      if (typing && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && (t as HTMLInputElement).value) return;
      if (ev.defaultPrevented) return;
      const tv = document.documentElement.dataset.tv, k = ev.key as Dir, flat = k === 'ArrowLeft' || k === 'ArrowRight';
      // مضغوط: يمشي لحاله لين يرفع إصبعه، ويوقف عند الخانات اللي أسهمها لها معنى ثاني
      if (ev.repeat) { ev.preventDefault(); return hold(k, () => { const f = document.activeElement; if (flat && f instanceof HTMLInputElement && f.type === 'range') return false; if (move(k, true)) return true; if (flat) return false; glideBy(k === 'ArrowDown' ? 220 : -220); return true; }); }
      const went = move(k);
      // التلفاز له تنقّل خاص فيه ينقز لمكان بعيد إذا وصلنا الحافة، فنوقفه ونمرر الصفحة بدله
      if (went || tv) ev.preventDefault();
      if (!went && tv && !flat) glideBy(k === 'ArrowDown' ? 220 : -220);
      document.documentElement.dataset.keys = '1';
    } else if (ev.key === 'Escape' || ev.key === 'GoBack' || (ev.key === 'Backspace' && !typing)) { ev.preventDefault(); back(); }
  });
  addEventListener('pointermove', () => { delete document.documentElement.dataset.keys; }, { passive: true });
}
/** أول رجوع من تحت يطلّعك لأول الرئيسية، والثاني يقفل */
export function focusTop() { stop(); scrollTo(0, 0); focusFirst(); }
