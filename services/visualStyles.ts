// HFD Studio - سجل الأنماط البصرية (عام: إضافة نمط = إضافة سطر واحد هنا فقط)
export interface VisualStyle {
  id: string;
  icon: string;
  ar: string;
  fr: string;
  text: string;        // وصف إنجليزي يُلصق في الوصف
  people?: boolean;    // false = يمنع الأشخاص دائماً (مثل الزخرفة)
}

export const VISUAL_STYLES: VisualStyle[] = [
  { id: 'photo', icon: '📷', ar: 'صورة واقعية (الافتراضي)', fr: 'Photo réaliste', text: 'realistic photograph' },
  { id: 'cinematic', icon: '🎬', ar: 'سينمائي عالي الدقة', fr: 'Cinématographique', text: 'cinematic photograph, dramatic lighting, 8k, shallow depth of field' },
  { id: '3d-pixar', icon: '🎨', ar: 'ثلاثي الأبعاد (بيكسار)', fr: '3D Pixar', text: 'stylized 3D animated feature-film render, expressive characters, vibrant warm colors, soft lighting' },
  { id: 'anime', icon: '🌸', ar: 'أنمي (جيبلي)', fr: 'Anime Ghibli', text: 'hand-painted anime illustration, soft watercolor backgrounds, glowing sky, warm tones' },
  { id: 'heritage', icon: '🕌', ar: 'تراثي إسلامي', fr: 'Patrimoine oriental', text: 'historic Islamic heritage scene, traditional architecture, warm lantern light, painterly realism' },
  { id: 'satire', icon: '🎭', ar: 'كاريكاتير ساخر', fr: 'Caricature', text: 'satirical editorial cartoon illustration, expressive caricature, bold ink lines' },
  { id: 'painting', icon: '🖌️', ar: 'لوحة زيتية', fr: 'Peinture', text: 'dramatic oil painting, visible brush strokes, emotional rich colors' },
  { id: 'watercolor', icon: '💧', ar: 'ألوان مائية وحبر', fr: 'Aquarelle & encre', text: 'soft watercolor and ink illustration, loose washes, paper texture' },
  { id: 'flat', icon: '🔷', ar: 'رسم مسطّح (فكتور)', fr: 'Illustration vectorielle', text: 'flat vector illustration, clean shapes, limited color palette, infographic style' },
  { id: 'noir', icon: '🎞️', ar: 'أبيض وأسود (نوار)', fr: 'Noir & blanc', text: 'black and white film noir, high contrast, deep shadows, film grain' },
  { id: 'papercut', icon: '✂️', ar: 'ورق مقصوص (ستوب موشن)', fr: 'Papier découpé', text: 'layered paper-cut stop-motion diorama, handcrafted, soft shadows' },
  { id: 'vintage', icon: '📜', ar: 'وثائقي قديم (سيبيا)', fr: 'Documentaire vintage', text: 'vintage documentary photograph, sepia tone, aged film grain' },
  { id: 'ornament', icon: '🕋', ar: 'زخرفة إسلامية (بلا أشخاص)', fr: 'Ornement islamique', text: 'Islamic geometric ornament and arabesque pattern, intricate tilework, gold and deep blue', people: false },
];

export const getStyle = (id?: string | null): VisualStyle => VISUAL_STYLES.find((s) => s.id === id) || VISUAL_STYLES[0];

// جزءا الدمج: pre يُوضع قبل وصف المشهد، وsuf بعده. نمط «photo» يطابق السلوك القديم حرفياً
export function sbParts(guide: string, styleId?: string | null, noPeople: boolean = true): { pre: string; suf: string } {
  const st = getStyle(styleId);
  const g = (guide || '').trim();
  const pre = st.id === 'photo' ? '' : `${st.text}. `;
  const suf = (g ? `, ${g}` : '') + (st.id === 'photo' ? `, ${st.text}` : '') + ', vertical 9:16 composition' + (noPeople || st.people === false ? ', no people' : '') + ', no text, no logos, no watermark';
  return { pre, suf };
}

// يضيف الجزأين إن لم يكونا موجودين (آمن للتكرار)
export function sbApply(prompt: string, pre: string, suf: string): string {
  let p = (prompt || '').trim();
  if (pre && !p.startsWith(pre)) p = pre + p;
  if (suf && !p.endsWith(suf)) p += suf;
  return p;
}

// يزيل جزأي دمج سابق
export function sbStrip(prompt: string, pre: string, suf: string): string {
  let p = (prompt || '').trim();
  if (pre && p.startsWith(pre)) p = p.slice(pre.length);
  if (suf && p.endsWith(suf)) p = p.slice(0, p.length - suf.length);
  return p.trim();
}
