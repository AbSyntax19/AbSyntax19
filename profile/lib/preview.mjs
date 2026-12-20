export function generatePreviewHtml({ config, data }) {
  const projects = config.projects || [];
  const socials = config.socials || [];

  const renderProfileColumn = (themeId) => {
    const projectLinks = projects
      .map((proj, idx) => {
        const repo = proj.repo ? data.repositories?.[proj.repo.toLowerCase()] : null;
        const url = repo?.url || proj.url || config.githubUrl;
        const id = proj.id || `project-${idx + 1}`;
        return `<a href="${url}" target="_blank" rel="noopener noreferrer"><img src="./cards/${id}-${themeId}.svg" alt="${proj.name} (${themeId})" /></a>`;
      })
      .join('\n        ');

    const socialLinks = socials
      .map(
        (s) =>
          `<a href="${s.url}" target="_blank" rel="noopener noreferrer"><img src="./cards/social-${s.id}-${themeId}.svg" alt="${s.label} (${themeId})" /></a>`
      )
      .join('\n        ');

    return `
    <section class="canvas canvas-${themeId}" aria-label="${themeId} theme preview">
      <div class="canvas-label">${themeId.toUpperCase()} THEME ${data.isSample ? '· SAMPLE DATA' : '· LIVE DATA'}</div>
      <div class="profile-frame">
        <img class="full" src="./cards/header-${themeId}.svg" alt="Header (${themeId})" />
        <img class="full" src="./cards/about-${themeId}.svg" alt="About (${themeId})" />
        <img class="full" src="./cards/stack-${themeId}.svg" alt="Tech Stack (${themeId})" />
        <div class="row-2">
          <img src="./cards/stats-${themeId}.svg" alt="GitHub Stats (${themeId})" />
          <img src="./cards/languages-${themeId}.svg" alt="Languages (${themeId})" />
        </div>
        <img class="full" src="./cards/streak-${themeId}.svg" alt="Contribution Streak (${themeId})" />
        <div class="row-2">
        ${projectLinks}
        </div>
        <div class="row-4">
        ${socialLinks}
        </div>
        <img class="full" src="./cards/footer-${themeId}.svg" alt="Footer (${themeId})" />
      </div>
    </section>`;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>@${config.username} — Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      background: #090606;
      color: #FBF3EC;
      min-height: 100vh;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: rgba(20, 10, 11, 0.94);
      border-bottom: 1px solid #2E1A1C;
      backdrop-filter: blur(8px);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      background: #E1141A;
    }
    .controls { display: flex; gap: 8px; }
    button {
      border: 1px solid #2E1A1C;
      background: #1D0F11;
      color: #A98F8B;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    button.active {
      background: #E1141A;
      border-color: #E1141A;
      color: #FBF3EC;
    }
    .stage {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0;
    }
    .stage.mode-split {
      grid-template-columns: 1fr 1fr;
    }
    .stage.mode-dark .canvas-light { display: none; }
    .stage.mode-light .canvas-dark { display: none; }
    .canvas {
      padding: 28px 20px 48px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .canvas-dark { background: #0D1117; color: #FBF3EC; }
    .canvas-light { background: #FFFFFF; color: #1B0D0F; border-left: 1px solid #E8D5D0; }
    .canvas-label {
      width: 100%;
      max-width: 840px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      margin-bottom: 14px;
      opacity: 0.65;
    }
    .profile-frame {
      width: 100%;
      max-width: 840px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    img { display: block; width: 100%; height: auto; border-radius: 12px; }
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .row-4 {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    a { display: block; text-decoration: none; }
    @media (max-width: 980px) {
      .stage.mode-split { grid-template-columns: 1fr; }
      .canvas-light { border-left: none; border-top: 1px solid #E8D5D0; }
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="brand">
      <span class="dot"></span>
      <span>@${config.username} · Animated Profile Preview</span>
    </div>
    <div class="controls" role="group" aria-label="Theme preview mode">
      <button type="button" data-mode="dark">Dark Theme</button>
      <button type="button" data-mode="light">Light Theme</button>
      <button type="button" data-mode="split" class="active">Side-by-Side</button>
    </div>
  </header>
  <main id="stage" class="stage mode-split">
    ${renderProfileColumn('dark')}
    ${renderProfileColumn('light')}
  </main>
  <script>
    const stage = document.getElementById('stage');
    document.querySelectorAll('button[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('button[data-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        stage.className = 'stage mode-' + btn.dataset.mode;
      });
    });
  </script>
</body>
</html>
`;
}
