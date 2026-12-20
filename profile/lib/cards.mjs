import { buildEmbeddedFontCss } from './fonts.mjs';
import { getIconPath } from './icons.mjs';
import { generatePortraitGrid } from './portrait.mjs';
import { renderPixelWord } from './pixelFont.mjs';
import {
  buildStaggerCss,
  cardShell,
  cornerSquares,
  esc,
  hashSeed,
  truncate,
  wrapText,
} from './svg.mjs';

export const CARD_DIMENSIONS = {
  header: { width: 840, height: 276 },
  about: { width: 840, height: 248 },
  stack: { width: 840, height: 236 },
  stats: { width: 412, height: 236 },
  languages: { width: 412, height: 236 },
  streak: { width: 840, height: 268 },
  project: { width: 412, height: 188 },
  social: { width: 202, height: 74 },
  footer: { width: 840, height: 86 },
};

function formatShortDate(iso) {
  if (!iso) return '—';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return `${months[m - 1]} ${d}`;
}

function formatMonthYear(iso) {
  if (!iso) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m) return '';
  return `${months[m - 1]} ${y}`;
}

function statusBadge(x, y, label, theme, { accent = false, width } = {}) {
  const text = String(label).toUpperCase();
  const w = width ?? Math.max(48, text.length * 6.8 + 18);
  const bg = accent ? theme.accentSoft : theme.surface;
  const stroke = accent ? theme.accent : theme.borderStrong;
  const fill = accent ? theme.accent : theme.textSecondary;
  return `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="20" rx="5" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
      <text x="${x + w / 2}" y="${y + 13.5}" text-anchor="middle" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="${fill}">${esc(text)}</text>
    </g>
  `;
}

