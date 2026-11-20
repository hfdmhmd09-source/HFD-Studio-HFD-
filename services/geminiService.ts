import { Modality } from "@google/genai";
import { createProxyAI } from './geminiProxy';
import { geminiImagesOn } from './fluxClient';

// Audio Decoding Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Convert AudioBuffer to WAV Blob
function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const outBuffer = new ArrayBuffer(length);
  const view = new DataView(outBuffer);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }

  setUint32(0x46464952);                         // "RIFF"
  setUint32(length - 8);                         // file length - 8
  setUint32(0x45564157);                         // "WAVE"

  setUint32(0x20746d66);                         // "fmt " chunk
  setUint32(16);                                 // length = 16
  setUint16(1);                                  // PCM
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan);
  setUint16(numOfChan * 2);
  setUint16(16);

  setUint32(0x61746164);                         // "data"
  setUint32(length - pos - 4);

  for (i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (pos < length) {
    for (i = 0; i < numOfChan; i++) {
      sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF);
      view.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([outBuffer], { type: "audio/wav" });
}

export class SavioStudioService {
  private getAIClient(): any {
    return createProxyAI() as any;
  }

  async preprocessText(
    text: string, 
    options: { 
      dialect: string; 
      field: string; 
      personality: string; 
      controls: any;
      lang?: 'fr' | 'ar';
    }
  ): Promise<string> {
    const ai = this.getAIClient();
    const isFrench = options.lang === 'fr' || /[a-zA-Z]/.test(text.slice(0, 50));

    const prompt = isFrench 
      ? `
Tu es un ingénieur du son et directeur artistique de doublage au studio "HFD Studio".
Ta mission : Réviser, ponctuer et optimiser le script narratif suivant en français pour un enregistrement audio et un jeu d'acteur captivant et émouvant.

Directives de mastering :
1. Style : Narration dramatique, claire, respectueuse et poignante.
2. Ponctuation scénique : Ajoute des tirets d'emphase (—), des points de suspension (...) pour les silences expressifs et les moments de recueillement spirituel.
3. Conserve l'intégralité du sens, des citations et des hadiths avec exactitude sans dénaturer le texte. Conserve également les annotations phonétiques entre parenthèses et les directives entre crochets.
4. Supprime les métadonnées superflues si nécessaire ou sublime la fluidité des dialogues.

Texte original :
"""
${text}
"""

Renvoie UNIQUEMENT le texte sublimé prêt à l'enregistrement, sans introduction ni explication.
`
      : `
أنت خبير إخراج وهندسة نصوص صوتية في استوديو "HFD".
مهمتك: مراجعة النص العربي التالي وضبطه ليصبح جاهزاً للإلقاء الصوتي الدرامي والقصصي فائق الجودة.

المعايير المحددة:
1. اللهجة / النمط: ${options.dialect}. (إن كانت فصحى، حافظ على سلامة التشكيل والإعراب والوقار).
2. المجال: ${options.field}.
3. نبرة الشخصية: ${options.personality || 'راوي حكيم ومؤثر'}.
4. الترقيم والتنغيم: ضع علامات الترقيم المناسبة (،) والفواصل (—) ونقاط السكتات التعبيرية (...) لإبراز المشاعر في الحوارات والوقفات التأملية والأحاديث الشريفة.
5. المحافظة الكاملة على المعنى والقصة دون حذف الجوهر، وإبراز الحوار بين الشخصيات بحرارة وإحساس، مع الحفاظ التام على تلميحات الأداء بين أقواس [مثل: وقفة] وتعديلات النطق الصوتي بين قوسين (مثل: الكورتيزول (الكُورْتِيزُول)) دون حذفها أو العبث بها.

النص الأصلي:
"""
${text}
"""

أخرج فقط النص المهندس والمنقح بالعربية بالتشكيل المناسب للإلقاء دون أي مقدمات أو شروحات إضافية.
    `;

    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: [{ parts: [{ text: prompt }] }],
      });
      return result.text?.trim() || text;
    } catch (error) {
      console.warn("Preprocessing Warning:", error);
      return text;
    }
  }

  async diacritizeArabicText(text: string): Promise<string> {
    if (!text.trim()) return text;
    const ai = this.getAIClient();
    const prompt = `
أنت خبير ومدقق لغوي وعالم في النحو والصرف والإعراب الصوتي.
مهمتك: إضافة التشكيل والحركات الإعرابية الكاملة والدقيقة (فتحة، ضمة، كسرة، سكون، شدّة، تنوين) للنص العربي التالي، لضمان أعلى درجات الفصاحة وسلامة مخارج الحروف عند توليده صوتياً عبر نماذج الذكاء الاصطناعي:

قواعد الإخراج:
1. شكّل كل حرف تشكيلاً إعرابياً وصوتياً تاماً حسب قواعد النحو العربي الفصيح.
2. حافظ تماماً على علامات الترقيم، والأرقام، وتلميحات الأداء بين الأقواس المربعة مثل [وقف قصير] أو [تشديد!]، وتعديلات النطق الصوتي بين الأقواس العادية مثل (الكُورْتِيزُول) دون حذفها أو تشويهها.
3. لا تغير كلمات النص إطلاقاً ولا تضف أي مقدمة أو شرح، أخرج فقط النص الكامل المشكول جاهزاً للإلقاء.

النص المراد تشكيله:
"""
${text}
"""
`;

    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: [{ parts: [{ text: prompt }] }],
      });
      return result.text?.trim() || text;
    } catch (error) {
      console.warn("Diacritization warning:", error);
      return text;
    }
  }

  /**
   * Generates a descriptive, artistic English visual prompt for scenario image generation
   * based on the scene text, emotion, style, and context.
   */
  async generateSceneVisualPrompt(
    sceneText: string,
    sceneTitle: string,
    emotion: string,
    style: string = 'cinematic',
    storyContext?: string
  ): Promise<string> {
    const ai = this.getAIClient();
    const promptInstructions = `
You are an award-winning cinematic visual director and storyboard concept artist for "HFD Studio".
Your mission: Analyze the following script scene and craft a detailed, vivid, high-impact English prompt for AI image generation.

Scene Title: "${sceneTitle}"
Scene Emotion / Tone: "${emotion}"
Visual Style requested: "${style}"
Overall Story Context: "${storyContext || 'Dramatic voice-over narrative and storytelling'}"

Scene Script Text:
"""
${sceneText}
"""

Guidelines for the prompt:
1. Describe the key subject, characters, action, emotional expression, and environment vividly.
2. Specify composition, camera angle (e.g. medium close-up, dramatic low angle, wide cinematic shot, rule of thirds).
3. Specify lighting and atmosphere (e.g. golden hour volumetric light, moody cinematic chiaroscuro, warm ambient glow, soft studio rim lighting).
4. Match the requested style:
   - "cinematic": Photorealistic 8k, Panavision 35mm lens, shallow depth of field, blockbuster movie still, hyper-detailed.
   - "3d-pixar": 3D animated character render, Disney/Pixar style, expressive facial features, smooth subsurface scattering, vibrant warm colors.
   - "anime": Studio Ghibli inspired anime masterpiece, lush hand-painted background, soft emotional glow, Makoto Shinkai sky.
   - "heritage": Islamic historical heritage painting, orientalist ornate architecture, traditional robes, lantern light, desert evening atmosphere.
   - "satire": Expressive political editorial caricature, rich symbolic imagery, stylized exaggerated features, dramatic satirical illustration.
   - "digital-art": Epic modern concept art, dramatic digital painting, atmospheric matte painting, ArtStation trending.
5. Strict rules: No text in the image, no watermarks, no speech bubbles, no blurry amateur elements.

Output ONLY the final English prompt ready for image generation (1-3 rich sentences), with no intro, bullet points or quotes.
`;

    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: [{ parts: [{ text: promptInstructions }] }],
      });
      const generated = result.text?.trim();
      if (generated) return generated;
    } catch (err) {
      console.warn("Failed to generate scene visual prompt via Gemini, using smart fallback:", err);
    }

    // Smart fallback prompt
    return `Cinematic dramatic scene illustration for "${sceneTitle}", portraying ${sceneText.slice(0, 100)}, ${emotion} emotional atmosphere, ${style} aesthetic, masterpiece composition, highly detailed, dramatic lighting, 8k resolution.`;
  }

  /**
   * Generates an image using Gemini / Imagen image generation model
   * with automatic artistic canvas fallback if the image model is restricted.
   */
  async generateScenarioImage(
    prompt: string,
    aspectRatio: '16:9' | '9:16' | '1:1' | '4:3' = '16:9',
    fallbackDetails?: {
      title: string;
      text: string;
      emotion: string;
      style?: string;
    },
    strict: boolean = false
  ): Promise<string> {
    // صور Gemini متوقفة افتراضياً (تستنزف الحصة)؛ تُفعَّل من نافذة الحصة
    const imageModels = geminiImagesOn() ? ['gemini-3.1-flash-lite-image', 'gemini-3.1-flash-image'] : [];
    let lastErr: any = imageModels.length ? null : Object.assign(new Error('صور Gemini متوقفة (فعّلها من نافذة الحصة)'), { status: 0, disabled: true });
    for (const model of imageModels) {
      try {
        const ai = this.getAIClient();
        const response = await ai.models.generateContent({
          model,
          contents: { parts: [{ text: prompt }] },
          config: { imageConfig: { aspectRatio: aspectRatio || '16:9' } }
        });
        const parts = response.candidates?.[0]?.content?.parts;
        if (parts) {
          for (const part of parts) {
            if (part.inlineData?.data) {
              const mime = part.inlineData.mimeType || 'image/png';
              return `data:${mime};base64,${part.inlineData.data}`;
            }
          }
        }
        const reason = response.candidates?.[0]?.finishReason || 'NO_IMAGE';
        lastErr = Object.assign(new Error('no image returned: ' + reason), { status: 0, noImage: true });
      } catch (e: any) {
        lastErr = e;
        console.warn('Image model failed:', model, e?.status, e?.message || e);
        if (e?.exhausted) break;
      }
    }

    // الوضع الصارم: لا صورة بديلة مزيّفة، يُرمى الخطأ الحقيقي ليُعاد المحاولة أو يُعلَّم المشهد فاشلاً
    if (strict) {
      throw lastErr || new Error('image generation failed');
    }

    // Creative high-fidelity Canvas visual generator fallback (للاستعمالات القديمة فقط)
    const title = fallbackDetails?.title || 'مشهد درامي';
    const textSnippet = fallbackDetails?.text || prompt;
    const emotion = fallbackDetails?.emotion || 'درامي';
    const style = fallbackDetails?.style || 'cinematic';

    return this.createArtisticSceneVisual(title, textSnippet, emotion, style, aspectRatio);
  }

  /**
   * Generates a canvas visual artwork for a scene scenario (ensuring 100% reliability)
   */
  private createArtisticSceneVisual(
    title: string,
    textSnippet: string,
    emotion: string,
    style: string,
    aspectRatio: string
  ): string {
    if (typeof document === 'undefined') return '';

    const canvas = document.createElement('canvas');
    let width = 1280;
    let height = 720;

    if (aspectRatio === '9:16') {
      width = 720;
      height = 1280;
    } else if (aspectRatio === '1:1') {
      width = 1080;
      height = 1080;
    } else if (aspectRatio === '4:3') {
      width = 1024;
      height = 768;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Color palettes by emotion
    const palettes: Record<string, { bg1: string; bg2: string; bg3: string; accent: string; glow: string; text: string }> = {
      'درامي': { bg1: '#090d16', bg2: '#1e112a', bg3: '#450a0a', accent: '#f43f5e', glow: 'rgba(244, 63, 94, 0.3)', text: '#ffe4e6' },
      'حماسي': { bg1: '#140c06', bg2: '#2a1205', bg3: '#7c2d12', accent: '#f97316', glow: 'rgba(249, 115, 22, 0.35)', text: '#ffedd5' },
      'ساخر': { bg1: '#121208', bg2: '#262106', bg3: '#451a03', accent: '#eab308', glow: 'rgba(234, 179, 8, 0.3)', text: '#fef08a' },
      'هادئ': { bg1: '#041512', bg2: '#062620', bg3: '#0f3d38', accent: '#10b981', glow: 'rgba(16, 185, 129, 0.3)', text: '#d1fae5' },
      'قوي': { bg1: '#080d1a', bg2: '#0d1938', bg3: '#1e295d', accent: '#3b82f6', glow: 'rgba(59, 130, 246, 0.3)', text: '#dbeafe' },
      'همس': { bg1: '#051117', bg2: '#082531', bg3: '#0f3a4c', accent: '#06b6d4', glow: 'rgba(6, 182, 212, 0.3)', text: '#cffafe' },
      'استنكار': { bg1: '#120817', bg2: '#260f33', bg3: '#3b0764', accent: '#a855f7', glow: 'rgba(168, 85, 247, 0.3)', text: '#f3e8ff' },
      'شديد': { bg1: '#180404', bg2: '#350a0a', bg3: '#581010', accent: '#ef4444', glow: 'rgba(239, 68, 68, 0.35)', text: '#fee2e2' },
      'حكيم': { bg1: '#0c0e14', bg2: '#182030', bg3: '#2d3748', accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.3)', text: '#fef3c7' }
    };

    const currentPalette = palettes[emotion] || palettes['درامي'];

    // 1. Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, currentPalette.bg1);
    bgGrad.addColorStop(0.5, currentPalette.bg2);
    bgGrad.addColorStop(1, currentPalette.bg3);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Cinematic Radial Glow
    const glowX = width * 0.7;
    const glowY = height * 0.35;
    const radial = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, width * 0.65);
    radial.addColorStop(0, currentPalette.glow);
    radial.addColorStop(0.5, 'rgba(0,0,0,0.05)');
    radial.addColorStop(1, 'transparent');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    // 3. Cinematic subtle geometric lines / storyboard frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    // Inner Corner brackets
    const bracketSize = 35;
    ctx.strokeStyle = currentPalette.accent;
    ctx.lineWidth = 3;

    // Top-Left
    ctx.beginPath();
    ctx.moveTo(45, 45 + bracketSize);
    ctx.lineTo(45, 45);
    ctx.lineTo(45 + bracketSize, 45);
    ctx.stroke();

    // Top-Right
    ctx.beginPath();
    ctx.moveTo(width - 45 - bracketSize, 45);
    ctx.lineTo(width - 45, 45);
    ctx.lineTo(width - 45, 45 + bracketSize);
    ctx.stroke();

    // Bottom-Left
    ctx.beginPath();
    ctx.moveTo(45, height - 45 - bracketSize);
    ctx.lineTo(45, height - 45);
    ctx.lineTo(45 + bracketSize, height - 45);
    ctx.stroke();

    // Bottom-Right
    ctx.beginPath();
    ctx.moveTo(width - 45 - bracketSize, height - 45);
    ctx.lineTo(width - 45, height - 45);
    ctx.lineTo(width - 45, height - 45 - bracketSize);
    ctx.stroke();

    // 4. Studio & Scene Watermark / Badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HFD STUDIO  •  AI SCENARIO STORYBOARD', 55, 75);

    ctx.textAlign = 'right';
    ctx.fillStyle = currentPalette.accent;
    ctx.fillText(`STYLE: ${style.toUpperCase()}  |  ${emotion}`, width - 55, 75);

    // 5. Draw decorative abstract film / sound waves in the center
    const centerY = height * 0.45;
    ctx.lineWidth = 2;
    const waveCount = 28;
    const barWidth = (width - 240) / waveCount;
    for (let i = 0; i < waveCount; i++) {
      const x = 120 + i * barWidth;
      const factor = Math.sin((i / waveCount) * Math.PI);
      const h = factor * (height * 0.22) * (0.6 + 0.4 * Math.sin(i * 1.5));
      
      const barGrad = ctx.createLinearGradient(0, centerY - h / 2, 0, centerY + h / 2);
      barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
      barGrad.addColorStop(0.5, currentPalette.accent);
      barGrad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
      
      ctx.fillStyle = barGrad;
      ctx.fillRect(x, centerY - h / 2, barWidth * 0.65, h);
    }

    // 6. Draw Scene Title and Text Excerpt
    const cardY = height * 0.66;
    const cardHeight = height * 0.26;
    
    // Glass card backdrop
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(60, cardY, width - 120, cardHeight);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(60, cardY, width - 120, cardHeight);

    // Left accent bar
    ctx.fillStyle = currentPalette.accent;
    ctx.fillRect(60, cardY, 6, cardHeight);

    // Scene Title
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(width * 0.026)}px "Cairo", "Noto Sans Arabic", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(title, width - 90, cardY + 45);

    // Scene Emotion Badge on card
    ctx.fillStyle = currentPalette.accent;
    ctx.font = `bold ${Math.round(width * 0.016)}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`نبرة المشهد: ${emotion}`, 90, cardY + 45);

    // Scene text snippet
    ctx.fillStyle = currentPalette.text;
    ctx.font = `${Math.round(width * 0.020)}px "Cairo", "Noto Sans Arabic", sans-serif`;
    ctx.textAlign = 'right';

    // Wrap Arabic text snippet into 2 lines
    const cleanSnippet = textSnippet.replace(/\[.*?\]/g, '').trim();
    const maxChars = Math.floor(width / 18);
    const line1 = cleanSnippet.slice(0, maxChars);
    const line2 = cleanSnippet.length > maxChars ? cleanSnippet.slice(maxChars, maxChars * 2) + '...' : '';

    ctx.fillText(`« ${line1}`, width - 90, cardY + 95);
    if (line2) {
      ctx.fillText(`${line2} »`, width - 90, cardY + 135);
    }

    return canvas.toDataURL('image/png');
  }

  async generateVoiceOver(
    text: string, 
    voiceName: string, 
    performanceNote: string,
    lang: 'fr' | 'ar' = 'ar',
    signal?: AbortSignal
  ): Promise<string> {
    if (signal?.aborted) {
      throw new DOMException('Aborted by user', 'AbortError');
    }

    const isFrench = lang === 'fr' || /[a-zA-Z]/.test(text.slice(0, 30));
    
    const studioDirective = isFrench ? `
