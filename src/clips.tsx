import { useEffect, useState } from 'preact/hooks';
import { B } from './data';
import { plain } from './find';
import { pause } from './play';
import { get, set } from './store';
import type { Clip } from './types';
import { clock, Grow, isTV, num, Sheet, useStore } from './ui';
/** الرواية من عنوان المقطع فقط، وإذا ما كتبها الناشر ما نخمّنها */
const WAYS: [RegExp, string][] = [[/\bورش\b/, 'ورش عن نافع'], [/\bقالون\b/, 'قالون عن نافع'], [/\bالسوسي\b/, 'السوسي عن أبي عمرو'], [/الدوري عن ابي عمرو/, 'الدوري عن أبي عمرو'], [/الدوري عن الكسايي|الدوري عن الكسائي/, 'الدوري عن الكسائي'], [/خلف عن حمزه/, 'خلف عن حمزة'], [/شعبه عن عاصم|روايه شعبه/, 'شعبة عن عاصم'], [/البزي عن ابن كثير|روايه البزي/, 'البزي عن ابن كثير'], [/قنبل عن ابن كثير|روايه قنبل/, 'قنبل عن ابن كثير'], [/هشام عن ابن عامر/, 'هشام عن ابن عامر'], [/ابن ذكوان/, 'ابن ذكوان عن ابن عامر'], [/حفص عن عاصم|روايه حفص/, 'حفص عن عاصم']].map(([r, w]) => [new RegExp((r as RegExp).source.replace(/\\b(.+?)\\b/, '(?:^| )[وب]?$1(?: |$)')), w as string]);
export const wayOf = (c: Clip) => { const t = plain(c.t); return WAYS.find(([r]) => r.test(t))?.[1]; };
export const heard = (v: number) => v >= 1e6 ? `${num(Math.round(v / 1e5) / 10)} مليون مشاهدة` : v >= 1e4 ? `${num(Math.round(v / 1e3))} ألف مشاهدة` : `${num(v)} مشاهدة`;
export const surahsOf = (c: Clip) => (c.surah ?? []).map(n => B().surahs[n - 1].name);
/** كل صفحة عندنا لها علاقة بالمقطع */
export function doors(c: Clip): [string, string][] {
  const p = c.who && B().who.get(c.who), w = wayOf(c), i = w ? B().ways.indexOf(w) : -1, en = encodeURIComponent;
  return [...p ? [[p.name, `#/r/${p.id}`]] : c.name ? [[c.name, `#/search?q=${en(c.name)}`]] : [], ...(c.surah ?? []).slice(0, 6).map(n => [`سورة ${B().surahs[n - 1].name}`, `#/s/${n}`]), ...(c.maqam ?? []).map(m => [`مقام ${m}`, `#/m/${en(m)}`]), ...i >= 0 ? [[`رواية ${w}`, `#/way/${i}`]] : [], ...c.mosque ? [[c.mosque, `#/mosque/${en(c.mosque)}`]] : [], ...c.comp ? [[c.comp, '#/contests']] : [], ...c.tar ? [['تراويح الحرمين', '#/taraweeh']] : [], ...c.rare ? [['نوادر التلاوات', '#/rare']] : []] as [string, string][];
}
export const watchUrl = (id: string, at = 0) => `https://www.youtube.com/watch?v=${id}${at > 5 ? `&t=${Math.floor(at)}s` : ''}`;
type Look = 'info' | 'small' | 'big'; type Order = 'best' | 'short' | 'long'; type Long = 'all' | 'a' | 'b' | 'c';
const LOOK: [Look, string][] = [['info', 'معلومات بدون صور'], ['small', 'معلومات وصورة صغيرة'], ['big', 'صور كبيرة']], ORDER: [Order, string][] = [['best', 'الأشهر أول'], ['short', 'الأقصر أول'], ['long', 'الأطول أول']], LONG: [Long, string][] = [['all', 'الكل'], ['a', 'أقل من 5 دقائق'], ['b', 'من 5 إلى 20 دقيقة'], ['c', 'أكثر من 20 دقيقة']];
const fits = (s: number, l: Long) => l === 'all' || (l === 'a' ? s < 300 : l === 'b' ? s >= 300 && s <= 1200 : s > 1200);
function Choice<T extends string>({ name, all, k, d }: { name: string; all: [T, string][]; k: string; d: T }) { const on = get(k, d); return <><p><b>{name}</b></p><div class="pick" data-row>{all.map(([v, t]) => <button aria-pressed={on === v} onClick={() => set(k, v)}>{t}</button>)}</div></>; }
/** شكل القائمة: مرة وحدة، ويمشي على كل الصفحات */
export function View() { useStore(); const [open, go] = useState(false), l = get<Long>('long', 'all'); return <><button class="btn quiet" onClick={() => go(true)}>شكل القائمة{l !== 'all' ? `: ${LONG.find(x => x[0] === l)![1]}` : ''}</button>{open && <Sheet title="شكل القائمة" close={() => go(false)}><Choice name="اعرض" all={LOOK} k="look" d="info" /><Choice name="الترتيب" all={ORDER} k="order" d="best" /><Choice name="مدة المقطع" all={LONG} k="long" d="all" />{!isTV() && <><Choice name="افتح المقاطع في" all={[['here', 'هذه الصفحة'], ['app', 'يوتيوب']]} k="yt" d="here" /><p class="soft">في يوتيوب يكمّل الصوت والجوال مقفول إذا عندك YouTube Premium.</p></>}</Sheet>}</>; }
export function Clips({ all, title, bare }: { all: Clip[]; title?: string; bare?: boolean }) {
  useStore(); if (!all.length) return null; const look = get<Look>('look', 'info'), order = get<Order>('order', 'best'), long = get<Long>('long', 'all'), away = get<string>('yt', 'here') === 'app' && !isTV();
  const list = all.filter(c => fits(c.s, long)); if (order !== 'best') list.sort((a, b) => order === 'short' ? a.s - b.s : b.s - a.s);
  return <section><div class="head">{title && <h2>{title}</h2>}{!bare && <View />}</div>{!list.length && <p>ما فيه مقطع بهذه المدة. غيّرها من «شكل القائمة».</p>}<div class={look === 'big' ? 'clips' : 'tracks'}><Rows list={list} look={look} away={away} /></div></section>;
}
function Rows({ list, look, away }: { list: Clip[]; look: Look; away: boolean }) {
  const key = `${list.length}.${list[0]?.id}.${list[list.length - 1]?.id}`, [keep, setKeep] = useState(list); useEffect(() => { setKeep(list); }, [key]);
  const to = (c: Clip) => away ? { href: watchUrl(c.id), target: '_blank', rel: 'noopener', onClick: () => pause() } : { href: `#/c/${c.id}` }, img = (c: Clip) => <img src={`https://i.ytimg.com/vi/${c.id}/${look === 'big' ? 'mqdefault' : 'default'}.jpg`} loading="lazy" alt="" />;
  return <Grow all={keep} step={look === 'big' ? 24 : 40}>{c => { const s = surahsOf(c), who = c.name ?? c.c, tags = [...(c.maqam ?? []).map(m => `مقام ${m}`), wayOf(c), c.mosque, c.comp, c.tar && c.tar !== '؟' ? `تراويح ${c.tar} هـ` : c.tar && 'تراويح', c.rare && 'تسجيل نادر'].filter(Boolean).join('، ');
    return look === 'big' ? <a class="clip" {...to(c)}>{img(c)}<b>{c.t}</b><small>{who}، {clock(c.s)}</small></a>
      : <a class="track" {...to(c)}>{look === 'small' && img(c)}<span><b>{who}</b>{s.length > 0 && <i>{`${s.length === 1 ? 'سورة' : 'سور'} ${s.slice(0, 3).join(' و')}${s.length > 3 ? ' وغيرها' : ''}`}</i>}{tags && <em>{tags}</em>}<small class={s.length ? undefined : 'all'}>{c.t}</small></span><span class="facts"><b>{clock(c.s)}</b><small>{heard(c.v)}</small></span></a>; }}</Grow>;
}