// 1. HEADER CARD (840 x 276)
export async function renderHeaderCard({ config, avatarPath, theme }) {
  const { width, height } = CARD_DIMENSIONS.header;
  const frameX = 24;
  const frameY = 28;
  const frameSize = 220;

  const cellSize = 4.5;
  const gap = 0.75;
  const renderedSize = 39 * (cellSize + gap) + cellSize; // 209.25
  const pad = (frameSize - renderedSize) / 2;

  const portrait = await generatePortraitGrid(avatarPath, {
    gridSize: 40,
    cellSize,
    gap,
    xOffset: frameX + pad,
    yOffset: frameY + pad,
  });

  // Subtle background dot grid behind portrait
  const subtleFrameCorners = [
    `<path d="M${frameX - 2} ${frameY + 12} L${frameX - 2} ${frameY - 2} L${frameX + 12} ${frameY - 2}" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-linecap="square"/>`,
    `<path d="M${frameX + frameSize - 10} ${frameY - 2} L${frameX + frameSize + 2} ${frameY - 2} L${frameX + frameSize + 2} ${frameY + 10}" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-linecap="square"/>`,
    `<path d="M${frameX - 2} ${frameY + frameSize - 10} L${frameX - 2} ${frameY + frameSize + 2} L${frameX + 10} ${frameY + frameSize + 2}" fill="none" stroke="${theme.borderStrong}" stroke-width="2" stroke-linecap="square"/>`,
    `<path d="M${frameX + frameSize - 10} ${frameY + frameSize + 2} L${frameX + frameSize + 2} ${frameY + frameSize + 2} L${frameX + frameSize + 2} ${frameY + frameSize - 10}" fill="none" stroke="${theme.borderStrong}" stroke-width="2" stroke-linecap="square"/>`,
  ].join('');

  const rightX = 276;
  const pixelName = renderPixelWord({
    word: config.displayName,
    xOffset: rightX,
    yOffset: 64,
    cellSize: 9,
    gap: 2.2,
    letterGapCols: 1,
    theme,
    classPrefix: 'pn',
  });

  const locationLine = `${config.location} · @${config.username}`.toUpperCase();
  const pill1Text = `BUILDING: ${config.currentlyBuilding.join(' · ').toUpperCase()}`;
  const pill2Text = '1ST PLACE · TECHNOVATE 2026';
  const pill1W = Math.round(pill1Text.length * 6.5 + 32);
  const pill2W = Math.round(pill2Text.length * 6.5 + 32);

  const fontText = [
    locationLine,
    config.fullName,
    config.role,
    pill1Text,
    pill2Text,
    '40x40',
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = [
    buildStaggerCss({ prefix: 'pw', count: portrait.waveCount, duration: 16, buildEnd: 26, holdEnd: 82, clearEnd: 94 }),
    buildStaggerCss({ prefix: 'pn', count: pixelName.waveCount, duration: 16, buildEnd: 24, holdEnd: 80, clearEnd: 92 }),
    buildStaggerCss({ prefix: 'hd', count: 3, duration: 16, buildEnd: 26, holdEnd: 82, clearEnd: 94, translateY: 4 }),
  ].join('\n');

  const body = `
    <!-- Portrait Container -->
    <rect x="${frameX}" y="${frameY}" width="${frameSize}" height="${frameSize}" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    ${subtleFrameCorners}
    ${portrait.svg}
    <g>
      <rect x="${frameX + 8}" y="${frameY + frameSize - 22}" width="44" height="15" rx="3" fill="${theme.card}" stroke="${theme.borderStrong}" stroke-width="1" fill-opacity="0.92"/>
      <text x="${frameX + 30}" y="${frameY + frameSize - 11.5}" text-anchor="middle" class="mono" font-size="8.5" font-weight="600" fill="${theme.textMuted}">40×40</text>
    </g>

    <!-- Right Identity Panel -->
    <g class="hd-0">
      <rect x="${rightX}" y="35" width="7" height="7" rx="1.5" fill="${theme.accent}"/>
      <text x="${rightX + 14}" y="42" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.09em" fill="${theme.textSecondary}">${esc(locationLine)}</text>
      ${cornerSquares(width - 42, 32, theme, 5, 2, 0)}
    </g>

    <!-- Pixel Wordmark -->
    ${pixelName.svg}

    <!-- Name & Role -->
    <g class="hd-1">
      <text x="${rightX}" y="175" class="sans" font-size="21" font-weight="700" fill="${theme.text}">${esc(config.fullName)}</text>
      <text x="${rightX}" y="199" class="sans" font-size="14" font-weight="500" fill="${theme.textSecondary}">${esc(config.role)}</text>
    </g>

    <!-- Highlight Pills -->
    <line x1="${rightX}" y1="216" x2="${width - 24}" y2="216" stroke="${theme.border}" stroke-width="1"/>
    <g class="hd-2">
      <rect x="${rightX}" y="228" width="${pill1W}" height="24" rx="5" fill="${theme.surface}" stroke="${theme.borderStrong}" stroke-width="1"/>
      <rect x="${rightX + 9}" y="237" width="6" height="6" rx="1.2" fill="${theme.accent}"/>
      <text x="${rightX + 21}" y="243.5" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.05em" fill="${theme.text}">${esc(pill1Text)}</text>

      <rect x="${rightX + pill1W + 10}" y="228" width="${pill2W}" height="24" rx="5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-width="1"/>
      <rect x="${rightX + pill1W + 19}" y="237" width="6" height="6" rx="1.2" fill="${theme.accent}"/>
      <text x="${rightX + pill1W + 31}" y="243.5" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.05em" fill="${theme.accent}">${esc(pill2Text)}</text>
    </g>
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `${config.fullName} (@${config.username}) — Header Card`,
    desc: `${config.fullName}, ${config.role} in ${config.location}`,
    fontCss,
    animCss,
    body,
  });
}

// 2. ABOUT GIT-LOG CARD (840 x 248)
export async function renderAboutCard({ config, theme }) {
  const { width, height } = CARD_DIMENSIONS.about;
  const entries = config.gitLog || [];
  const startY = 74;
  const rowGap = 33;
  const railX = 36;

  const fontText = [
    '$ git log --profile --oneline',
    'HEAD -> main',
    ...entries.flatMap((e) => [e.hash, e.prefix, e.message, e.ref || '']),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: 'gl',
    count: entries.length,
    duration: 16,
    buildEnd: 26,
    holdEnd: 82,
    clearEnd: 94,
    translateY: 4,
  });

  const rows = entries
    .map((entry, idx) => {
      const y = startY + idx * rowGap;
      const isHead = idx === 0;
      const nodeColor = isHead ? theme.accent : theme.levels[Math.max(1, 4 - idx)];
      const refText = entry.ref ? `(${entry.ref})` : '';
      return `
      <g class="gl-${idx}">
        <rect x="${railX - 4.5}" y="${y - 4.5}" width="9" height="9" rx="2" fill="${nodeColor}" stroke="${theme.card}" stroke-width="1.5"/>
        <text x="60" y="${y + 4}" class="mono" font-size="11.5" font-weight="600" fill="${theme.accent}">${esc(entry.hash)}</text>
        <text x="128" y="${y + 4}" class="mono" font-size="11.5" font-weight="700" fill="${theme.text}">${esc(entry.prefix)}</text>
        <text x="${128 + entry.prefix.length * 7.2 + 8}" y="${y + 4}" class="sans" font-size="13" font-weight="500" fill="${theme.textSecondary}">${esc(entry.message)}</text>
        ${refText ? `<text x="${width - 28}" y="${y + 4}" text-anchor="end" class="mono" font-size="10.5" font-weight="600" fill="${isHead ? theme.accent : theme.textMuted}">${esc(refText)}</text>` : ''}
      </g>`;
    })
    .join('');

  const activitySquares = [1, 2, 3, 4, 3]
    .map(
      (lvl, i) =>
        `<rect x="${width - 82 + i * 11}" y="22" width="8" height="8" rx="1.5" fill="${theme.levels[lvl]}"/>`
    )
    .join('');

  const body = `
    <!-- Header Bar -->
    <rect x="1" y="1" width="${width - 2}" height="48" rx="11" fill="${theme.surface}"/>
    <rect x="1" y="38" width="${width - 2}" height="11" fill="${theme.surface}"/>
    <line x1="0" y1="49" x2="${width}" y2="49" stroke="${theme.border}" stroke-width="1"/>
    <text x="24" y="30" class="mono" font-size="12" font-weight="600" fill="${theme.text}"><tspan fill="${theme.accent}">$</tspan> git log --profile --oneline</text>
    ${statusBadge(270, 16, 'HEAD -> main', theme, { accent: true, width: 96 })}
    ${activitySquares}

    <!-- Git Graph Rail -->
    <line x1="${railX}" y1="${startY}" x2="${railX}" y2="${startY + (entries.length - 1) * rowGap}" stroke="${theme.borderStrong}" stroke-width="2"/>

    <!-- Commit Rows -->
    ${rows}
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `About ${config.fullName} — Git Log`,
    desc: `Profile highlights styled as a git log for @${config.username}`,
    fontCss,
    animCss,
    body,
  });
}

