import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.dirname(__dirname);
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');
const fontPath = path.join(__dirname, 'fonts', 'JetBrainsMono-Regular.ttf');

const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
const fontBuffer = await fs.readFile(fontPath);

let githubData = null;
let isSampleData = false;
try {
  githubData = JSON.parse(await fs.readFile(dataPath, 'utf8'));
} catch {
  isSampleData = true;
}

const THEMES = {
  light: {
    card: '#F4F7F6',
    border: '#D3DFDA',
    text: '#0B1A14',
    subtext: '#5A7068',
    squares: ['#E2EAE7', '#A7E3C6', '#4AC78E', '#059669', '#065F46'],
    avatarShades: ['#E2EAE7', '#C6EEDB', '#A7E3C6', '#6EE7B7', '#34D399', '#059669', '#065F46'],
    accent: '#059669',
    tileBg: '#EBF1EF',
    tileBorder: '#C9D7D2'
  },
  dark: {
    card: '#09110E',
    border: '#1C2E27',
    text: '#E8EEF0',
    subtext: '#94A8A1',
    squares: ['#12211B', '#064E3B', '#047857', '#10B981', '#34D399'],
    avatarShades: ['#12211B', '#063B2C', '#064E3B', '#047857', '#059669', '#10B981', '#34D399'],
    accent: '#10B981',
    tileBg: '#0F1B16',
    tileBorder: '#233830'
  }
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

async function embedFont(text) {
  const uniqueChars = [...new Set(text + ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-_:()[]/@#%&+,!')].join('');
  const subset = await subsetFont(fontBuffer, uniqueChars, { targetFormat: 'woff2' });
  const b64 = subset.toString('base64');
  return `@font-face { font-family: 'JetBrains Mono'; src: url('data:font/woff2;base64,${b64}') format('woff2'); font-weight: 400; font-style: normal; }`;
}

function getIconPath(slug) {
  if (!slug) return null;
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1).toLowerCase();
  const icon = simpleIcons[key];
  if (icon) return icon.path;
  // fallback simple square-grid icon
  return 'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z';
}

// 5x7 pixel font for header name
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  f: ['00110', '01001', '01000', '11100', '01000', '01000', '01000'],
  m: ['00000', '00000', '11010', '10101', '10101', '10001', '10001'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100']
};

async function loadAvatarGrid() {
  const candidates = ['avatar.jpg', 'avatar.png', 'avatar.webp'].map((f) => path.join(__dirname, f));
  let avatarPath = null;
  for (const c of candidates) {
    try {
      await fs.access(c);
      avatarPath = c;
      break;
    } catch {}
  }
  if (!avatarPath) {
    return Array.from({ length: 40 }, () => Array(40).fill(0));
  }
  try {
    const { data } = await sharp(avatarPath)
      .flatten({ background: '#ffffff' })
      .trim()
      .resize(40, 40, { fit: 'contain', background: '#ffffff' })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const grid = [];
    for (let y = 0; y < 40; y++) {
      const row = [];
      for (let x = 0; x < 40; x++) {
        const val = data[y * 40 + x]; // 0 (black) .. 255 (white)
        // Map brightness to 0..6 (0 = background/empty, 6 = darkest/most prominent)
        const level = Math.min(6, Math.max(0, Math.floor(((255 - val) / 255) * 6.99)));
        row.push(level);
      }
      grid.push(row);
    }
    return grid;
  } catch {
    return Array.from({ length: 40 }, (_, y) =>
      Array.from({ length: 40 }, (_, x) => {
        const dx = x - 20;
        const dy = y - 18;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 11) return Math.min(6, Math.max(1, Math.round(6 - dist / 2.2)));
        if (y > 29 && Math.abs(dx) < 13) return 3;
        return 0;
      })
    );
  }
}

function getStatsData() {
  if (githubData?.stats) {
    return githubData.stats;
  }
  return {
    commits: 428,
    prs: 34,
    issues: 19,
    stars: 87,
    repos: 16,
    followers: 42
  };
}

function getLanguagesData() {
  if (githubData?.languages?.length) {
    const total = githubData.languages.reduce((s, l) => s + l.size, 0) || 1;
    const top = githubData.languages.slice(0, 5);
    let used = 0;
    const items = top.map((l, idx) => {
      const pct = idx === top.length - 1 ? Math.max(1, 100 - used) : Math.max(1, Math.round((l.size / total) * 100));
      used += pct;
      return { name: l.name, pct };
    });
    return items;
  }
  return [
    { name: 'JavaScript', pct: 42 },
    { name: 'TypeScript', pct: 24 },
    { name: 'CSS', pct: 16 },
    { name: 'PHP', pct: 11 },
    { name: 'HTML', pct: 7 }
  ];
}

function getStreakData() {
  if (githubData?.calendar?.weeks?.length) {
    const weeks = githubData.calendar.weeks.slice(-52);
    const days = weeks.flatMap((w) => w.contributionDays);
    let longest = 0;
    let current = 0;
    let longestStart = '';
    let longestEnd = '';
    let tempStart = '';
    let tempCount = 0;
    for (const d of days) {
      if (d.contributionCount > 0) {
        if (tempCount === 0) tempStart = d.date;
        tempCount++;
        if (tempCount > longest) {
          longest = tempCount;
          longestStart = tempStart;
          longestEnd = d.date;
        }
      } else {
        tempCount = 0;
      }
    }
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].contributionCount > 0) current++;
      else break;
    }
    return {
      total: githubData.calendar.totalContributions,
      current,
      longest,
      longestRange: longestStart && longestEnd ? `${longestStart} → ${longestEnd}` : '—',
      weeks: weeks.map((w) =>
        w.contributionDays.map((d) => {
          const lvl =
            d.contributionLevel === 'NONE'
              ? 0
              : d.contributionLevel === 'FIRST_QUARTILE'
              ? 1
              : d.contributionLevel === 'SECOND_QUARTILE'
              ? 2
              : d.contributionLevel === 'THIRD_QUARTILE'
              ? 3
              : 4;
          return { level: lvl, date: d.date, count: d.contributionCount };
        })
      )
    };
  }
  // Sample 52x7 calendar
  const weeks = [];
  for (let w = 0; w < 52; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const isStreak = w >= 22 && w <= 26;
      const lvl = isStreak ? 4 : ((w * 7 + d) % 5 === 0 ? 0 : ((w + d) % 4) + 1);
      col.push({ level: lvl, date: `2026-W${w + 1}`, count: lvl * 2 });
    }
    weeks.push(col);
  }
  return {
    total: 612,
    current: 14,
    longest: 35,
    longestRange: '2026-06-01 → 2026-07-05',
    weeks
  };
}

