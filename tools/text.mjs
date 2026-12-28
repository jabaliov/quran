// يحوّل نصوص المصحف (quran-ws/quran-text، والنص والخط من مجمع الملك فهد) لملف صغير لكل سورة ورواية. النص ما يتغير منه حرف
// الاستخدام: node tools/text.mjs <مجلد الملفات>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = process.argv[2], out = new URL('../public/data/text/', import.meta.url).pathname, counts = {};
for (const key of ['hafs', 'shubah', 'warsh', 'qalun', 'duri', 'susi', 'bazzi']) {
  const d = JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8')), before = new Map(), after = new Map();
  for (const [w, t] of d.marks) { const m = d.mark_types[t], to = m.side === 'before' ? before : after; to.set(w, (to.get(w) ?? '') + m.sign); }
  const words = d.words.flat(), starts = [...d.ayah_starts]; // في ورش وأخواتها البسملة قبل أول آية وما لها رقم، فتبدأ الآيات بعدها
  if (starts.length !== d.counting.ayah_count) throw new Error(`${key}: ${starts.length} != ${d.counting.ayah_count}`);
  starts.push(words.length); mkdirSync(out + key, { recursive: true }); counts[key] = [];
  for (const s of d.surahs) {
    const ayat = []; for (let i = 0; i < s.ayah_count; i++) { const a = s.first_ayah + i; ayat.push(words.slice(starts[a], starts[a + 1]).map((w, n) => { const k = starts[a] + n, b = before.get(k); return (b ? b + ' ' : '') + w + (after.get(k) ?? ''); }).join(' ')); }
    if (ayat.some(x => !x)) throw new Error(`${key} ${s.number}: آية فاضية`);
    counts[key].push(ayat.length); writeFileSync(`${out}${key}/${s.number}.json`, JSON.stringify(ayat));
  }
  console.log(key, starts.length - 1, words.length);
}
writeFileSync(out + 'counts.json', JSON.stringify(counts));