// 3. TECH STACK CARD (840 x 236)
export async function renderStackCard({ config, theme }) {
  const { width, height } = CARD_DIMENSIONS.stack;
  const items = (config.techStack || []).slice(0, 18);
  const cols = 6;
  const tileW = 124;
  const tileH = 48;
  const gapX = 10;
  const gapY = 10;
  const startX = 24;
  const startY = 58;

  const fontText = [
    'TECH STACK',
    `${items.length} TOOLS`,
    'PROFICIENCY',
    ...items.map((item) => item.name),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: 'tk',
    count: items.length,
    duration: 16,
    buildEnd: 28,
    holdEnd: 82,
    clearEnd: 94,
    translateY: 4,
  });

  const tiles = items
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const iconPath = getIconPath(item.icon);
      const level = Math.max(1, Math.min(4, Number(item.level) || 3));
      const miniBar = [0, 1, 2, 3]
        .map((sq) => {
          const fill = sq < level ? (sq >= 2 ? theme.accent : theme.levels[2]) : theme.levels[0];
          return `<rect x="${x + 38 + sq * 10}" y="${y + 32}" width="7" height="5" rx="1" fill="${fill}"/>`;
        })
        .join('');

      return `
      <g class="tk-${idx}">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <g transform="translate(${x + 12}, ${y + 15}) scale(0.75)">
          <path d="${iconPath}" fill="${theme.text}"/>
        </g>
        <text x="${x + 38}" y="${y + 23}" class="sans" font-size="11.5" font-weight="600" fill="${theme.text}">${esc(truncate(item.name, 12))}</text>
        ${miniBar}
      </g>`;
    })
    .join('');

  const legend = [1, 2, 3, 4]
    .map((lvl, i) => `<rect x="${width - 150 + i * 10}" y="26" width="7" height="7" rx="1.4" fill="${theme.levels[lvl]}"/>`)
    .join('');

  const body = `
    <rect x="24" y="25" width="8" height="8" rx="1.6" fill="${theme.accent}"/>
    <text x="39" y="33" class="mono" font-size="11.5" font-weight="700" letter-spacing="0.08em" fill="${theme.text}">TECH STACK</text>
    ${legend}
    ${statusBadge(width - 96, 20, `${items.length} TOOLS`, theme, { width: 72 })}
    <line x1="24" y1="46" x2="${width - 24}" y2="46" stroke="${theme.border}" stroke-width="1"/>
    ${tiles}
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `${config.fullName} — Tech Stack`,
    desc: `${items.length} languages, frameworks, and tools`,
    fontCss,
    animCss,
    body,
  });
}

// 4. GITHUB STATS CARD (412 x 236)
export async function renderStatsCard({ data, theme }) {
  const { width, height } = CARD_DIMENSIONS.stats;
  const s = data.stats;
  const badgeText = data.isSample ? 'SAMPLE DATA' : 'LIVE';

  const metrics = [
    { label: 'CONTRIBUTIONS', value: s.totalContributions, sub: 'last 12 months', ratio: Math.min(1, s.totalContributions / 250) },
    { label: 'PUBLIC REPOS', value: s.publicRepos, sub: `${s.ownedNonForkRepos} non-fork`, ratio: Math.min(1, s.publicRepos / 30) },
    { label: 'COMMITS', value: s.totalCommits, sub: s.restrictedContributions > 0 ? `+${s.restrictedContributions} private` : 'public year', ratio: Math.min(1, s.totalCommits / 150) },
    { label: 'PULL REQUESTS', value: s.totalPRs, sub: `${s.totalIssues} issues`, ratio: Math.min(1, s.totalPRs / 20) },
    { label: 'STARS EARNED', value: s.totalStars, sub: `${s.totalForks} forks`, ratio: Math.min(1, s.totalStars / 25) },
    { label: 'FOLLOWERS', value: s.followers, sub: `@${data.username}`, ratio: Math.min(1, s.followers / 25) },
  ];

  const fontText = [
    'GITHUB STATS',
    badgeText,
    ...metrics.flatMap((m) => [m.label, String(m.value), m.sub]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: 'st',
    count: metrics.length,
    duration: 16,
    buildEnd: 26,
    holdEnd: 82,
    clearEnd: 94,
    translateY: 4,
  });

  const cols = 2;
  const tileW = 177;
  const tileH = 50;
  const gapX = 10;
  const gapY = 9;
  const startX = 24;
  const startY = 58;

  const tiles = metrics
    .map((m, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const litSquares = m.value > 0 ? Math.max(1, Math.min(5, Math.ceil(m.ratio * 5))) : 0;
      const bar = [0, 1, 2, 3, 4]
        .map((i) => {
          const fill = i < litSquares ? (i === 4 ? theme.accent : theme.levels[Math.min(4, i + 1)]) : theme.levels[0];
          return `<rect x="${x + tileW - 44 + i * 7}" y="${y + 12}" width="5" height="5" rx="1" fill="${fill}"/>`;
        })
        .join('');

      return `
      <g class="st-${idx}">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${x + 12}" y="${y + 17}" class="mono" font-size="9" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">${esc(m.label)}</text>
        ${bar}
        <text x="${x + 12}" y="${y + 39}" class="mono" font-size="18" font-weight="700" fill="${idx === 0 ? theme.accent : theme.text}">${esc(String(m.value))}</text>
        <text x="${x + tileW - 10}" y="${y + 38}" text-anchor="end" class="sans" font-size="9.5" font-weight="500" fill="${theme.textMuted}">${esc(truncate(m.sub, 16))}</text>
      </g>`;
    })
    .join('');

  const body = `
    <rect x="24" y="25" width="8" height="8" rx="1.6" fill="${theme.accent}"/>
    <text x="39" y="33" class="mono" font-size="11.5" font-weight="700" letter-spacing="0.08em" fill="${theme.text}">GITHUB STATS</text>
    ${statusBadge(width - (data.isSample ? 112 : 76), 20, badgeText, theme, { accent: data.isSample, width: data.isSample ? 88 : 52 })}
    <line x1="24" y1="46" x2="${width - 24}" y2="46" stroke="${theme.border}" stroke-width="1"/>
    ${tiles}
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `@${data.username} — GitHub Statistics`,
    desc: `${s.totalContributions} contributions, ${s.publicRepos} public repos, ${s.followers} followers`,
    fontCss,
    animCss,
    body,
  });
}

