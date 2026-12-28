import { get, set } from './store';
/** صور الشاشة: صورنا، ومعها أو بدالها صور يرسلها من جواله. تبقى على الجهاز نفسه */
export const OURS = [1, 2, 3, 4, 5, 6].map(n => `./calm/${n}.jpg`);
const db = () => new Promise<IDBDatabase>((y, n) => { const r = indexedDB.open('quran', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { autoIncrement: true }); r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
const run = async <T,>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await db(); return new Promise<T>((y, n) => { const r = f(d.transaction('pics', m).objectStore('pics')); r.onsuccess = () => { y(r.result); d.close(); }; r.onerror = () => { n(r.error); d.close(); }; }); };
/** نصغّرها لمقاس الشاشة، فما تثقل الجهاز */
export async function addPic(b: Blob) { const i = await createImageBitmap(b), k = Math.min(1, 1920 / i.width, 1920 / i.height), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); const o = await new Promise<Blob | null>(y => c.toBlob(y, 'image/jpeg', .86)); if (!o) throw new Error('صورة ما انقرت'); await run('readwrite', s => s.add(o)); set('pics', Date.now()); }
export const mine = async () => { const k = await run('readonly', s => s.getAllKeys()), v = await run('readonly', s => s.getAll() as IDBRequest<Blob[]>); return k.map((x, i) => ({ key: x, url: URL.createObjectURL(v[i]) })); };
export const dropPic = async (k: IDBValidKey) => { await run('readwrite', s => s.delete(k)); set('pics', Date.now()); };
export const onlyMine = () => get('onlymine', true);
export async function pictures() { const m = await mine().catch(() => []); return m.length ? onlyMine() ? m.map(x => x.url) : [...m.map(x => x.url), ...OURS] : OURS; }
