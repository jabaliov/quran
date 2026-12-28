import type { From, Item, Loop, Tape } from './types';
/** حقل الاختيار: التسجيلات المتاحة لسورة، أو سور تسجيل واحد، أو قائمة جاهزة */
export interface Line { from: From; items: Item[]; at: number; loop: Loop }
export const same = (a: Item, b: Item) => a.k === b.k && (a.k === 'tape' ? a.tape === (b as typeof a).tape && a.surah === (b as typeof a).surah : a.id === (b as typeof a).id);
/** التالي. end = خلص لحاله، فالتكرار يعيد نفس الشيء. وإذا هو اللي ضغط التالي ينتقل دايمًا */
export function next(l: Line, end = false, rnd: () => number = Math.random): number {
  const n = l.items.length; if (!n) return -1;
  if (end && l.loop === 'one') return l.at;
  // عشوائي: أي واحد غير الشغال الآن
  if (l.loop === 'shuffle') return n === 1 ? 0 : (l.at + 1 + Math.floor(rnd() * (n - 1))) % n;
  // من داخل السورة ما ننتقل لحالنا لقارئ ثاني: خلصت السورة، انتهينا
  if (end && l.from === 'surah') return -1;
  if (l.at + 1 < n) return l.at + 1; return end ? -1 : 0;
}
export const prev = (l: Line) => l.items.length ? (l.at - 1 + l.items.length) % l.items.length : -1;
/** الآية الشغالة عند هذه اللحظة، بالبحث النصفي. 0 = الاستعاذة والبسملة */
export function ayahAt(t: { ayah: number; start: number }[], ms: number): number { let a = 0, b = t.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (t[m].start <= ms) { r = m; a = m + 1; } else b = m - 1; } return r < 0 ? 0 : t[r].ayah; }
export function voices(all: Tape[], id: number): Tape[] { const me = all.find(t => t.id === id), by = new Map<number, Tape>(); for (const t of all) { const o = by.get(t.who); if (t.id === id || !o || o.id !== id && me && (t.way === me.way ? 2 : 0) + +(t.kind === me.kind) > (o.way === me.way ? 2 : 0) + +(o.kind === me.kind)) by.set(t.who, t); } return [...by.values()]; }
