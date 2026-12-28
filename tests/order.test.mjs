import test from 'node:test'; import assert from 'node:assert/strict'; import { next, prev, ayahAt, voices } from '../src/order.ts';
const it = n => Array.from({ length: n }, (_, i) => ({ k: 'tape', tape: i, surah: 1 }));
test('التالي من السورة قارئ ثاني، ولا يقفز لحاله', () => { const l = { from: 'surah', items: it(3), at: 0, loop: 'off' }; assert.equal(next(l), 1); assert.equal(next(l, true), -1); assert.equal(next({ ...l, at: 2 }), 0); });
test('من القارئ ينتقل للسورة اللي بعدها لحاله', () => { const l = { from: 'person', items: it(3), at: 1, loop: 'off' }; assert.equal(next(l, true), 2); assert.equal(next({ ...l, at: 2 }, true), -1); });
test('التكرار يعيد نفسها إذا خلصت، والتالي ينتقل', () => { const l = { from: 'person', items: it(3), at: 1, loop: 'one' }; assert.equal(next(l, true), 1); assert.equal(next(l), 2); });
test('العشوائي ما يعيد الشغال', () => { for (let r = 0; r < 1; r += .07) assert.notEqual(next({ from: 'surah', items: it(5), at: 2, loop: 'shuffle' }, true, () => r), 2); });
test('السابق يلف', () => assert.equal(prev({ from: 'surah', items: it(3), at: 0, loop: 'off' }), 2));
test('الآية حسب الوقت', () => { const t = [{ ayah: 0, start: 0 }, { ayah: 1, start: 8030 }, { ayah: 2, start: 10650 }]; assert.equal(ayahAt(t, 10), 0); assert.equal(ayahAt(t, 9000), 1); assert.equal(ayahAt(t, 99999), 2); assert.equal(ayahAt([], 5), 0); });
test('طابور السورة: كل قارئ مرة، والمختار بتسجيله نفسه', () => { const T = (id, who, way, kind = 'مرتل') => ({ id, who, way, kind }), q = voices([T(1, 1, 'حفص'), T(2, 1, 'ورش'), T(3, 2, 'حفص'), T(4, 2, 'ورش'), T(5, 3, 'حفص')], 2); assert.deepEqual(q.map(x => x.id), [2, 4, 5]); });
