import type { Book } from './data';
import type { Clip } from './types';
/** بحث يتسامح مع الهمزات والتاء والتشكيل وأرقام السور */
export const plain = (s: string) => s.replace(/[\u064b-\u065f\u0610-\u061a\u06d6-\u06ed\u0640\u08d3-\u08ff]/g, '').replace(/\u0670/g, 'ا').replace(/[أإآٱࡰ-ࡵ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).replace(/عبد ال/g, 'عبدال').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = (q: string) => plain(q).split(' ').filter(w => w && !['سوره', 'الشيخ', 'القاري', 'مقام', 'روايه', 'بصوت', 'تلاوه'].includes(w));
const bare = (w: string) => w.replace(/^(وال|بال|ال)/, '');
const hit = (hay: string, w: string) => (` ${hay}`).includes(` ${w}`) || (` ${hay}`).includes(` ال${bare(w)}`) || bare(w).length > 2 && hay.includes(bare(w));
export function find(b: Book, clips: Clip[], q: string) {
  const w = words(q); if (!w.length) return { surahs: [], people: [], pairs: [], clips: [] };
  const n = /^\d+$/.test(w[0]) && w.length === 1 ? +w[0] : 0;
  const S = b.surahs.map(s => ({ s, p: plain(s.name) })), P = b.people.map(p => ({ p, t: plain(`${p.name} ${p.land ?? ''}`) }));
  const surahs = S.filter(x => n ? x.s.n === n : w.every(k => hit(x.p, k))).sort((a, c) => +(bare(c.p) === bare(w.join(' '))) - +(bare(a.p) === bare(w.join(' ')))).map(x => x.s), people = P.filter(x => w.every(k => hit(x.t, k))).map(x => x.p);
  // «الملك المنشاوي»: كلمة للسورة والباقي للقارئ
  const pairs: { surah: number; tape: number }[] = [];
  if (w.length > 1) for (let i = 1; i < w.length; i++) for (const [a, c] of [[w.slice(0, i), w.slice(i)], [w.slice(i), w.slice(0, i)]]) { const s = S.filter(x => bare(x.p) === bare(a.join(' ')) || x.p === a.join(' ')); if (!s.length) continue; for (const x of P.filter(x => c.every(k => hit(x.t, k)))) for (const t of x.p.tapes) for (const y of s) if (t.has.includes(y.s.n) && pairs.length < 12) pairs.push({ surah: y.s.n, tape: t.id }); }
  return { surahs, people, pairs, clips: clips.filter(c => { const t = plain(`${c.t} ${c.name ?? ''} ${c.maqam ?? ''} ${c.land ?? ''} ${c.mosque ?? ''}`); return w.every(k => hit(t, k)); }).slice(0, 40) };
}
/** البحث بكلمة من آية: النص الإملائي مبني مسبقًا من نفس مصحف حفص */
export function verses(index: string[][], q: string, max = 30) { const p = plain(q), o: { s: number; a: number }[] = []; if (p.length < 3) return o; for (let s = 0; s < 114; s++) for (let a = 0; a < index[s].length; a++) if (index[s][a].includes(p)) { o.push({ s: s + 1, a: a + 1 }); if (o.length >= max) return o; } return o; }
