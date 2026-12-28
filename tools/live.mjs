// يجيب رقم البث الحالي لكل قناة رسمية في public/data/live.json. لو ما قدر، يخلي آخر رقم معروف
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const F = new URL('../public/data/live.json', import.meta.url).pathname, CH = { quran: 'UCos52azQNBgW63_9uDJoPDA', sunnah: 'UCROKYPep-UuODNwyipe6JMw', sharjah: 'UCn8lMRYDANs_1yAL3iuw7_g' }, ok = i => /^[\w-]{11}$/.test(i ?? '');
let was = {}; try { was = JSON.parse(readFileSync(F, 'utf8')); } catch { /* أول مرة */ }
if (process.argv[2]) try { const d = await (await fetch(process.argv[2], { signal: AbortSignal.timeout(15000) })).json(); for (const k in CH) if (ok(d[k])) was[k] = d[k]; } catch { /* الموقع لسه ما انتشر */ }
const now = { ...was };
for (const [k, c] of Object.entries(CH)) try { const t = await (await fetch(`https://www.youtube.com/channel/${c}/live`, { headers: { 'accept-language': 'ar' }, signal: AbortSignal.timeout(20000) })).text(), id = t.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/)?.[1]; if (id && t.includes('"isLive":true')) now[k] = id; else console.log(k, 'ما لقينا بثًا الآن'); } catch (e) { console.log(k, 'تعذر الاتصال'); }
writeFileSync(F, JSON.stringify(now)); const changed = JSON.stringify(now) !== JSON.stringify(was); console.log(now, changed ? 'تغيّر' : 'نفسه'); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
