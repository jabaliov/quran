import { addPic } from './pics';
import { hear } from './whisper';
/** ربط الواجهة بغلاف التلفاز: لوحة المفاتيح، والكتابة من الجوال. في المتصفح ما يشتغل منها شيء */
const box = (e: unknown): e is HTMLInputElement => e instanceof HTMLInputElement && !/^(range|checkbox|radio|file)$/.test(e.type);
/** خانة لوحة الحروف المفتوحة الآن، إذا فيه */
export const pad: { on: ((t: string) => void) | null } = { on: null };
const KEY = `quran:phone`, SEEN = `quran:heard`; let quiet = '';
/** عنوان صفحة الجوال ومفتاحها. الجوال يمسحها مرة وحدة، وتبقى شغالة */
export function phone(fresh = false): string {
  let t = ''; try { t = localStorage.getItem(KEY) ?? ''; } catch { /* التخزين مقفل */ }
  if (fresh || !/^[a-f0-9]{64}$/.test(t)) { t = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem(KEY, t); } catch { /* نفس الشيء */ } }
  quiet = t.slice(32); const at = (window as any).QuranTV?.phone?.(t.slice(0, 32)); return at ? `${at}#${t}` : '';
}
export function connect() {
  const n = (window as any).QuranTV; if (!n?.typing) return;
  const set = (e: HTMLInputElement, on: boolean) => { e.dataset.mode ??= e.getAttribute('inputmode') ?? ''; e.inputMode = on ? e.dataset.mode : 'none'; };
  // اللوحة تفتح بأوكي بس: الخانة تبقى مقفلة لين يطلبها
  addEventListener('focusin', e => { if (box(e.target)) set(e.target, false); n.typing!(box(e.target)); }, true);
  addEventListener('focusout', e => { n.typing!(false); if (box(e.target)) set(e.target, false); }, true);
  (window as any).quranEdit = () => { const e = document.activeElement; if (box(e)) set(e, true); };
  (window as any).quranPhone = (raw: string) => {
    let m: any = {}; try { m = JSON.parse(raw); } catch { /* رسالة مكسورة */ }
    // الرقم السري: لشاشة الرمز أو خانته بس، وما يروح للبحث أبدًا
    if (m.pin) { let seen: string[] = []; try { seen = JSON.parse(localStorage.getItem(SEEN) ?? '[]'); } catch { /* نبدأ من جديد */ } hear(m.pin, quiet, seen).then(p => { if (!p) return; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch { /* التخزين مقفل */ } const i = document.querySelector<HTMLInputElement>('.pin input'); if (document.querySelector('.field.secret')) pad.on?.(p); else if (i) { i.value = p.slice(0, 4); i.dispatchEvent(new Event('input', { bubbles: true })); } }); return; }
    const t = String(m.text ?? '').trim().slice(0, 300); if (!t) return; const e = document.activeElement; if (document.querySelector('.sheet .pin')) return;
    if (box(e) && !e.classList.contains('pin')) { e.value = e.maxLength > 0 ? t.slice(0, e.maxLength) : t; e.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => e.form?.querySelector<HTMLElement>('button:not([disabled]):not([type=button])')?.focus(), 60); return; }
    if (pad.on) return pad.on(t); location.hash = `#/search?q=${encodeURIComponent(t)}`;
  };
  // صورة وصلت من الجوال: الغلاف يعطينا إياها مرة وحدة
  (window as any).quranPic = (id: string) => { if (/^\d+$/.test(id)) fetch(`./__pic/${id}`).then(r => r.ok ? r.blob() : Promise.reject()).then(addPic).catch(() => { /* يعيد إرسالها */ }); };
  phone();
}
