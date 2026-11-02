// services/confirmDialog.ts — تأكيد داخل التطبيق بدل window.confirm (المحجوب داخل معاينة AI Studio)
export type ConfirmReq = { msg: string; ok?: string; cancel?: string; resolve: (v: boolean) => void };
let listener: ((r: ConfirmReq) => void) | null = null;

export function setConfirmListener(fn: ((r: ConfirmReq) => void) | null): () => void {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
}

// يعيد true عند الموافقة. إن لم تكن النافذة مركّبة يرجع إلى window.confirm.
export function askConfirm(msg: string, ok?: string, cancel?: string): Promise<boolean> {
  if (!listener) {
    try { return Promise.resolve(window.confirm(msg)); } catch { return Promise.resolve(false); }
  }
  return new Promise<boolean>((resolve) => listener!({ msg, ok, cancel, resolve }));
}