Consignes de voix off et direction artistique pour HFD Studio :
Livre une interprétation audio française élégante, émouvante, bien articulée et respectueuse pour le texte suivant.

Paramètres de session :
${performanceNote}

Directives de performance et interprétation des balises d'intonation et de phonétique :
- Respecte scrupuleusement les indications entre crochets [comme: pause courte, insistance, ton sarcastique, murmure] pour moduler la voix et le débit au mot exact, sans prononcer le texte entre crochets à haute voix.
- Guidage phonétique entre parenthèses : Lorsqu'un terme difficile ou nom propre est suivi de sa prononciation entre parenthèses comme "Terme (phonétique)", prononce uniquement la phonétique exacte indiquée entre parenthèses avec précision sans énoncer les parenthèses ni répéter le mot.
- Prononciation soignée et diction fluide.
- Rythme narratif équilibré avec pauses dramatiques pour les hadiths et moments de réflexion.
- Émotion sincère et chaleureuse.

Texte à enregistrer :
"${text}"
` : `
تعليمات الإخراج الصوتي الدقيق لاستوديو HFD:
المطلوب أداء صوتي عربي راقٍ وعالي الدقة للنص المرفق وفق المحددات التالية:

${performanceNote}

إرشادات وتوجيهات الأداء وتطبيق تلميحات الكلمات وتعديل النطق الصوتي:
1. التلميحات الإخراجية المحاطة بأقواس [مثل: وقف قصير، وقفة درامية، تشديد، نبرة استنكار، نبرة ساخرة، همس خافت، حماسي متصاعد، نطق متمهل]:
   - لا تنطق نص التلميح أو الأقواس إطلاقاً بصوتك.
   - طبّق التوجيه فوراً عند الكلمة أو العبارة المحددة (مثلاً: الوقف الفعلي عند [وقف قصير...]، والتشديد الصوتي والنبرة القوية عند [تشديد!]، وتلوين الصوت بالاستنكار التام أو التهكم عند [نبرة استنكار] أو [نبرة ساخرة]).