function wrapSvg(width, height, fontCss, extraCss, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    * { font-family: 'JetBrains Mono', monospace; box-sizing: border-box; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>
  ${body}
</svg>`;
}

async function renderHeader(themeName, avatarGrid) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 420;
  const name = (config.headerName || 'Alf5mDev').slice(0, 8);
  const textForFont = `${name} ${config.role} ${config.location}`;
  const fontCss = await embedFont(textForFont);

  // Left: 40x40 avatar grid
  const cell = 8;
  const gap = 1;
  const startX = 48;
  const startY = 30;
  let avatarRects = '';
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const lvl = avatarGrid[y][x];
      const fill = lvl === 0 ? t.squares[0] : t.avatarShades[lvl];
      const delay = ((x + y) * 0.025).toFixed(2);
      avatarRects += `<rect x="${startX + x * (cell + gap)}" y="${startY + y * (cell + gap)}" width="${cell}" height="${cell}" rx="2" fill="${fill}" class="sq" style="animation-delay:${delay}s"/>`;
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const gridCols = name.length * 6 - 1;
  const gridRows = 7;
  const pCell = 13;
  const pGap = 3;
  const nameStartX = 460;
  const nameStartY = 85;
  let nameRects = '';

  for (let c = 0; c < name.length; c++) {
    const ch = PIXEL_FONT[name[c]] || PIXEL_FONT[name[c].toUpperCase()] || PIXEL_FONT['A'];
    for (let r = 0; r < gridRows; r++) {
      for (let bit = 0; bit < 5; bit++) {
        const colIdx = c * 6 + bit;
        const on = ch[r][bit] === '1';
        const px = nameStartX + colIdx * (pCell + pGap);
        const py = nameStartY + r * (pCell + pGap);
        const bgLvl = (colIdx * 3 + r * 5) % 2 === 0 ? 0 : 1;
        const delay = (colIdx * 0.04).toFixed(2);
        if (on) {
          nameRects += `<rect x="${px}" y="${py}" width="${pCell}" height="${pCell}" rx="3" fill="${t.accent}" class="name-sq" style="animation-delay:${delay}s"/>`;
        } else {
          nameRects += `<rect x="${px}" y="${py}" width="${pCell}" height="${pCell}" rx="3" fill="${t.squares[bgLvl]}" opacity="0.55"/>`;
        }
      }
    }
  }

  const extraCss = `
    @keyframes popIn {
      0%, 4% { opacity: 0.15; transform: scale(0.75); }
      14%, 82% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0.15; transform: scale(0.75); }
    }
    @keyframes nameLight {
      0%, 8% { opacity: 0.2; fill: ${t.squares[1]}; }
      20%, 82% { opacity: 1; fill: ${t.accent}; }
      92%, 100% { opacity: 0.2; fill: ${t.squares[1]}; }
    }
    .sq { animation: popIn 12s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .name-sq { animation: nameLight 12s ease-in-out infinite; }
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    ${avatarRects}
    ${nameRects}
    <text x="${nameStartX}" y="265" font-size="22" font-weight="600" fill="${t.text}">${esc(config.role)}</text>
    <text x="${nameStartX}" y="310" font-size="18" fill="${t.subtext}">📍 ${esc(config.location)}  ·  @${esc(config.username)}</text>
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderAbout(themeName) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 260;
  const commits = config.about || [];
  const textForFont = 'git log --graph --oneline (HEAD -> main) ' + commits.map((c) => `${shortHash(c.message)} ${c.message} ${c.date}`).join(' ');
  const fontCss = await embedFont(textForFont);

  let rows = '';
  commits.forEach((c, i) => {
    const y = 92 + i * 38;
    const delay = (i * 0.35).toFixed(2);
    const hash = shortHash(c.message);
    const headTag = i === 0 ? ` <tspan fill="${t.accent}">(HEAD -&gt; main)</tspan>` : '';
    rows += `
      <g class="commit" style="animation-delay:${delay}s">
        <rect x="44" y="${y - 11}" width="12" height="12" rx="3" fill="${i === 0 ? t.accent : t.squares[3]}"/>
        <text x="74" y="${y}" font-size="16" fill="${t.subtext}">${hash}</text>
        <text x="165" y="${y}" font-size="16" fill="${t.text}">${esc(c.message)}${headTag}</text>
        <text x="${W - 44}" y="${y}" font-size="14" fill="${t.subtext}" text-anchor="end">${esc(c.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes drawLine {
      0%, 5% { stroke-dashoffset: 160; }
      25%, 82% { stroke-dashoffset: 0; }
      92%, 100% { stroke-dashoffset: 160; }
    }
    @keyframes fadeRow {
      0%, 5% { opacity: 0; transform: translateX(-8px); }
      18%, 82% { opacity: 1; transform: translateX(0); }
      92%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .branch-line { stroke-dasharray: 160; animation: drawLine 12s ease-in-out infinite; }
    .commit { animation: fadeRow 12s ease-in-out infinite; }
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="44" y="46" font-size="16" fill="${t.subtext}">$ git log --graph --oneline</text>
    <line x1="50" y1="86" x2="50" y2="${92 + (commits.length - 1) * 38}" stroke="${t.border}" stroke-width="3" class="branch-line"/>
    ${rows}
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderStack(themeName) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 310;
  const stack = (config.stack || []).slice(0, 16);
  const textForFont = 'STACK ' + stack.map((s) => s.name).join(' ');
  const fontCss = await embedFont(textForFont);

  const cols = 8;
  const tileW = 136;
  const tileH = 104;
  const gapX = 16;
  const gapY = 16;
  const startX = 40;
  const startY = 66;

  let tiles = '';
  stack.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (i * 0.12).toFixed(2);
    const iconPath = getIconPath(item.icon);

    tiles += `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${t.tileBg}" stroke="${t.tileBorder}" stroke-width="1.5"/>
        <svg x="${x + tileW / 2 - 16}" y="${y + 20}" width="32" height="32" viewBox="0 0 24 24">
          <path d="${iconPath}" fill="${t.accent}"/>
        </svg>
        <text x="${x + tileW / 2}" y="${y + 80}" font-size="14" fill="${t.text}" text-anchor="middle">${esc(item.name)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes flipIn {
      0%, 5% { opacity: 0; transform: scaleY(0.2); }
      18%, 82% { opacity: 1; transform: scaleY(1); }
      92%, 100% { opacity: 0; transform: scaleY(0.2); }
    }
    .tile { animation: flipIn 12s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="40" y="42" font-size="16" fill="${t.subtext}">STACK</text>
    ${tiles}
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderStats(themeName) {
  const t = THEMES[themeName];
  const W = 630;
  const H = 320;
  const stats = getStatsData();
  const items = [
    { label: 'Commits', value: stats.commits },
    { label: 'PRs', value: stats.prs },
    { label: 'Issues', value: stats.issues },
    { label: 'Stars', value: stats.stars },
    { label: 'Repos', value: stats.repos }
  ];
  const textForFont = 'STATS Sample data ' + items.map((i) => `${i.label} ${i.value}`).join(' ');
  const fontCss = await embedFont(textForFont);

  const maxBlocks = 10;
  const blockW = 68;
  const blockH = 14;
  const blockGap = 4;
  const baseY = 260;
  const startX = 64;
  const colGap = 112;

  let towers = '';
  items.forEach((item, idx) => {
    const x = startX + idx * colGap;
    // Log scale so small numbers still show
    const blocks = Math.max(1, Math.min(maxBlocks, Math.round(Math.log10(Math.max(1, item.value) + 1) * 3.3)));
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.floor((b / maxBlocks) * 4) + 1);
      const delay = (idx * 0.15 + b * 0.08).toFixed(2);
      towers += `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${t.squares[shadeIdx]}" class="blk" style="animation-delay:${delay}s"/>`;
    }
    const topY = baseY - blocks * (blockH + blockGap) - 10;
    towers += `<text x="${x + blockW / 2}" y="${topY}" font-size="16" font-weight="600" fill="${t.text}" text-anchor="middle">${item.value}</text>`;
    towers += `<text x="${x + blockW / 2}" y="290" font-size="14" fill="${t.subtext}" text-anchor="middle">${item.label}</text>`;
  });

  const extraCss = `
    @keyframes dropIn {
      0%, 5% { opacity: 0; transform: translateY(-18px); }
      18%, 82% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(-18px); }
    }
    .blk { animation: dropIn 12s ease-out infinite; }
  `;

  const sampleLabel = isSampleData ? `<text x="${W - 28}" y="40" font-size="12" fill="${t.subtext}" text-anchor="end">Sample data</text>` : '';

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="32" y="40" font-size="16" fill="${t.subtext}">STATS</text>
    ${sampleLabel}
    ${towers}
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderLanguages(themeName) {
  const t = THEMES[themeName];
  const W = 630;
  const H = 320;
  const langs = getLanguagesData();
  const textForFont = 'LANGUAGES Sample data % ' + langs.map((l) => `${l.name} ${l.pct}`).join(' ');
  const fontCss = await embedFont(textForFont);

  // Build 100 squares
  const sqColors = [];
  langs.forEach((l, idx) => {
    const color = t.squares[4 - (idx % 4)];
    for (let i = 0; i < l.pct && sqColors.length < 100; i++) {
      sqColors.push(color);
    }
  });
  while (sqColors.length < 100) sqColors.push(t.squares[0]);

  const cell = 18;
  const gap = 4;
  const startX = 36;
  const startY = 66;
  let grid = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (i * 0.025).toFixed(2);
    grid += `<rect x="${startX + c * (cell + gap)}" y="${startY + r * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="${sqColors[i]}" class="lsq" style="animation-delay:${delay}s"/>`;
  }

  let legend = '';
  langs.forEach((l, idx) => {
    const color = t.squares[4 - (idx % 4)];
    const y = 90 + idx * 40;
    legend += `
      <rect x="295" y="${y - 12}" width="14" height="14" rx="3" fill="${color}"/>
      <text x="320" y="${y}" font-size="16" fill="${t.text}">${esc(l.name)}</text>
      <text x="${W - 36}" y="${y}" font-size="16" fill="${t.subtext}" text-anchor="end">${l.pct}%</text>
    `;
  });

  const extraCss = `
    @keyframes fillSq {
      0%, 5% { opacity: 0.15; }
      18%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.15; }
    }
    .lsq { animation: fillSq 12s ease-in-out infinite; }
  `;

  const sampleLabel = isSampleData ? `<text x="${W - 28}" y="40" font-size="12" fill="${t.subtext}" text-anchor="end">Sample data</text>` : '';

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="36" y="40" font-size="16" fill="${t.subtext}">LANGUAGES</text>
    ${sampleLabel}
    ${grid}
    ${legend}
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderStreak(themeName) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 280;
  const streak = getStreakData();
  const textForFont = `STREAK Sample data Total Current Longest ${streak.total} ${streak.current} ${streak.longest} ${streak.longestRange} days`;
  const fontCss = await embedFont(textForFont);

  const cell = 13;
  const gap = 3;
  const startX = 40;
  const startY = 72;
  let cal = '';

  streak.weeks.forEach((week, w) => {
    week.forEach((day, d) => {
      const fill = t.squares[day.level] || t.squares[0];
      const delay = (w * 0.03 + d * 0.02).toFixed(2);
      cal += `<rect x="${startX + w * (cell + gap)}" y="${startY + d * (cell + gap)}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}" class="csq" style="animation-delay:${delay}s"/>`;
    });
  });

  const statsX = 910;
  const sampleLabel = isSampleData ? `<text x="${W - 40}" y="42" font-size="12" fill="${t.subtext}" text-anchor="end">Sample data</text>` : '';

  const extraCss = `
    @keyframes calPop {
      0%, 5% { opacity: 0.2; }
      20%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.2; }
    }
    .csq { animation: calPop 12s ease-in-out infinite; }
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="40" y="42" font-size="16" fill="${t.subtext}">STREAK</text>
    ${sampleLabel}
    ${cal}
    <text x="${statsX}" y="95" font-size="14" fill="${t.subtext}">Total contributions</text>
    <text x="${statsX}" y="122" font-size="24" font-weight="600" fill="${t.text}">${streak.total}</text>
    <text x="${statsX}" y="162" font-size="14" fill="${t.subtext}">Current streak</text>
    <text x="${statsX}" y="188" font-size="22" font-weight="600" fill="${t.text}">${streak.current} days</text>
    <text x="${statsX}" y="226" font-size="14" fill="${t.subtext}">Longest streak (${esc(streak.longestRange)})</text>
    <text x="${statsX}" y="252" font-size="22" font-weight="600" fill="${t.accent}">${streak.longest} days</text>
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderProjectsHeading(themeName) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 68;
  const fontCss = await embedFont('PROJECTS Selected repositories');
  const body = `
    <rect width="${W}" height="${H}" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <rect x="28" y="25" width="16" height="16" rx="3" fill="${t.accent}"/>
    <text x="58" y="40" font-size="18" font-weight="600" fill="${t.text}">PROJECTS</text>
    <text x="${W - 28}" y="40" font-size="14" fill="${t.subtext}" text-anchor="end">Selected repositories</text>
  `;
  return wrapSvg(W, H, fontCss, '', body);
}

async function renderProjectCard(themeName, proj, idx) {
  const t = THEMES[themeName];
  const W = 630;
  const H = 190;
  const textForFont = `${proj.name} ${proj.description} ${proj.language} ${(proj.tags || []).join(' ')}`;
  const fontCss = await embedFont(textForFont);

  let tagsSvg = '';
  let tx = 32;
  (proj.tags || []).slice(0, 3).forEach((tag) => {
    const tw = tag.length * 9 + 20;
    tagsSvg += `
      <rect x="${tx}" y="138" width="${tw}" height="26" rx="6" fill="${t.tileBg}" stroke="${t.tileBorder}"/>
      <text x="${tx + tw / 2}" y="156" font-size="12" fill="${t.subtext}" text-anchor="middle">${esc(tag)}</text>
    `;
    tx += tw + 10;
  });

  const extraCss = `
    @keyframes cardPulse {
      0%, 5% { opacity: 0.35; }
      18%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.35; }
    }
    .pcard { animation: cardPulse 12s ease-in-out infinite; animation-delay: ${(idx * 0.2).toFixed(2)}s; }
  `;

  const body = `
    <g class="pcard">
      <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
      <rect x="32" y="30" width="12" height="12" rx="3" fill="${t.accent}"/>
      <text x="54" y="42" font-size="18" font-weight="600" fill="${t.text}">${esc(proj.name)}</text>
      <text x="${W - 32}" y="42" font-size="14" fill="${t.subtext}" text-anchor="end">● ${esc(proj.language)}</text>
      <text x="32" y="88" font-size="14" fill="${t.subtext}">${esc(proj.description.slice(0, 62))}</text>
      ${tagsSvg}
    </g>
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderLinkCard(themeName, link, idx) {
  const t = THEMES[themeName];
  const W = 305;
  const H = 96;
  const textForFont = `${link.label} ${link.handle}`;
  const fontCss = await embedFont(textForFont);
  const iconPath = getIconPath(link.icon);

  const extraCss = `
    @keyframes linkIn {
      0%, 5% { opacity: 0.3; }
      18%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.3; }
    }
    .lcard { animation: linkIn 12s ease-in-out infinite; animation-delay: ${(idx * 0.15).toFixed(2)}s; }
  `;

  const body = `
    <g class="lcard">
      <rect width="${W}" height="${H}" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
      <svg x="24" y="32" width="32" height="32" viewBox="0 0 24 24">
        <path d="${iconPath}" fill="${t.accent}"/>
      </svg>
      <text x="72" y="44" font-size="16" font-weight="600" fill="${t.text}">${esc(link.label)}</text>
      <text x="72" y="68" font-size="13" fill="${t.subtext}">${esc(link.handle)}</text>
    </g>
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

async function renderFooter(themeName) {
  const t = THEMES[themeName];
  const W = 1280;
  const H = 110;
  const fontCss = await embedFont('$ git push origin main Everything up-to-date');

  const count = 40;
  const cell = 14;
  const gap = 4;
  const startX = 360;
  let bar = '';
  for (let i = 0; i < count; i++) {
    const delay = (i * 0.05).toFixed(2);
    bar += `<rect x="${startX + i * (cell + gap)}" y="46" width="${cell}" height="${cell}" rx="3" fill="${t.accent}" class="fbar" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    @keyframes barFill {
      0%, 5% { opacity: 0.15; }
      25%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.15; }
    }
    .fbar { animation: barFill 12s ease-in-out infinite; }
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
    <text x="36" y="60" font-size="16" fill="${t.text}">$ git push origin main</text>
    ${bar}
    <text x="${W - 36}" y="60" font-size="15" fill="${t.subtext}" text-anchor="end">Everything up-to-date</text>
  `;

  return wrapSvg(W, H, fontCss, extraCss, body);
}

function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}" />
</picture>`;
}

await fs.mkdir(cardsDir, { recursive: true });
const avatarGrid = await loadAvatarGrid();

const projects = (config.projects || []).slice(0, 4);
const links = (config.links || []).slice(0, 4);

for (const theme of ['light', 'dark']) {
  await fs.writeFile(path.join(cardsDir, `header-${theme}.svg`), await renderHeader(theme, avatarGrid));
  await fs.writeFile(path.join(cardsDir, `about-${theme}.svg`), await renderAbout(theme));
  await fs.writeFile(path.join(cardsDir, `stack-${theme}.svg`), await renderStack(theme));
  await fs.writeFile(path.join(cardsDir, `stats-${theme}.svg`), await renderStats(theme));
  await fs.writeFile(path.join(cardsDir, `languages-${theme}.svg`), await renderLanguages(theme));
  await fs.writeFile(path.join(cardsDir, `streak-${theme}.svg`), await renderStreak(theme));
  await fs.writeFile(path.join(cardsDir, `projects-heading-${theme}.svg`), await renderProjectsHeading(theme));
  for (let i = 0; i < projects.length; i++) {
    await fs.writeFile(path.join(cardsDir, `project-${i}-${theme}.svg`), await renderProjectCard(theme, projects[i], i));
  }
  for (let i = 0; i < links.length; i++) {
    await fs.writeFile(path.join(cardsDir, `link-${i}-${theme}.svg`), await renderLinkCard(theme, links[i], i));
  }
  await fs.writeFile(path.join(cardsDir, `footer-${theme}.svg`), await renderFooter(theme));
}

const readme = `<div align="center">

${pictureTag('header', `${config.fullName} (${config.headerName}) — ${config.role}`, '100%')}

${pictureTag('about', 'Git log about me', '100%')}

${pictureTag('stack', 'Tech stack and tools', '100%')}

${pictureTag('stats', 'GitHub stats', '49%')}
${pictureTag('languages', 'Top languages', '49%')}

${pictureTag('streak', 'Contribution streak', '100%')}

${pictureTag('projects-heading', 'Selected projects', '100%')}

${projects.map((p, i) => `<a href="${p.url}">${pictureTag(`project-${i}`, p.name, '49%')}</a>`).join('\n')}

${links.map((l, i) => `<a href="${l.url}">${pictureTag(`link-${i}`, l.label, '23%')}</a>`).join('\n')}

${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;

await fs.writeFile(path.join(rootDir, 'README.md'), readme);

const previewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(config.headerName)} — GitHub Profile Preview</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; transition: background 0.2s, color 0.2s; }
  body.dark { background: #0d1117; color: #f0f6fc; }
  body.light { background: #ffffff; color: #1f2328; }
  .toolbar { position: sticky; top: 0; z-index: 10; padding: 12px 20px; display: flex; gap: 12px; align-items: center; border-bottom: 1px solid rgba(128,128,128,0.25); backdrop-filter: blur(8px); }
  button { padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(128,128,128,0.35); background: transparent; color: inherit; cursor: pointer; font-weight: 600; }
  .container { max-width: 896px; margin: 24px auto; padding: 0 16px; display: flex; flex-direction: column; gap: 12px; }
  .row { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; }
  .full { width: 100%; height: auto; display: block; }
  .half { width: 49%; height: auto; display: block; }
  .quarter { width: 23%; height: auto; display: block; }
</style>
</head>
<body class="dark">
  <div class="toolbar">
    <strong>GitHub Profile README Preview (896px)</strong>
    <button onclick="setTheme('dark')">Dark Mode</button>
    <button onclick="setTheme('light')">Light Mode</button>
  </div>
  <div class="container" id="cards"></div>
  <script>
    const projects = ${JSON.stringify(projects)};
    const links = ${JSON.stringify(links)};
    function setTheme(t) {
      document.body.className = t;
      const el = document.getElementById('cards');
      el.innerHTML = \`
        <img class="full" src="profile/cards/header-\${t}.svg" />
        <img class="full" src="profile/cards/about-\${t}.svg" />
        <img class="full" src="profile/cards/stack-\${t}.svg" />
        <div class="row">
          <img class="half" src="profile/cards/stats-\${t}.svg" />
          <img class="half" src="profile/cards/languages-\${t}.svg" />
        </div>
        <img class="full" src="profile/cards/streak-\${t}.svg" />
        <img class="full" src="profile/cards/projects-heading-\${t}.svg" />
        <div class="row">
          \${projects.map((p, i) => \`<a class="half" href="\${p.url}" target="_blank"><img class="full" src="profile/cards/project-\${i}-\${t}.svg" /></a>\`).join('')}
        </div>
        <div class="row">
          \${links.map((l, i) => \`<a class="quarter" href="\${l.url}" target="_blank"><img class="full" src="profile/cards/link-\${i}-\${t}.svg" /></a>\`).join('')}
        </div>
        <img class="full" src="profile/cards/footer-\${t}.svg" />
      \`;
    }
    setTheme('dark');
  </script>
</body>
</html>`;

await fs.writeFile(path.join(rootDir, 'preview.html'), previewHtml);
console.log('Rendered all SVG cards, README.md, and preview.html successfully.');
