import { createProxyAI } from './geminiProxy';
import { TEXT_MODEL_CHAIN } from './models';

class TashkeelService {
  private getAIClient(): any {
    return createProxyAI() as any;
  }

  /**
   * Automatically adds precise Arabic diacritics (Tashkeel / Harakat) to text
   * to ensure accurate pronunciation by the AI speech synthesizer.
   * Preserves [brackets] performance directives and (parentheses) phonetic guides.
   */
  async addSmartTashkeel(text: string): Promise<string> {
    if (!text || !text.trim()) return text;

    // Check if text has Arabic letters
    if (!/[\u0600-\u06FF]/.test(text)) {
      return text;
    }

    const ai = this.getAIClient();

    const prompt = `
أنت مدقق لغوي وخبير تشكيل عربي معتمد للإلقاء الصوتي الإذاعي والمسرحي في استوديو "HFD".
المهمة: قم بإضافة التشكيل الكامل والحركات الإعرابية الدقيقة (فتحة، ضمة، كسرة، سكون، شدة، تنوين) للنص العربي التالي لضمان نطقه فائق الدقة من قبل محرك الذكاء الاصطناعي الصوتي.

شروط هامة جداً:
1. شكّل بنية الكلمات وأواخرها بدقة نحوية وإعرابية صحيحة.
2. احرص على تشكيل الحروف المضعفة بالشدة مع حركتها (مثل: الشَّمْس، يُفَكِّر).
3. حافظ تماماً على أي تلميحات أداء بين معقوفين [مثل: وقف قصير، تشديد!] دون تغيير محتواها الداخلي.
4. حافظ تماماً على أي إرشادات نطق بين قوسين (مثل: الكورتيزول (الكُورْتِيزُول)) دون حذف الأقواس.
5. لا تغير صياغة النص أو تحذف أي جمل، فقط اضبط التشكيل والحركات.
6. لا تكتب أي مقدمات أو اعتذارات، أخرج النص المشكول فقط مباشرة.

النص المراد تشكيله:
"""
${text}
"""
`;

    try {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL_CHAIN[3],
        contents: [{ parts: [{ text: prompt }] }],
      });

      const vocalized = response.text?.trim();
      return vocalized || text;
    } catch (err) {
      console.warn("Primary Tashkeel model failed, using fast fallback:", err);
      try {
        const response2 = await ai.models.generateContent({
          model: TEXT_MODEL_CHAIN[5],
          contents: [{ parts: [{ text: prompt }] }],
        });
        return response2.text?.trim() || text;
      } catch (err2) {
        console.error("Tashkeel service error:", err2);
        return text;
      }
    }
  }

  /**
   * Helper to check if text already has significant diacritics
   */
  hasSufficientTashkeel(text: string): boolean {
    if (!text) return false;
    const diacriticsRegex = /[\u064B-\u0652\u0670]/g;
    const arabicLettersRegex = /[\u0621-\u064A]/g;
    const diacriticsCount = (text.match(diacriticsRegex) || []).length;
    const lettersCount = (text.match(arabicLettersRegex) || []).length;
    if (lettersCount === 0) return true;
    return (diacriticsCount / lettersCount) > 0.35;
  }
}

export const tashkeelService = new TashkeelService();