// 5. LANGUAGES CARD — EXACTLY 100 SQUARES (412 x 236)
export async function renderLanguagesCard({ data, theme }) {
  const { width, height } = CARD_DIMENSIONS.languages;
  const langs = data.languages || [];
  const badgeText = data.isSample ? 'SAMPLE' : '100 SQUARES';

  // Expand into exactly 100 cells
  const cells = [];
  langs.forEach((lang, langIdx) => {
    const color = theme.langPalette[langIdx % theme.langPalette.length];
    for (let i = 0; i < lang.squares; i += 1) {
      cells.push({ name: lang.name, color });
    }
  });
  while (cells.length < 100) {
    cells.push({ name: 'Other', color: theme.levels[0] });
  }
  const exactCells = cells.slice(0, 100);

  const fontText = [
    'LANGUAGES',
    badgeText,
    ...langs.flatMap((l) => [l.name, `${l.percentage.toFixed(1)}%`, `${l.squares}sq`]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: 'lg',
    count: 10,
    duration: 16,
    buildEnd: 28,
    holdEnd: 82,
    clearEnd: 94,
  });

  const gridX = 24;
  const gridY = 60;
  const sqSize = 12.2;
  const sqGap = 3;
  const pitch = sqSize + sqGap;

  const rects = exactCells
    .map((cell, i) => {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const x = Number((gridX + col * pitch).toFixed(2));
      const y = Number((gridY + row * pitch).toFixed(2));
      const wave = Math.floor((row + col) / 2); // 0..9 diagonal wave
      return `<rect class="lang-sq lg-${wave}" data-lang-cell="true" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${cell.color}"/>`;
    })
    .join('');

  const legendX = 192;
  const legendStartY = 69;
  const legendGap = 24;
  const legendItems = langs
    .map((lang, idx) => {
      const color = theme.langPalette[idx % theme.langPalette.length];
      const y = legendStartY + idx * legendGap;
      return `
      <g class="lg-${Math.min(9, idx)}">
        <rect x="${legendX}" y="${y - 8}" width="10" height="10" rx="2" fill="${color}"/>
        <text x="${legendX + 17}" y="${y + 1}" class="sans" font-size="12" font-weight="600" fill="${theme.text}">${esc(truncate(lang.name, 12))}</text>
        <text x="${width - 24}" y="${y + 1}" text-anchor="end" class="mono" font-size="11" font-weight="600" fill="${theme.textSecondary}">${lang.percentage.toFixed(1)}%</text>
      </g>`;
    })
    .join('');

  const body = `
    <rect x="24" y="25" width="8" height="8" rx="1.6" fill="${theme.accent}"/>
    <text x="39" y="33" class="mono" font-size="11.5" font-weight="700" letter-spacing="0.08em" fill="${theme.text}">LANGUAGES</text>
    ${statusBadge(width - (data.isSample ? 92 : 114), 20, badgeText, theme, { accent: data.isSample, width: data.isSample ? 68 : 90 })}
    <line x1="24" y1="46" x2="${width - 24}" y2="46" stroke="${theme.border}" stroke-width="1"/>
    <g>${rects}</g>
    <g>${legendItems}</g>
    <text x="${legendX}" y="${height - 18}" class="mono" font-size="9" font-weight="600" fill="${theme.textMuted}">1 SQUARE = 1% OF PUBLIC CODE</text>
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `@${data.username} — Languages (100 Squares)`,
    desc: langs.map((l) => `${l.name} ${l.percentage.toFixed(1)}%`).join(', '),
    fontCss,
    animCss,
    body,
  });
}

// 6. CONTRIBUTION CALENDAR & STREAK CARD (840 x 268)
export async function renderStreakCard({ data, theme }) {
  const { width, height } = CARD_DIMENSIONS.streak;
  const weeks = data.calendar?.weeks || [];
  const streaks = data.streaks;
  const rangeLabel =
    streaks.calendarStart && streaks.calendarEnd
      ? `${formatMonthYear(streaks.calendarStart)} – ${formatMonthYear(streaks.calendarEnd)}`
      : 'LAST 12 MONTHS';
  const badgeText = data.isSample ? 'SAMPLE DATA' : 'LIVE';

  const currentRange =
    streaks.currentStreak.count > 0
      ? `${formatShortDate(streaks.currentStreak.start)} – ${formatShortDate(streaks.currentStreak.end)}`
      : 'No active streak';
  const longestRange =
    streaks.longestStreak.count > 0
      ? `${formatShortDate(streaks.longestStreak.start)} – ${formatShortDate(streaks.longestStreak.end)}`
      : '—';

  const currentUnit = streaks.currentStreak.count === 1 ? 'day' : 'days';
  const longestUnit = streaks.longestStreak.count === 1 ? 'day' : 'days';
  const fontText = [
    'CONTRIBUTION ACTIVITY',
    rangeLabel,
    badgeText,
    'TOTAL CONTRIBUTIONS',
    'CURRENT STREAK',
    'LONGEST STREAK',
    `${data.stats.totalContributions}`,
    `${streaks.activeDays} active days`,
    `${streaks.currentStreak.count} ${currentUnit}`,
    `${streaks.longestStreak.count} ${longestUnit}`,
    currentRange,
    longestRange,
    'Mon Wed Fri Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec Less More',
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const cellSize = 11.4;
  const gap = 3;
  const pitch = cellSize + gap;
  const totalWeeks = weeks.length;
  const gridW = totalWeeks > 0 ? (totalWeeks - 1) * pitch + cellSize : 0;
  const gridX = Math.max(54, Math.round((width - gridW + 24) / 2));
  const gridY = 136;

  const waveCount = 11;
  const animCss = buildStaggerCss({
    prefix: 'cal',
    count: waveCount,
    duration: 18,
    buildEnd: 28,
    holdEnd: 82,
    clearEnd: 94,
  });

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  const monthLabels = [];
  const calRects = [];

  weeks.forEach((week, wIdx) => {
    const firstDay = week.contributionDays?.[0];
    if (firstDay?.date) {
      const m = Number(firstDay.date.slice(5, 7)) - 1;
      if (m !== lastMonth && wIdx < totalWeeks - 1) {
        lastMonth = m;
        const lx = Number((gridX + wIdx * pitch).toFixed(2));
        monthLabels.push(
          `<text x="${lx}" y="${gridY - 8}" class="mono" font-size="9" font-weight="600" fill="${theme.textMuted}">${months[m]}</text>`
        );
      }
    }

    const wave = Math.min(waveCount - 1, Math.floor((wIdx / Math.max(1, totalWeeks)) * waveCount));
    (week.contributionDays || []).forEach((day) => {
      const dow = new Date(`${day.date}T00:00:00Z`).getUTCDay();
      const x = Number((gridX + wIdx * pitch).toFixed(2));
      const y = Number((gridY + dow * pitch).toFixed(2));
      const fill = theme.levels[Math.max(0, Math.min(4, day.level || 0))];
      calRects.push(
        `<rect class="cal-${wave}" data-cal-cell="true" data-date="${esc(day.date)}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.2" fill="${fill}"/>`
      );
    });
  });

  const dayLabels = [
    { label: 'Mon', row: 1 },
    { label: 'Wed', row: 3 },
    { label: 'Fri', row: 5 },
  ]
    .map(
      (d) =>
        `<text x="${gridX - 8}" y="${Number((gridY + d.row * pitch + 8.5).toFixed(2))}" text-anchor="end" class="mono" font-size="8.5" font-weight="600" fill="${theme.textMuted}">${d.label}</text>`
    )
    .join('');

  const legend = [0, 1, 2, 3, 4]
    .map(
      (lvl, i) =>
        `<rect x="${width - 96 + i * 12}" y="${height - 23}" width="9" height="9" rx="1.8" fill="${theme.levels[lvl]}"/>`
    )
    .join('');

  const colW = (width - 48) / 3;
  const body = `
    <rect x="24" y="25" width="8" height="8" rx="1.6" fill="${theme.accent}"/>
    <text x="39" y="33" class="mono" font-size="11.5" font-weight="700" letter-spacing="0.08em" fill="${theme.text}">CONTRIBUTION ACTIVITY</text>
    <text x="${width - (data.isSample ? 124 : 90)}" y="33" text-anchor="end" class="mono" font-size="10" font-weight="600" fill="${theme.textMuted}">${esc(rangeLabel.toUpperCase())}</text>
    ${statusBadge(width - (data.isSample ? 112 : 76), 20, badgeText, theme, { accent: data.isSample, width: data.isSample ? 88 : 52 })}
    <line x1="24" y1="46" x2="${width - 24}" y2="46" stroke="${theme.border}" stroke-width="1"/>

    <!-- Top Streak Strip -->
    <g>
      <text x="24" y="69" class="mono" font-size="9" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">TOTAL CONTRIBUTIONS</text>
      <text x="24" y="93" class="mono" font-size="21" font-weight="700" fill="${theme.text}">${esc(String(data.stats.totalContributions))}</text>
      <text x="24" y="109" class="sans" font-size="10.5" font-weight="500" fill="${theme.textSecondary}">${streaks.activeDays} active days</text>

      <line x1="${24 + colW}" y1="58" x2="${24 + colW}" y2="112" stroke="${theme.border}" stroke-width="1"/>
      <text x="${24 + colW + 20}" y="69" class="mono" font-size="9" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">CURRENT STREAK</text>
      <text x="${24 + colW + 20}" y="93" class="mono" font-size="21" font-weight="700" fill="${theme.accent}">${streaks.currentStreak.count} <tspan font-size="13" fill="${theme.textSecondary}">${currentUnit}</tspan></text>
      <text x="${24 + colW + 20}" y="109" class="sans" font-size="10.5" font-weight="500" fill="${theme.textSecondary}">${esc(currentRange)}</text>

      <line x1="${24 + colW * 2}" y1="58" x2="${24 + colW * 2}" y2="112" stroke="${theme.border}" stroke-width="1"/>
      <text x="${24 + colW * 2 + 20}" y="69" class="mono" font-size="9" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">LONGEST STREAK</text>
      <text x="${24 + colW * 2 + 20}" y="93" class="mono" font-size="21" font-weight="700" fill="${theme.text}">${streaks.longestStreak.count} <tspan font-size="13" fill="${theme.textSecondary}">${longestUnit}</tspan></text>
      <text x="${24 + colW * 2 + 20}" y="109" class="sans" font-size="10.5" font-weight="500" fill="${theme.textSecondary}">${esc(longestRange)}</text>
    </g>

    <!-- Calendar -->
    ${monthLabels.join('')}
    ${dayLabels}
    ${calRects.join('')}

    <!-- Legend -->
    <text x="${width - 104}" y="${height - 15}" text-anchor="end" class="mono" font-size="9" font-weight="600" fill="${theme.textMuted}">Less</text>
    ${legend}
    <text x="${width - 34}" y="${height - 15}" class="mono" font-size="9" font-weight="600" fill="${theme.textMuted}">More</text>
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `@${data.username} — Contribution Calendar & Streak`,
    desc: `${data.stats.totalContributions} contributions, current streak ${streaks.currentStreak.count} ${currentUnit}, longest streak ${streaks.longestStreak.count} ${longestUnit}`,
    fontCss,
    animCss,
    body,
  });
}

