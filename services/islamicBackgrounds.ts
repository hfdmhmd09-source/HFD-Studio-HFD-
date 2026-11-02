// ============================================================================
// HFD Studio - Islamic Background & Code-Drawn Islamic Art Engine (1080x1920)
// ============================================================================

export type IslamicStyle = 'mihrab' | 'stars' | 'medallion' | 'arabesque' | 'night';

export interface IslamicOptions {
  style?: IslamicStyle;
  paletteId?: number;
  seed?: number;
  text?: string;
  showText?: boolean;
}

const PALETTES = [
  { name: 'Blue & Gold', bg: '#0f172a', bg2: '#1e293b', line: '#d4af37', accent: '#facc15', text: '#f8fafc', panel: 'rgba(30, 41, 59, 0.85)', panelText: '#f8fafc' },
  { name: 'Emerald & Gold', bg: '#064e3b', bg2: '#065f46', line: '#d4af37', accent: '#fbbf24', text: '#fef3c7', panel: 'rgba(6, 78, 59, 0.85)', panelText: '#fef3c7' },
  { name: 'Black & Gold', bg: '#09090b', bg2: '#18181b', line: '#ffd700', accent: '#fbbf24', text: '#fafafa', panel: 'rgba(24, 24, 27, 0.85)', panelText: '#fafafa' },
  { name: 'Cream & Turquoise', bg: '#fdfbf7', bg2: '#f4ede2', line: '#0d9488', accent: '#14b8a6', text: '#134e4a', panel: 'rgba(255, 255, 255, 0.9)', panelText: '#064e3b' },
  { name: 'Burgundy & Gold', bg: '#4c0519', bg2: '#881337', line: '#d4af37', accent: '#fde047', text: '#fff1f2', panel: 'rgba(136, 19, 55, 0.85)', panelText: '#fff1f2' },
  { name: 'Sandy & Amber', bg: '#292524', bg2: '#44403c', line: '#d97706', accent: '#fbbf24', text: '#fef3c7', panel: 'rgba(68, 64, 60, 0.85)', panelText: '#fef3c7' },
  { name: 'Night Purple & Silver', bg: '#2e1065', bg2: '#4c1d95', line: '#cbd5e1', accent: '#e2e8f0', text: '#f8fafc', panel: 'rgba(76, 29, 149, 0.85)', panelText: '#f8fafc' },
  { name: 'Deep Turquoise & White', bg: '#042f2e', bg2: '#134e4a', line: '#2dd4bf', accent: '#5eead4', text: '#f0fdfa', panel: 'rgba(19, 78, 74, 0.85)', panelText: '#f0fdfa' },
];

// Seeded PRNG (mulberry32) - Added a way to get consistent randoms based on a fixed base seed for a run
function getConsistentSeed(runId: number) {
  return runId * 987654321;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function generateIslamicBackground(opts: IslamicOptions): Promise<string> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D context');

  // Use opts.seed directly if provided, or derive from a random base
  const seed = opts.seed ?? Math.floor(Math.random() * 100000);
  const rnd = mulberry32(seed);

  // Style logic - consistent if seed is consistent
  const styleList: IslamicStyle[] = ['mihrab', 'stars', 'medallion', 'arabesque', 'night'];
  const style = opts.style && styleList.includes(opts.style) 
    ? opts.style 
    : styleList[Math.floor(rnd() * styleList.length)];

  // Palette logic - consistent if seed is consistent
  const paletteId = (opts.paletteId !== undefined && opts.paletteId >= 0 && opts.paletteId < PALETTES.length)
    ? opts.paletteId
    : Math.floor(rnd() * PALETTES.length);

  const pal = PALETTES[paletteId];

  // 1) Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, pal.bg);
  bgGrad.addColorStop(1, pal.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2) Draw Style Background
  ctx.save();
  switch (style) {
    case 'mihrab':
      drawMihrab(ctx, width, height, pal, rnd);
      break;
    case 'stars':
      drawStarsTiling(ctx, width, height, pal, rnd);
      break;
    case 'medallion':
      drawMedallion(ctx, width, height, pal, rnd);
      break;
    case 'arabesque':
      drawArabesque(ctx, width, height, pal, rnd);
      break;
    case 'night':
      drawNightSky(ctx, width, height, pal, rnd);
      break;
  }
  ctx.restore();

  // 3) Outer Islamic Decorative Border Frame
  drawDoubleBorder(ctx, width, height, pal);

  // 4) Render Text if showText is true
  if (opts.showText && opts.text && opts.text.trim().length > 0) {
    await drawArabicText(ctx, width, height, opts.text, pal);
  }

  return canvas.toDataURL('image/jpeg', 0.92);
}

