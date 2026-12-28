/** الرقم السري من الجوال: يوصل مشفّرًا بمفتاح ما يمر على الشبكة أبدًا (الجوال ياخذه من الرمز اللي على الشاشة)، وكل رسالة تنقبل مرة وحدة */
const bin = (h: string) => Uint8Array.from(h.match(/../g) ?? [], x => parseInt(x, 16)), hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const sum = async (tag: string, ...p: Uint8Array[]) => { const t = new TextEncoder().encode(tag), a = new Uint8Array(t.length + p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of [t, ...p]) { a.set(x, i); i += x.length; } return new Uint8Array(await crypto.subtle.digest('SHA-256', a)); };
/** يرجع الأرقام، أو فاضي إذا المفتاح غير مفتاحنا أو الرسالة معادة */
export async function hear(m: any, key: string, seen: string[]): Promise<string> {
  const n = String(m?.n), d = String(m?.d), g = String(m?.g); if (!/^[a-f0-9]{32}$/.test(n) || !/^[a-f0-9]{32}$/.test(d) || !/^[a-f0-9]{64}$/.test(g) || !/^[a-f0-9]{32}$/.test(key) || seen.includes(n)) return '';
  const k = bin(key), N = bin(n), D = bin(d), a = hex(await sum('ok', k, N, D)); let bad = 0; for (let i = 0; i < 64; i++) bad |= a.charCodeAt(i) ^ g.charCodeAt(i); if (bad) return '';
  seen.push(n); if (seen.length > 400) seen.shift(); const e = await sum('pin', k, N), t = String.fromCharCode(...D.map((x, i) => x ^ e[i])).trim(); return /^\d{4,8}$/.test(t) ? t : '';
}
