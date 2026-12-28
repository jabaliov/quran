/** الختمة: الباقي يتوزع كل يوم على الأيام الباقية، فلو فاتك يوم ينقسم على اللي بعده لحاله */
export interface Khatma { tape: number; end: string; at: number; day: string; to: number }
export const TOTAL = 6236;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const noon = (s: string) => new Date(`${s}T12:00:00`).getTime();
export const daysLeft = (k: Pick<Khatma, 'end'>, now: string) => Math.max(1, Math.round((noon(k.end) - noon(now)) / 864e5) + 1);
export const plus = (now: string, n: number) => today(new Date(noon(now) + n * 864e5));
/** size: طول كل آية بالحروف. القسمة على الطول أعدل من عدد الآيات */
export function portion(size: number[], at: number, days: number): number { const all = size.slice(at).reduce((a, b) => a + b, 0), want = all / days; if (days <= 1) return size.length; let sum = 0, i = at; while (i < size.length) { const n = sum + size[i]; if (i > at && n - want > want - sum) break; sum = n; i++; if (sum >= want) break; } return i; }
/** يبدأ يومًا جديدًا إذا تغيّر التاريخ */
export const roll = (k: Khatma, size: number[], now: string): Khatma => k.day === now || k.at >= size.length ? k : { ...k, day: now, to: portion(size, k.at, daysLeft(k, now)) };
/** رقم الآية في المصحف كله إلى سورة وآية، والعكس */
export function place(ayat: number[], i: number): [number, number] { let s = 0; while (s < ayat.length - 1 && i >= ayat[s]) i -= ayat[s++]; return [s + 1, i + 1]; }
export const index = (ayat: number[], s: number, a: number) => ayat.slice(0, s - 1).reduce((x, y) => x + y, 0) + a - 1;
