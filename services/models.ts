// ملف جديد services/models.ts
export const TEXT_MODEL_CHAIN = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest'
];

export const MODELS = {
  text: TEXT_MODEL_CHAIN,
  tts: 'gemini-3.8-flash-tts',
};

export async function generateWithFallback(ai: any, params: any, maxModels: number = TEXT_MODEL_CHAIN.length) {
  let lastErr: any;
  for (const model of TEXT_MODEL_CHAIN.slice(0, Math.max(1, maxModels))) {
    try {
      return await ai.models.generateContent({ ...params, model });
    } catch (e: any) {
      lastErr = e;
      if (e?.exhausted) break;
      if (![429, 500, 503].includes(e?.status)) break;
    }
  }
  throw lastErr;
}
