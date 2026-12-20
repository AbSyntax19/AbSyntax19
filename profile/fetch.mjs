import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DEFAULT_OUT = path.join(ROOT, 'profile', 'data', 'github.json');

const GRAPHQL_QUERY = `
query ProfileStats($login: String!) {
  user(login: $login) {
    login
    name
    createdAt
    followers { totalCount }
    following { totalCount }
    publicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
      contributionYears
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      privacy: PUBLIC
      isFork: false
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        description
        url
        homepageUrl
        stargazerCount
        forkCount
        pushedAt
        primaryLanguage {
          name
          color
        }
        repositoryTopics(first: 6) {
          nodes {
            topic { name }
          }
        }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function parseArgs(argv) {
  const args = { sample: false, out: DEFAULT_OUT };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--sample') {
      args.sample = true;
    } else if (argv[i] === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return args;
}

function resolveToken() {
  const envToken = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
  if (envToken) return envToken;
  if (process.env.CI) return null;
  try {
    const token = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return token || null;
  } catch {
    return null;
  }
}

function levelFromEnum(levelEnum, count) {
  switch (levelEnum) {
    case 'FIRST_QUARTILE': return 1;
    case 'SECOND_QUARTILE': return 2;
    case 'THIRD_QUARTILE': return 3;
    case 'FOURTH_QUARTILE': return 4;
    case 'NONE': return 0;
    default:
      if (count <= 0) return 0;
      if (count <= 1) return 1;
      if (count <= 3) return 2;
      if (count <= 6) return 3;
      return 4;
  }
}

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;
  let activeDays = 0;

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      activeDays += 1;
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount > longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  let current = { count: 0, start: null, end: null };
  if (sorted.length > 0) {
    let idx = sorted.length - 1;
    if (sorted[idx].contributionCount === 0 && idx > 0) {
      idx -= 1;
    }
    if (sorted[idx].contributionCount > 0) {
      const end = sorted[idx].date;
      let start = end;
      let count = 0;
      while (idx >= 0 && sorted[idx].contributionCount > 0) {
        start = sorted[idx].date;
        count += 1;
        idx -= 1;
      }
      current = { count, start, end };
    }
  }

  return {
    longestStreak: longest,
    currentStreak: current,
    activeDays,
    calendarStart: sorted[0]?.date || null,
    calendarEnd: sorted[sorted.length - 1]?.date || null,
  };
}

function allocateHundredSquares(entries) {
  const filtered = entries.filter((e) => e.bytes > 0);
  if (filtered.length === 0) return [];

  const sorted = [...filtered].sort((a, b) => b.bytes - a.bytes);
  let grouped;
  if (sorted.length > 6) {
    const top = sorted.slice(0, 5);
    const otherBytes = sorted.slice(5).reduce((sum, item) => sum + item.bytes, 0);
    grouped = [...top, { name: 'Other', color: '#8C7370', bytes: otherBytes }];
  } else {
    grouped = sorted;
  }

  const totalBytes = grouped.reduce((sum, item) => sum + item.bytes, 0);
  const raw = grouped.map((item, idx) => {
    const exact = (item.bytes / totalBytes) * 100;
    const base = Math.floor(exact);
    return {
      idx,
      name: item.name,
      color: item.color || '#A98F8B',
      bytes: item.bytes,
      percentage: Number(((item.bytes / totalBytes) * 100).toFixed(1)),
      squares: base,
      remainder: exact - base,
    };
  });

  // Ensure every non-empty displayed language gets at least 1 square if feasible
  if (raw.length <= 100) {
    for (const item of raw) {
      if (item.squares === 0) {
        item.squares = 1;
        item.remainder = -1;
      }
    }
  }

  let currentSum = raw.reduce((sum, item) => sum + item.squares, 0);
  if (currentSum < 100) {
    const byRem = [...raw].sort((a, b) => b.remainder - a.remainder);
    let i = 0;
    while (currentSum < 100) {
      byRem[i % byRem.length].squares += 1;
      currentSum += 1;
      i += 1;
    }
  } else if (currentSum > 100) {
    const byRemAsc = [...raw]
      .filter((item) => item.squares > 1)
      .sort((a, b) => a.remainder - b.remainder);
    let i = 0;
    while (currentSum > 100 && byRemAsc.length > 0) {
      const candidate = byRemAsc[i % byRemAsc.length];
      if (candidate.squares > 1) {
        candidate.squares -= 1;
        currentSum -= 1;
      }
      i += 1;
      if (i > 1000) break;
    }
  }

  return raw
    .sort((a, b) => a.idx - b.idx)
    .map(({ name, color, bytes, percentage, squares }) => ({
      name,
      color,
      bytes,
      percentage,
      squares,
    }));
}

function buildSampleData(config) {
  const now = new Date();
  const weeks = [];
  const totalWeeks = 53;
  const startDate = new Date(now);
  startDate.setUTCDate(startDate.getUTCDate() - (totalWeeks * 7 - 1));
  // Align to Sunday
  startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());

  const days = [];
  const pattern = [0, 0, 1, 2, 0, 3, 1, 0, 2, 4, 1, 0, 0, 2, 1, 3, 2, 0, 1, 1, 0];
  let idx = 0;
  for (let w = 0; w < totalWeeks; w += 1) {
    const contributionDays = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(startDate);
      dt.setUTCDate(startDate.getUTCDate() + w * 7 + d);
      if (dt > now) continue;
      const dateStr = dt.toISOString().slice(0, 10);
      const count = pattern[(idx + w * 3) % pattern.length];
      const item = {
        date: dateStr,
        contributionCount: count,
        level: levelFromEnum(null, count),
      };
      contributionDays.push(item);
      days.push(item);
      idx += 1;
    }
    if (contributionDays.length > 0) {
      weeks.push({ contributionDays });
    }
  }

  const totalContributions = days.reduce((s, d) => s + d.contributionCount, 0);
  const streaks = computeStreaks(days);
  const languages = allocateHundredSquares([
    { name: 'JavaScript', color: '#f1e05a', bytes: 42000 },
    { name: 'TypeScript', color: '#3178c6', bytes: 28000 },
    { name: 'HTML', color: '#e34c26', bytes: 14000 },
    { name: 'CSS', color: '#663399', bytes: 9000 },
    { name: 'Python', color: '#3572A5', bytes: 7000 },
  ]);

  return {
    username: config.username,
    fetchedAt: now.toISOString(),
    isSample: true,
    dataSource: 'sample',
    sampleLabel: 'SAMPLE DATA',
    profile: {
      login: config.username,
      name: config.fullName,
      createdAt: null,
      followers: 0,
      following: 0,
      publicRepos: 0,
      ownedNonForkRepos: 0,
    },
    stats: {
      totalContributions,
      totalCommits: Math.round(totalContributions * 0.75),
      restrictedContributions: 0,
      totalPRs: 0,
      totalIssues: 0,
      totalReviews: 0,
      totalStars: 0,
      totalForks: 0,
      publicRepos: 0,
      ownedNonForkRepos: 0,
      followers: 0,
      contributionYears: [now.getUTCFullYear()],
    },
    streaks,
    languages,
    calendar: {
      totalContributions,
      weeks,
    },
    repositories: {},
  };
}

async function fetchLiveData(username, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-builder`,
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username },
    }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status} ${res.statusText}`);
  }

  const payload = await res.json();
  if (payload.errors && payload.errors.length > 0) {
    throw new Error(`GitHub GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found in GraphQL response`);
  }

  const contrib = user.contributionsCollection;
  const rawWeeks = contrib.contributionCalendar?.weeks || [];
  const days = [];
  const weeks = rawWeeks.map((week) => ({
    contributionDays: (week.contributionDays || []).map((day) => {
      const normalized = {
        date: day.date,
        contributionCount: day.contributionCount,
        level: levelFromEnum(day.contributionLevel, day.contributionCount),
      };
      days.push(normalized);
      return normalized;
    }),
  }));

  const repos = user.repositories?.nodes || [];
  let totalStars = 0;
  let totalForks = 0;
  const langTotals = new Map();
  const repoMap = {};

  for (const repo of repos) {
    totalStars += repo.stargazerCount || 0;
    totalForks += repo.forkCount || 0;

    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name || !edge.size) continue;
      const existing = langTotals.get(name) || { name, color: edge.node.color || '#A98F8B', bytes: 0 };
      existing.bytes += edge.size;
      langTotals.set(name, existing);
    }

    repoMap[repo.name.toLowerCase()] = {
      name: repo.name,
      description: repo.description || '',
      url: repo.url,
      homepageUrl: repo.homepageUrl || '',
      stars: repo.stargazerCount || 0,
      forks: repo.forkCount || 0,
      pushedAt: repo.pushedAt || null,
      primaryLanguage: repo.primaryLanguage || null,
      topics: (repo.repositoryTopics?.nodes || []).map((n) => n.topic?.name).filter(Boolean),
    };
  }

  const streaks = computeStreaks(days);
  const languages = allocateHundredSquares([...langTotals.values()]);
  const totalContributions = contrib.contributionCalendar?.totalContributions ?? 0;

  return {
    username: user.login,
    fetchedAt: new Date().toISOString(),
    isSample: false,
    dataSource: 'github-graphql',
    sampleLabel: null,
    profile: {
      login: user.login,
      name: user.name || user.login,
      createdAt: user.createdAt,
      followers: user.followers?.totalCount ?? 0,
      following: user.following?.totalCount ?? 0,
      publicRepos: user.publicRepos?.totalCount ?? 0,
      ownedNonForkRepos: user.repositories?.totalCount ?? repos.length,
    },
    stats: {
      totalContributions,
      totalCommits: contrib.totalCommitContributions ?? 0,
      restrictedContributions: contrib.restrictedContributionsCount ?? 0,
      totalPRs: contrib.totalPullRequestContributions ?? 0,
      totalIssues: contrib.totalIssueContributions ?? 0,
      totalReviews: contrib.totalPullRequestReviewContributions ?? 0,
      totalStars,
      totalForks,
      publicRepos: user.publicRepos?.totalCount ?? 0,
      ownedNonForkRepos: user.repositories?.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0,
      contributionYears: contrib.contributionYears || [],
    },
    streaks,
    languages,
    calendar: {
      totalContributions,
      weeks,
    },
    repositories: repoMap,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  let data;

  if (args.sample) {
    console.log('[fetch] --sample flag provided; generating clearly labelled sample data.');
    data = buildSampleData(config);
  } else {
    const token = resolveToken();
    if (!token) {
      console.warn('[fetch] No GitHub token available; falling back to clearly labelled sample data.');
      data = buildSampleData(config);
    } else {
      try {
        console.log(`[fetch] Fetching live public data for @${config.username} via GitHub GraphQL API...`);
        data = await fetchLiveData(config.username, token);
      } catch (err) {
        console.warn(`[fetch] GraphQL fetch failed (${err.message}); falling back to clearly labelled sample data.`);
        data = buildSampleData(config);
      }
    }
  }

  await fs.mkdir(path.dirname(args.out), { recursive: true });
  await fs.writeFile(args.out, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

  const langSquareSum = data.languages.reduce((s, l) => s + l.squares, 0);
  console.log(
    `[fetch] Wrote ${path.relative(ROOT, args.out)} (${data.dataSource}, isSample=${data.isSample}, ` +
    `contributions=${data.stats.totalContributions}, langSquares=${langSquareSum}, repos=${Object.keys(data.repositories).length})`
  );
}

main().catch((err) => {
  console.error('[fetch] Fatal error:', err);
  process.exit(1);
});
