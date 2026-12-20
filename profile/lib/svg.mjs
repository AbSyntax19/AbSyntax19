export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function truncate(str, max) {
  const text = String(str ?? '').trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

export function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }

  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (lines.length < maxLines) {
    const remaining = words.slice(usedWords).join(' ');
    if (remaining) {
      lines.push(remaining.length > maxChars ? truncate(remaining, maxChars) : remaining);
    }
  } else if (usedWords < words.length) {
    lines[maxLines - 1] = truncate(lines[maxLines - 1], maxChars);
  }

  return lines.slice(0, maxLines);
}

export function hashSeed(input) {
  let h = 2166136261;
  const s = String(input ?? '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates staggered Build -> Hold -> Clear -> Rebuild CSS keyframes.
 * Animated elements remain in their finished visible state (opacity: 1) by default
 * and when prefers-reduced-motion: reduce is active.
 */
export function buildStaggerCss({
  prefix,
  count,
  duration = 16,
  buildEnd = 24,
  holdEnd = 82,
  clearEnd = 94,
  minOpacity = 0,
  translateY = 0,
}) {
  const rules = [];
  const stepWidth = Math.max(2, Math.min(8, (buildEnd / Math.max(1, count)) * 1.8));
  const clearSpan = clearEnd - holdEnd;
  const clearStepWidth = Math.max(2, Math.min(6, (clearSpan / Math.max(1, count)) * 1.5));

  const keyframes = [];
  const selectors = [];

  for (let i = 0; i < count; i += 1) {
    const t = count <= 1 ? 0 : i / (count - 1);
    const bStart = Number((t * (buildEnd - stepWidth)).toFixed(2));
    const bEnd = Number(Math.min(buildEnd, bStart + stepWidth).toFixed(2));
    const cStart = Number((holdEnd + t * Math.max(0, clearSpan - clearStepWidth)).toFixed(2));
    const cEnd = Number(Math.min(clearEnd, cStart + clearStepWidth).toFixed(2));
    const kfName = `${prefix}-k-${i}`;

    const hiddenTransform = translateY ? `transform:translateY(${translateY}px);` : '';
    const visibleTransform = translateY ? `transform:translateY(0);` : '';

    const stops = [];
    if (bStart > 0) stops.push(`0%,${bStart}%{opacity:${minOpacity};${hiddenTransform}}`);
    else stops.push(`0%{opacity:${minOpacity};${hiddenTransform}}`);
    stops.push(`${bEnd}%,${cStart}%{opacity:1;${visibleTransform}}`);
    if (cEnd < 100) stops.push(`${cEnd}%,100%{opacity:${minOpacity};${hiddenTransform}}`);
    else stops.push(`100%{opacity:${minOpacity};${hiddenTransform}}`);

    keyframes.push(`@keyframes ${kfName}{${stops.join('')}}`);
    selectors.push(`.${prefix}-${i}{animation:${kfName} ${duration}s ease-in-out infinite;}`);
  }

  rules.push(keyframes.join('\n'));
  rules.push(`@media (prefers-reduced-motion: no-preference){${selectors.join('')}}`);
  return rules.join('\n');
}

export function cornerSquares(x, y, theme, size = 5, gap = 2, accentIdx = 0) {
  const colors = [
    theme.levels[accentIdx === 0 ? 4 : 2],
    theme.levels[accentIdx === 1 ? 4 : 1],
    theme.levels[accentIdx === 2 ? 4 : 1],
    theme.levels[accentIdx === 3 ? 4 : 3],
  ];
  const p = size + gap;
  return [
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="1.2" fill="${colors[0]}"/>`,
    `<rect x="${x + p}" y="${y}" width="${size}" height="${size}" rx="1.2" fill="${colors[1]}"/>`,
    `<rect x="${x}" y="${y + p}" width="${size}" height="${size}" rx="1.2" fill="${colors[2]}"/>`,
    `<rect x="${x + p}" y="${y + p}" width="${size}" height="${size}" rx="1.2" fill="${colors[3]}"/>`,
  ].join('');
}

export function cardShell({ width, height, theme, title, desc, fontCss, animCss, body }) {
  const baseCss = `
.mono{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace;}
.sans{font-family:'Space Grotesk',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}
@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{
    animation:none !important;
    transition:none !important;
    opacity:1 !important;
    transform:none !important;
  }
}
`.trim();

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <desc>${esc(desc || title)}</desc>
  <style>
${fontCss}
${baseCss}
${animCss || ''}
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}
