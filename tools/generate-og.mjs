// =============================================================================
//  generate-og.mjs — the images people see when a link is shared
// =============================================================================
//
//  WHAT THIS IS
//  ------------
//  Paste a link in iMessage, WhatsApp or LinkedIn and it shows a preview card.
//  This renders those cards from tools/og-template.html with a real browser, so
//  they use the site's own type, colours and project folder:
//
//      assets/og/site.jpg      the site card (home, work, about, contact)
//      assets/og/<id>.jpg      one per project — its title and its cover
//
//  HOW TO RUN
//      npm run og          (then npm run build, so the pages point at them)
//
//  The repo is served on a throwaway local port, so the template and the
//  covers load over http. Then, the first browser that answers:
//    1. Playwright's Chromium (npx playwright install chromium) or Google Chrome
//    2. Safari, through safaridriver — needs Develop › Allow Remote Automation
//       once. A Safari window opens for the run and closes at the end.
//  Both shoot at 2× and downscale to an exact 1200×630 JPEG.
//
//  NOTE: messaging apps cache previews per URL. After deploying new images,
//  bump the ?v= number in tools/build.mjs (search `?v=` in imageFor/siteImage),
//  then run npm run build — otherwise WhatsApp and LinkedIn keep the old card.
// =============================================================================

import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const W = 1200, H = 630;
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const outDir = path.join(root, 'assets', 'og');

/* ─── data ─────────────────────────────────────────────────────────────── */
async function loadData(){
  const code = await readFile(path.join(root, 'data.js'), 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.PORTFOLIO_DATA || {};
}
const yearOf = p => (String(p.date || '').match(/^\d{4}/) || [p.year || ''])[0];
const localCover = p => p.cover && p.cover.startsWith('/') && existsSync(path.join(root, p.cover.slice(1))) ? p.cover
                      : (p.cover && /^https?:/.test(p.cover) ? p.cover : '');

const D = await loadData();
const P = D.profile || {};
const projects = (D.projects || []).filter(p => p && p.id);
const count = projects.length + ' projects ›';

const cards = [];
{
  const parts = String(P.name || 'Arthur Ottevaere').trim().split(/\s+/);
  const picks = Array.isArray(D.homeDeck) && D.homeDeck.length
    ? D.homeDeck.map(id => projects.find(p => p.id === id)).filter(Boolean)
    : [...projects].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const deck = picks.slice(0, 3).map((p, i) => ({
    image: localCover(p), short: p.short || String(p.title).split(/\s+[—–]\s+/)[0],
    summary: p.summary || '', tags: (p.tags || []).slice(0, 2), n: i + 1,
  }));
  cards.push({ file: 'site.jpg', o: { mode: 'site', first: parts.shift(), last: parts.join(' '), deck, count } });
  for (const p of projects){
    const dash = String(p.title).split(/\s+[—–]\s+/);
    cards.push({ file: p.id + '.jpg', o: {
      mode: 'project', title: dash[0],
      subtitle: dash.length > 1 ? dash.slice(1).join(' — ') : (p.subtitle || ''),
      meta: [p.cat, yearOf(p)], image: localCover(p), count,
    } });
  }
}

/* ─── a throwaway static server on the repo ────────────────────────────── */
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
                '.png':'image/png', '.webp':'image/webp', '.avif':'image/avif', '.svg':'image/svg+xml' };
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); return res.end(); }
  try { res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }); res.end(await readFile(file)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const templateUrl = origin + '/tools/og-template.html';

await mkdir(outDir, { recursive: true });
const tmp = path.join(tmpdir(), 'og-' + process.pid);
await mkdir(tmp, { recursive: true });

// 2× PNG in → exact 1200×630 JPEG out. A flat field compresses to almost
// nothing, so the quality can stay high.
function toJpeg(png, file){
  const src = path.join(tmp, 'shot.png');
  return writeFile(src, png).then(() => {
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', '-z', String(H), String(W), src, '--out', path.join(outDir, file)], { stdio: 'ignore' });
    console.log('✓ assets/og/' + file);
  });
}

/* ─── 1 · Chromium through Playwright ─────────────────────────────────── */
async function withChromium(){
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { return false; }
  let browser;
  try { browser = await chromium.launch(); }
  catch { try { browser = await chromium.launch({ channel: 'chrome' }); } catch { return false; } }
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    await page.goto(templateUrl, { waitUntil: 'networkidle' });
    for (const c of cards){
      await page.evaluate(o => window.setCard(o), c.o);
      await toJpeg(await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } }), c.file);
    }
  } finally { await browser.close(); }
  return true;
}

/* ─── 2 · Safari through safaridriver (W3C WebDriver) ─────────────────── */
async function withSafari(){
  if (!existsSync('/usr/bin/safaridriver')) return false;
  const port = 4400 + Math.floor(Math.random() * 400);
  const drv = spawn('/usr/bin/safaridriver', ['--port', String(port)], { stdio: 'ignore' });
  const base = 'http://127.0.0.1:' + port;
  const call = async (method, url, body) => {
    // a session Safari will not open hangs instead of failing: give up after 20 s
    const r = await fetch(base + url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
                                        signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    if (!r.ok) throw new Error((j.value && j.value.message) || r.status);
    return j.value;
  };
  let sid;
  try {
    for (let i = 0; i < 20 && !sid; i++){
      try { sid = (await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } })).sessionId; }
      catch (e) {
        if (e.name === 'TimeoutError' || i === 19){ console.error('Safari did not open an automation session (' + e.message + ').'); return false; }
        await new Promise(r => setTimeout(r, 250));   // the driver is still starting
      }
    }
    const s = '/session/' + sid;
    await call('POST', s + '/window/rect', { x: 0, y: 0, width: 1320, height: 900 });
    await call('POST', s + '/url', { url: templateUrl });
    for (const c of cards){
      await call('POST', s + '/execute/async', { script: 'const done = arguments[arguments.length - 1]; window.setCard(arguments[0]).then(() => done(true));', args: [c.o] });
      const card = await call('POST', s + '/element', { using: 'css selector', value: '#card' });
      const id = card['element-6066-11e4-a52e-4f735466cecc'];
      await toJpeg(Buffer.from(await call('GET', s + '/element/' + id + '/screenshot'), 'base64'), c.file);
    }
  } finally {
    if (sid) await call('DELETE', '/session/' + sid).catch(() => {});
    drv.kill();
  }
  return true;
}

try {
  if (!(await withChromium()) && !(await withSafari()))
    throw new Error('No browser: install Chromium (npx playwright install chromium) or allow Safari remote automation.');
} finally {
  server.close();
  await rm(tmp, { recursive: true, force: true });
}
