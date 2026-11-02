/* ترميز MP3 حقيقي داخل المتصفح (بلا خادم/ffmpeg): WAV ← AudioBuffer ← lamejs. يُحمَّل المرمِّز عند الحاجة فقط */
export async function wavBlobToMp3(wav: Blob, kbps: number = 128, onProgress?: (pct: number) => void): Promise<Blob> {
  const mod: any = await import('@breezystack/lamejs');
  const Mp3Encoder = mod.Mp3Encoder || mod.default?.Mp3Encoder;
  if (!Mp3Encoder) throw new Error('مرمّز MP3 غير متوفر');
  const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
  const ctx = new AC();
  let buf: AudioBuffer;
  try { buf = await ctx.decodeAudioData(await wav.arrayBuffer()); } finally { try { ctx.close(); } catch {} }
  onProgress?.(8);
  const ch = Math.min(2, buf.numberOfChannels);
  const toI16 = (f: Float32Array) => {
    const o = new Int16Array(f.length);
    for (let i = 0; i < f.length; i++) { const s = Math.max(-1, Math.min(1, f[i])); o[i] = s < 0 ? s * 0x8000 : s * 0x7fff; }
    return o;
  };
  const L = toI16(buf.getChannelData(0));
  const R = ch > 1 ? toI16(buf.getChannelData(1)) : null;
  const enc = new Mp3Encoder(ch, buf.sampleRate, kbps);
  const parts: Uint8Array[] = [];
  const BS = 1152 * 10;
  for (let i = 0, n = 0; i < L.length; i += BS, n++) {
    const out = R ? enc.encodeBuffer(L.subarray(i, i + BS), R.subarray(i, i + BS)) : enc.encodeBuffer(L.subarray(i, i + BS));
    if (out && out.length) parts.push(new Uint8Array(out));
    if (n % 10 === 9) { onProgress?.(8 + (92 * i) / L.length); await new Promise<void>((r) => setTimeout(r, 0)); }
  }
  onProgress?.(100);
  const end = enc.flush();
  if (end && end.length) parts.push(new Uint8Array(end));
  const blob = new Blob(parts as BlobPart[], { type: 'audio/mpeg' });
  if (blob.size < 1000) throw new Error('ملف MP3 ناتج غير صالح');
  return blob;
}
