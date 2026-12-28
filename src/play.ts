import { B, beats, src, text, textKey, type Beat } from './data';
import { ayahAt, next, prev, type Line } from './order';
import { get, mark, set, spot } from './store';
import type { Item, Loop, Tape } from './types';
import { index } from './khatma';
import { khatma } from './store';
/** المشغّل: ملف صوت واحد يعيش طول ما التطبيق مفتوح، فالتنقل بين الصفحات ما يقطع التلاوة */
export const audio = new Audio(); audio.preload = 'auto';
export interface Now { line: Line; item: Item; words: string[]; beats: Beat[]; way?: string; ayah: number; busy: boolean; bad?: string; say?: string }
let now: Now | null = null, turn = 0, tries = 0; const subs = new Set<() => void>(); export const on = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }; const tell = () => subs.forEach(f => f());
export const N = () => now;
/** تكرار آيات: من وإلى، وكم مرة، ووقفة يردد فيها */
export interface Drill { from: number; to: number; times: number; rest: number; n: number }
let drill: Drill | null = null, resting = 0; export const D = () => drill;
export function setDrill(d: Drill | null) { drill = d; clearTimeout(resting); if (d && now) seekAyah(d.from); tell(); }
/** مؤقت الإيقاف: بعد دقائق، أو بعد نهاية السورة */
let off = 0, offAt = 0, offEnd = false; export const sleepLeft = () => offEnd ? -1 : offAt ? Math.max(0, offAt - Date.now()) : 0;
export function sleep(min: number) { clearTimeout(off); offAt = 0; offEnd = min < 0; if (min > 0) { offAt = Date.now() + min * 60000; off = setTimeout(() => { offAt = 0; pause(); tell(); }, min * 60000) as unknown as number; } tell(); }
const tv = () => (window as any).QuranTV;
/** ورد الختمة: يوقف عند آخر آية فيه، ويحفظ مكانك أول بأول */
let ward: { tape: number; surah: number; ayah: number; to: number } | null = null; export const setWard = (w: typeof ward) => { ward = w; };
function step(s: number, a: number) { const k = khatma(); if (k && ward) set('khatma', { ...k, at: Math.max(k.at, index(B().surahs.map(x => x.ayat), s, a)) }); }
function finish() { const k = khatma(), w = ward; ward = null; if (k && w) set('khatma', { ...k, at: w.to }); }
/** نفس القارئ من تسجيل ثاني، إذا الأول وقف من مصدره */
const spare = (t: Tape, s: number, not: number[]) => B().who.get(t.who)!.tapes.filter(x => !not.includes(x.id) && x.has.includes(s)).sort((a, b) => +(b.way === t.way) - +(a.way === t.way))[0]; let failed: number[] = [];
export function play(line: Line, from?: number, say?: string) {
  if (line.at < 0 || !line.items[line.at]) return; keep(); clearTimeout(resting); drill = null; const item = line.items[line.at], my = ++turn; if (item.k !== 'tape' || ward && item.tape !== ward.tape) ward = null; if (!say) failed = [];
  now = { line, item, words: [], beats: [], ayah: 0, busy: true, say }; audio.onerror = null; 
  if (item.k === 'radio') { audio.src = item.at; audio.onloadedmetadata = null; audio.onerror = () => { if (my !== turn || !now) return; now.busy = false; now.bad = 'الإذاعة ما ترد الآن. جرّب إذاعة ثانية.'; tell(); }; audio.play().catch(() => { if (my === turn && now) { now.busy = false; tell(); } }); session(); tell(); return; }
  if (item.k !== 'tape') { audio.pause(); audio.removeAttribute('src'); now.busy = false; tell(); return; }
  const t = B().tapes.get(item.tape); if (!t) { now.busy = false; now.bad = 'هذا التسجيل ما عاد موجودًا.'; tell(); return; }
  now.way = t.way; const at = from ?? spot(item); audio.src = src(t, item.surah); audio.onloadedmetadata = () => { if (my === turn && at > 0 && at < audio.duration - 10) audio.currentTime = at; };
  audio.onerror = () => { if (my !== turn || !now) return; if (tries++ < 2) { setTimeout(() => my === turn && play(line, audio.currentTime || at), 1500); return; } tries = 0; if (navigator.onLine) { failed.push(t.id); const o = spare(t, item.surah, failed); if (o && !ward) { const items = [...line.items]; items[line.at] = { ...item, tape: o.id }; return play({ ...line, items }, 0, 'التسجيل الأول ما اشتغل، وهذا تسجيل ثاني لنفس القارئ.'); } } now.busy = false; now.bad = navigator.onLine ? 'التسجيل ما اشتغل. جرّب قارئًا ثانيًا.' : 'ما فيه إنترنت. نكمّل لحالنا أول ما يرجع.'; tell(); };
  audio.play().catch(e => { if (my === turn && now && e.name === 'NotAllowedError') { now.busy = false; tell(); } });
  const k = textKey(t.way), s = item.surah; if (k) text(k, s).then(async w => { if (my !== turn || !now) return; now.words = w; tell(); const b = await beats(t, s, w.length); if (my === turn && now) { now.beats = b; tick(); tell(); } }).catch(() => { /* الصوت يكمّل بدون نص */ });
  session(); tell();
}
export const pause = () => { clearTimeout(resting); resting = 0; audio.pause(); keep(); };
export const toggle = () => { if (!now || now.item.k !== 'tape' && now.item.k !== 'radio') return; if (audio.paused) audio.play().catch(() => tell()); else pause(); };
export const skip = (d: 1 | -1) => { if (now) play({ ...now.line, at: d > 0 ? next(now.line) : prev(now.line) }); };
export const pick = (at: number) => { if (now) play({ ...now.line, at }); };
export const loop = (l: Loop) => { if (now) { now.line.loop = l; set('loop', l); tell(); } }; export const lastLoop = () => get<Loop>('loop', 'off');
export const stop = () => { pause(); turn++; now = null; audio.removeAttribute('src'); audio.load(); tell(); };
export const seek = (s: number) => { audio.currentTime = Math.max(0, Math.min((audio.duration || 1e9) - 1, s)); tick(); };
export const seekAyah = (a: number) => { const b = now?.beats.find(x => x.ayah === a); if (b) { seek(b.start / 1000 + .02); if (audio.paused) audio.play().catch(() => tell()); } };
/** نفس الآية بقارئ ثاني: نوصل للتوقيت أول، وبعدها نشغّل من بدايتها */
export async function sameAyah(tape: number) { const n = now; if (!n || n.item.k !== 'tape') return; const s = n.item.surah, a = n.ayah, i = n.line.items.findIndex(x => x.k === 'tape' && x.tape === tape), t = B().tapes.get(tape); if (!t) return; const k = textKey(t.way), w = k ? await text(k, s).catch(() => []) : [], b = w.length ? await beats(t, s, w.length) : []; if (now !== n) return; const line = i >= 0 ? { ...n.line, at: i } : { ...n.line, from: 'surah' as const, items: [{ k: 'tape' as const, tape, surah: s }], at: 0 }; play(line, (b.find(x => x.ayah === a)?.start ?? 0) / 1000); }
function keep() { if (now?.item.k === 'tape' && audio.duration > 0) mark(now.item, audio.currentTime, audio.duration); }
function tick() {
  if (!now || !now.beats.length) return; const ms = audio.currentTime * 1000;
  if (drill && !resting) { const e = now.beats.find(x => x.ayah === drill!.to); if (e && ms >= e.end - 40) { if (++drill.n >= drill.times) { drill = null; pause(); tell(); return; } const d = drill; if (d.rest) { const b = now.beats.find(x => x.ayah === d.from)!; audio.pause(); resting = setTimeout(() => { resting = 0; if (drill === d) seekAyah(d.from); }, (e.end - b.start) * d.rest) as unknown as number; } else seekAyah(d.from); tell(); return; } }
  const a = ayahAt(now.beats, ms), it = now.item; if (ward && it.k === 'tape' && it.surah === ward.surah) { const e = now.beats.find(x => x.ayah === ward!.ayah); if (e && ms >= e.end - 40) { finish(); pause(); tell(); return; } }
  if (a !== now.ayah) { now.ayah = a; if (ward && a && it.k === 'tape') step(it.surah, a); tell(); }
}
let saved = 0, on_ = false;
/** التلفاز يبقى مفتوحًا طول التلاوة. والجوال والتابلت يبقيان ما دامت شاشة التلاوة قدامك، وإذا خرجت منها تكمّل التلاوة والجوال مقفول */
function hold() { const y = on_ && (!!document.documentElement.dataset.tv || location.hash.startsWith('#/now')); tv()?.awake?.(y); wake(y); }
addEventListener('hashchange', () => { if (on_) hold(); });
/** إشعار أندرويد وأزراره */
export const title = (i: Item): [string, string] => { if (i.k === 'radio') return [i.name, 'بث مباشر']; const t = i.k === 'tape' && B().tapes.get(i.tape); return t && i.k === 'tape' ? [`سورة ${B().surahs[i.surah - 1].name}`, `${B().who.get(t.who)!.name}، ${t.way}`] : ['قرآن', '']; };
function shell() { if (now) tv()?.playing?.(...title(now.item), on_); }
(window as any).quranKey = (k: string) => { const v = (window as any).quranTube; if (v) return v(k); if (!now) return; if (k === 'toggle') toggle(); else if (k === 'play') audio.play().catch(() => tell()); else if (k === 'pause') pause(); else if (k === 'next') skip(1); else if (k === 'prev') skip(-1); else if (k === 'forward') seek(audio.currentTime + 10); else if (k === 'rewind') seek(audio.currentTime - 10); };
audio.addEventListener('timeupdate', () => { tick(); if (Date.now() - saved > 8000) { saved = Date.now(); keep(); } });
audio.addEventListener('playing', () => { tries = 0; if (now) { now.busy = false; now.bad = undefined; } on_ = true; hold(); shell(); tell(); });
audio.addEventListener('waiting', () => { if (now) { now.busy = true; tell(); } });
audio.addEventListener('pause', () => { if (!resting) { on_ = false; hold(); shell(); } tell(); });
audio.addEventListener('ended', () => { if (!now) return; const l = now.line, it = now.item; keep(); if (ward && it.k === 'tape') { if (it.surah >= ward.surah) { finish(); tell(); return; } step(it.surah + 1, 1); } if (offEnd) { offEnd = false; tell(); return; } const i = next(l, true); if (i >= 0) play({ ...l, at: i }, i === l.at ? 0 : undefined); else tell(); });
addEventListener('pagehide', keep); addEventListener('online', () => { if (now?.bad) play(now.line, audio.currentTime || undefined); });
/** الشاشة ما تنطفي طول ما الصوت شغال. الغلاف يمسكها في التطبيق، والمتصفح له قفله */
let held: any = null, want = false; export async function wake(y: boolean) { want = y; if (!y) { held?.release?.(); held = null; return; } try { if (!held) { held = await (navigator as any).wakeLock?.request('screen'); held?.addEventListener('release', () => { held = null; }); if (!want) { held?.release(); held = null; } } } catch { /* ما هو مدعوم */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && want) wake(true); });
/** أزرار السماعة وشاشة القفل */
function session() { const m = navigator.mediaSession; if (!m || !now) return; const [a, b] = title(now.item); m.metadata = new MediaMetadata({ title: a, artist: b, artwork: [{ src: new URL('./icon-512.png', location.href).href, sizes: '512x512', type: 'image/png' }] }); const h: [MediaSessionAction, () => void][] = [['play', () => { audio.play(); }], ['pause', pause], ['nexttrack', () => skip(1)], ['previoustrack', () => skip(-1)], ['seekforward', () => seek(audio.currentTime + 10)], ['seekbackward', () => seek(audio.currentTime - 10)]]; for (const [x, f] of h) try { m.setActionHandler(x, f); } catch { /* زر ما يعرفه */ } }
