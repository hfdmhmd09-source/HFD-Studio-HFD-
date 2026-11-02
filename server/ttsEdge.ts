// HFD Studio - توليد صوت مجاني عبر Microsoft Edge TTS (بلا مفتاح ولا حصة Gemini)
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';
import { registerTtsProvider, registerTtsStatusRoute, synthChain, getTtsProvider } from './ttsFree';

// [المعرّف، الوصف] لكل لغة هدف (أول صوت هو الافتراضي)
const VOICES: Record<string, [string, string][]> = {
  fr: [
    ['fr-FR-DeniseNeural', 'Denise · امرأة'], ['fr-FR-HenriNeural', 'Henri · رجل'],
    ['fr-FR-RemyMultilingualNeural', 'Rémy · رجل'], ['fr-FR-VivienneMultilingualNeural', 'Vivienne · امرأة'],
    ['fr-FR-EloiseNeural', 'Éloïse · طفلة'], ['fr-BE-GerardNeural', 'Gérard (بلجيكا) · رجل'],
    ['fr-BE-CharlineNeural', 'Charline (بلجيكا) · امرأة'], ['fr-CA-AntoineNeural', 'Antoine (كندا) · رجل'],
    ['fr-CA-SylvieNeural', 'Sylvie (كندا) · امرأة']
  ],
  en: [
    ['en-US-GuyNeural', 'Guy · رجل'], ['en-US-DavisNeural', 'Davis · رجل'], ['en-US-JennyNeural', 'Jenny · امرأة'],
    ['en-US-AriaNeural', 'Aria · امرأة'], ['en-GB-RyanNeural', 'Ryan (UK) · رجل'], ['en-GB-SoniaNeural', 'Sonia (UK) · امرأة']
  ],
  nl_be: [['nl-BE-ArnaudNeural', 'Arnaud · رجل'], ['nl-BE-DenaNeural', 'Dena · امرأة']],
  ar_standard: [
    ['ar-SA-HamedNeural', 'حامد · رجل'], ['ar-SA-ZariyahNeural', 'زارية · امرأة'],
    ['ar-AE-HamdanNeural', 'حمدان · رجل'], ['ar-AE-FatimaNeural', 'فاطمة · امرأة'],
    ['ar-LB-RamiNeural', 'رامي · رجل'], ['ar-LB-LaylaNeural', 'ليلى · امرأة']
  ],
  ar_saudi: [['ar-SA-HamedNeural', 'حامد · رجل'], ['ar-SA-ZariyahNeural', 'زارية · امرأة']],
  ar_egypt: [['ar-EG-ShakirNeural', 'شاكر · رجل'], ['ar-EG-SalmaNeural', 'سلمى · امرأة']],
  ar_morocco: [['ar-MA-JamalNeural', 'جمال · رجل'], ['ar-MA-MounaNeural', 'منى · امرأة']]
};
// ---- صوت 2: لغات ولهجات إضافية (معرّفات Edge العصبية) ----
const ar2 = (c: string, m: string, f: string, mn: string, fn: string): [string, string][] => [[m, `${mn} · رجل`], [f, `${fn} · امرأة`]];
Object.assign(VOICES, {
  ar_uae: ar2('AE', 'ar-AE-HamdanNeural', 'ar-AE-FatimaNeural', 'حمدان', 'فاطمة'),
  ar_lebanon: ar2('LB', 'ar-LB-RamiNeural', 'ar-LB-LaylaNeural', 'رامي', 'ليلى'),
  ar_algeria: ar2('DZ', 'ar-DZ-IsmaelNeural', 'ar-DZ-AminaNeural', 'إسماعيل', 'أمينة'),
  ar_tunisia: ar2('TN', 'ar-TN-HediNeural', 'ar-TN-ReemNeural', 'هادي', 'ريم'),
  ar_jordan: ar2('JO', 'ar-JO-TaimNeural', 'ar-JO-SanaNeural', 'تيم', 'سناء'),
  ar_iraq: ar2('IQ', 'ar-IQ-BasselNeural', 'ar-IQ-RanaNeural', 'باسل', 'رنا'),
  ar_kuwait: ar2('KW', 'ar-KW-FahedNeural', 'ar-KW-NouraNeural', 'فهد', 'نورة'),
  ar_qatar: ar2('QA', 'ar-QA-MoazNeural', 'ar-QA-AmalNeural', 'معاذ', 'أمل'),
  ar_syria: ar2('SY', 'ar-SY-LaithNeural', 'ar-SY-AmanyNeural', 'ليث', 'أماني'),
  ar_oman: ar2('OM', 'ar-OM-AbdullahNeural', 'ar-OM-AyshaNeural', 'عبدالله', 'عائشة'),
  ar_bahrain: ar2('BH', 'ar-BH-AliNeural', 'ar-BH-LailaNeural', 'علي', 'ليلى'),
  ar_libya: ar2('LY', 'ar-LY-OmarNeural', 'ar-LY-ImanNeural', 'عمر', 'إيمان'),
  ar_yemen: ar2('YE', 'ar-YE-SalehNeural', 'ar-YE-MaryamNeural', 'صالح', 'مريم'),
  nl_nl: [['nl-NL-MaartenNeural', 'Maarten · رجل'], ['nl-NL-ColetteNeural', 'Colette · امرأة'], ['nl-NL-FennaNeural', 'Fenna · امرأة']],
  de: [
    ['de-DE-ConradNeural', 'Conrad · رجل'], ['de-DE-KatjaNeural', 'Katja · امرأة'], ['de-DE-KillianNeural', 'Killian · رجل'],
    ['de-DE-AmalaNeural', 'Amala · امرأة'], ['de-AT-JonasNeural', 'Jonas (النمسا) · رجل'], ['de-AT-IngridNeural', 'Ingrid (النمسا) · امرأة'],
    ['de-CH-JanNeural', 'Jan (سويسرا) · رجل'], ['de-CH-LeniNeural', 'Leni (سويسرا) · امرأة']
  ],
  es: [
    ['es-ES-AlvaroNeural', 'Álvaro · رجل'], ['es-ES-ElviraNeural', 'Elvira · امرأة'], ['es-MX-JorgeNeural', 'Jorge (المكسيك) · رجل'],
    ['es-MX-DaliaNeural', 'Dalia (المكسيك) · امرأة'], ['es-AR-TomasNeural', 'Tomás (الأرجنتين) · رجل'], ['es-AR-ElenaNeural', 'Elena (الأرجنتين) · امرأة']
  ],
  it: [['it-IT-DiegoNeural', 'Diego · رجل'], ['it-IT-ElsaNeural', 'Elsa · امرأة'], ['it-IT-IsabellaNeural', 'Isabella · امرأة']]
});
VOICES.fr.push(['fr-CH-FabriceNeural', 'Fabrice (سويسرا) · رجل'], ['fr-CH-ArianeNeural', 'Ariane (سويسرا) · امرأة']);
VOICES.en.push(
  ['en-US-AnaNeural', 'Ana · طفلة'], ['en-US-ChristopherNeural', 'Christopher · رجل'], ['en-US-EricNeural', 'Eric · رجل'],
  ['en-US-MichelleNeural', 'Michelle · امرأة'], ['en-US-AndrewMultilingualNeural', 'Andrew متعدد اللغات · رجل'], ['en-US-AvaMultilingualNeural', 'Ava متعدد اللغات · امرأة'],
  ['en-GB-ThomasNeural', 'Thomas (UK) · رجل'], ['en-GB-LibbyNeural', 'Libby (UK) · امرأة'], ['en-AU-WilliamNeural', 'William (أستراليا) · رجل'], ['en-AU-NatashaNeural', 'Natasha (أستراليا) · امرأة']
);

