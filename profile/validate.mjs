import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CARD_DIMENSIONS } from './lib/cards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');

const errors = [];
const checks = [];

function pass(msg) {
  checks.push(msg);
}

function fail(msg) {
  errors.push(msg);
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function scanForTokens(dir) {
  const tokenPatterns = [/gho_[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.DS_Store') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await scanForTokens(full);
    } else if (entry.isFile() && !/\.(jpg|jpeg|png|webp|woff2)$/i.test(entry.name)) {
      const content = await fs.readFile(full, 'utf8');
      for (const pat of tokenPatterns) {
        if (pat.test(content)) {
          fail(`Possible leaked GitHub token pattern in ${path.relative(ROOT, full)}`);
        }
      }
    }
  }
}

async function main() {
  // 1. Backup README exists
  const backupPath = path.join(ROOT, 'README.backup.md');
  if (!(await exists(backupPath))) {
    fail('README.backup.md is missing.');
  } else {
    const stat = await fs.stat(backupPath);
    if (stat.size === 0) fail('README.backup.md is empty.');
    else pass(`README.backup.md exists (${stat.size} bytes)`);
  }

  // 2. Config and data JSON valid
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'config.json'), 'utf8'));
  const data = JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'data', 'github.json'), 'utf8'));
  pass(`config.json & github.json parsed (dataSource=${data.dataSource}, isSample=${data.isSample})`);

  const langSquareSum = (data.languages || []).reduce((s, l) => s + l.squares, 0);
  if (langSquareSum !== 100) {
    fail(`github.json language squares sum to ${langSquareSum}, expected 100`);
  } else {
    pass('github.json language squares sum to exactly 100');
  }

  const totalCalendarDays = (data.calendar?.weeks || []).reduce(
    (s, w) => s + (w.contributionDays || []).length,
    0
  );

  // 3. Expected SVG list
  const expectedCards = [
    { name: 'header', dim: CARD_DIMENSIONS.header },
    { name: 'about', dim: CARD_DIMENSIONS.about },
    { name: 'stack', dim: CARD_DIMENSIONS.stack },
    { name: 'stats', dim: CARD_DIMENSIONS.stats },
    { name: 'languages', dim: CARD_DIMENSIONS.languages },
    { name: 'streak', dim: CARD_DIMENSIONS.streak },
    ...config.projects.map((p, i) => ({ name: p.id || `project-${i + 1}`, dim: CARD_DIMENSIONS.project })),
    ...config.socials.map((s) => ({ name: `social-${s.id}`, dim: CARD_DIMENSIONS.social })),
    { name: 'footer', dim: CARD_DIMENSIONS.footer },
  ];

  let svgCount = 0;
  for (const themeId of ['dark', 'light']) {
    for (const card of expectedCards) {
      const filename = `${card.name}-${themeId}.svg`;
      const fullPath = path.join(CARDS_DIR, filename);
      if (!(await exists(fullPath))) {
        fail(`Missing SVG: profile/cards/${filename}`);
        continue;
      }

      const content = await fs.readFile(fullPath, 'utf8');
      svgCount += 1;

      // Dimensions check
      const wMatch = content.match(/\bwidth="(\d+)"/);
      const hMatch = content.match(/\bheight="(\d+)"/);
      const vbMatch = content.match(/\bviewBox="0 0 (\d+) (\d+)"/);
      if (
        !wMatch ||
        !hMatch ||
        !vbMatch ||
        Number(wMatch[1]) !== card.dim.width ||
        Number(hMatch[1]) !== card.dim.height ||
        Number(vbMatch[1]) !== card.dim.width ||
        Number(vbMatch[2]) !== card.dim.height
      ) {
        fail(`${filename}: dimensions mismatch (expected ${card.dim.width}x${card.dim.height})`);
      }

      // Self-contained checks
      if (!content.includes('data:font/woff2;base64,')) {
        fail(`${filename}: missing embedded base64 woff2 font`);
      }
      if (/<script\b/i.test(content)) {
        fail(`${filename}: contains forbidden <script> tag`);
      }
      if (/@import\b/i.test(content)) {
        fail(`${filename}: contains external @import`);
      }
      if (/<image\b[^>]*href=["']https?:/i.test(content)) {
        fail(`${filename}: contains external <image> href`);
      }
      if (/url\(\s*['"]?https?:/i.test(content)) {
        fail(`${filename}: contains external CSS url()`);
      }

      // Animation & reduced-motion checks
      if (!content.includes('@keyframes')) {
        fail(`${filename}: missing CSS @keyframes animation`);
      }
      if (!content.includes('@media (prefers-reduced-motion: reduce)')) {
        fail(`${filename}: missing @media (prefers-reduced-motion: reduce)`);
      }
      if (/\bopacity="0"/.test(content)) {
        fail(`${filename}: contains hardcoded opacity="0" attribute`);
      }

      // Card-specific structural checks
      if (card.name === 'header') {
        const totalRects = (content.match(/<rect\b/g) || []).length;
        const pixelNameRects = (content.match(/data-pixel-name="true"/g) || []).length;
        if (totalRects < 400) fail(`${filename}: expected >= 400 portrait/grid rects, got ${totalRects}`);
        if (pixelNameRects < 20) fail(`${filename}: expected pixel name rects, got ${pixelNameRects}`);
      }
      if (card.name === 'languages') {
        const langCells = (content.match(/data-lang-cell="true"/g) || []).length;
        if (langCells !== 100) fail(`${filename}: expected exactly 100 language squares, got ${langCells}`);
      }
      if (card.name === 'streak') {
        const calCells = (content.match(/data-cal-cell="true"/g) || []).length;
        if (calCells !== totalCalendarDays) {
          fail(`${filename}: expected ${totalCalendarDays} calendar cells, got ${calCells}`);
        }
      }

      // XML parse + rasterize check via sharp
      try {
        const meta = await sharp(Buffer.from(content)).metadata();
        if (meta.width !== card.dim.width || meta.height !== card.dim.height) {
          fail(`${filename}: sharp parsed unexpected size ${meta.width}x${meta.height}`);
        }
      } catch (err) {
        fail(`${filename}: sharp failed to parse SVG (${err.message})`);
      }
    }
  }
  pass(`Validated ${svgCount} SVG files (dimensions, fonts, self-contained, XML/sharp, animations, reduced-motion)`);

  // 4. README validation
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
  const darkSources = (readme.match(/prefers-color-scheme:\s*dark/g) || []).length;
  const lightSources = (readme.match(/prefers-color-scheme:\s*light/g) || []).length;
  if (darkSources !== expectedCards.length || lightSources !== expectedCards.length) {
    fail(
      `README.md expected ${expectedCards.length} dark/light sources, got dark=${darkSources}, light=${lightSources}`
    );
  } else {
    pass(`README.md has ${darkSources} dark & ${lightSources} light <picture> sources`);
  }

  const srcsetRefs = [...readme.matchAll(/srcset="([^"]+)"/g)].map((m) => m[1]);
  const imgSrcs = [...readme.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of [...srcsetRefs, ...imgSrcs]) {
    if (/^https?:\/\//i.test(ref)) {
      fail(`README.md contains non-relative image URL: ${ref}`);
      continue;
    }
    const resolved = path.resolve(ROOT, ref);
    if (!(await exists(resolved))) {
      fail(`README.md references missing file: ${ref}`);
    }
  }

  const imgs = [...readme.matchAll(/<img\b([^>]*)>/g)];
  for (const [, attrs] of imgs) {
    const altMatch = attrs.match(/alt="([^"]*)"/);
    if (!altMatch || altMatch[1].trim().length < 5) {
      fail(`README.md has <img> missing descriptive alt text: ${attrs}`);
    }
  }

  const linksCount = (readme.match(/<a href="[^"]+">/g) || []).length;
  const expectedLinks = config.projects.length + config.socials.length;
  if (linksCount < expectedLinks) {
    fail(`README.md expected >= ${expectedLinks} individual links (projects+socials), got ${linksCount}`);
  } else {
    pass(`README.md has ${linksCount} linked cards and descriptive alt text on all ${imgs.length} images`);
  }

  // 5. Preview HTML exists
  if (!(await exists(path.join(ROOT, 'profile', 'preview.html')))) {
    fail('profile/preview.html is missing.');
  } else {
    pass('profile/preview.html exists');
  }

  // 6. Security scan for leaked tokens
  await scanForTokens(ROOT);
  pass('Security scan passed (no GitHub token patterns found)');

  console.log('\n=== PROFILE VALIDATION REPORT ===');
  for (const c of checks) console.log(`  PASS  ${c}`);
  if (errors.length > 0) {
    console.error('\nFAILURES:');
    for (const e of errors) console.error(`  FAIL  ${e}`);
    process.exit(1);
  }
  console.log('\nAll validation checks passed.');
}

main().catch((err) => {
  console.error('[validate] Fatal error:', err);
  process.exit(1);
});
