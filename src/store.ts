import type { Khatma } from './khatma';
import type { Item } from './types';
/** كل شيء على الجهاز، وما فيه سيرفر */
const K = 'quran:'; export const get = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(K + k) ?? '') as T; } catch { return d; } };
const subs = new Set<() => void>(); export const watch = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const set = (k: string, v: unknown) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch { /* التخزين مقفل */ } subs.forEach(f => f()); };
export interface List { id: string; name: string; items: Item[] }
export const lists = () => get<List[]>('lists', []);
export const saveList = (l: List) => { const a = lists(), i = a.findIndex(x => x.id === l.id); if (i < 0) a.push(l); else a[i] = l; set('lists', a); };
export const dropList = (id: string) => set('lists', lists().filter(l => l.id !== id));
const key = (i: Item) => i.k === 'tape' ? `t${i.tape}.${i.surah}` : `${i.k[0]}${i.id}`; export const keyOf = key;
export const loved = (i: Item) => get<Item[]>('love', []).some(x => key(x) === key(i));
export const love = (i: Item) => { const a = get<Item[]>('love', []); set('love', loved(i) ? a.filter(x => key(x) !== key(i)) : [i, ...a]); };
/** آخر مكان لكل تسجيل، ونحتفظ بآخر ٤٠ */
export interface Spot { i: Item; at: number; of: number; t: number }
export const spots = () => get<Spot[]>('spots', []);
export const mark = (i: Item, at: number, of: number) => { const a = spots().filter(s => key(s.i) !== key(i)); if (at > 15 && of - at > 10) a.unshift({ i, at, of, t: Date.now() }); set('spots', a.slice(0, 40)); };
export const spot = (i: Item) => spots().find(s => key(s.i) === key(i))?.at ?? 0;
export const dropSpot = (i: Item) => set('spots', spots().filter(s => key(s.i) !== key(i)));
export const khatma = () => get<Khatma | null>('khatma', null);
/** قفل الخروج: نحفظ بصمة الرمز مو الرمز */
export const digest = async (p: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`quran.exit.${p}`)))].map(x => x.toString(16).padStart(2, '0')).join('');
export const lock = () => get<string>('lock', '');
