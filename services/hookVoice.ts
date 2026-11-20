/* صوت مشهد 0 للهوك: بصوتك الأخير (hfd_last_tts) وبمحركه، أو مجاني، أو Gemini (طلب واحد لكل نص جديد).
   يُحفظ محلياً (آخر 6) فلا يتكرر الطلب لنص وصوت ومحرك واحد. لا يستعمل Gemini إلا باختيارك أو إن كان صوتك الأخير Gemini. */
import { detectLang } from './langDetect';
const DB = 'HFD_HookVoice';
const ST = 'v';
const MAX = 6;
interface Rec { id: string; blob: Blob; dur: number; eng: string; ts: number }
export type HookEng = 'auto' | 'free' | 'gemini';
export interface LastTts { target: string; voice: string; provider: string; gender: 'm' | 'f'; rate: number; gem: string; eng: 'edge' | 'gemini' }
export interface HookVoiceRes { url: string; dur: number; rate: number; cached: boolean; engine: string }

const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(ST, { keyPath: 'id' }); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const r = fn(db.transaction(ST, mode).objectStore(ST));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  } finally { db.close(); }
}
const hashOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); };

export const lastTts = (): LastTts | null => {
  try {
    const o = JSON.parse(localStorage.getItem('hfd_last_tts') || 'null');
    if (o && typeof o.target === 'string' && o.target) {
      return { target: o.target, voice: String(o.voice || ''), provider: String(o.provider || ''), gender: o.gender === 'f' ? 'f' : 'm', rate: Math.max(0.7, Math.min(1.5, Number(o.rate) || 1)), gem: String(o.gem || 'Charon'), eng: o.eng === 'gemini' ? 'gemini' : 'edge' };
    }
  } catch {}
  return null;
};

export async function getHookVoice(rawText: string, pref: HookEng = 'auto'): Promise<HookVoiceRes> {
  const text = (rawText || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!text) throw new Error('لا نص للهوك');
  const t = lastTts();
  if (!t) throw new Error('ولّد صوتاً للنص مرة واحدة أولاً ليُستعمل صوتك نفسه');
  const eng: 'edge' | 'gemini' = pref === 'gemini' ? 'gemini' : pref === 'free' ? 'edge' : t.eng;
  let target = t.target, voice = t.voice, provider = t.provider;
  if (eng === 'edge') {
    const want = /^fr/i.test(target) ? 'fr' : /^en/i.test(target) ? 'en' : 'ar';
    const L = detectLang(text);
    if (L && L !== want) { target = L === 'ar' ? 'ar_standard' : L; voice = ''; provider = ''; }
  }
  const id = hashOf(`t2|${text}|${eng}|${target}|${voice}|${provider}|${t.gender}|${t.gem}`);
  try {
    const rec = await run<Rec | undefined>('readonly', (s) => s.get(id));
    if (rec?.blob) return { url: URL.createObjectURL(rec.blob), dur: rec.dur, rate: eng === 'gemini' ? 1 : t.rate, cached: true, engine: rec.eng };
  } catch {}
  const { androidVoiceEngine } = await import('./androidVoiceEngine');
  const r = await androidVoiceEngine.hookSpeech(text, { engine: eng, gem: t.gem, target, voice: voice || undefined, provider: provider || undefined, gender: t.gender });
  if (!(r.dur > 0.2)) throw new Error('الصوت الناتج فارغ');
  try {
    await run('readwrite', (s) => s.put({ id, blob: r.blob, dur: r.dur, eng: r.engine, ts: Date.now() } as Rec));
    const all = (await run<Rec[]>('readonly', (s) => s.getAll())) || [];
    for (const old of all.sort((a, b) => b.ts - a.ts).slice(MAX)) await run('readwrite', (s) => s.delete(old.id));
  } catch {}
  return { url: URL.createObjectURL(r.blob), dur: r.dur, rate: eng === 'gemini' ? 1 : t.rate, cached: false, engine: r.engine };
}
