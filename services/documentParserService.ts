/**
 * DocumentParserService:
 * Extracts clean narrative text from PDF, DOCX, HTML, and TXT files directly in the browser
 * with robust sanitization and formatting preservation.
 */

export interface ParsedDocumentResult {
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  extractedText: string;
  wordCount: number;
  characterCount: number;
  paragraphCount: number;
  estimatedReadingMinutes: number;
  cleanedNotes?: string[];
}

class DocumentParserService {
  /**
   * Sanitizes and normalizes extracted text:
   * - Strips zero-width characters and control noise
   * - Normalizes multi-newlines and odd indentations
   * - Removes repeated page numbers / headers / footers if patterned
   * - Trims excess whitespace while preserving paragraph breaks
   */
  cleanText(rawText: string): { cleaned: string; notes: string[] } {
    const notes: string[] = [];
    if (!rawText) return { cleaned: '', notes };

    let text = rawText;

    // Remove zero-width characters (BOM, zero-width space, etc.)
    text = text.replace(/[\u200B-\u200D\uFEFF]/g, '');

    // Normalize carriage returns and weird spaces
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    text = text.replace(/[\t\f\v]/g, ' ');

    // Normalize unicode non-breaking spaces
    text = text.replace(/\u00A0/g, ' ');

    // Strip common page footer/header patterns e.g. "Page 1 of 12" or "صفحة 1 من 10" or standalone numbers
    const lines = text.split('\n');
    const filteredLines: string[] = [];
    let strippedPageMarkers = 0;

    for (const line of lines) {
      const trimmed = line.trim();
      // Detect standalone page numbers or headers
      if (/^(page|صفحة)\s*\d+(\s*(of|من|\/)\s*\d+)?$/i.test(trimmed)) {
        strippedPageMarkers++;
        continue;
      }
      filteredLines.push(line);
    }

    if (strippedPageMarkers > 0) {
      notes.push(`تمت تصفية ${strippedPageMarkers} من أرقام وهوامش الصفحات التلقائية.`);
    }

    text = filteredLines.join('\n');

    // Collapse more than two consecutive newlines into two
    text = text.replace(/\n{3,}/g, '\n\n');

    // Collapse multiple consecutive horizontal spaces into one
    text = text.replace(/[ ]{2,}/g, ' ');

    const cleaned = text.trim();

    return { cleaned, notes };
  }