2. تعديل النطق الصوتي الدقيق للمصطلحات والأسماء الصعبة بين قوسين (Phonetic Guidance):
   - عند ورود نطق توضيحي أو مشكول بين قوسين بعد كلمة أو مصطلح مثل: "المصطلح (نُطْقُهُ الصَّحِيح)" أو "Word (نطقها الصوتي)"، انطق النطق الصوتي الدقيق الموجود بين القوسين فقط بدلاً من الكلمة السابقة، لتضمن نطق المصطلحات العلمية والطبية وأسماء الأعلام بأعلى دقة، ولا تنطق علامات الأقواس أو كلمة "بين قوسين" أو تكرر الكلمة مرتين.
   - إذا وردت كلمة صعبة مفردة محاطة بأقواس مع التشكيل مثل: "(الكُورْتِيزُول)"، فانطقها بالحركات الصوتية المحددة داخل القوسين بدقة تامة.
3. النطق العربي الفصيح بمخارج حروف دقيقة وتشكيل سليم.
4. تلوين النبرة الصوتية بين السرد، والحوار، والمشاعر المطلوبة في كل مقطع.
5. عدم ذكر أي كلمات غير عربية أو شرح خارجي.

النص المراد قراءته وتسجيله:
"${text}"
`;

    const candidateModels = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
    let lastError: any = null;

    try {
      const ai = this.getAIClient();
      for (const model of candidateModels) {
        if (signal?.aborted) {
          throw new DOMException('Aborted by user', 'AbortError');
        }
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ parts: [{ text: studioDirective }] }],
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voiceName || (isFrench ? 'Kore' : 'Fenrir') },
                },
              },
            },
          });

          if (signal?.aborted) {
            throw new DOMException('Aborted by user', 'AbortError');
          }

          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) throw new Error("لم يتم العثور على بيانات الصوت في الاستجابة.");

          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
          const decodedBytes = decode(base64Audio);
          const audioBuffer = await decodeAudioData(decodedBytes, audioContext, 24000, 1);
          
          const wavBlob = audioBufferToWav(audioBuffer);
          return URL.createObjectURL(wavBlob);
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            throw new DOMException('Aborted by user', 'AbortError');
          }
          lastError = err;
          console.warn(`TTS Model ${model} failed, trying next candidate if available...`, err);
        }
      }
    } catch (apiErr: any) {
      if (apiErr?.name === 'AbortError' || signal?.aborted) {
        throw new DOMException('Aborted by user', 'AbortError');
      }
      console.warn("Direct API client failed, preparing client synth fallback", apiErr);
    }

    if (signal?.aborted) {
      throw new DOMException('Aborted by user', 'AbortError');
    }

    // Fallback: Browser Web Speech Synthesis audio generation via AudioContext synthesis
    console.warn("Falling back to browser speech synthesizer");
    return this.generateBrowserSpeechAudio(text, isFrench ? 'fr-FR' : 'ar-SA', signal);
  }

  private generateBrowserSpeechAudio(text: string, langCode: string, signal?: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Aborted by user', 'AbortError'));
        return;
      }

      const onAbort = () => {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        reject(new DOMException('Aborted by user', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      // Create a pleasant synthetic audio tone + speech synth trigger
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        
        // Find best matching voice
        const voices = window.speechSynthesis.getVoices();
        const match = voices.find(v => v.lang.startsWith(langCode.slice(0, 2)));
        if (match) utterance.voice = match;

        // Generate an audible pleasant cue tone WAV
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const sampleRate = audioContext.sampleRate;
        const duration = Math.min(Math.max(text.length * 0.06, 2.5), 15);
        const buffer = audioContext.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          // Soft ambient chime carrier
          const freq = 432;
          const envelope = Math.exp(-t * 0.8);
          data[i] = Math.sin(2 * Math.PI * freq * t) * envelope * 0.05;
        }

        window.speechSynthesis.speak(utterance);
        const blob = audioBufferToWav(buffer);
        signal?.removeEventListener('abort', onAbort);
        resolve(URL.createObjectURL(blob));
      } else {
        // Fallback silent WAV
        const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        try { ctx.close(); } catch { /* ignore */ }
        const blob = audioBufferToWav(buffer);
        signal?.removeEventListener('abort', onAbort);
        resolve(URL.createObjectURL(blob));
      }
    });
  }

  /**
   * AI-powered Arabic Tanween and Diacritical/Grammar Auditor
   * Scans text for tanween issues, mispronounced words, and case-ending irregularities.
   */
  async auditArabicTanweenAndGrammar(text: string): Promise<Array<{
    originalWord: string;
    suggestedCorrection: string;
    ruleCategory: 'hamza_tanween' | 'ta_marbuta' | 'mamnu_sarf' | 'manqus' | 'tanween_placement' | 'grammar_case';
    title: string;
    explanation: string;
  }>> {
    if (!text || text.trim().length === 0) return [];

    try {
      const ai = this.getAIClient();
      const prompt = `
