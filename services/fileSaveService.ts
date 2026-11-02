// ============================================================================
// HFD Studio - Unified File Save & Export Service
// Handles standard browser download with short clean names: HFD_<yyyyMMdd-HHmm>.<ext>
// with optional Web Share API support.
// ============================================================================

export type FileKind = 'audio' | 'video' | 'image' | 'text' | 'subtitles' | 'backup';

export interface SaveFileOptions {
  blob: Blob | string;
  baseName?: string;
  kind?: FileKind;
  ext?: string;
  mimeType?: string;
  allowShare?: boolean;
  onNotice?: (msg: string) => void;
  interactive?: boolean;
}

export interface SaveFileResult {
  success: boolean;
  method: 'browser-download' | 'share' | 'picker' | 'cancelled' | 'error';
  fileName: string;
}

// Format Timestamp: yyyyMMdd-HHmmSS or yyyyMMdd-HHmm
export function getFormattedTimestamp(date: Date = new Date(), includeSeconds = false): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  if (includeSeconds) {
    return `${year}${month}${day}-${hours}${minutes}${seconds}`;
  }
  return `${year}${month}${day}-${hours}${minutes}`;
}

// يستنتج الصيغة الحقيقية من أول البايتات؛ يصحّح الامتداد الخاطئ (مثل WAV باسم mp3 أو webm باسم mp4)
const SNIFF_MIME: Record<string, string> = { wav: 'audio/wav', webm: 'video/webm', mp4: 'video/mp4', ogg: 'audio/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4' };
async function sniffExt(b: Blob): Promise<string> {
  try {
    const h = new Uint8Array(await b.slice(0, 12).arrayBuffer());
    const s = (i: number, n: number) => String.fromCharCode(...Array.from(h.slice(i, i + n)));
    if (s(0, 4) === 'RIFF' && s(8, 4) === 'WAVE') return 'wav';
    if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return 'webm';
    if (s(4, 4) === 'ftyp') return /^audio\//.test(b.type) ? 'm4a' : 'mp4';
    if (s(0, 4) === 'OggS') return 'ogg';
    if (s(0, 3) === 'ID3' || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0)) return 'mp3';
  } catch { /* نترك الامتداد كما هو */ }
  return '';
}
async function fixExtBySniff(b: Blob, name: string): Promise<{ name: string; blob: Blob }> {
  const real = await sniffExt(b);
  const m = name.match(/\.([^.]+)$/);
  const cur = m ? m[1].toLowerCase() : '';
  if (!real || !m || cur === real || !SNIFF_MIME[cur]) return { name, blob: b };
  if ((cur === 'm4a' && real === 'mp4') || (cur === 'mp4' && real === 'm4a')) return { name, blob: b };
  return { name: name.slice(0, name.length - cur.length) + real, blob: new Blob([b], { type: SNIFF_MIME[real] }) };
}

// Convert Input to Real Blob (الأخطاء تُرمى كي لا يُحفظ نص الرابط كأنه الملف)
export async function toBlobAsync(content: Blob | string, mimeType: string = 'application/octet-stream'): Promise<Blob> {
  if (content instanceof Blob) return content;
  if (typeof content !== 'string') return new Blob([String(content)], { type: mimeType });
  if (content.startsWith('data:')) {
    const comma = content.indexOf(',');
    if (comma < 0) return new Blob([content], { type: mimeType });
    const meta = content.slice(5, comma);
    const payload = content.slice(comma + 1);
    const mime = meta.split(';')[0] || mimeType;
    if (/;base64/i.test(meta)) {
      const bin = atob(payload);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: mime });
    }
    return new Blob([decodeURIComponent(payload)], { type: mime });
  }
  if (/^(https?:|blob:)/.test(content)) {
    const resp = await fetch(content);
    if (!resp.ok) throw new Error('Download source failed: ' + resp.status);
    return await resp.blob();
  }
  return new Blob([content], { type: mimeType });
}

type SaveChoice = 'picker' | 'share' | 'download' | 'cancel';

function fmtSize(n: number): string {
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  return Math.max(1, Math.round(n / 1024)) + ' KB';
}

