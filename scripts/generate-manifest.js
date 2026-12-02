// Generates the unified Swiss-editorial + Unix man-page + Signal HUD SVG
// (assets/manifest-dark.svg & assets/manifest-light.svg) and matching
// social endpoint icon tiles (assets/social-*-{dark,light}.svg) for mrudunXD.
//
// Usage:
//   node scripts/generate-manifest.js

const https = require('https');
const fs = require('fs');
const path = require('path');

const USERNAME = process.env.GITHUB_USERNAME || 'mrudunXD';
const OUT_DIR = path.join(__dirname, '..', 'assets');

function fetchJSON(url) {
  const headers = { 'User-Agent': 'mrudunXD-profile-updater' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers }, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          if (res.statusCode >= 400) {
            return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          }
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

function getPalette(theme) {
  const dark = theme === 'dark';
  return {
    bg: dark ? '#0D1117' : '#FFFFFF',
    card: dark ? '#0D1117' : '#F6F8FA',
    line: dark ? '#262B36' : '#D0D7DE',
    faint: dark ? '#161B22' : '#F0F2F5',
    text: dark ? '#E6EDF3' : '#1F2328',
    body: dark ? '#9DA7B3' : '#57606A',
    muted: dark ? '#6E7681' : '#656D76',
    acc: dark ? '#7D8DFF' : '#5A67E8',
    green: dark ? '#3FB950' : '#1A7F37',
    cyan: dark ? '#56D4DD' : '#0969DA',
    amber: dark ? '#F7DF1E' : '#BF8700',
    coral: dark ? '#F778BA' : '#CF222E',
    scan: dark ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.02)',
  };
}

// 16x16 viewBox icon paths with authentic brand colors
const STACK_ICONS = [
  {
    name: 'Python',
    svg: () =>
      `<path fill="#3776AB" d="M7.9 1C4.6 1 4.8 2.4 4.8 2.4v1.5h3.2v.5H3.5S1 4.1 1 7.6s2.2 3.4 2.2 3.4h1.3V9.3s-.1-2.2 2.2-2.2h3.1s2.1 0 2.1-2V2.9S12.2 1 7.9 1zm-1.6 1.1a.6.6 0 1 1 0 1.2.6.6 0 0 1 0-1.2z"/><path fill="#FFD43B" d="M8.1 15c3.3 0 3.1-1.4 3.1-1.4v-1.5H8v-.5h4.5s2.5.3 2.5-3.2-2.2-3.4-2.2-3.4h-1.3v1.7s.1 2.2-2.2 2.2H6.2s-2.1 0-2.1 2v2.2S3.8 15 8.1 15zm1.6-1.1a.6.6 0 1 1 0-1.2.6.6 0 0 1 0 1.2z"/>`,
  },
  {
    name: 'C++',
    svg: () =>
      `<path fill="none" stroke="#659AD2" stroke-width="1.3" d="M8 1.3 13.8 4.6v6.8L8 14.7 2.2 11.4V4.6Z"/><path fill="none" stroke="#659AD2" stroke-width="1.3" stroke-linecap="round" d="M7.4 6.1a2.4 2.4 0 1 0 0 3.8M9.6 7.2v1.6M8.8 8h1.6M12 7.2v1.6M11.2 8h1.6"/>`,
  },
  {
    name: 'JavaScript',
    svg: (c) =>
      `<rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="none" stroke="${c.amber}" stroke-width="1.3"/><path fill="none" stroke="${c.amber}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" d="M6.4 6.5v4.1c0 .9-.5 1.3-1.2 1.3-.5 0-.8-.2-1-.5M11.7 7c-.3-.4-.8-.6-1.3-.6-.8 0-1.3.4-1.3 1 0 .7.6.9 1.4 1.2.9.3 1.4.6 1.4 1.4 0 .8-.7 1.3-1.6 1.3-.7 0-1.3-.3-1.7-.8"/>`,
  },
  {
    name: 'React',
    svg: () =>
      `<circle cx="8" cy="8" r="1.4" fill="#61DAFB"/><g fill="none" stroke="#61DAFB" stroke-width="1.1"><ellipse cx="8" cy="8" rx="6.5" ry="2.5"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5" transform="rotate(60 8 8)"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5" transform="rotate(120 8 8)"/></g>`,
  },
  {
    name: 'Docker',
    svg: () =>
      `<g fill="#2496ED"><rect x="4.5" y="3.5" width="2" height="1.8" rx=".3"/><rect x="7" y="3.5" width="2" height="1.8" rx=".3"/><rect x="2" y="5.8" width="2" height="1.8" rx=".3"/><rect x="4.5" y="5.8" width="2" height="1.8" rx=".3"/><rect x="7" y="5.8" width="2" height="1.8" rx=".3"/><rect x="9.5" y="5.8" width="2" height="1.8" rx=".3"/><path d="M1 8.4h11.3c.7 0 1.4-.3 1.9-.9.2.6.1 1.4-.3 2-.9 1.6-2.9 3-6.2 3-4.3 0-6.7-1.9-6.7-4.1z"/></g>`,
  },
];

