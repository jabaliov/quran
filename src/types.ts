declare global { const __VERSION__: string }
/** تسجيل: مصحف قارئ برواية. الملفات عند mp3quran.net، وما نخزن منها شيئًا */
export interface Tape { id: number; who: number; way: string; kind: 'مرتل' | 'مجود' | 'معلم' | 'مميز'; note?: string; at: string; has: number[]; time?: number }
export interface Person { id: number; name: string; land?: string; woman?: 1; pic?: string; tapes: Tape[] }
/** مقطع يوتيوب */
export interface Clip { id: string; t: string; s: number; v: number; c: string; who?: number; name?: string; surah?: number[]; maqam?: string[]; rare?: 1; tar?: string; land?: string; woman?: 1; mosque?: string; comp?: string }
export interface Surah { n: number; name: string; ayat: number; makki: boolean }
/** شيء يشتغل: صوت سورة بقارئ، أو مقطع، أو بث */
export type Item = { k: 'tape'; tape: number; surah: number } | { k: 'clip'; id: string } | { k: 'live'; id: string } | { k: 'radio'; id: number; name: string; at: string };
/** من وين فتحه يحدد معنى «التالي»: من السورة = قارئ ثاني، ومن القارئ = السورة اللي بعدها */
export type From = 'surah' | 'person' | 'list';
export type Loop = 'off' | 'one' | 'shuffle';