// 7. PROJECT CARD (412 x 188)
export async function renderProjectCard({ project, index, repoData, theme }) {
  const { width, height } = CARD_DIMENSIONS.project;
  const idxLabel = `PROJECT ${String(index + 1).padStart(2, '0')}`;
  const title = repoData?.name || project.name;
  const rawDescription = repoData?.description || project.description;
  const firstSentence = rawDescription.includes('. ') && rawDescription.length > 98
    ? rawDescription.slice(0, rawDescription.indexOf('. ') + 1)
    : rawDescription;
  const status = project.status || 'PROJECT';
  const tags = (project.tags && project.tags.length > 0
    ? project.tags
    : repoData?.topics?.slice(0, 3) || []
  ).slice(0, 3);

  const descLines = wrapText(firstSentence, 48, 2);
  const seed = hashSeed(title);
  const sigSquares = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const bit = ((seed >> ((r * 4 + c) % 24)) & 3);
      const level = r === 3 && c === 3 ? 4 : bit === 0 ? 0 : Math.min(4, bit + 1);
      const sx = width - 66 + c * 11;
      const sy = 56 + r * 11;
      sigSquares.push(
        `<rect x="${sx}" y="${sy}" width="8.5" height="8.5" rx="1.8" fill="${theme.levels[level]}"/>`
      );
    }
  }

  let tagX = 24;
  const tagElements = tags
    .map((tag) => {
      const t = truncate(tag, 12);
      const w = Math.max(46, Math.round(t.length * 6.4 + 18));
      if (tagX + w > width - 108) return '';
      const el = `
      <rect x="${tagX}" y="144" width="${w}" height="22" rx="5" fill="${theme.surface}" stroke="${theme.borderStrong}" stroke-width="1"/>
      <text x="${tagX + w / 2}" y="158.5" text-anchor="middle" class="mono" font-size="9.5" font-weight="600" fill="${theme.textSecondary}">${esc(t)}</text>`;
      tagX += w + 7;
      return el;
    })
    .join('');

  const langLabel = repoData?.primaryLanguage?.name || '';
  const metaRight = repoData
    ? repoData.stars > 0
      ? `★ ${repoData.stars}${langLabel ? ` · ${langLabel}` : ''}`
      : langLabel || 'PUBLIC'
    : 'PORTFOLIO';

  const fontText = [idxLabel, status, title, ...descLines, ...tags, metaRight, '↗'].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: `pr${index}`,
    count: 3,
    duration: 16,
    buildEnd: 24,
    holdEnd: 82,
    clearEnd: 94,
    translateY: 3,
  });

  const isAccentStatus = status === 'SHIPPED' || status === 'BUILDING' || status === 'OPEN SOURCE';
  const badgeW = Math.max(58, Math.round(status.length * 6.6 + 18));

  const body = `
    <g class="pr${index}-0">
      <rect x="24" y="23" width="7" height="7" rx="1.5" fill="${theme.accent}"/>
      <text x="37" y="30" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">${esc(idxLabel)}</text>
      ${statusBadge(width - 48 - badgeW, 17, status, theme, { accent: isAccentStatus, width: badgeW })}
      <text x="${width - 24}" y="31" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${theme.textSecondary}">↗</text>
    </g>
    <line x1="24" y1="45" x2="${width - 24}" y2="45" stroke="${theme.border}" stroke-width="1"/>

    <g class="pr${index}-1">
      <text x="24" y="75" class="sans" font-size="19" font-weight="700" fill="${theme.text}">${esc(truncate(title, 22))}</text>
      ${descLines
        .map(
          (line, li) =>
            `<text x="24" y="${99 + li * 17}" class="sans" font-size="12.5" font-weight="500" fill="${theme.textSecondary}">${esc(line)}</text>`
        )
        .join('')}
      ${sigSquares.join('')}
    </g>

    <g class="pr${index}-2">
      ${tagElements}
      <text x="${width - 24}" y="159" text-anchor="end" class="mono" font-size="9.5" font-weight="600" fill="${theme.textMuted}">${esc(truncate(metaRight, 14))}</text>
    </g>
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `${title} — Project Card`,
    desc: rawDescription,
    fontCss,
    animCss,
    body,
  });
}

// 8. SOCIAL LINK CARD (202 x 74)
export async function renderSocialCard({ social, index, theme }) {
  const { width, height } = CARD_DIMENSIONS.social;
  const iconPath = getIconPath(social.icon);
  const handleDisplay = truncate(social.handle, 17);

  const fontText = [social.label, handleDisplay].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const animCss = buildStaggerCss({
    prefix: `sc${index}`,
    count: 2,
    duration: 16,
    buildEnd: 24,
    holdEnd: 84,
    clearEnd: 94,
  });

  const miniCluster = [
    { x: 0, y: 0, l: 1 },
    { x: 1, y: 0, l: 3 },
    { x: 0, y: 1, l: 2 },
    { x: 1, y: 1, l: 4 },
    { x: 0, y: 2, l: 0 },
    { x: 1, y: 2, l: 2 },
  ]
    .map(
      (sq) =>
        `<rect x="${width - 26 + sq.x * 8}" y="${25 + sq.y * 8}" width="6" height="6" rx="1.2" fill="${theme.levels[sq.l]}"/>`
    )
    .join('');

  const handleFontSize = handleDisplay.length >= 15 ? 8.6 : 9.5;
  const body = `
    <g class="sc${index}-0">
      <rect x="14" y="19" width="36" height="36" rx="8" fill="${theme.surface}" stroke="${theme.borderStrong}" stroke-width="1"/>
      <g transform="translate(23, 28) scale(0.75)">
        <path d="${iconPath}" fill="${theme.text}"/>
      </g>
    </g>
    <g class="sc${index}-1">
      <text x="60" y="34" class="sans" font-size="13.5" font-weight="700" fill="${theme.text}">${esc(social.label)}</text>
      <text x="60" y="50" class="mono" font-size="${handleFontSize}" font-weight="500" fill="${theme.textSecondary}">${esc(handleDisplay)}</text>
      ${miniCluster}
    </g>
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `${social.label} — ${social.handle}`,
    desc: `Connect on ${social.label}: ${social.url}`,
    fontCss,
    animCss,
    body,
  });
}

