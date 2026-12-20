import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from './lib/theme.mjs';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderProjectCard,
  renderSocialCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { generateReadmeMarkdown } from './lib/readme.mjs';
import { generatePreviewHtml } from './lib/preview.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const README_BACKUP_PATH = path.join(ROOT, 'README.backup.md');
const PREVIEW_PATH = path.join(ROOT, 'profile', 'preview.html');

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  const avatarPath = path.resolve(ROOT, config.avatar || 'profile/avatar.jpg');

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const theme of [THEMES.dark, THEMES.light]) {
    const t = theme.id;
    const tasks = [
      [`header-${t}.svg`, renderHeaderCard({ config, avatarPath, theme })],
      [`about-${t}.svg`, renderAboutCard({ config, theme })],
      [`stack-${t}.svg`, renderStackCard({ config, theme })],
      [`stats-${t}.svg`, renderStatsCard({ data, theme })],
      [`languages-${t}.svg`, renderLanguagesCard({ data, theme })],
      [`streak-${t}.svg`, renderStreakCard({ data, theme })],
      ...config.projects.map((project, index) => {
        const repoData = project.repo ? data.repositories?.[project.repo.toLowerCase()] : null;
        const id = project.id || `project-${index + 1}`;
        return [`${id}-${t}.svg`, renderProjectCard({ project, index, repoData, theme })];
      }),
      ...config.socials.map((social, index) => [
        `social-${social.id}-${t}.svg`,
        renderSocialCard({ social, index, theme }),
      ]),
      [`footer-${t}.svg`, renderFooterCard({ config, data, theme })],
    ];

    for (const [filename, promise] of tasks) {
      const svg = await promise;
      const outPath = path.join(CARDS_DIR, filename);
      await fs.writeFile(outPath, svg, 'utf8');
      written.push(filename);
    }
  }

  // Safety guard: never overwrite README.md unless README.backup.md exists.
  if (!(await exists(README_BACKUP_PATH))) {
    throw new Error('Refusing to write README.md because README.backup.md does not exist.');
  }

  const readme = generateReadmeMarkdown({ config, data });
  await fs.writeFile(README_PATH, readme, 'utf8');

  const previewHtml = generatePreviewHtml({ config, data });
  await fs.writeFile(PREVIEW_PATH, previewHtml, 'utf8');

  console.log(
    `[render] Generated ${written.length} SVG cards in profile/cards/, updated README.md, and wrote profile/preview.html.`
  );
}

main().catch((err) => {
  console.error('[render] Fatal error:', err);
  process.exit(1);
});