function drawDoubleBorder(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0]) {
  ctx.save();
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, w - 80, h - 80);

  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, w - 108, h - 108);

  // Corner ornaments (small 8-point stars or rosettes)
  const corners = [
    [54, 54], [w - 54, 54], [54, h - 54], [w - 54, h - 54]
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.restore();
}

function drawMihrab(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0], rnd: () => number) {
  // Subtle background 8-point star grid
  ctx.save();
  ctx.strokeStyle = pal.line;
  ctx.globalAlpha = 0.08;
  ctx.lineWidth = 1.5;
  for (let x = 100; x < w; x += 160) {
    for (let y = 100; y < h; y += 160) {
      drawStar8(ctx, x, y, 40);
    }
  }
  ctx.restore();

  // Mihrab Arch Frame
  ctx.save();
  const mx = w / 2;
  const topY = 220;
  const archW = 760;
  const archH = 1200;
  const leftX = mx - archW / 2;
  const rightX = mx + archW / 2;
  const bottomY = topY + archH;

  // Outer arch path
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(leftX, bottomY);
  ctx.lineTo(leftX, topY + 300);
  // Pointed arch peak
  ctx.bezierCurveTo(leftX, topY + 100, mx - 120, topY, mx, topY);
  ctx.bezierCurveTo(mx + 120, topY, rightX, topY + 100, rightX, topY + 300);
  ctx.lineTo(rightX, bottomY);
  ctx.stroke();

  // Inner double arch
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftX + 30, bottomY);
  ctx.lineTo(leftX + 30, topY + 320);
  ctx.bezierCurveTo(leftX + 30, topY + 130, mx - 90, topY + 40, mx, topY + 40);
  ctx.bezierCurveTo(mx + 90, topY + 40, rightX - 30, topY + 130, rightX - 30, topY + 320);
  ctx.lineTo(rightX - 30, bottomY);
  ctx.stroke();

  // Gold Crescent at the top (using evenodd fill rule)
  const crescentY = topY - 50;
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  // Outer circle
  ctx.arc(mx, crescentY, 35, 0, Math.PI * 2);
  // Inner cut circle offset
  ctx.arc(mx + 15, crescentY - 5, 28, 0, Math.PI * 2);
  ctx.fill('evenodd');

  ctx.restore();
}

function drawStarsTiling(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0], rnd: () => number) {
  ctx.save();
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.35;

  const step = 180;
  for (let x = -step; x < w + step; x += step) {
    for (let y = -step; y < h + step; y += step) {
      drawStar12(ctx, x, y, 70);
      drawStar8(ctx, x + step / 2, y + step / 2, 50);
    }
  }
  ctx.restore();
}

function drawMedallion(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0], rnd: () => number) {
  ctx.save();
  const cx = w / 2;
  const cy = h / 2 - 100;

  // Background ray ornaments
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 500, cy + Math.sin(angle) * 500);
    ctx.stroke();
  }

  // Central Rosette / Medallion rings
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 260, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 230, 0, Math.PI * 2);
  ctx.stroke();

  // 12-petal rosette inside
  ctx.fillStyle = pal.bg2;
  ctx.beginPath();
  ctx.arc(cx, cy, 200, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const x1 = cx + Math.cos(angle) * 80;
    const y1 = cy + Math.sin(angle) * 80;
    const x2 = cx + Math.cos(angle) * 200;
    const y2 = cy + Math.sin(angle) * 200;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Center gem
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.restore();
}

function drawArabesque(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0], rnd: () => number) {
  ctx.save();
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.45;

  // Symmetric scrolling vines on left and right borders
  [100, w - 100].forEach((baseX, idx) => {
    const dir = idx === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(baseX, 150);
    for (let y = 300; y < h - 150; y += 300) {
      ctx.bezierCurveTo(
        baseX + dir * 180, y - 100,
        baseX - dir * 100, y - 50,
        baseX, y
      );
      ctx.bezierCurveTo(
        baseX + dir * 100, y + 50,
        baseX - dir * 180, y + 100,
        baseX, y + 150
      );
    }
    ctx.stroke();
  });

  // Central vertical geometric lattice
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = 120; y < h - 120; y += 120) {
    ctx.moveTo(w / 2 - 60, y);
    ctx.lineTo(w / 2, y - 60);
    ctx.lineTo(w / 2 + 60, y);
    ctx.lineTo(w / 2, y + 60);
    ctx.closePath();
  }
  ctx.stroke();

  ctx.restore();
}

