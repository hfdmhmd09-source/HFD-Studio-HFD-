// HFD Studio - مخرج الستوري بورد: طلب واحد يحلّل النص كله ويعيد دليلاً بصرياً + وصفاً لكل مشهد
// المجاني أولاً (Pollinations) ثم Gemini احتياطاً عبر البوابة. الأخطاء تُرجَع بحالة 200 مع {error} لأن وسيط AI Studio يستبدل ردود 5xx بصفحة HTML.
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';
import { reqAspect } from './userKeys';

let guardsOn = false;

const str = (v: any, n: number): string => (typeof v === 'string' ? v.trim().slice(0, n) : '');
// أوصاف لقطات المشهد (prompts) أو الوصف القديم المفرد (prompt)
const plist = (x: any): string[] => (Array.isArray(x?.prompts) ? x.prompts : [x?.prompts, x?.prompt]).map((p: any) => str(p, 400)).filter((p: string) => p.length >= 8);
const GUIDE_KEYS = ['topic', 'tone', 'palette', 'lighting', 'style', 'cast'] as const;

export function registerStoryboardRoutes(app: Express) {
  // أي رفض وعد شارد (من مكتبة خارجية مثلاً) يُسجَّل فقط ولا يُسقط الخادم
  if (!guardsOn) {
    guardsOn = true;
    process.on('unhandledRejection', (reason) => console.error('[sb] unhandledRejection:', reason));
  }
  console.log('[sb] route registered');
  app.get('/api/storyboard-director/ping', (_req: Request, res: Response) => res.json({ ok: true }));

  // POST { scenes: string[], islamic?: boolean, guide?: object } → { guide, scenes: [{shot,subject,metaphor,keywords,prompt,alt}], source }
  app.post('/api/storyboard-director', async (req: Request, res: Response) => {
    const t0 = Date.now();
    try {
      const scenes: string[] = (Array.isArray(req.body?.scenes) ? req.body.scenes : [])
        .filter((s: any) => typeof s === 'string')
        .slice(0, 24)
        .map((s: string) => s.trim().slice(0, 600));
      if (scenes.length === 0) return res.json({ error: 'scenes مطلوبة' });
      console.log(`[sb] start scenes=${scenes.length}`);

      const g = req.body?.guide && typeof req.body.guide === 'object' ? req.body.guide : null;
      const known = g ? JSON.stringify(Object.fromEntries(GUIDE_KEYS.map((k) => [k, str(g[k], 400)]))) : '';
      const islamic = req.body?.islamic === true;
      const story = req.body?.story !== false;   // سرد حرفي للقصة (الافتراضي) أو صور رمزية
      const people = req.body?.people === true;  // السماح بالأشخاص (شخصيات ثابتة)
      const shots = scenes.map((_, i) => Math.min(6, Math.max(1, Math.round(Number(req.body?.shots?.[i])) || 1)));

      const prompt = `You are a film director designing a ${reqAspect().id} photo storyboard for a voice-over. The scene texts may be Arabic, French or English.
${known ? `Keep exactly this visual guide for the whole video: ${known}` : 'First decide ONE visual guide for the whole video (all fields short English phrases): topic, tone, palette, lighting, style.'}
Return exactly ONE object per numbered scene, in the same order. Never split a scene into several objects: its several shots go inside that object's "prompts" array. For each scene return:
- shot: shot type (wide, close-up, aerial, detail, low angle...)
- subject: the concrete main subject, 3-8 words
- metaphor: a visual metaphor if the text is abstract (feelings, ideas), otherwise ""
- keywords: 2-4 English stock-photo search words
- prompts: array of EXACTLY N English image prompts, where N is the [shots=N] shown on that scene. Each is 15-30 words. ${story ? 'STORY MODE: depict what literally happens in the scene text (the concrete action, place and objects) as if photographed on the spot, not as a symbol. When N>1, make the prompts consecutive moments or angles of the same scene (establishing view, the action, a telling detail), all faithful to the text.' : 'Each is a concrete realistic photograph that expresses the meaning of the scene (translate the meaning, never copy words).'} No text, no logos.${people ? '' : ' No people, no faces, no hands.'}
- alt: array of 2 different English prompts for the first shot.
${people ? `People are allowed. In guide.cast define the recurring characters of the whole story (max 3), each one a fixed short English description (age, build, hair, clothes), for example "Omar: 10-year-old boy, short black hair, white shirt". Reuse these descriptions word for word whenever the character appears. ${islamic ? 'Islamic content: never depict prophets or companions; show people only from behind, in silhouette or from a distance, never a clear face.' : ''}` : ''}
${islamic ? `Islamic content: use mosques, domes, minarets, courtyards, prayer halls, lanterns, desert, night sky, gardens, holy cities, a Quran on a wooden stand, prayer rugs. Any religious building must be a mosque with a rounded dome and a slender minaret topped with a crescent. Never write church, cathedral, chapel, temple, sanctuary, cross or crucifix, and write "minaret" instead of "tower".${people ? '' : ' Never depict people or prophets.'}` : ''}
Return ONLY JSON, no commentary: {"guide":{"topic":"","tone":"","palette":"","lighting":"","style":"","cast":""},"scenes":[{"shot":"","subject":"","metaphor":"","keywords":[],"prompts":[""],"alt":["",""]}]} with exactly ${scenes.length} scenes.

SCENES:
${scenes.map((s, i) => `${i + 1}. [shots=${shots[i]}] ${s}`).join('\n')}`;

      const got = await askJsonFreeFirst(
        prompt,
        (o: any) => Array.isArray(o?.scenes) && o.scenes.length === scenes.length && o.scenes.every((x: any) => plist(x).length >= 1),
        { tag: 'sb', cf: true, server: (['auto', 'pollinations', 'cloudflare', 'gemini'].includes(req.body?.server) ? req.body.server : 'auto') as any }
      );
      if (!got.data) {
        console.warn(`[sb] failed after ${Date.now() - t0}ms: ${got.reason}`);
        return res.json({ error: `تعذر تحليل النص (${got.reason})` });
      }
      const data = got.data;
      const arr: any[] = data.scenes;
      const guideSrc = g || data.guide || {};
      const guide = Object.fromEntries(GUIDE_KEYS.map((k) => [k, str(guideSrc[k], 400)]));
      console.log(`[sb] done in ${Date.now() - t0}ms via ${got.source}`);
      return res.json({
        source: got.source,
        guide,
        scenes: arr.map((x, i) => ({
          shot: str(x.shot, 40),
          subject: str(x.subject, 80),
          metaphor: str(x.metaphor, 120),
          keywords: (Array.isArray(x.keywords) ? x.keywords : []).map((k: any) => str(k, 30)).filter(Boolean).slice(0, 4),
          prompt: plist(x)[0] || '',
          prompts: plist(x).slice(0, shots[i]),
          alt: (Array.isArray(x.alt) ? x.alt : []).map((a: any) => str(a, 400)).filter((a: string) => a.length >= 8).slice(0, 2)
        }))
      });
    } catch (e: any) {
      console.warn(`[sb] error after ${Date.now() - t0}ms: ${String(e?.message || e).slice(0, 80)}`);
      return res.json({ error: 'تعذر تحليل النص' });
    }
  });
}
