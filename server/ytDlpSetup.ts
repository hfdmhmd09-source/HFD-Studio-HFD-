import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';

/**
 * إدارة أداة yt-dlp: تحميل تلقائي إن لم توجد، وتحديث أسبوعي، وتحديث فوري عند الفشل.
 * (مجلد bin/ لا يُحمَّل مع ملف zip، لذلك لا نعتمد على وجوده).
 */
// النسخة تتبع النظام والمعمارية (كانت x86-64 لينكس فقط، فتفشل على ARM وويندوز وماك)
const YT_BASE = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/';
const YT_ASSETS: string[] =
  process.platform === 'win32' ? ['yt-dlp.exe']
  : process.platform === 'darwin' ? ['yt-dlp_macos']
  : process.arch === 'arm64' ? ['yt-dlp_linux_aarch64', 'yt-dlp']
  : ['yt-dlp_linux', 'yt-dlp'];
const DOWNLOAD_URLS = YT_ASSETS.map((n) => YT_BASE + n);
const YT_BIN = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
const WEEK_MS = 7 * 24 * 3600 * 1000;
const stampFile = path.join(os.tmpdir(), 'yt-dlp-lastcheck.txt');

/** معلومات تشخيصية تظهر في رسالة الخطأ النهائية */
export const diag: Record<string, string> = {};
export function formatDiag(): string {
  const e = Object.entries(diag);
  return e.length ? e.map(([k, v]) => `${k}: ${v}`).join(' | ') : '';
}

function candidates(): string[] {
  return [path.resolve(process.cwd(), 'bin', YT_BIN), path.join(os.tmpdir(), YT_BIN)];
}

function getVersion(p: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      fs.chmodSync(p, 0o755);
    } catch {}
    execFile(p, ['--version'], { timeout: 20000 }, (err, out) => {
      resolve(err ? '' : String(out || '').trim());
    });
  });
}

/** يحمّل إلى ملف مؤقت ويتحقق منه، ثم يستبدل القديم (لا نفقد نسخة تعمل أبداً) */
async function downloadTo(target: string): Promise<boolean> {
  for (const url of DOWNLOAD_URLS) {
    const tmp = target + '.part';
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120000) });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000000) continue;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(tmp, buf);
      if ((await getVersion(tmp)).length > 0) {
        fs.renameSync(tmp, target);
        return true;
      }
      fs.unlinkSync(tmp);
    } catch (e: any) {
      console.warn('[yt-dlp setup] download failed:', url, e?.message || e);
      try {
        fs.unlinkSync(tmp);
      } catch {}
    }
  }
  return false;
}

/** أول مسار موجود (متزامن) — يُستعمل داخل الدوال القديمة */
export function findYtDlpSync(): string {
  for (const c of candidates()) {
    if (fs.existsSync(c)) return c;
  }
  return candidates()[0];
}

function readStamp(): number {
  try {
    return parseInt(fs.readFileSync(stampFile, 'utf8'), 10) || 0;
  } catch {
    return 0;
  }
}

let lastForce = 0;

/**
 * يقارن إصدار GitHub بالمثبّت ويحدّث عند الاختلاف.
 * force=false: مرة في الأسبوع على الأكثر. force=true: تحديث فوري عند الفشل (مرة كل 6 ساعات على الأكثر).
 */
export async function updateYtDlp(force: boolean = false): Promise<boolean> {
  const target = candidates().find((c) => fs.existsSync(c));
  if (!target) return false;
  if (force) {
    if (Date.now() - lastForce < 6 * 3600 * 1000) return false;
    lastForce = Date.now();
  } else if (Date.now() - readStamp() < WEEK_MS) {
    return false;
  }
  try {
    const current = await getVersion(target);
    const r = await fetch('https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest', {
      headers: { 'User-Agent': 'HFD-Studio' },
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) return false;
    const j: any = await r.json();
    const latest = String(j?.tag_name || '').trim();
    try {
      fs.writeFileSync(stampFile, String(Date.now()));
    } catch {}
    if (!latest || latest === current) return false;
    const ok = await downloadTo(target);
    console.log('[yt-dlp setup] update', current, '->', latest, ok ? 'OK' : 'FAILED');
    if (ok) diag['yt-dlp'] = latest;
    return ok;
  } catch (e: any) {
    console.warn('[yt-dlp setup] update check failed:', e?.message || e);
    return false;
  }
}

let readyPromise: Promise<string | null> | null = null;
let timerStarted = false;

export function ensureYtDlp(): Promise<string | null> {
  if (!readyPromise) {
    readyPromise = (async () => {
      let found: string | null = null;
      for (const c of candidates()) {
        if (fs.existsSync(c) && (await getVersion(c)).length > 0) {
          found = c;
          break;
        }
      }
      if (!found) {
        for (const c of candidates()) {
          if (await downloadTo(c)) {
            found = c;
            break;
          }
        }
      }
      if (found) {
        diag['yt-dlp'] = await getVersion(found);
        console.log('[yt-dlp setup] ready:', found, diag['yt-dlp']);
        updateYtDlp(false).catch(() => {});
        if (!timerStarted) {
          timerStarted = true;
          const t: any = setInterval(() => {
            updateYtDlp(false).catch(() => {});
          }, 24 * 3600 * 1000);
          if (t && t.unref) t.unref();
        }
      } else {
        diag['yt-dlp'] = 'غير متوفر';
        console.warn('[yt-dlp setup] غير متاح: سيعتمد التفريغ على الطرق الأخرى');
      }
      return found;
    })();
    readyPromise.then((r) => {
      if (!r) readyPromise = null;
    });
  }
  return readyPromise;
}