function drawNightSky(ctx: CanvasRenderingContext2D, w: number, h: number, pal: typeof PALETTES[0], rnd: () => number) {
  ctx.save();
  // Starfield
  ctx.fillStyle = pal.accent;
  for (let i = 0; i < 90; i++) {
    const sx = rnd() * w;
    const sy = rnd() * (h * 0.75);
    const r = rnd() * 2.5 + 1;
    ctx.globalAlpha = rnd() * 0.7 + 0.3;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Large CrescentMoon at top right
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(w - 200, 250, 75, 0, Math.PI * 2);
  ctx.arc(w - 170, 235, 65, 0, Math.PI * 2);
  ctx.fill('evenodd');

  // Silhouette Mosque at bottom
  const groundY = h - 280;
  ctx.fillStyle = pal.bg2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, groundY + 80);

  // Left Minaret
  ctx.rect(120, groundY - 320, 70, 400);
  // Right Minaret
  ctx.rect(w - 190, groundY - 320, 70, 400);

  // Central Dome
  ctx.arc(w / 2, groundY, 240, Math.PI, 0, false);
  ctx.fill();

  // Minaret spires & crescents
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 4;
  // Left spire
  ctx.beginPath();
  ctx.moveTo(155, groundY - 320);
  ctx.lineTo(155, groundY - 420);
  ctx.stroke();
  // Right spire
  ctx.beginPath();
  ctx.moveTo(w - 155, groundY - 320);
  ctx.lineTo(w - 155, groundY - 420);
  ctx.stroke();

  // Dome finial
  ctx.beginPath();
  ctx.moveTo(w / 2, groundY - 240);
  ctx.lineTo(w / 2, groundY - 320);
  ctx.stroke();

  // Glowing windows
  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.85;
  // Dome crescent light
  ctx.beginPath();
  ctx.arc(w / 2, groundY - 335, 14, 0, Math.PI * 2);
  ctx.fill();

  // Window slits in minarets
  [140, w - 170].forEach((mx) => {
    for (let wy = groundY - 260; wy < groundY - 80; wy += 60) {
      ctx.fillRect(mx, wy, 30, 38);
    }
  });

  ctx.restore();
}

function drawStar8(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner rotated square
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const x = cx + Math.cos(angle) * (r * 0.75);
    const y = cy + Math.sin(angle) * (r * 0.75);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawStar12(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

async function drawArabicText(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  pal: typeof PALETTES[0]
) {
  // Truncate if > 700 chars
  let cleanText = text.trim();
  if (cleanText.length > 700) {
    cleanText = cleanText.substring(0, 700) + '…';
  }

  // Ensure fonts are loaded
  try {
    await document.fonts.load('bold 48px "Amiri"');
    await document.fonts.load('bold 48px "Reem Kufi"');
  } catch {
    // fallback
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const marginX = 120;
  const panelW = w - marginX * 2;
  const panelMaxH = 1000; // Limit height to not exceed ~70%
  
  // Auto-adapt font size from 72 down to 34px based on length
  let fontSize = 54;
  if (cleanText.length > 180) fontSize = 38;
  if (cleanText.length > 240) fontSize = 32;
  if (cleanText.length > 400) fontSize = 28;

  let lines: string[] = [];
  let lineHeight = fontSize * 1.7;

  // Measure and wrap text
  for (let attempt = 0; attempt < 4; attempt++) {
    ctx.font = `bold ${fontSize}px "Amiri", "Reem Kufi", "Cairo", sans-serif`;
    lines = wrapText(ctx, cleanText, panelW - 80);
    const totalH = lines.length * lineHeight;
    if (totalH <= panelMaxH - 80 || fontSize <= 26) {
      break;
    }
    fontSize -= 4;
    lineHeight = fontSize * 1.7;
  }

  const totalTextH = lines.length * lineHeight;
  const panelH = totalTextH + 80;
  
  // Placement: End at 70% height = 1920 * 0.7 = 1344
  const endY = h * 0.7;
  const finalPanelY = endY - panelH;

  // Panel background with contrast-aware coloring
  ctx.fillStyle = pal.panel;
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 3;

  // Rounded rect
  const rx = marginX;
  const ry = finalPanelY;
  const rw = panelW;
  const rh = panelH;
  const radius = 24;

  ctx.beginPath();
  ctx.moveTo(rx + radius, ry);
  ctx.lineTo(rx + rw - radius, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + radius);
  ctx.lineTo(rx + rw, ry + rh - radius);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - radius, ry + rh);
  ctx.lineTo(rx + radius, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - radius);
  ctx.lineTo(rx, ry + radius);
  ctx.quadraticCurveTo(rx, ry, rx + radius, ry);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Draw lines of text - contrast color
  ctx.fillStyle = pal.panelText;
  
  // Optional text shadow for readability
  ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;

  const startY = ry + (rh - totalTextH) / 2 + lineHeight / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, startY + i * lineHeight);
  });
  
  // Decoration lines
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx + 40, ry + 20);
  ctx.lineTo(rx + rw - 40, ry + 20);
  ctx.moveTo(rx + 40, ry + rh - 20);
  ctx.lineTo(rx + rw - 40, ry + rh - 20);
  ctx.stroke();

  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}
