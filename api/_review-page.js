// Renders a client review page. Shared by the Vercel function (api/review.js)
// and the git-based CLI (tools/review.js).

export const STRINGS = {
  en: {
    tag: 'Review copy', tagFinal: 'Final version', downloadFull: 'Download in full quality', og: 'Private review link', length: 'Length', format: 'Format', sent: 'Sent',
    download: 'Download', feedback: 'Feedback at', subject: 'Feedback',
    hint: 'Pause on any moment and press "Feedback at": it opens an email with that timestamp filled in.',
    private: 'Private link. Please don’t share it publicly.', forClient: (c) => 'For ' + c, kicker: 'Video review',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
  sr: {
    tag: 'Za pregled', tagFinal: 'Finalna verzija', downloadFull: 'Preuzmi u punom kvalitetu', og: 'Privatni link za pregled', length: 'Trajanje', format: 'Format', sent: 'Poslato',
    download: 'Preuzmi', feedback: 'Komentar na', subject: 'Komentar',
    hint: 'Pauziraj video na željenom mestu i klikni „Komentar na“ — otvoriće se mejl u kom je to vreme već upisano.',
    private: 'Privatni link. Molim te da ga ne deliš javno.', forClient: (c) => 'Za: ' + c, kicker: 'Pregled videa',
    months: ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'],
  },
};

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const jsonForScript = (s) => JSON.stringify(String(s)).replace(/</g, '\\u003c');

export function fmtDuration(sec) {
  const t = Math.round(Number(sec) || 0);
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}
export function fmtSize(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB';
}

/**
 * meta: { title, client, lang, kind ('final' | 'demo', default demo), created (ISO),
 *         w, h, duration, bytes, video (src), poster (src), download (href), fileName }
 * Only 'final' links show a download button; demos keep the player locked down.
 */
export function renderReviewPage(meta) {
  const lang = meta.lang === 'sr' ? 'sr' : 'en';
  const L = STRINGS[lang];
  const d = new Date(meta.created || Date.now());
  const w = Math.round(meta.w) || 1920, h = Math.round(meta.h) || 1080;
  const final = meta.kind === 'final';
  const downloadBlock = !final ? '' : `<div class="actions">
      <a class="btn" href="${esc(meta.download || meta.video)}" download="${esc(meta.fileName || 'video.mp4')}">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        ${esc(L.downloadFull)}
      </a>
      <span class="size">${esc(fmtSize(meta.bytes || 0))} · ${w}×${h}</span>
    </div>`;
  const vars = {
    LANG: lang, TITLE: esc(meta.title), DOWNLOAD_BLOCK: downloadBlock,
    VIDEO_LOCK: final ? '' : ' controlslist="nodownload" oncontextmenu="return false"', KICKER: esc(meta.client ? L.forClient(meta.client) : L.kicker),
    T_OG: esc(L.og), T_TAG: esc(final ? L.tagFinal : L.tag), T_LENGTH: esc(L.length), T_FORMAT: esc(L.format), T_SENT: esc(L.sent),
    T_DOWNLOAD: esc(L.download), T_FEEDBACK: esc(L.feedback), T_HINT: esc(L.hint), T_PRIVATE: esc(L.private),
    DURATION: fmtDuration(meta.duration), DATE: esc(d.getDate() + ' ' + L.months[d.getMonth()] + ' ' + d.getFullYear()),
    W: w, H: h, VERTICAL: h > w ? ' is-vertical' : '',
    VIDEO: esc(meta.video), POSTER: esc(meta.poster || ''), DOWNLOAD_HREF: esc(meta.download || meta.video),
    DOWNLOAD_NAME: esc(meta.fileName || 'video.mp4'), SIZE: fmtSize(meta.bytes || 0),
    TITLE_JSON: jsonForScript(meta.title), ID_JSON: jsonForScript(meta.id || ''), FB_SUBJECT_JSON: jsonForScript(L.subject),
  };
  return TEMPLATE.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

const TEMPLATE = `<!DOCTYPE html>
<html lang="{{LANG}}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>{{TITLE}} · Creatives by Andrej</title>
<meta name="theme-color" content="#0c0c0c">
<meta property="og:title" content="{{TITLE}}">
<meta property="og:description" content="{{T_OG}}">
<meta property="og:type" content="video.other">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230c0c0c'/%3E%3Cpath d='M39.6 42.6A15 15 0 1 1 39.6 21.4' fill='none' stroke='%23f5f5f5' stroke-width='8.5' stroke-linecap='round'/%3E%3Cpath d='M50 18V50' stroke='%237cc7ff' stroke-width='4' stroke-linecap='round'/%3E%3Crect x='45' y='9' width='10' height='10' rx='3' fill='%237cc7ff'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<script>
  (function () {
    try {
      var th = localStorage.getItem('cba-theme');
      if (th === 'light' || th === 'dark') document.documentElement.dataset.theme = th;
    } catch (e) {}
  })();
</script>
<style>
  :root {
    --bg: #0c0c0c; --panel: #161616; --panel-3: #2a2a2a;
    --text: #f5f5f5; --muted: rgba(245,245,245,.64); --dim: rgba(245,245,245,.4);
    --accent: #7cc7ff; --btn: #fff; --btn-text: #0c0c0c;
    --ease: cubic-bezier(.16,1,.3,1);
    --font: 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
    color-scheme: dark;
  }
  [data-theme="light"] {
    --bg: #ebebea; --panel: #fff; --panel-3: #e4e4e3;
    --text: #0f0f0f; --muted: rgba(15,15,15,.64); --dim: rgba(15,15,15,.45);
    --accent: #0a7fd0; --btn: #0f0f0f; --btn-text: #fff;
    color-scheme: light;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0; min-height: 100vh; min-height: 100dvh;
    display: flex; flex-direction: column;
    background: var(--bg); color: var(--text);
    font-family: var(--font); font-size: 16px; line-height: 1.55;
    -webkit-font-smoothing: antialiased;
  }
  a { color: inherit; text-decoration: none; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 8px; }
  ::selection { background: var(--accent); color: #0c0c0c; }

  .container { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 clamp(16px, 3vw, 40px); }

  header { padding-top: 20px; }
  header .container { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .logo { display: inline-flex; align-items: center; gap: 12px; }
  .logo-mark { width: 36px; height: 36px; flex: none; overflow: visible; color: var(--text); }
  .logo-mark .c { fill: none; stroke: currentColor; stroke-width: 9; stroke-linecap: round; }
  .logo-mark .ph path { stroke: var(--accent); stroke-width: 3.5; stroke-linecap: round; }
  .logo-mark .ph rect { fill: var(--accent); }
  .logo-word { font-size: 15px; font-weight: 700; letter-spacing: -.03em; }
  .tag {
    font-size: 13px; font-weight: 600; color: var(--muted);
    padding: 6px 12px; border-radius: 999px; background: var(--panel);
    display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;
  }
  .tag::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }

  main { flex: 1; padding: clamp(28px, 5vh, 56px) 0 40px; }
  .meta { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 20px 32px; margin-bottom: 20px; }
  .kicker { font-size: 13px; font-weight: 600; color: var(--dim); margin: 0 0 8px; }
  h1 { margin: 0; font-size: clamp(28px, 3.6vw, 48px); font-weight: 700; line-height: 1.05; letter-spacing: -.035em; text-wrap: balance; }
  .facts { display: flex; gap: 24px; margin: 0; font-size: 14px; color: var(--muted); }
  .facts dt { font-size: 12px; color: var(--dim); font-weight: 600; }
  .facts dd { margin: 0; font-variant-numeric: tabular-nums; color: var(--text); font-weight: 500; }

  .player {
    background: #000; border-radius: 22px; overflow: hidden;
    display: grid; place-items: center;
  }
  .player video {
    display: block; width: 100%; height: auto;
    max-height: min(78vh, 78dvh);
    aspect-ratio: {{W}} / {{H}};
    background: #000;
  }
  .player.is-vertical video { width: auto; max-width: 100%; }

  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin-top: 18px; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 10px;
    height: 48px; padding: 0 24px; border-radius: 999px;
    background: var(--btn); color: var(--btn-text); font-weight: 600; letter-spacing: -.01em;
    transition: transform .3s var(--ease);
  }
  .btn:active { transform: scale(.97); }
  .size { font-size: 14px; color: var(--dim); font-variant-numeric: tabular-nums; }


  footer { padding: 24px 0 28px; font-size: 13px; color: var(--dim); }
  footer .container { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; }
  footer a:hover { color: var(--text); }

  @media (max-width: 560px) {
    .logo-word { display: none; }
    .player { border-radius: 16px; margin: 0 calc(-1 * clamp(16px, 3vw, 40px) + 8px); }
  }
</style>
</head>
<body>
<header>
  <div class="container">
    <a class="logo" href="/" aria-label="Creatives by Andrej">
      <svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><path class="c" d="M44 44A17 17 0 1 1 44 20"/><g class="ph"><path d="M54 17V52"/><rect x="49" y="8" width="10" height="11" rx="3"/></g></svg>
      <span class="logo-word">Creatives by Andrej</span>
    </a>
    <span class="tag">{{T_TAG}}</span>
  </div>
</header>

<main>
  <div class="container">
    <div class="meta">
      <div>
        <p class="kicker">{{KICKER}}</p>
        <h1>{{TITLE}}</h1>
      </div>
      <dl class="facts">
        <div><dt>{{T_LENGTH}}</dt><dd>{{DURATION}}</dd></div>
        <div><dt>{{T_FORMAT}}</dt><dd>{{W}}×{{H}}</dd></div>
        <div><dt>{{T_SENT}}</dt><dd>{{DATE}}</dd></div>
      </dl>
    </div>

    <div class="player{{VERTICAL}}">
      <video id="v" src="{{VIDEO}}" poster="{{POSTER}}" controls{{VIDEO_LOCK}} playsinline preload="metadata" width="{{W}}" height="{{H}}"></video>
    </div>
    {{DOWNLOAD_BLOCK}}
  </div>
</main>

<footer>
  <div class="container">
    <span>{{T_PRIVATE}}</span>
    <a href="mailto:creativesbyandrej@gmail.com">creativesbyandrej@gmail.com</a>
  </div>
</footer>

<script>
(function () {
  var id = {{ID_JSON}}, key = 'cba_v_' + id, s = {};
  try { s = JSON.parse(sessionStorage.getItem(key)) || {}; } catch (e) {}
  if (!s.sid) s.sid = Math.random().toString(36).slice(2, 12);
  s.sent = s.sent || {};
  function send(stage) {
    if (s.sent[stage]) return;
    s.sent[stage] = 1;
    try { sessionStorage.setItem(key, JSON.stringify(s)); } catch (e) {}
    try { navigator.sendBeacon('/api/view', JSON.stringify({ id: id, sid: s.sid, stage: stage })); } catch (e) {}
  }
  send('open');
  var v = document.getElementById('v');
  v.addEventListener('play', function () { send('play'); });
  v.addEventListener('timeupdate', function () { if (v.duration && v.currentTime / v.duration >= 0.5) send('half'); });
  v.addEventListener('ended', function () { send('end'); });
  var dl = document.querySelector('.actions a[download]');
  if (dl) dl.addEventListener('click', function () { send('download'); });
})();
</script>
<script>
  // Vercel Analytics, skipped in the owner's browsers (flag set by /admin or ?notrack).
  (function () {
    try { if (localStorage.getItem('cba-notrack') === '1') return; } catch (e) {}
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    var s = document.createElement('script');
    s.defer = true; s.src = '/_vercel/insights/script.js';
    document.body.appendChild(s);
  })();
</script>
</body>
</html>
`;
