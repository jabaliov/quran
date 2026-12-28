import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { find, verses } from '../src/find.ts';
const J = f => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url))), d = J('book.json');
const b = { surahs: d.surahs.map(([name, ayat, m], i) => ({ n: i + 1, name, ayat, makki: !!m })), people: d.people.map(p => ({ id: p.id, name: p.n, land: p.l, tapes: p.t.map(([id, w, k, at, has]) => ({ id, has: has || Array.from({ length: 114 }, (_, i) => i + 1) })) })) };
test('السورة بأي كتابة', () => { for (const q of ['الملك', 'ملك', 'سورة الملك', '67', '٦٧']) assert.equal(find(b, [], q).surahs[0]?.n, 67, q); assert.equal(find(b, [], 'الاخلاص').surahs[0].n, 112); });
test('القارئ بهمزة أو بدون', () => { assert.ok(find(b, [], 'مشاري العفاسي').people.length); assert.ok(find(b, [], 'عبد الباسط').people.some(p => /عبدالباسط/.test(p.name))); assert.ok(find(b, [], 'ايوب').people.length); });
test('سورة وقارئ مع بعض، بأي ترتيب', () => { for (const q of ['الملك المنشاوي', 'المنشاوي سورة الملك']) { const p = find(b, [], q).pairs; assert.ok(p.length, q); assert.equal(p[0].surah, 67); } });
test('كلمة من آية', () => { const r = verses(J('words.json'), 'وجعلنا من الماء كل شيء حي'); assert.deepEqual(r[0], { s: 21, a: 30 }); assert.equal(verses(J('words.json'), 'قل هو الله أحد')[0].s, 112); });
