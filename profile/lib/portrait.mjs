import sharp from 'sharp';

function toHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function isNearWhite(r, g, b, threshold = 236) {
  return r >= threshold && g >= threshold && b >= threshold;
}

/**
 * Flood-fills from all image borders to strip only the outer white sticker background,
 * preserving white eye highlights, teeth, and shirt stripes.
 */
function buildOuterBackgroundMask(data, width, height, channels) {
  const visited = new Uint8Array(width * height);
  const queue = [];

  const pushIfBg = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * channels;
    if (isNearWhite(data[p], data[p + 1], data[p + 2])) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < width; x += 1) {
    pushIfBg(x, 0);
    pushIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    pushIfBg(0, y);
    pushIfBg(width - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head];
    head += 1;
    const x = idx % width;
    const y = Math.floor(idx / width);
    pushIfBg(x + 1, y);
    pushIfBg(x - 1, y);
    pushIfBg(x, y + 1);
    pushIfBg(x, y - 1);
  }

  return visited;
}

export async function generatePortraitGrid(imagePath, { gridSize = 40, cellSize = 4.6, gap = 0.7, xOffset = 0, yOffset = 0 } = {}) {
  const { data, info } = await sharp(imagePath)
    .resize(gridSize, gridSize, { fit: 'cover', position: 'attention', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bgMask = buildOuterBackgroundMask(data, info.width, info.height, info.channels);
  const pitch = cellSize + gap;
  const waveBuckets = new Map();
  let pixelCount = 0;

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const idx = y * info.width + x;
      if (bgMask[idx]) continue;

      const p = idx * info.channels;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const a = data[p + 3];
      if (a < 40) continue;

      const color = toHex(r, g, b);
      const px = Number((xOffset + x * pitch).toFixed(2));
      const py = Number((yOffset + y * pitch).toFixed(2));
      const wave = Math.floor((x + y) / 4); // 0..19 diagonal wave groups

      if (!waveBuckets.has(wave)) waveBuckets.set(wave, []);
      waveBuckets.get(wave).push(
        `<rect x="${px}" y="${py}" width="${cellSize}" height="${cellSize}" rx="0.9" fill="${color}"/>`
      );
      pixelCount += 1;
    }
  }

  const groups = [...waveBuckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([wave, rects]) => `<g class="pw-${wave}">${rects.join('')}</g>`)
    .join('');

  return {
    svg: groups,
    waveCount: 20,
    pixelCount,
    renderedSize: Number(((gridSize - 1) * pitch + cellSize).toFixed(2)),
  };
}