// ترتيب وأسماء اللغات في الواجهة + جملة عيّنة لكل لغة
const LANGS: [string, string, string][] = [
  ['ar_standard', 'العربية الفصحى', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_saudi', 'العربية — السعودية', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_egypt', 'العربية — مصر', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_morocco', 'العربية — المغرب', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_algeria', 'العربية — الجزائر', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_tunisia', 'العربية — تونس', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_libya', 'العربية — ليبيا', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_uae', 'العربية — الإمارات', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_lebanon', 'العربية — لبنان', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_syria', 'العربية — سوريا', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_jordan', 'العربية — الأردن', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_iraq', 'العربية — العراق', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_kuwait', 'العربية — الكويت', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_qatar', 'العربية — قطر', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_oman', 'العربية — عُمان', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_bahrain', 'العربية — البحرين', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['ar_yemen', 'العربية — اليمن', 'مرحباً بكم في استوديو التعليق الصوتي.'],
  ['fr', 'الفرنسية', 'Bonjour, bienvenue dans le studio de voix off.'],
  ['en', 'الإنجليزية', 'Hello, welcome to the voice-over studio.'],
  ['nl_be', 'الفلامانية (بلجيكا)', 'Hallo, welkom in de voice-overstudio.'],
  ['nl_nl', 'الهولندية', 'Hallo, welkom in de voice-overstudio.'],
  ['de', 'الألمانية', 'Hallo, willkommen im Sprecher-Studio.'],
  ['es', 'الإسبانية', 'Hola, bienvenidos al estudio de locución.'],
  ['it', 'الإيطالية', 'Ciao, benvenuti nello studio di doppiaggio.']
];
const TASH_RE = /[ً-ٰٟـ]/g;
const lettersOnly = (s: string) => s.replace(TASH_RE, '').replace(/[^\p{L}\p{N}]/gu, '');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function synth(text: string, voice: string): Promise<Buffer> {
  const name = 'msedge-tts';
  let mod: any;
  try { mod = await import(name); } catch { throw new Error('الحزمة msedge-tts غير مثبّتة. شغّل: npm install msedge-tts'); }
  const { MsEdgeTTS, OUTPUT_FORMAT } = mod;
  const keys = Object.keys(OUTPUT_FORMAT || {});
  const mp3 = keys.filter((x) => /MP3/.test(x));
  const cand = [...mp3.filter((x) => /24KHZ/.test(x) && /48/.test(x)), ...mp3.filter((x) => /24KHZ/.test(x) && !/48/.test(x)), ...mp3.filter((x) => !/24KHZ/.test(x))].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
  if (!cand.length) throw new Error('لا توجد صيغة MP3 في الحزمة: ' + keys.join(',').slice(0, 200));
  // بداية MP3 صالحة (ID3 أو إطار) ضمن أول 4KB، وإلا -1
  const mp3Start = (b: Buffer) => {
    for (let i = 0; i + 3 < b.length && i < 4096; i++) {
      if (b[i] === 0x49 && b[i + 1] === 0x44 && b[i + 2] === 0x33) return i;
      if (b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0 && (b[i + 1] & 0x18) !== 0x08 && (b[i + 1] & 0x06) !== 0) return i;
    }
    return -1;
  };
  const one = async (k: string): Promise<Buffer> => {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT[k]);
      const r: any = await tts.toStream(esc(text));
      const stream = r?.audioStream || (typeof r?.on === 'function' ? r : null);
      if (!stream) throw new Error('لا يوجد تيار صوت');
      const parts: Buffer[] = [];
      await new Promise<void>((res, rej) => {
        const t = setTimeout(() => rej(new Error('انتهت مهلة Edge TTS')), 45000);
        const ok = () => { clearTimeout(t); res(); };
        stream.on('data', (d: any) => parts.push(Buffer.from(d)));
        stream.on('end', ok);
        stream.on('close', ok);
        stream.on('error', (e: any) => { clearTimeout(t); rej(e); });
      });
      return Buffer.concat(parts);
    } finally {
      try { tts.close?.(); } catch {}
    }
  };
  const diag: string[] = [];
  for (const k of cand) {
    try {
      const buf = await one(k);
      const s = mp3Start(buf);
      if (s >= 0 && buf.length - s > 500) return s ? buf.subarray(s) : buf;
      const head = buf.subarray(0, 24);
      diag.push(`${k}: ${buf.length}B hex=${head.toString('hex')} txt=${head.toString('latin1').replace(/[^\x20-\x7e]/g, '.')}`);
    } catch (e: any) {
      diag.push(`${k}: ${String(e?.message || e).slice(0, 80)}`);
    }
  }
  console.error('[tts-edge] لا صوت MP3 صالح:', diag.join(' | '));
  throw new Error('لا صوت MP3 صالح من Edge: ' + diag.join(' | ').slice(0, 150));
}