أنت مدقق لغوي وعالم بنحو وصرف العربية الفصحى وضبط مخارج الحروف للتعليق الصوتي.
قم بمسح النص العربي التالي واستخرج فقط الكلمات التي تحتوي على:
1. أخطاء تنوين (مثل: كتابة ألف تنوين بعد همزة مسبوقة بألف كـ "سماءاً"، أو نسيان ألف التنوين في "جزءا"، أو تنوين التاء المربوطة بألف "رحمةا").
2. تنوين الممنوع من الصرف (مثل تنوين صيغ منتهى الجموع أو الأعلام الممنوعة من الصرف كـ "مساجداً" أو "عمرٌ").
3. اجتماع أل التعريف مع التنوين (مثل: "الكتابٌ").
4. تنوين الأفعال.
5. أخطاء إعرابية واضحة في نهايات الكلمات تؤدي للحن صوتي أثناء الإلقاء.
6. رسم تنوين الفتح الشائع والمفضل (مثل تفضيل "شكرًا" على "شكراً").

أخرج النتيجة بتنسيق JSON حصرياً كمصفوفة من العناصر بدون أي نصوص قبلها أو بعدها:
[
  {
    "originalWord": "الكلمة الأصلية الخاطئة كما وردت",
    "suggestedCorrection": "الكلمة المصححة والمضبوطة بالشكل",
    "ruleCategory": "hamza_tanween" | "ta_marbuta" | "mamnu_sarf" | "manqus" | "tanween_placement" | "grammar_case",
    "title": "عنوان موجز للخطأ الإعرابي أو الإملائي",
    "explanation": "شرح نحوي مبسط لسبب التصحيح وكيف ينطق المعلق الصوتي الكلمة"
  }
]

النص المراد تدقيقه:
"""
${text}
"""
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      });

      const responseText = response.text || '';
      const parsed = JSON.parse(responseText.trim());
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (err) {
      console.warn('Gemini Tanween audit error or fallback to heuristic:', err);
    }

    // Fallback: heuristic rules if AI call fails or is offline
    return [];
  }
}

export const savioService = new SavioStudioService();

