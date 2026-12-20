import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

const FONT_DEFS = [
  {
    family: 'JetBrains Mono',
    weight: 400,
    file: path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'),
  },
  {
    family: 'JetBrains Mono',
    weight: 600,
    file: path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'),
  },
  {
    family: 'JetBrains Mono',
    weight: 700,
    file: path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'),
  },
  {
    family: 'Space Grotesk',
    weight: 500,
    file: path.join(ROOT, 'node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2'),
  },
  {
    family: 'Space Grotesk',
    weight: 700,
    file: path.join(ROOT, 'node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2'),
  },
];

let cachedBuffers = null;
const subsetCache = new Map();

async function loadFontBuffers() {
  if (cachedBuffers) return cachedBuffers;
  cachedBuffers = await Promise.all(
    FONT_DEFS.map(async (def) => ({
      ...def,
      buffer: await fs.readFile(def.file),
    }))
  );
  return cachedBuffers;
}

const SAFETY_CHARS = ' 0123456789.-:·↗/$>+&,';

export async function buildEmbeddedFontCss(textContent, families = ['JetBrains Mono', 'Space Grotesk']) {
  const fonts = await loadFontBuffers();
  const uniqueChars = [...new Set((textContent + SAFETY_CHARS).split(''))].sort().join('');
  const familySet = new Set(families);
  const rules = [];

  for (const font of fonts) {
    if (!familySet.has(font.family)) continue;
    const cacheKey = `${font.family}:${font.weight}:${uniqueChars}`;
    let b64 = subsetCache.get(cacheKey);
    if (!b64) {
      const subsetBuf = await subsetFont(font.buffer, uniqueChars, { targetFormat: 'woff2' });
      b64 = Buffer.from(subsetBuf).toString('base64');
      subsetCache.set(cacheKey, b64);
    }
    rules.push(
      `@font-face{font-family:'${font.family}';font-style:normal;font-weight:${font.weight};font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2');}`
    );
  }

  return rules.join('\n');
}
