/* اقتراح القالب الأنسب من النص — محلي بالكامل (بلا API ولا حصة). عام لأي نص:
 * جدول مفردات/صيغ لكل قالب (عربي وفرنسي) + مؤشرات بنيوية (طول الجمل، التعجب، الاستفهام).
 * عند ضعف الدليل يُرجع null فيعود التطبيق إلى الاقتراح الرقمي القديم. لا يطبّق شيئاً بنفسه. */
type Cue = [RegExp, number, string];
const U = (s: string) => new RegExp(s, 'giu');
const CUES: Record<string, Cue[]> = {
 doc:[[U('\\b(documentaire|histoire|siècle|découvert|civilisation|selon les (historiens|archives))\\b|التاريخ|حضارة|عبر القرون|اكتُشف|وثائق'),2,'مفردات تاريخية/وثائقية']],
 ads:[[U('\\b(offre|promo|gratuit|découvrez|commandez|achetez|profitez|réduction|prix)\\b|اشترِ|اطلب|خصم|عرض خاص|مجاناً|احجز|لفترة محدودة'),3,'عبارات إعلانية']],
 kids:[[U('\\b(maman|papa|petit chat|mes amis)\\b|ماما|بابا|قطة|أصدقائي|ألعاب|حلوى|أطفال|أغنية|نغني|نصفق|أرنب|لعبة|تعالوا|\\b(les enfants|coucou|chanson|tapez|lapin|jouons|chantons)\\b'),3,'مفردات أطفال']],
 drama:[[U('\\b(soudain|cria|larmes|trahi|jamais plus|adieu)\\b|فجأة|صرخ|دموع|خيانة|وداعاً|للأبد|انهمرت|ركبتيه|مكسور|خسرتُ|لن تعود|انهار|بكى|\\b(genoux|claqua|pardonné|brisé|sanglot|pleura|perdu)\\b'),2,'مفردات درامية']],
 book:[[U('\\b(chapitre|il était|elle était|se souvint|pensa|regarda)\\b|الفصل|كان الرجل|تذكّر|نظر إلى|جلس|كانت الساعة|وهو يفكر|حمل حقيبته|مشى في|\\b(descendit|s.avança|repensant|ouvrit|marcha|valise)\\b'),2,'سرد روائي ماضٍ']],
 news:[[U('\\b(a annoncé|selon|ministère|gouvernement|ont déclaré|a déclaré|président|communiqué)\\b|أعلنت|وزارة|الحكومة|وفقاً|صرّح|بيان|رئيس|أفادت|وكالة|مجلس الوزراء|الميزانية|ستنعقد|وزير|\\b(a adopté|a indiqué|porte-parole|conseil des ministres|point de presse|ce (lundi|mardi|mercredi|jeudi|vendredi))\\b'),3,'صيغ إخبارية']],
 sport:[[U('\\b(but|match|équipe|score|arbitre|ballon|victoire)\\b|هدف|مباراة|فريق|الحكم|الكرة|فوز'),3,'مفردات رياضية']],
 speech:[[U('\\b(mesdames et messieurs|nous devons|ensemble|peuple|nation|avenir)\\b|أيها الإخوة|أمتنا|وطننا|معاً|مستقبل|يجب علينا|المواطنون|أيها|الكرام|بلادنا|سنبني|بوحدتنا|\\b(concitoyens|chers|nation|bâtirons|unis|patrie)\\b'),2,'خطاب جماعي']],
 sermon:[[U('\\b(allah|dieu tout|miséricorde|invocation|prière|gloire à lui|paradis|piété|repentir)\\b|الله|رحمة|دعاء|الصلاة|سبحانه|الجنة|التقوى|التوبة|اتقوا'),2,'مفردات دينية/وعظية'],[U('\\b(craignez|rappelez|souvenez)\\b|فاحفظوا|ذكّر|اتقوا الله|أوصيكم'),2,'نبرة وعظ']],
 elder:[[U('\\b(mon fils|ma fille|la sagesse|dans ma vie|avec l.âge)\\b|يا بني|الحكمة|تعلّمت من الحياة|في عمري|الشيب'),3,'نبرة حكمة']],
 story:[[U('\\b(il était une fois|il y avait|jadis|raconte)\\b|كان يا ما كان|يُحكى أن|في قديم الزمان|ذات يوم'),4,'افتتاح حكاية']],
 coach:[[U('\\b(tu peux|vous pouvez|n.abandonne|réussite|ose|objectif|succès|dépasse)\\b|يمكنك|لا تستسلم|النجاح|هدفك|ابدأ الآن|أسرار'),3,'نبرة تحفيز']],
 teach:[[U('\\b(premièrement|deuxièmement|troisièmement|quatrièmement|c.est-à-dire|autrement dit|réponse|question|explication|définition|par conséquent|donc)\\b|أولاً|ثانياً|ثالثاً|رابعاً|بمعنى|الجواب|السؤال|تعريف|وبالتالي|لماذا'),2,'بنية شرح (أولاً/ثانياً، سؤال وجواب)']],
 calm:[[U('\\b(respire|détends|doucement|silence|paisible|sérénité)\\b|تنفّس|استرخ|بهدوء|سكينة|صمت|هدوء'),3,'مفردات هدوء وتأمل']],
 mystery:[[U('\\b(mystère|ombre|secret|obscurité|murmure|étrange)\\b|غامض|ظلام|سرّ|همس|لغز|خفي'),3,'مفردات غموض']]
};

export type TemplateSuggestion = { id: string; why: string; alts: string[] };

export const suggestTemplate = (text: string): TemplateSuggestion | null => {
  const t = text.replace(/\[[^\]]*\]/g, ' ').trim();
  if (t.length < 40) return null;
  const sents = t.split(/[.!?؟…\n]+/).map((x) => x.trim()).filter(Boolean);
  const n = Math.max(1, sents.length);
  const words = t.split(/\s+/).length;
  const avg = words / n;
  const ex = (t.match(/[!！]/g) || []).length / n;
  const q = (t.match(/[؟?]/g) || []).length / n;
  const sc: Record<string, number> = {};
  const why: Record<string, string[]> = {};
  const add = (id: string, w: number, label: string) => { sc[id] = (sc[id] || 0) + w; (why[id] = why[id] || []).push(label); };
  const norm = 1 + Math.log2(1 + words / 120);
  for (const id of Object.keys(CUES)) {
    for (const [re, w, label] of CUES[id]) {
      const m = (t.match(re) || []).length;
      if (m) add(id, (Math.min(m, 4) * w) / norm, label);
    }
  }
  if (ex > 0.25) { add('coach', 2, 'تعجب كثير'); add('ads', 1.5, 'تعجب كثير'); add('sport', 1, 'تعجب كثير'); }
  if (avg >= 22) { add('sermon', 1, 'جمل طويلة'); add('doc', 1, 'جمل طويلة'); add('teach', 1, 'جمل طويلة'); }
  if (avg <= 9 && ex < 0.1) add('news', 0.8, 'جمل قصيرة خبرية');
  if (q > 0.15) add('teach', 1.5, 'أسئلة وأجوبة');
  const r = Object.keys(sc).map((k) => ({ id: k, s: sc[k] })).sort((a, b) => b.s - a.s);
  if (!r.length || r[0].s < 1.5) return null;
  const uniq = Array.from(new Set(why[r[0].id])).slice(0, 2).join('، ');
  return { id: r[0].id, why: uniq, alts: r.slice(1, 3).filter((x) => x.s >= 1.5).map((x) => x.id) };
};