// 9. FOOTER GIT-PUSH CARD (840 x 86)
export async function renderFooterCard({ config, data, theme }) {
  const { width, height } = CARD_DIMENSIONS.footer;
  const updatedDate = String(data.fetchedAt || new Date().toISOString()).slice(0, 10);
  const metaLine = `${config.username.toUpperCase()} · ${config.location.toUpperCase()} · UPDATED ${updatedDate}${data.isSample ? ' · SAMPLE MODE' : ''}`;

  const fontText = ['$ git push origin main', '100% · synced', metaLine].join(' ');
  const fontCss = await buildEmbeddedFontCss(fontText);

  const sqCount = 16;
  const animCss = [
    buildStaggerCss({ prefix: 'fp', count: sqCount, duration: 14, buildEnd: 28, holdEnd: 82, clearEnd: 94 }),
    `@keyframes fp-blink{0%,45%{opacity:1;}50%,95%{opacity:0.25;}100%{opacity:1;}}`,
    `@media (prefers-reduced-motion: no-preference){.fp-cursor{animation:fp-blink 1.4s steps(1) infinite;}}`,
  ].join('\n');

  const barStartX = 278;
  const barSquares = Array.from({ length: sqCount }, (_, i) => {
    const shade = i >= 12 ? theme.levels[4] : i >= 7 ? theme.levels[3] : i >= 3 ? theme.levels[2] : theme.levels[1];
    return `<rect class="fp-${i}" x="${barStartX + i * 21}" y="27" width="13" height="13" rx="2.6" fill="${shade}"/>`;
  }).join('');

  const body = `
    <text x="24" y="38" class="mono" font-size="13" font-weight="600" fill="${theme.text}"><tspan fill="${theme.accent}">$</tspan> git push origin main</text>
    ${barSquares}
    <text x="${width - 46}" y="38" text-anchor="end" class="mono" font-size="11.5" font-weight="600" fill="${theme.textSecondary}">100% · synced</text>
    <rect class="fp-cursor" x="${width - 34}" y="27" width="9" height="13" rx="1.5" fill="${theme.accent}"/>
    <line x1="24" y1="53" x2="${width - 24}" y2="53" stroke="${theme.border}" stroke-width="1"/>
    <text x="24" y="71" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="${theme.textMuted}">${esc(metaLine)}</text>
    ${cornerSquares(width - 40, 62, theme, 4.5, 1.5, 1)}
  `;

  return cardShell({
    width,
    height,
    theme,
    title: `git push origin main — @${config.username}`,
    desc: metaLine,
    fontCss,
    animCss,
    body,
  });
}
