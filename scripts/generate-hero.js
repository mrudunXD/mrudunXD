// Generates animated halftone dot-matrix hero SVGs (dark & light) for GitHub READMEs.
// Uses headless Chrome + Google Fonts (Archivo) to sample exact glyph coverage on canvas.
//
// Usage:
//   node scripts/generate-hero.js

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME =
  process.env.CHROME ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => fs.existsSync(p));

const CONFIG = {
  fullName: 'Mrudun Samant',
  lines: [
    { text: 'MRUDUN', indent: 0 },
    { text: 'SAMANT', indent: 0.32 },
  ],
  topLeft: 'PERSONAL HUB',
  topRight: 'GITHUB.COM/MRUDUNXD',
  tagline: ['curious enough to make', 'things happen'],
  labels: ['MIT-WPU // CSE', 'SYSTEMS · WEB · AI', '3X CTF WINNER'],
  accentColor: '#7D8DFF',
  cel: 4.6,
  lineHeight: 112,
  lineSpacing: 0.84,
  fontWeight: 800,
  fontStretch: 'condensed',
  groups: 16,
};

const OUT_DIR = path.join(__dirname, '..', 'assets');

const PAGE_HTML = `<!doctype html>
<html>
<head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
</head>
<body>
<script>
const r1 = (v) => Math.round(v * 10) / 10;

window.sampleText = async (cfg) => {
  await document.fonts.load(cfg.fontWeight + ' 100px "Archivo"');
  await document.fonts.ready;

  const F = 400;
  const pad = 80;
  const big = document.createElement('canvas');
  const larg = 4800;
  const alt = pad * 2 + F * cfg.lines.length;
  big.width = larg;
  big.height = alt;

  const g = big.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  g.font = cfg.fontWeight + ' ' + F + 'px "Archivo", sans-serif';
  if ('fontStretch' in g) g.fontStretch = cfg.fontStretch || 'normal';

  const widths = [];
  cfg.lines.forEach((ln, i) => {
    const x = pad + (ln.indent || 0) * F;
    g.fillText(ln.text, x, pad + F * 0.8 + i * F * cfg.lineSpacing);
    widths.push({ x0: x, x1: x + g.measureText(ln.text).width });
  });

  const d = g.getImageData(0, 0, larg, alt).data;
  let x0 = larg, x1 = 0, y0 = alt, y1 = 0;
  for (let y = 0; y < alt; y += 2) {
    for (let x = 0; x < larg; x += 2) {
      if (d[(y * larg + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }

  const k = (cfg.lineHeight * cfg.lines.length) / (y1 - y0);
  const W = (x1 - x0) * k;
  const H = (y1 - y0) * k;
  const cel = cfg.cel;
  const cols = Math.ceil(W / cel);
  const rows = Math.ceil(H / cel);

  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const o = off.getContext('2d', { willReadFrequently: true });
  o.imageSmoothingQuality = 'high';
  o.drawImage(big, x0, y0, x1 - x0, y1 - y0, 0, 0, (x1 - x0) * k / cel, (y1 - y0) * k / cel);

  const od = o.getImageData(0, 0, cols, rows).data;
  const pts = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = od[(y * cols + x) * 4 + 3] / 255;
      if (a < 0.1) continue;
      pts.push([
        r1(cel / 2 + x * cel),
        r1(cel / 2 + y * cel),
        Math.round(a * 100) / 100,
      ]);
    }
  }

  const fim = widths.map((l) => r1((l.x1 - x0) * k));
  return { w: r1(W), h: r1(H), cel, pts, fim };
};
</script>
</body>
</html>`;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSvg(dados, theme) {
  const isDark = theme === 'dark';
  const colors = isDark
    ? { muted: '#9A9CA3', text: '#E8E9EC', line: '#2A2C33', dots: '#E8E9EC' }
    : { muted: '#5B5B60', text: '#0E0E0F', line: '#DCDCD6', dots: '#0E0E0F' };

  const rand = mulberry32(42);
  const numGroups = CONFIG.groups;
  const buckets = Array.from({ length: numGroups }, () => []);

  for (const [cx, cy, a] of dados.pts) {
    const r = (dados.cel * 0.56 * a).toFixed(2);
    const idx = Math.floor(rand() * numGroups);
    buckets[idx].push(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`);
  }

  let animCss = '@keyframes shimmer{0%,100%{opacity:1}50%{opacity:.58}}';
  for (let i = 0; i < numGroups; i++) {
    const dx = Math.round((rand() - 0.5) * 480);
    const dy = Math.round((rand() - 0.5) * 240);
    const delay = (0.02 + rand() * 0.46).toFixed(2);
    const sDelay = (2.2 + (i % 6) * 0.45).toFixed(2);
    animCss += `@keyframes h${i}{from{transform:translate(${dx}px,${dy}px);opacity:0}to{transform:none;opacity:1}}`;
    animCss += `.h${i}{animation:h${i} 1.6s cubic-bezier(.2,.7,.1,1) ${delay}s both, shimmer 4.2s ease-in-out ${sDelay}s infinite}`;
  }
  animCss += `@media (prefers-reduced-motion: reduce){[class^="h"]{animation:none!important}}`;

  const groupsSvg = buckets
    .map((circles, i) => `<g class="h${i}">${circles.join('')}</g>`)
    .join('');

  const squareX = (dados.fim[dados.fim.length - 1] + 8).toFixed(1);
  const squareY = Math.max(0, dados.h - 19).toFixed(1);

  // Fit name + accent square within x=20..610 (590px available before tagline at x=634)
  const totalNameW = dados.fim[dados.fim.length - 1] + 28;
  const scale = Math.min(1.12, 590 / Math.max(dados.w, totalNameW));
  const yOffset = Math.round(58 + ((1 - Math.min(1, scale)) * dados.h) / 2);

  const taglineSvg = CONFIG.tagline
    .map((line, i) => `<text x="634" y="${152 + i * 37}" class="t">${escapeXml(line)}</text>`)
    .join('');
  const labelsSvg = CONFIG.labels
    .map((line, i) => `<text x="634" y="${234 + i * 20}" class="k">${escapeXml(line)}</text>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 330" width="1000" height="330" role="img" aria-label="${escapeXml(CONFIG.fullName)}, ${escapeXml(CONFIG.tagline.join(' '))}.">
  <title>${escapeXml(CONFIG.fullName)}</title>
  <style>
    .m { font-family: 'Cascadia Mono','JetBrains Mono',Consolas,'SF Mono','Roboto Mono',monospace; font-size: 11px; letter-spacing: 2.4px; fill: ${colors.muted}; }
    .t { font-family: 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 30px; font-weight: 600; fill: ${colors.text}; letter-spacing: -.4px; }
    .k { font-family: 'Cascadia Mono','JetBrains Mono',Consolas,'SF Mono','Roboto Mono',monospace; font-size: 12px; letter-spacing: 2.2px; fill: ${colors.muted}; }
    .f { animation: fi 1s ease 1.4s both; }
    .q { transform-box: fill-box; transform-origin: center; animation: pq .7s cubic-bezier(.3,1.6,.5,1) 1.5s both; }
    @keyframes fi { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @keyframes pq { from { transform: scale(0); } to { transform: scale(1); } }
    ${animCss}
  </style>
  <text x="20" y="26" class="m">${escapeXml(CONFIG.topLeft)}</text>
  <text x="980" y="26" class="m" text-anchor="end">${escapeXml(CONFIG.topRight)}</text>
  <path d="M0 40 H1000" stroke="${colors.line}" stroke-width="1"/>
  <g transform="translate(20 ${yOffset}) scale(${scale.toFixed(4)})" fill="${colors.dots}">
    ${groupsSvg}
    <rect class="q" x="${squareX}" y="${squareY}" width="20" height="20" fill="${CONFIG.accentColor}"/>
  </g>
  <g class="f">${taglineSvg}${labelsSvg}</g>
</svg>
`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (u) =>
  new Promise((res, rej) =>
    http
      .get(u, (r) => {
        let d = '';
        r.on('data', (c) => (d += c));
        r.on('end', () => {
          try {
            res(JSON.parse(d));
          } catch (e) {
            rej(e);
          }
        });
      })
      .on('error', rej)
  );

(async () => {
  if (!CHROME) {
    throw new Error('Chrome/Edge executable not found. Set CHROME env var.');
  }

  const port = 9500 + Math.floor(Math.random() * 400);
  const udd = path.join(require('os').tmpdir(), 'gera-hero-' + port);
  const chrome = spawn(
    CHROME,
    ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + udd, 'about:blank'],
    { stdio: 'ignore' }
  );

  try {
    let list;
    for (let i = 0; i < 60; i++) {
      try {
        list = await getJSON('http://127.0.0.1:' + port + '/json');
        if (Array.isArray(list) && list.find((t) => t.type === 'page')) break;
      } catch (e) {
        await sleep(200);
      }
    }
    const pageTarget = list && list.find((t) => t.type === 'page');
    if (!pageTarget) throw new Error('Could not connect to headless Chrome DevTools.');

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', reject);
    });

    let id = 0;
    const pend = {};
    ws.addEventListener('message', (ev) => {
      const d = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
      if (d.id && pend[d.id]) {
        pend[d.id](d);
        delete pend[d.id];
      }
    });

    const send = (method, params = {}) =>
      new Promise((r) => {
        const i = ++id;
        pend[i] = r;
        ws.send(JSON.stringify({ id: i, method, params }));
      });

    await send('Page.enable');
    const frame = (await send('Page.getFrameTree')).result.frameTree.frame.id;
    await send('Page.setDocumentContent', { frameId: frame, html: PAGE_HTML });
    for (let i = 0; i < 40; i++) {
      const chk = await send('Runtime.evaluate', { expression: 'typeof window.sampleText', returnByValue: true });
      if (chk.result && chk.result.result && chk.result.result.value === 'function') break;
      await sleep(250);
    }

    const r = await send('Runtime.evaluate', {
      expression: 'sampleText(' + JSON.stringify(CONFIG) + ')',
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.result.exceptionDetails) {
      throw new Error(JSON.stringify(r.result.exceptionDetails));
    }

    const dados = r.result.result.value;
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUT_DIR, 'hero-dark.svg'), buildSvg(dados, 'dark'), 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, 'hero-light.svg'), buildSvg(dados, 'light'), 'utf8');
    console.log(
      'Generated %d halftone dots (w=%s, h=%s) -> %s',
      dados.pts.length,
      dados.w,
      dados.h,
      OUT_DIR
    );
    ws.close();
  } finally {
    chrome.kill();
    setTimeout(() => {
      try {
        fs.rmSync(udd, { recursive: true, force: true });
      } catch (e) {}
    }, 500);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