// نافذة اختيار طريقة الحفظ (DOM مباشر، لا تعتمد على React)
function askSaveChoice(
  fileName: string,
  size: number,
  canPicker: boolean,
  canShare: boolean
): Promise<{ choice: SaveChoice; name: string }> {
  return new Promise((resolve) => {
    const dot = fileName.lastIndexOf('.');
    const ext = dot > 0 ? fileName.slice(dot) : '';
    const bad = [47, 92, 58, 42, 63, 34, 60, 62, 124].map((c) => String.fromCharCode(c));

    const overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;background:rgba(2,6,23,.78);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:system-ui,Tahoma,sans-serif';
    const card = document.createElement('div');
    card.style.cssText =
      'width:100%;max-width:420px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:20px;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,.5)';

    const title = document.createElement('div');
    title.textContent = '💾 حفظ الملف';
    title.style.cssText = 'font-size:16px;font-weight:800;margin-bottom:4px';
    const info = document.createElement('div');
    info.textContent = 'الحجم: ' + fmtSize(size) + ' — يمكنك تغيير الاسم قبل الحفظ';
    info.style.cssText = 'font-size:12px;color:#94a3b8;margin-bottom:10px';
    const input = document.createElement('input');
    input.type = 'text';
    input.value = fileName;
    input.style.cssText =
      'width:100%;box-sizing:border-box;direction:ltr;text-align:left;padding:10px;border-radius:12px;border:1px solid #475569;background:#020617;color:#fff;font-size:14px;margin-bottom:12px';

    const finish = (choice: SaveChoice) => {
      let name = input.value.trim() || fileName;
      for (const ch of bad) name = name.split(ch).join('_');
      if (ext && !name.toLowerCase().endsWith(ext.toLowerCase())) name += ext;
      overlay.remove();
      resolve({ choice, name });
    };

    const mk = (label: string, bg: string, choice: SaveChoice) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText =
        'display:block;width:100%;padding:12px;margin-bottom:8px;border-radius:14px;border:0;font-size:14px;font-weight:800;color:#fff;background:' +
        bg;
      b.onclick = () => finish(choice);
      return b;
    };

    card.appendChild(title);
    card.appendChild(info);
    card.appendChild(input);
    if (canPicker) card.appendChild(mk('📁 اختيار المكان والمجلد', '#2563eb', 'picker'));
    else if (canShare) card.appendChild(mk('📤 حفظ في مجلد أو تطبيق (قائمة المشاركة)', '#2563eb', 'share'));
    card.appendChild(mk('⬇️ تنزيل مباشر (مجلد التنزيلات)', '#0f766e', 'download'));
    card.appendChild(mk('إلغاء', '#475569', 'cancel'));
    if (!canPicker) {
      const hint = document.createElement('div');
      hint.textContent =
        'لاختيار مجلد التنزيل دائماً: Chrome ← الإعدادات ← التنزيلات ← فعّل «اسأل أين تحفظ الملفات».';
      hint.style.cssText = 'font-size:11px;color:#94a3b8;line-height:1.6;margin-top:2px';
      card.appendChild(hint);
    }
    overlay.appendChild(card);
    document.body.appendChild(overlay);
  });
}

