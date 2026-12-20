function pictureBlock({ name, alt, width }) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img alt="${alt}" src="./profile/cards/${name}-dark.svg" width="${width}" /></picture>`;
}

export function generateReadmeMarkdown({ config, data }) {
  const projects = config.projects || [];
  const socials = config.socials || [];

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((proj, offset) => {
      const idx = i + offset;
      const repo = proj.repo ? data.repositories?.[proj.repo.toLowerCase()] : null;
      const url = repo?.url || proj.url || config.githubUrl;
      const title = repo?.name || proj.name;
      const alt = `${title} — ${proj.status} project card`;
      return `<a href="${url}">${pictureBlock({ name: proj.id || `project-${idx + 1}`, alt, width: '49%' })}</a>`;
    });
    projectRows.push(`<p align="center">\n  ${pair.join('\n  ')}\n</p>`);
  }

  const socialItems = socials.map((social) => {
    const alt = `${social.label} — ${social.handle}`;
    return `<a href="${social.url}">${pictureBlock({ name: `social-${social.id}`, alt, width: '24%' })}</a>`;
  });

  const statsAlt = `@${config.username} GitHub statistics: ${data.stats.totalContributions} contributions, ${data.stats.publicRepos} public repos, ${data.stats.followers} followers`;
  const langsAlt = `@${config.username} language distribution across 100 contribution squares`;
  const curUnit = data.streaks.currentStreak.count === 1 ? 'day' : 'days';
  const lngUnit = data.streaks.longestStreak.count === 1 ? 'day' : 'days';
  const streakAlt = `@${config.username} contribution calendar and streak: current ${data.streaks.currentStreak.count} ${curUnit}, longest ${data.streaks.longestStreak.count} ${lngUnit}`;

  return `<div align="center">

${pictureBlock({
    name: 'header',
    alt: `${config.fullName} (@${config.username}) — ${config.role} in ${config.location}`,
    width: '100%',
  })}

${pictureBlock({
    name: 'about',
    alt: `About ${config.fullName} styled as a git log`,
    width: '100%',
  })}

${pictureBlock({
    name: 'stack',
    alt: `${config.fullName} technology stack`,
    width: '100%',
  })}

<p align="center">
  ${pictureBlock({ name: 'stats', alt: statsAlt, width: '49%' })}
  ${pictureBlock({ name: 'languages', alt: langsAlt, width: '49%' })}
</p>

${pictureBlock({
    name: 'streak',
    alt: streakAlt,
    width: '100%',
  })}

${projectRows.join('\n\n')}

<p align="center">
  ${socialItems.join('\n  ')}
</p>

${pictureBlock({
    name: 'footer',
    alt: `git push origin main — @${config.username} profile footer`,
    width: '100%',
  })}

</div>
`;
}