  /**
   * Parse TXT files
   */
  async parseTxt(file: File): Promise<string> {
    let buf: ArrayBuffer;
    try { buf = await file.arrayBuffer(); } catch { throw new Error('فشل قراءة ملف TXT'); }
    const b = new Uint8Array(buf);
    // UTF-16 بعلامة BOM
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf).replace(/^\uFEFF/, '');
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(buf).replace(/^\uFEFF/, '');
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, '');
    } catch {
      // ليس UTF-8 صالحاً: غالباً ملف عربي قديم بترميز Windows-1256
      try { return new TextDecoder('windows-1256').decode(buf); } catch { return new TextDecoder('utf-8').decode(buf); }
    }
  }

  /**
   * Parse HTML files by parsing DOM and stripping scripts/styles/meta
   */
  async parseHtml(file: File): Promise<string> {
    const rawHtml = await file.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');

    // Remove non-narrative tags
    const removableTags = ['script', 'style', 'head', 'noscript', 'svg', 'nav', 'footer', 'iframe'];
    removableTags.forEach(tag => {
      const elements = doc.querySelectorAll(tag);
      elements.forEach(el => el.remove());
    });

    // Replace block elements with newlines to keep structure
    const blockElements = doc.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li, blockquote, tr, article, section');
    blockElements.forEach(el => {
      el.after(doc.createTextNode('\n\n'));
    });

    const text = doc.body?.textContent || doc.documentElement?.textContent || '';
    return text;
  }

  /**
   * Parse DOCX files client-side:
   * A .docx is a ZIP package containing `word/document.xml`.
   * We decompress using the native DecompressionStream or manual extraction without heavy external dependencies.
   */
  async parseDocx(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Helper: Find ZIP local file headers
    // ZIP signature: PK\x03\x04 = [0x50, 0x4B, 0x03, 0x04]
    // JSZip يقرأ حتى الملفات ذات data descriptor (أحجام تُكتب بعد البيانات)، وإلا نرجع للقارئ اليدوي
    let xmlContent: string | null = null;
    try {
      const JSZip = (await import('jszip')).default;
      const zip = await JSZip.loadAsync(arrayBuffer);
      const entry = zip.file('word/document.xml');
      if (entry) xmlContent = await entry.async('string');
    } catch { /* نجرب القارئ اليدوي */ }
    if (!xmlContent) xmlContent = await this.extractFileFromZip(bytes, 'word/document.xml');
    if (!xmlContent) {
      // Fallback: If not found or encrypted, try reading raw XML strings matching text nodes
      const decoder = new TextDecoder('utf-8', { fatal: false });
      const rawText = decoder.decode(bytes);
      // Extract <w:t> tags from raw stream if uncompressed
      const wtMatches = rawText.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
      if (wtMatches && wtMatches.length > 0) {
        return wtMatches.map(m => m.replace(/<[^>]+>/g, '')).join(' ');
      }
      throw new Error('تعذر العثور على محتوى word/document.xml داخل ملف DOCX.');
    }

    // Parse XML and extract paragraphs (<w:p>) and runs (<w:r>)
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlContent, 'application/xml');

    // Check for parse error
    if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
      // fallback regex extraction
      const wtMatches = xmlContent.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
      return wtMatches ? wtMatches.map(m => m.replace(/<[^>]+>/g, '')).join(' ') : '';
    }

    const paragraphs = xmlDoc.getElementsByTagNameNS('*', 'p');
    const textPieces: string[] = [];

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      // بترتيب المستند: النص + التبويب + فاصل السطر (وإلا تلتصق الكلمات حول <w:br/> و<w:tab/>)
      const els = p.getElementsByTagNameNS('*', '*');
      let pText = '';
      for (let j = 0; j < els.length; j++) {
        const ln = els[j].localName;
        if (ln === 't') pText += els[j].textContent || '';
        else if (ln === 'tab') pText += ' ';
        else if (ln === 'br' || ln === 'cr') pText += '\n';
      }
      if (pText.trim()) {
        textPieces.push(pText.trim());
      }
    }

    return textPieces.join('\n\n');
  }

  /**
   * Simple client-side uncompressed or DEFLATE ZIP entry extraction for DOCX
   */
  private async extractFileFromZip(zipBytes: Uint8Array, targetFilename: string): Promise<string | null> {
    let offset = 0;
    const len = zipBytes.length;

    while (offset < len - 30) {
      // Look for Local file header signature: 0x04034b50 ("PK\x03\x04")
      if (zipBytes[offset] === 0x50 && zipBytes[offset + 1] === 0x4B &&
          zipBytes[offset + 2] === 0x03 && zipBytes[offset + 3] === 0x04) {

        const compressionMethod = zipBytes[offset + 8] | (zipBytes[offset + 9] << 8);
        const compressedSize = zipBytes[offset + 18] | (zipBytes[offset + 19] << 8) |
                              (zipBytes[offset + 20] << 16) | (zipBytes[offset + 21] << 24);
        const fileNameLength = zipBytes[offset + 26] | (zipBytes[offset + 27] << 8);
        const extraFieldLength = zipBytes[offset + 28] | (zipBytes[offset + 29] << 8);

        const fileNameBytes = zipBytes.subarray(offset + 30, offset + 30 + fileNameLength);
        const fileName = new TextDecoder().decode(fileNameBytes);

        const dataOffset = offset + 30 + fileNameLength + extraFieldLength;

        if (fileName === targetFilename) {
          const fileData = zipBytes.subarray(dataOffset, dataOffset + compressedSize);

          if (compressionMethod === 0) {
            // Uncompressed
            return new TextDecoder().decode(fileData);
          } else if (compressionMethod === 8) {
            // Deflate compression - using browser DecompressionStream ('deflate-raw')
            try {
              const ds = new DecompressionStream('deflate-raw');
              const writer = ds.writable.getWriter();
              writer.write(fileData);
              writer.close();
              const response = new Response(ds.readable);
              const decompressedArray = await response.arrayBuffer();
              return new TextDecoder().decode(decompressedArray);
            } catch (err) {
              console.warn('DecompressionStream error:', err);
              // Fallback to inflate
              return null;
            }
          }
        }

        offset = dataOffset + compressedSize;
      } else {
        offset++;
      }
    }

    return null;
  }

  /**
   * Parse PDF files client-side:
   * Extracts text streams from PDF objects (Text strings inside BT ... ET operators and Tj / TJ commands)
   * Handles Octal escapes, UTF-16BE hex strings, and FlateDecode streams.
   */
  async parsePdf(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Search for FlateDecode streams or plain text streams
    const decoder = new TextDecoder('latin1');
    const pdfRaw = decoder.decode(bytes);

    let extractedLines: string[] = [];

    // Helper: Decompress FlateDecode streams if present
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;

    while ((match = streamRegex.exec(pdfRaw)) !== null) {
      const streamStart = match.index + match[0].indexOf('\n') + 1;
      const streamEnd = match.index + match[0].lastIndexOf('endstream');
      const streamBytes = bytes.subarray(streamStart, streamEnd);

      // Try decompression via DecompressionStream
      let decompressedText = '';
      try {
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        writer.write(streamBytes);
        writer.close();
        const response = new Response(ds.readable);
        const buffer = await response.arrayBuffer();
        decompressedText = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
      } catch {
        // If already uncompressed or raw
        decompressedText = new TextDecoder('latin1').decode(streamBytes);
      }

      // Extract BT ... ET blocks
      const btMatches = decompressedText.match(/BT[\s\S]*?ET/g);
      if (btMatches) {
        for (const block of btMatches) {
          const blockText = this.extractTextFromPdfBlock(block);
          if (blockText.trim()) {
            extractedLines.push(blockText.trim());
          }
        }
      }
    }

    // Fallback: If no streams unpacked successfully, try direct string token regex
    if (extractedLines.length === 0) {
      const tjMatches = pdfRaw.match(/\((.*?)\)\s*Tj/g);
      if (tjMatches && tjMatches.length > 0) {
        for (const tj of tjMatches) {
          const inner = tj.replace(/\s*Tj$/, '').replace(/^\(/, '').replace(/\)$/, '');
          if (inner.trim()) extractedLines.push(inner);
        }
      }
    }

    const joined = extractedLines.join('\n\n');
    if (extractedLines.length === 0 || !this.looksReadable(joined)) {
      // صور ممسوحة، أو خطوط عربية مضمّنة بترميز لا نفكّه (تحتاج ToUnicode)
      throw new Error('تعذّر استخراج نص سليم من هذا الـ PDF (ممسوح ضوئياً أو بخطوط مضمّنة). حوّله إلى DOCX أو TXT، أو استخرج النص من صورة (OCR).');
    }

    return joined;
  }

  /**
   * Helper to parse PDF BT (Begin Text) to ET (End Text) block
   */
  private extractTextFromPdfBlock(block: string): string {
    const lines: string[] = [];
    // Match (string)Tj or [(str1)(str2)]TJ or <hex>Tj
    const tjRegex = /(?:\((.*?)\)\s*Tj|\[(.*?)\]\s*TJ|<([0-9a-fA-F]+)>\s*Tj)/g;
    let match;

    while ((match = tjRegex.exec(block)) !== null) {
      if (match[1] !== undefined) {
        // (string) Tj
        lines.push(this.decodePdfString(match[1]));
      } else if (match[2] !== undefined) {
        // [(str1) -20 (str2)] TJ
        const innerArray = match[2];
        const stringPieces = innerArray.match(/\((.*?)\)/g);
        if (stringPieces) {
          const joined = stringPieces.map(s => this.decodePdfString(s.slice(1, -1))).join('');
          lines.push(joined);
        }
      } else if (match[3] !== undefined) {
        // <hex> Tj
        const hex = match[3];
        let decoded = '';
        // أطوال من مضاعفات 4 = معرّفات خطوط CID (2 بايت) لا حروف لاتينية: لا تُفكّ كحروف
        if (hex.length % 4 !== 0) for (let i = 0; i < hex.length; i += 2) {
          const code = parseInt(hex.substr(i, 2), 16);
          if (!isNaN(code)) decoded += String.fromCharCode(code);
        }
        lines.push(decoded);
      }
    }

    return lines.join(' ');
  }

  // نص مقروء: معظمه حروف، بلا رموز تحكم أو استبدال (يمنع استيراد نص مشوّه كأنه نجاح)
  private looksReadable(t: string): boolean {
    const s = t.replace(/\s+/g, '');
    if (s.length < 15) return false;
    const letters = (s.match(/\p{L}/gu) || []).length;
    const bad = (s.match(/[\u0000-\u0008\u000E-\u001F\uFFFD]/g) || []).length;
    return letters / s.length > 0.5 && bad / s.length < 0.02;
  }

  private decodePdfString(str: string): string {
    return str
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
  }

  /**
   * Main entry point: Auto-detects file type, parses, and cleans the text
   */
  async parseDocument(file: File): Promise<ParsedDocumentResult> {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    let rawText = '';

    if (ext === 'txt') {
      rawText = await this.parseTxt(file);
    } else if (ext === 'html' || ext === 'htm') {
      rawText = await this.parseHtml(file);
    } else if (ext === 'docx') {
      rawText = await this.parseDocx(file);
    } else if (ext === 'pdf') {
      rawText = await this.parsePdf(file);
    } else if (['md', 'srt', 'vtt', 'csv', 'json'].includes(ext)) {
      rawText = await this.parseTxt(file);
    } else {
      throw new Error(`صيغة الملف (.${ext || '؟'}) غير مدعومة. استخدم TXT أو DOCX أو PDF أو HTML.`);
    }

    const { cleaned, notes } = this.cleanText(rawText);

    if (!cleaned) {
      throw new Error('لم يتم العثور على نص مقروء داخل الملف.');
    }

    const words = cleaned.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const characterCount = cleaned.length;
    const paragraphCount = cleaned.split(/\n\s*\n/).filter(Boolean).length;
    // Standard reading speed: ~130 words per minute for narrative Arabic/French
    const estimatedReadingMinutes = Math.ceil(wordCount / 130);

    return {
      fileName: file.name,
      fileType: ext.toUpperCase(),
      fileSizeBytes: file.size,
      extractedText: cleaned,
      wordCount,
      characterCount,
      paragraphCount,
      estimatedReadingMinutes,
      cleanedNotes: notes
    };
  }
}

export const documentParserService = new DocumentParserService();