async function finishSave(
  blob: Blob,
  fileName: string,
  mimeType: string | undefined,
  onNotice?: (msg: string) => void,
  interactive: boolean = true
): Promise<SaveFileResult> {
  const nav: any = typeof navigator !== 'undefined' ? navigator : {};
  const type = blob.type || mimeType || 'application/octet-stream';
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent || '');
  const canPicker = !isAndroid && typeof (window as any).showSaveFilePicker === 'function';
  let canShare = false;
  try {
    if (nav.share && nav.canShare) {
      canShare = !!nav.canShare({ files: [new File([blob], fileName, { type })] });
    }
  } catch {}

  let choice: SaveChoice = 'download';
  let name = fileName;
  if (interactive && typeof document !== 'undefined') {
    const r = await askSaveChoice(fileName, blob.size, canPicker, canShare);
    choice = r.choice;
    name = r.name;
  }
  if (choice === 'cancel') return { success: false, method: 'cancelled', fileName: name };

  if (choice === 'picker') {
    try {
      const handle = await (window as any).showSaveFilePicker({ suggestedName: name });
      const w = await handle.createWritable();
      await w.write(blob);
      await w.close();
      const finalName = handle.name || name;
      onNotice?.('✅ تم الحفظ: ' + finalName + ' (في المكان الذي اخترته)');
      return { success: true, method: 'picker', fileName: finalName };
    } catch (e: any) {
      if (e?.name === 'AbortError') return { success: false, method: 'cancelled', fileName: name };
    }
  }

  if (choice === 'share') {
    try {
      await nav.share({ files: [new File([blob], name, { type })], title: name });
      onNotice?.('✅ تم إرسال الملف: ' + name + ' (حسب الوجهة التي اخترتها)');
      return { success: true, method: 'share', fileName: name };
    } catch (e: any) {
      if (e?.name === 'AbortError') return { success: false, method: 'cancelled', fileName: name };
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.setAttribute('download', name);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
  onNotice?.('✅ تم الحفظ: ' + name + ' (في مجلد التنزيلات Downloads)');
  return { success: true, method: 'browser-download', fileName: name };
}

// Keep track of recent filenames in this session to handle duplicate timestamps
const recentFileNames = new Set<string>();

export class FileSaveService {
  /**
   * Saves any file via standard browser download with short clean HFD naming:
   * HFD_<yyyyMMdd-HHmm>.<ext> or HFD_sceneN_<yyyyMMdd-HHmm>.<ext>
   */
  async saveFile(options: SaveFileOptions): Promise<SaveFileResult> {
    const { blob, baseName, ext, mimeType, allowShare, onNotice } = options;

    // 1. Resolve Extension
    let cleanExt = (ext || '').toLowerCase().replace(/^\./, '');
    if (!cleanExt) {
      if (typeof baseName === 'string' && baseName.includes('.')) {
        const parts = baseName.split('.');
        cleanExt = parts[parts.length - 1].toLowerCase();
      } else if (mimeType?.includes('wav')) cleanExt = 'wav';
      else if (mimeType?.includes('mp4')) cleanExt = 'mp4';
      else if (mimeType?.includes('jpeg') || mimeType?.includes('jpg')) cleanExt = 'jpg';
      else if (mimeType?.includes('png')) cleanExt = 'png';
      else if (mimeType?.includes('json')) cleanExt = 'json';
      else if (mimeType?.includes('text') || mimeType?.includes('plain')) cleanExt = 'txt';
      else cleanExt = 'bin';
    }



    // 2. Build Short Clean Filename: HFD_<timestamp>.<ext> or HFD_scene<N>_<timestamp>.<ext>
    let prefix = 'HFD';
    if (baseName && /scene\s*\d+/i.test(baseName)) {
      const match = baseName.match(/scene\s*(\d+)/i);
      if (match) {
        prefix = `HFD_scene${match[1]}`;
      }
    } else if (baseName && baseName.startsWith('scene')) {
      const match = baseName.match(/scene_?(\d+)/i);
      if (match) {
        prefix = `HFD_scene${match[1]}`;
      }
    }

    let timestamp = getFormattedTimestamp(new Date(), false);
    let fileName = `${prefix}_${timestamp}.${cleanExt}`;

    // If duplicate in same session minute, include seconds
    if (recentFileNames.has(fileName)) {
      timestamp = getFormattedTimestamp(new Date(), true);
      fileName = `${prefix}_${timestamp}.${cleanExt}`;
    }
    recentFileNames.add(fileName);

    let finalBlob: Blob;
    try {
      finalBlob = await toBlobAsync(blob, mimeType || 'application/octet-stream');
    } catch (e: any) {
      onNotice?.('❌ تعذّر قراءة الملف للحفظ: ' + String(e?.message || e).slice(0, 80));
      return { success: false, method: 'error', fileName };
    }
    const fx = await fixExtBySniff(finalBlob, fileName);
    finalBlob = fx.blob;
    fileName = fx.name;

    return await finishSave(finalBlob, fileName, finalBlob.type || mimeType, onNotice, options.interactive !== false);
  }

  /**
   * Optional manual share helper
   */
  async shareFile(blob: Blob | string, fileName: string, title?: string, mimeType?: string): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.share) return false;
    try {
      const finalBlob = await toBlobAsync(blob, mimeType);
      const file = new File([finalBlob], fileName, { type: finalBlob.type || mimeType });
      if ((navigator as any).canShare && !(navigator as any).canShare({ files: [file] })) {
        return false;
      }
      await navigator.share({
        files: [file],
        title: title || fileName,
        text: title || fileName
      });
      return true;
    } catch {
      return false;
    }
  }
}

export const fileSaveService = new FileSaveService();

export const saveFile = (options: SaveFileOptions) => fileSaveService.saveFile(options);