function renderManifest(stats, theme) {
  const c = getPalette(theme);

  const stackOffsets = [148, 222, 276, 382, 448];
  const stackRow = STACK_ICONS.map((item, i) => {
    const x = stackOffsets[i];
    return `<g transform="translate(${x} 265)">
      <svg x="0" y="0" width="15" height="15" viewBox="0 0 16 16">${item.svg(c)}</svg>
      <text x="20" y="12" class="mono val">${item.name}</text>
    </g>`;
  }).join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" width="1000" height="560" role="img" aria-label="MRUDUN(1) manual page and architecture HUD">
  <title>MRUDUN(1) — ${USERNAME}</title>
  <defs>
    <pattern id="grid-${theme}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${c.faint}" stroke-width="1" />
    </pattern>
    <pattern id="scan-${theme}" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="${c.scan}" />
    </pattern>
    <linearGradient id="wave-grad-${theme}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${c.acc}" />
      <stop offset="50%" stop-color="${c.cyan}" />
      <stop offset="100%" stop-color="${c.green}" />
    </linearGradient>
  </defs>

  <style>
    .mono { font-family: 'Cascadia Mono','JetBrains Mono',Consolas,'SF Mono',monospace; }
    .sans { font-family: 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif; }
    .hdr { font-size: 11px; letter-spacing: 2.2px; fill: ${c.muted}; }
    .sec { font-size: 11px; font-weight: 700; letter-spacing: 2.2px; fill: ${c.acc}; }
    .txt { font-size: 13px; fill: ${c.text}; }
    .body { font-size: 13px; fill: ${c.body}; }
    .key { font-size: 12px; fill: ${c.muted}; letter-spacing: 1px; }
    .val { font-size: 12px; fill: ${c.text}; }
    .node-lbl { font-size: 10px; letter-spacing: 1.6px; fill: ${c.text}; font-weight: 600; }
    .node-sub { font-size: 9.5px; letter-spacing: 1.2px; fill: ${c.muted}; }
    .rule { stroke: ${c.line}; stroke-width: 1; }
    .link { stroke: ${c.line}; stroke-width: 1; fill: none; }
    .pkt { stroke: ${c.cyan}; stroke-width: 1.6; fill: none; stroke-dasharray: 6 18; animation: flow 2.4s linear infinite; }
    .pkt2 { stroke: ${c.acc}; stroke-width: 1.6; fill: none; stroke-dasharray: 6 18; animation: flow 3.1s linear infinite reverse; }
    .ring1 { stroke: ${c.acc}; stroke-width: 1; fill: none; opacity: 0.35; animation: radar 3s ease-out infinite; transform-origin: 770px 232px; }
    .ring2 { stroke: ${c.cyan}; stroke-width: 1; fill: none; opacity: 0.25; animation: radar 3s ease-out 1.5s infinite; transform-origin: 770px 232px; }
    .blink { fill: ${c.green}; animation: bk 1.1s steps(1, end) infinite; }
    .npulse { animation: np 2.8s ease-in-out infinite; }
    .s1 { animation: fi .6s ease .9s both; }
    .s2 { animation: fi .6s ease 1.15s both; }
    .s3 { animation: fi .6s ease 1.4s both; }
    .s4 { animation: fi .6s ease 1.65s both; }
    @keyframes fi { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes flow { to { stroke-dashoffset: -48; } }
    @keyframes radar { 0% { transform: scale(0.4); opacity: 0.7; } 100% { transform: scale(2.2); opacity: 0; } }
    @keyframes np { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.9; } }
    @keyframes bk { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .pkt, .pkt2, .ring1, .ring2, .blink, .npulse, .s1, .s2, .s3, .s4 { animation: none; } }
  </style>

  <!-- Subtle background grid on right HUD half + scanlines -->
  <rect x="540" y="34" width="460" height="436" fill="url(#grid-${theme})" />
  <rect x="0" y="0" width="1000" height="560" fill="url(#scan-${theme})" />

  <!-- Top Man-Page Header -->
  <line class="rule" x1="0" y1="0.5" x2="1000" y2="0.5" />
  <text x="0" y="22" class="mono hdr">MRUDUN(1)</text>
  <text x="500" y="22" text-anchor="middle" class="mono hdr">GENERAL COMMANDS MANUAL</text>
  <text x="1000" y="22" text-anchor="end" class="mono hdr">MRUDUNXD // PUNE</text>
  <line class="rule" x1="0" y1="34" x2="1000" y2="34" />

  <!-- Vertical Swiss Divider -->
  <line class="rule" x1="540" y1="34" x2="540" y2="470" />

  <!-- LEFT COLUMN: Unix Man-Page (choreographed reveal) -->
  <g transform="translate(0 64)">
    <g class="s1">
      <text x="0" y="0" class="mono sec">NAME</text>
      <text x="24" y="26" class="mono txt">mrudun — software engineer · systems, web &amp; security</text>
    </g>

    <g class="s2">
      <text x="0" y="68" class="mono sec">SYNOPSIS</text>
      <text x="24" y="94" class="mono txt">mrudun [--systems] [--web] [--containers] [--security]</text>
    </g>

    <g class="s3">
      <text x="0" y="136" class="mono sec">DESCRIPTION</text>
      <text x="24" y="162" class="sans body">CS Engineering @ MIT-WPU. Curious enough to break things</text>
      <text x="24" y="184" class="sans body">to understand them, disciplined enough to build systems that</text>
      <text x="24" y="206" class="sans body">last—across C++ systems, Full-Stack Web, Agentic AI &amp; Security.</text>
    </g>

    <g class="s4">
      <text x="0" y="250" class="mono sec">ENVIRONMENT</text>
      <text x="24" y="277" class="mono key">STACK</text>
      ${stackRow}

      <text x="24" y="310" class="mono key">ORG</text>
      <text x="148" y="310" class="mono val">MIT-WPU (B.Tech CSE) · Dept. Head @ Ignisia Club</text>

      <text x="24" y="338" class="mono key">SIGNALS</text>
      <text x="148" y="338" class="mono val">${stats.repos} repos · ${stats.stars} stars · ${stats.followers} followers · since ${stats.since}</text>

      <text x="24" y="366" class="mono key">STATUS</text>
      <text x="148" y="366" class="mono val">ACTIVE // BUILDING &amp; EXPLORING</text>
      <rect x="394" y="354" width="7" height="14" class="blink" />
    </g>
  </g>

  <!-- RIGHT COLUMN: Unified Architecture / Signal HUD -->
  <text x="564" y="64" class="mono sec">TOPOLOGY // ARCHITECTURE</text>
  <text x="984" y="64" text-anchor="end" class="mono node-sub">18.52°N 73.85°E</text>

  <!-- Static + Animated Packet Links -->
  <line class="link" x1="770" y1="232" x2="640" y2="140" />
  <line class="link" x1="770" y1="232" x2="905" y2="140" />
  <line class="link" x1="770" y1="232" x2="640" y2="345" />
  <line class="link" x1="770" y1="232" x2="905" y2="345" />
  <line class="link" x1="640" y1="140" x2="905" y2="140" stroke-dasharray="3 5" />
  <line class="link" x1="640" y1="345" x2="905" y2="345" stroke-dasharray="3 5" />

  <line class="pkt" x1="770" y1="232" x2="640" y2="140" />
  <line class="pkt2" x1="770" y1="232" x2="905" y2="140" />
  <line class="pkt2" x1="770" y1="232" x2="640" y2="345" />
  <line class="pkt" x1="770" y1="232" x2="905" y2="345" />

  <!-- Traveling Data Packets between Nodes -->
  <circle r="2.6" fill="#659AD2">
    <animateMotion dur="2.6s" repeatCount="indefinite" path="M770,232 L640,140 L770,232" />
  </circle>
  <circle r="2.6" fill="#61DAFB">
    <animateMotion dur="3.1s" repeatCount="indefinite" path="M770,232 L905,140 L770,232" />
  </circle>
  <circle r="2.6" fill="#FFD43B">
    <animateMotion dur="2.9s" repeatCount="indefinite" path="M770,232 L640,345 L770,232" />
  </circle>
  <circle r="2.6" fill="#9FEF00">
    <animateMotion dur="3.4s" repeatCount="indefinite" path="M770,232 L905,345 L770,232" />
  </circle>

  <!-- Radar Rings -->
  <circle cx="770" cy="232" r="36" class="ring1" />
  <circle cx="770" cy="232" r="36" class="ring2" />

  <!-- Center Core Node -->
  <circle cx="770" cy="232" r="24" fill="${c.bg}" stroke="${c.acc}" stroke-width="1.5" />
  <rect x="765" y="227" width="10" height="10" fill="${c.acc}" />
  <text x="770" y="274" text-anchor="middle" class="mono node-lbl">MRUDUN</text>

  <!-- Outer Nodes (balanced domains, multi-accent dots) -->
  <g transform="translate(640 140)">
    <circle cx="0" cy="0" r="14" fill="${c.bg}" stroke="${c.line}" stroke-width="1.2" />
    <circle cx="0" cy="0" r="4" fill="#659AD2" />
    <text x="0" y="-22" text-anchor="middle" class="mono node-lbl">SYSTEMS</text>
    <text x="0" y="28" text-anchor="middle" class="mono node-sub">C++ // OS</text>
  </g>

  <g transform="translate(905 140)">
    <circle cx="0" cy="0" r="14" fill="${c.bg}" stroke="${c.line}" stroke-width="1.2" />
    <circle cx="0" cy="0" r="4" fill="#61DAFB" />
    <text x="0" y="-22" text-anchor="middle" class="mono node-lbl">FULL-STACK</text>
    <text x="0" y="28" text-anchor="middle" class="mono node-sub">REACT // JS</text>
  </g>

  <g transform="translate(640 345)">
    <circle cx="0" cy="0" r="14" fill="${c.bg}" stroke="${c.line}" stroke-width="1.2" />
    <circle cx="0" cy="0" r="4" fill="#FFD43B" />
    <text x="0" y="-22" text-anchor="middle" class="mono node-lbl">AGENTIC AI</text>
    <text x="0" y="28" text-anchor="middle" class="mono node-sub">PYTHON // LLM</text>
  </g>

  <g transform="translate(905 345)">
    <circle cx="0" cy="0" r="14" fill="${c.bg}" stroke="${c.line}" stroke-width="1.2" />
    <circle cx="0" cy="0" r="4" fill="#9FEF00" />
    <text x="0" y="-22" text-anchor="middle" class="mono node-lbl">SECURITY</text>
    <text x="0" y="28" text-anchor="middle" class="mono node-sub">CTF // CISCO CEH</text>
  </g>

  <!-- HUD Bottom Engineering Workflow Pipeline with Traveling Pulse -->
  <line class="rule" x1="0" y1="470" x2="1000" y2="470" />
  <text x="0" y="494" class="mono hdr">WORKFLOW // ENGINEERING LOOP</text>
  <text x="1000" y="494" text-anchor="end" class="mono hdr">SYNCED ${stats.synced}</text>

  <line class="link" x1="24" y1="528" x2="976" y2="528" />
  <circle r="3.5" fill="${c.cyan}">
    <animateMotion dur="4.2s" repeatCount="indefinite" path="M24,528 L976,528" />
  </circle>
  <circle r="7" fill="${c.acc}" opacity="0.25">
    <animateMotion dur="4.2s" repeatCount="indefinite" path="M24,528 L976,528" />
  </circle>

  <g transform="translate(24 528)">
    <circle cx="0" cy="0" r="5" fill="${c.bg}" stroke="${c.acc}" stroke-width="1.5" />
    <text x="14" y="4" class="mono node-lbl">01 RESEARCH</text>
  </g>
  <g transform="translate(310 528)">
    <circle cx="0" cy="0" r="5" fill="${c.bg}" stroke="${c.cyan}" stroke-width="1.5" />
    <text x="14" y="4" class="mono node-lbl">02 ARCHITECT</text>
  </g>
  <g transform="translate(610 528)">
    <circle cx="0" cy="0" r="5" fill="${c.bg}" stroke="${c.amber}" stroke-width="1.5" />
    <text x="14" y="4" class="mono node-lbl">03 BUILD &amp; SHIP</text>
  </g>
  <g transform="translate(886 528)">
    <circle cx="0" cy="0" r="5" fill="${c.bg}" stroke="${c.green}" stroke-width="1.5" />
    <text x="14" y="4" class="mono node-lbl">04 HARDEN</text>
  </g>
  <line class="rule" x1="0" y1="559.5" x2="1000" y2="559.5" />
</svg>
`;
}

const SOCIALS = [
  {
    id: 'github',
    label: 'GITHUB',
    handle: 'mrudunXD',
    icon: (c) =>
      `<path fill="${c.text}" d="M8 1a7 7 0 0 0-2.2 13.6c.35.06.48-.15.48-.34v-1.2c-1.95.42-2.36-.94-2.36-.94-.32-.81-.78-1.03-.78-1.03-.64-.44.05-.43.05-.43.7.05 1.07.72 1.07.72.63 1.07 1.64.76 2.04.58.06-.45.25-.76.45-.94-1.56-.18-3.2-.78-3.2-3.47 0-.77.27-1.39.72-1.88-.07-.18-.31-.89.07-1.85 0 0 .59-.19 1.93.72a6.7 6.7 0 0 1 3.5 0c1.34-.91 1.93-.72 1.93-.72.38.96.14 1.67.07 1.85.45.49.72 1.11.72 1.88 0 2.7-1.64 3.29-3.21 3.46.25.22.48.65.48 1.31v1.94c0 .19.13.41.48.34A7 7 0 0 0 8 1z"/>`,
  },
  {
    id: 'linkedin',
    label: 'LINKEDIN',
    handle: 'mrudun-samant',
    icon: () =>
      `<rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="#0A66C2" stroke-width="1.4"/><circle cx="4.8" cy="5" r="1" fill="#0A66C2"/><rect x="4" y="7" width="1.6" height="5" fill="#0A66C2"/><path fill="#0A66C2" d="M7.3 7h1.5v.7c.3-.5.9-.8 1.6-.8 1.3 0 2.1.8 2.1 2.3V12h-1.6V9.5c0-.7-.3-1.2-1-1.2s-1 .5-1 1.2V12H7.3V7z"/>`,
  },
  {
    id: 'instagram',
    label: 'INSTAGRAM',
    handle: '@mrudunxs',
    icon: () =>
      `<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="3.4" fill="none" stroke="#E4405F" stroke-width="1.4"/><circle cx="8" cy="8" r="2.9" fill="none" stroke="#E4405F" stroke-width="1.4"/><circle cx="11.7" cy="4.3" r=".9" fill="#E4405F"/>`,
  },
  {
    id: 'htb',
    label: 'HACK THE BOX',
    handle: 'profile soon',
    icon: () =>
      `<path fill="none" stroke="#9FEF00" stroke-width="1.4" stroke-linejoin="round" d="M8 1.3 13.8 4.6v6.8L8 14.7 2.2 11.4V4.6Z"/><path fill="none" stroke="#9FEF00" stroke-width="1.3" stroke-linejoin="round" d="M2.2 4.6 8 8l5.8-3.4M8 8v6.7"/>`,
  },
];

function renderSocialTile(item, theme) {
  const c = getPalette(theme);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 54" width="230" height="54" role="img" aria-label="${item.label}: ${item.handle}">
  <title>${item.label}</title>
  <style>
    .bg { fill: ${c.card}; stroke: ${c.line}; stroke-width: 1; }
    .mono { font-family: 'Cascadia Mono','JetBrains Mono',Consolas,'SF Mono',monospace; }
    .lbl { font-size: 10.5px; font-weight: 700; letter-spacing: 1.8px; fill: ${c.text}; }
    .sub { font-size: 10.5px; letter-spacing: 0.6px; fill: ${c.muted}; }
  </style>
  <rect class="bg" x="0.5" y="0.5" width="229" height="53" rx="0" />
  <svg x="16" y="16" width="22" height="22" viewBox="0 0 16 16">${item.icon(c)}</svg>
  <text x="50" y="24" class="mono lbl">${item.label}</text>
  <text x="50" y="40" class="mono sub">${item.handle}</text>
</svg>
`;
}

(async () => {
  const user = await fetchJSON(`https://api.github.com/users/${USERNAME}`);
  const repos = await fetchJSON(`https://api.github.com/users/${USERNAME}/repos?per_page=100`);

  const stars = repos
    .filter((r) => !r.fork)
    .reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const stats = {
    repos: user.public_repos || 0,
    stars,
    followers: user.followers || 0,
    since: new Date(user.created_at).getUTCFullYear(),
    synced: new Date().toISOString().slice(0, 10),
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'manifest-dark.svg'), renderManifest(stats, 'dark'));
  fs.writeFileSync(path.join(OUT_DIR, 'manifest-light.svg'), renderManifest(stats, 'light'));
  for (const s of SOCIALS) {
    fs.writeFileSync(path.join(OUT_DIR, `social-${s.id}-dark.svg`), renderSocialTile(s, 'dark'));
    fs.writeFileSync(path.join(OUT_DIR, `social-${s.id}-light.svg`), renderSocialTile(s, 'light'));
  }
  console.log('Generated manifest & social SVGs:', stats);
})();
