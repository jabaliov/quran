import type { Clip, Person, Surah, Tape } from './types';
export interface Book { surahs: Surah[]; people: Person[]; tapes: Map<number, Tape>; who: Map<number, Person>; ways: string[]; mosques: [string, number[]][] }
let book: Book; export const B = () => book;
const file = async <T,>(f: string): Promise<T> => { const r = await fetch(`./data/${f}`); if (!r.ok) throw new Error(f); return r.json(); };
/** سور التسجيل مكتوبة كمدى: 0 = كل السور */
const list = (h: number | number[]) => Array.isArray(h) ? h : Array.from({ length: 114 }, (_, i) => i + 1);
export async function open() {
  const d = await file<{ mosques: [string, number[]][]; surahs: [string, number, number][]; ways: string[]; people: { id: number; n: string; l?: string; w?: 1; p?: string; t: [number, number, Tape['kind'], string, number | number[], number, string?][] }[] }>('book.json');
  const tapes = new Map<number, Tape>(), who = new Map<number, Person>();
  const people = d.people.map(p => { const o: Person = { id: p.id, name: p.n, land: p.l, woman: p.w, pic: p.p, tapes: p.t.map(([id, w, kind, at, has, time, note]) => { const t: Tape = { id, who: p.id, way: d.ways[w], kind, at, has: list(has), time: time || undefined, note }; tapes.set(id, t); return t; }) }; who.set(p.id, o); return o; });
  book = { surahs: d.surahs.map(([name, ayat, m], i) => ({ n: i + 1, name, ayat, makki: !!m })), people, tapes, who, ways: d.ways, mosques: d.mosques };
}
let clipping: Promise<Clip[]> | undefined; export const clips = () => clipping ??= file<Clip[]>('clips.json').catch(() => { clipping = undefined; return []; });
export const src = (t: Tape, s: number) => `${t.at}${String(s).padStart(3, '0')}.mp3`;
/** نص كل رواية من مصحفها. إذا ما عندنا نصها ما نعرض نص رواية ثانية مكانها */
const TEXT: [RegExp, string][] = [[/^حفص/, 'hafs'], [/^شعبة/, 'shubah'], [/^ورش/, 'warsh'], [/^قالون/, 'qalun'], [/^الدوري عن أبي عمرو/, 'duri'], [/^السوسي/, 'susi'], [/^البزي عن/, 'bazzi']];
export const textKey = (way: string) => TEXT.find(([r]) => r.test(way))?.[1];
const texts = new Map<string, Promise<string[]>>();
export const text = (k: string, s: number) => { const u = `text/${k}/${s}.json`; let p = texts.get(u); if (!p) { p = file<string[]>(u); p.catch(() => texts.delete(u)); texts.set(u, p); } return p; };
export interface Beat { ayah: number; start: number; end: number }
/** توقيت الآيات من mp3quran.net وقت الحاجة. ما نعتمده إلا إذا عدد آياته يطابق نص نفس الرواية */
export async function beats(t: Tape, s: number, ayat: number): Promise<Beat[]> {
  if (!t.time) return [];
  try { const r = await fetch(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${t.time}`); if (!r.ok) return []; const d = (await r.json() as any[]).map(x => ({ ayah: x.ayah, start: x.start_time, end: x.end_time })); return d.length && Math.max(...d.map(x => x.ayah)) === ayat && d.every((x, i) => !i || x.start >= d[i - 1].start) ? d : []; } catch { return []; }
}
