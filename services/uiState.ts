/* حالة الواجهة التي تُستعاد بعد إعادة التحميل أو إغلاق التطبيق: سجل عام { مفتاح: قيمة } في مفتاح واحد.
   مفاتيح المشروع (PROJECT_KEYS) تُسقَط حين يفرغ المشروع (لا نص ولا مشاهد) كي لا يعود شيء قديم؛ الباقي تفضيلات تبقى. */
const KEY = 'hfd_ui_state';
export type UiState = Record<string, unknown>;
export const PROJECT_KEYS = ['importSrt', 'importData', 'activeScene'];
export const readUiState = (): UiState => {
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
};
export const writeUiState = (s: UiState, hasProject: boolean) => {
  const o: UiState = { ...s };
  if (!hasProject) PROJECT_KEYS.forEach((k) => { delete o[k]; });
  Object.keys(o).forEach((k) => { if (o[k] === null || o[k] === undefined) delete o[k]; });
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* مساحة ممتلئة: نتجاهل */ }
};
