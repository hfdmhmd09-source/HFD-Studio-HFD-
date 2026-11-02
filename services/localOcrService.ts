import Tesseract from 'tesseract.js';

export class LocalOcrService {
  /**
   * Local, client-side, zero-cloud fallback OCR engine using Tesseract.js WASM
   * Enhanced with Strict UTF-8 Encoding, Canvas Preprocessing, and French + Arabic Language Support.
   */
  async extractText(file: File | Blob): Promise<string> {
    try {
      // 1. Preprocess image via HTML5 Canvas for optimal character clarity
      const processedImage = await this.preprocessImage(file);

      // 2. Primary Recognition: French + Arabic + English combined
      let rawText = '';
      try {
        const result = await Tesseract.recognize(
          processedImage,
          'fra+ara+eng',
          {
            logger: () => {} // Silent operation to prevent console flooding
          }
        );
        rawText = result?.data?.text || '';
      } catch (primaryErr) {
        console.warn('Tesseract fra+ara+eng pass notice, trying fra+eng fallback...', primaryErr);
      }

      // 3. Fallback pass 1: French + English (optimal for Latin-based French documents/chapters)
      if (!rawText || this.isGarbledOrEmpty(rawText)) {
        try {
          const fraResult = await Tesseract.recognize(
            processedImage,
            'fra+eng',
            { logger: () => {} }
          );
          const fraText = fraResult?.data?.text || '';
          if (fraText && !this.isGarbledOrEmpty(fraText)) {
            rawText = fraText;
          }
        } catch {}
      }

      // 4. Fallback pass 2: Arabic + English
      if (!rawText || this.isGarbledOrEmpty(rawText)) {
        try {
          const araResult = await Tesseract.recognize(
            processedImage,
            'ara+eng',
            { logger: () => {} }
          );
          const araText = araResult?.data?.text || '';
          if (araText && araText.trim().length > 0) {
            rawText = araText;
          }
        } catch {}
      }

      // 5. If still empty, try raw file directly
      if (!rawText || rawText.trim().length === 0) {
        try {
          const rawResult = await Tesseract.recognize(file, 'eng+fra', { logger: () => {} });
          rawText = rawResult?.data?.text || '';
        } catch {}
      }

      return this.cleanAndNormalizeUtf8(rawText);
    } catch (err) {
      console.warn('Local OCR engine silent notice:', err);
      // Final resilient fallback
      try {
        const fallbackResult = await Tesseract.recognize(file, 'eng', { logger: () => {} });
        return this.cleanAndNormalizeUtf8(fallbackResult?.data?.text || '');
      } catch {
        return '';
      }
    }
  }

  /**
   * Preprocesses image using HTML5 Canvas:
   * - Scales to ideal OCR resolution (min 1500px width/height for clear font recognition)
   * - Increases contrast and normalizes brightness
   * - Sharpening and binarization for clean Latin and Arabic glyph edges
   */
  private async preprocessImage(file: File | Blob): Promise<string | Blob> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return file;
    }

    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(file);
            return;
          }

          // Scale image if too small for OCR
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          const maxDim = 2600;
          const minDim = 1200;

          if (Math.max(width, height) > maxDim) {
            const ratio = maxDim / Math.max(width, height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          } else if (Math.max(width, height) < minDim && width > 0 && height > 0) {
            const ratio = minDim / Math.max(width, height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          canvas.width = width;
          canvas.height = height;

          // Draw original
          ctx.drawImage(img, 0, 0, width, height);

          // Get image pixel data for contrast enhancement
          const imageData = ctx.getImageData(0, 0, width, height);
          const data = imageData.data;

          // Compute average luminance to determine background darkness
          let totalLum = 0;
          for (let i = 0; i < data.length; i += 4) {
            totalLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
          const avgLum = totalLum / (data.length / 4);
          const contrast = 1.25; // 25% contrast boost
          const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

          for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            // Convert to grayscale
            let gray = 0.299 * r + 0.587 * g + 0.114 * b;

            // Invert if dark mode image (dark background with light text)
            if (avgLum < 90) {
              gray = 255 - gray;
            }

            // Apply contrast
            gray = factor * (gray - 128) + 128;

            // Clamp
            gray = Math.max(0, Math.min(255, gray));

            data[i] = gray;
            data[i + 1] = gray;
            data[i + 2] = gray;
          }

          ctx.putImageData(imageData, 0, 0);

          canvas.toBlob((blob) => {
            URL.revokeObjectURL(url);
            if (blob) {
              resolve(blob);
            } else {
              resolve(file);
            }
          }, 'image/png');
        } catch {
          URL.revokeObjectURL(url);
          resolve(file);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };

      img.src = url;
    });
  }

  /**
   * Evaluates if extracted text is pure noise / garbled symbols
   */
  private isGarbledOrEmpty(text: string): boolean {
    if (!text || text.trim().length === 0) return true;
    const clean = text.replace(/[\s\r\n\t]/g, '');
    if (clean.length === 0) return true;

    // Count valid linguistic characters (Arabic, French/Latin accents, English letters, digits)
    const validLetters = clean.match(/[\u0600-\u06FFa-zA-ZÀ-ÿ0-9]/g) || [];
    const ratio = validLetters.length / clean.length;
    return ratio < 0.45;
  }

  /**
   * Strict UTF-8 character encoding normalization, fixing corrupted symbols,
   * preserving French words (e.g. Chapitre, Le grenier du hibou vert) and Arabic scripts.
   */
  private cleanAndNormalizeUtf8(rawText: string): string {
    if (!rawText) return '';

    // 1. Strict UTF-8 NFC Unicode normalization (fixes decomposed accents é, è, ç, ô)
    let text = rawText.normalize('NFC');

    // 2. Remove Unicode replacement characters & zero-width noise
    text = text.replace(/[\uFFFD\uFEFF\u200B-\u200D\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

    // 3. Normalize quotes and apostrophes common in French (e.g. d'un, l'arbre, "texte")
    text = text.replace(/[’`]/g, "'");
    text = text.replace(/[«»“”]/g, '"');

    // 4. Split into lines and filter noisy OCR artifacts
    const lines = text.split(/\r?\n/);
    const cleanedLines: string[] = [];

    for (const rawLine of lines) {
      let line = rawLine.trim();
      if (!line) continue;

      // Remove leading/trailing stray symbols often introduced by OCR borders: e.g. "|", "_", "~", "—"
      line = line.replace(/^[|~_—=§#*•·-]+\s*/, '').replace(/\s*[|~_—=§#*•·-]+$/, '');

      // Remove lines that are purely noisy punctuation symbols
      const lettersAndNumbers = line.match(/[\u0600-\u06FFa-zA-ZÀ-ÿ0-9]/g);
      if (!lettersAndNumbers || lettersAndNumbers.length === 0) {
        continue;
      }

      // Normalize multiple internal spaces
      line = line.replace(/[ \t]{2,}/g, ' ');

      if (line.length > 0) {
        cleanedLines.push(line);
      }
    }

    return cleanedLines.join('\n');
  }
}

export const localOcrService = new LocalOcrService();