export function registerEdgeTtsRoutes(app: Express) {
  registerTtsProvider({ id: 'edge', label: 'Edge', group: 'free', needsKey: false, dialects: true, catalog: 'edge', desc: 'لغات ولهجات وأصوات كاملة · محجوب حالياً من AI Studio (قد يعود)', hasLang: () => true, ready: () => true, run: (r) => synth(r.text, r.voice) });
  registerTtsStatusRoute(app);
  // GET ?target=fr → [{id,label}]
  app.get('/api/tts-edge-voices', (req: Request, res: Response) => {
    const list = VOICES[String(req.query?.target || 'fr')] || [];
    res.json(list.map(([id, label]) => ({ id, label })));
  });

  // GET → [{target,label,sample,voices:[{id,label}]}] قائمة اللغات والأصوات (ثابتة: بلا أي طلب خارجي)
  app.get('/api/tts-edge-catalog', (req: Request, res: Response) => {
    const p = getTtsProvider(String(req.query?.server || ''));
    const base = LANGS.filter(([t]) => VOICES[t]);
    if (!p || p.catalog === 'edge') {
      return res.json(base.map(([target, label, sample]) => ({ target, label, sample, voices: VOICES[target].map(([id, l]) => ({ id, label: l })) })));
    }
    // خادم آخر: اللغات التي يدعمها فقط (بلا لهجات إن لم يدعمها) وأصواته هو
    const seen = new Set<string>();
    const out: { target: string; label: string; sample: string; voices: { id: string; label: string }[] }[] = [];
    for (const [target, label, sample] of base) {
      const lang = VOICES[target][0][0].split('-')[0].toLowerCase();
      if (!p.hasLang(lang) || (!p.dialects && seen.has(lang))) continue;
      seen.add(lang);
      out.push({ target, label, sample, voices: (p.voices ? p.voices(lang) : []).map(([id, l]) => ({ id, label: l })) });
    }
    res.json(out);
  });

  // POST { text ≤1500 } → { text } تشكيل عربي مجاني (Pollinations فقط، بلا Gemini)؛ يُرفض أي رد يغيّر الحروف
  app.post('/api/diacritize', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text || text.length > 1500 || !/[-ۿ]/.test(text)) return res.json({ error: 'نص غير صالح' });
      const prompt = `Add full Arabic diacritics (tashkeel) to the text below so a text-to-speech engine pronounces it correctly. Do NOT change, add, remove or reorder any letter, word, number or punctuation; only add diacritics. Return ONLY JSON: {"text":"..."}\n\nTEXT:\n${text}`;
      const got = await askJsonFreeFirst(prompt, (o: any) => typeof o?.text === 'string' && lettersOnly(o.text) === lettersOnly(text), { geminiModels: 0, tag: 'tashkeel', pollMs: 30000 });
      if (!got.data) return res.json({ error: 'تعذّر التشكيل المجاني' });
      return res.json({ text: got.data.text });
    } catch {
      return res.json({ error: 'تعذّر التشكيل' });
    }
  });

  // POST { text, target, voice } → audio/mpeg
  app.post('/api/tts-edge', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const list = VOICES[String(req.body?.target || 'fr')];
      if (!text || text.length > 3500 || !list) return res.status(400).json({ error: 'طلب غير صالح' });
      const g = req.body?.gender;
      const pick = g === 'f' ? list.find(([, l]) => /امرأة|طفلة/.test(l)) : g === 'm' ? list.find(([, l]) => /رجل/.test(l)) : undefined;
      const v = (list.find(([id]) => id === req.body?.voice) || pick || list[0])[0];
      const isF = (l: string) => /امرأة|طفلة/.test(l);
      const gnd = isF((list.find(([id]) => id === v) || ['', ''])[1]) ? 'f' : 'm';
      const rank = list.filter(([, l]) => (isF(l) ? 'f' : 'm') === gnd).findIndex(([id]) => id === v);
      const { buf, engine } = await synthChain(
        { text, voice: v, gender: gnd, lang: v.split('-')[0].toLowerCase(), rank, pick: typeof req.body?.voice === 'string' ? req.body.voice : '' },
        typeof req.body?.provider === 'string' ? req.body.provider : undefined
      );
      res.setHeader('x-tts-engine', engine);
      res.type(buf.toString('latin1', 0, 4) === 'RIFF' ? 'audio/wav' : 'audio/mpeg').send(buf);
    } catch (e: any) {
      const msg = String(e?.message || e).slice(0, 200);
      console.error('[tts-edge] فشل:', msg, e?.code || '', e?.response?.status || '');
      res.json({ error: msg });
    }
  });
}
