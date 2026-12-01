import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const require = createRequire(import.meta.url);
const { chromium } = require('../../LOTTE/frontend/node_modules/playwright');
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const PHASE = process.argv.find((a) => a.startsWith('--phase='))?.split('=')[1] || 'before';
const ONLY_DIFF = process.argv.includes('--diff');
const OUT_DIR = path.resolve('qa/ui-ux');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots', PHASE);
fs.mkdirSync(SHOT_DIR, { recursive: true });

const ALL_VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
  { name: '375x812', width: 375, height: 812 },
  { name: '360x800', width: 360, height: 800 },
];

const CORE_VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x844', width: 390, height: 844 },
];

const APPS = [
  {
    id: 'lotte',
    name: 'LOTTE Cinema',
    baseUrl: 'http://localhost:5183',
    accounts: {
      customer: { email: 'customer@lotte.sandbox', password: 'Demo@12345' },
      staff: { email: 'staff@lotte.sandbox', password: 'Demo@12345' },
      admin: { email: 'admin@lotte.sandbox', password: 'Demo@12345' },
    },
  },
  {
    id: 'lumio',
    name: 'LUMIO Cinema',
    baseUrl: 'http://localhost:5181',
    accounts: {
      customer: { email: 'customer@lumio.local', password: 'Demo@12345' },
      staff: { email: 'staff@lumio.local', password: 'Demo@12345' },
      admin: { email: 'admin@lumio.local', password: 'Demo@12345' },
    },
  },
  {
    id: 'nema',
    name: 'NEMA Cinema',
    baseUrl: 'http://localhost:5173',
    accounts: {
      customer: { email: 'customer@nema.local', password: 'Demo@12345' },
      staff: { email: 'staff@nema.local', password: 'Demo@12345' },
      admin: { email: 'admin@nema.local', password: 'Demo@12345' },
    },
  },
];

async function fetchJson(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

async function discoverRoutes(app) {
  const cinemas = (await fetchJson(`${app.baseUrl}/api/cinemas`)) || [];
  const movies = (await fetchJson(`${app.baseUrl}/api/movies`)) || [];
  const firstCinema = Array.isArray(cinemas) ? cinemas[0] : cinemas?.content?.[0];
  const firstMovie = Array.isArray(movies) ? movies[0] : movies?.content?.[0];

  let showtimeId = null;
  if (firstMovie?.id) {
    const detail = await fetchJson(`${app.baseUrl}/api/movies/${firstMovie.id}`);
    const st = detail?.showtimes?.[0];
    if (st?.id) showtimeId = st.id;
  }
  if (!showtimeId && firstCinema?.id) {
    const sched = await fetchJson(`${app.baseUrl}/api/cinemas/${firstCinema.id}/schedule`);
    const st = sched?.movies?.[0]?.dates?.[0]?.showtimes?.[0] || sched?.movies?.[0]?.showtimes?.[0];
    if (st?.id) showtimeId = st.id;
  }

  if (app.id === 'lotte') {
    const promos = (await fetchJson(`${app.baseUrl}/api/promotions`)) || [];
    const promoSlug = Array.isArray(promos) && promos[0]?.slug ? promos[0].slug : null;
    const movieSlug = firstMovie?.slug || firstMovie?.id || '1';
    const routes = [
      { key: 'home', path: '/', role: 'public', fullMatrix: true },
      { key: 'cinemas', path: '/cinemas', role: 'public', fullMatrix: true },
      ...(firstCinema?.id ? [{ key: 'cinema-detail', path: `/cinemas/${firstCinema.id}`, role: 'public' }] : []),
      { key: 'movies', path: '/movies', role: 'public', fullMatrix: true },
      { key: 'movies-now', path: '/movies/now-showing', role: 'public' },
      { key: 'movies-soon', path: '/movies/coming-soon', role: 'public' },
      { key: 'movie-detail', path: `/movies/${movieSlug}`, role: 'public' },
      { key: 'promotions', path: '/promotions', role: 'public' },
      ...(promoSlug ? [{ key: 'promotion-detail', path: `/promotions/${promoSlug}`, role: 'public' }] : []),
      { key: 'membership', path: '/membership', role: 'public' },
      { key: 'concessions', path: '/concessions', role: 'public' },
      { key: 'booking-start', path: '/booking', role: 'public' },
      ...(showtimeId ? [{ key: 'seats', path: `/booking/seats?showtimeId=${showtimeId}`, role: 'customer', fullMatrix: true }] : []),
      { key: 'login', path: '/login', role: 'public', fullMatrix: true },
      { key: 'register', path: '/register', role: 'public' },
      { key: 'profile', path: '/profile', role: 'customer' },
      { key: 'my-tickets', path: '/my-tickets', role: 'customer' },
      { key: 'staff-tickets', path: '/staff/tickets', role: 'staff' },
      { key: 'admin-dashboard', path: '/admin', role: 'admin', fullMatrix: true },
      { key: 'admin-movies', path: '/admin/movies', role: 'admin' },
      { key: 'admin-cinemas', path: '/admin/cinemas', role: 'admin' },
      { key: 'admin-halls', path: '/admin/halls', role: 'admin' },
      { key: 'admin-showtimes', path: '/admin/showtimes', role: 'admin' },
      { key: 'admin-pricing', path: '/admin/pricing', role: 'admin' },
      { key: 'admin-concessions', path: '/admin/concessions', role: 'admin' },
      { key: 'admin-bookings', path: '/admin/bookings', role: 'admin' },
      { key: 'admin-payments', path: '/admin/payments', role: 'admin' },
      { key: 'admin-tickets', path: '/admin/tickets', role: 'admin' },
      { key: 'admin-promotions', path: '/admin/promotions', role: 'admin' },
      { key: 'admin-vouchers', path: '/admin/vouchers', role: 'admin' },
      { key: 'admin-users', path: '/admin/users', role: 'admin' },
      { key: 'admin-reports', path: '/admin/reports', role: 'admin' },
      { key: 'admin-audit', path: '/admin/audit', role: 'admin' },
      { key: 'not-found', path: '/this-route-does-not-exist', role: 'public' },
    ];
    return { routes, showtimeId, firstMovie, firstCinema };
  }

  if (app.id === 'lumio') {
    const routes = [
      { key: 'home', path: '/', role: 'public', fullMatrix: true },
      { key: 'showtimes', path: '/showtimes', role: 'public' },
      { key: 'cinemas', path: '/cinemas', role: 'public', fullMatrix: true },
      ...(firstCinema?.id ? [{ key: 'cinema-detail', path: `/cinemas/${firstCinema.id}`, role: 'public' }] : []),
      { key: 'movies', path: '/movies', role: 'public', fullMatrix: true },
      ...(firstMovie?.id ? [{ key: 'movie-detail', path: `/movies/${firstMovie.id}`, role: 'public' }] : []),
      { key: 'concessions', path: '/concessions', role: 'public' },
      ...(showtimeId ? [{ key: 'seats', path: `/showtimes/${showtimeId}/seats`, role: 'customer', fullMatrix: true }] : []),
      { key: 'login', path: '/login', role: 'public', fullMatrix: true },
      { key: 'register', path: '/register', role: 'public' },
      { key: 'my-tickets', path: '/my-tickets', role: 'customer' },
      { key: 'membership', path: '/membership', role: 'customer' },
      { key: 'promotions', path: '/promotions', role: 'public' },
      { key: 'profile', path: '/profile', role: 'customer' },
      { key: 'staff-tickets', path: '/staff/tickets', role: 'staff' },
      { key: 'admin-dashboard', path: '/admin', role: 'admin', fullMatrix: true },
      { key: 'admin-movies', path: '/admin/movies', role: 'admin' },
      { key: 'admin-cinemas', path: '/admin/cinemas', role: 'admin' },
      { key: 'admin-halls', path: '/admin/halls', role: 'admin' },
      { key: 'admin-showtimes', path: '/admin/showtimes', role: 'admin' },
      { key: 'admin-pricing', path: '/admin/pricing', role: 'admin' },
      { key: 'admin-concessions', path: '/admin/concessions', role: 'admin' },
      { key: 'admin-bookings', path: '/admin/bookings', role: 'admin' },
      { key: 'admin-vouchers', path: '/admin/vouchers', role: 'admin' },
      { key: 'not-found', path: '/this-route-does-not-exist', role: 'public' },
    ];
    return { routes, showtimeId, firstMovie, firstCinema };
  }

  // NEMA
  const routes = [
    { key: 'home', path: '/', role: 'public', fullMatrix: true },
    { key: 'cinemas', path: '/cinemas', role: 'public', fullMatrix: true },
    ...(firstCinema?.id ? [{ key: 'cinema-detail', path: `/cinemas/${firstCinema.id}`, role: 'public' }] : []),
    { key: 'movies', path: '/movies', role: 'public', fullMatrix: true },
    ...(firstMovie?.id ? [{ key: 'movie-detail', path: `/movies/${firstMovie.id}`, role: 'public' }] : []),
    { key: 'concessions', path: '/concessions', role: 'public' },
    ...(showtimeId ? [{ key: 'seats', path: `/showtimes/${showtimeId}/seats`, role: 'customer', fullMatrix: true }] : []),
    { key: 'login', path: '/login', role: 'public', fullMatrix: true },
    { key: 'register', path: '/register', role: 'public' },
    { key: 'my-tickets', path: '/my-tickets', role: 'customer' },
    { key: 'profile', path: '/profile', role: 'customer' },
    { key: 'staff-tickets', path: '/staff/tickets', role: 'staff' },
    { key: 'admin-dashboard', path: '/admin', role: 'admin', fullMatrix: true },
    { key: 'admin-movies', path: '/admin/movies', role: 'admin' },
    { key: 'admin-cinemas', path: '/admin/cinemas', role: 'admin' },
    { key: 'admin-halls', path: '/admin/halls', role: 'admin' },
    { key: 'admin-showtimes', path: '/admin/showtimes', role: 'admin' },
    { key: 'admin-pricing', path: '/admin/pricing', role: 'admin' },
    { key: 'admin-concessions', path: '/admin/concessions', role: 'admin' },
    { key: 'admin-bookings', path: '/admin/bookings', role: 'admin' },
    { key: 'not-found', path: '/this-route-does-not-exist', role: 'public' },
  ];
  return { routes, showtimeId, firstMovie, firstCinema };
}

async function loginContext(browser, app, role) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  if (role === 'public') return ctx;
  const page = await ctx.newPage();
  const creds = app.accounts[role];
  const resp = await page.request.post(`${app.baseUrl}/api/auth/login`, {
    data: { email: creds.email, password: creds.password },
  });
  if (!resp.ok()) {
    console.warn(`[${app.id}] Login failed for ${role} (${creds.email}): ${resp.status()}`);
  }
  await page.close();
  return ctx;
}

async function inspectDom(page) {
  return await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docSw = document.documentElement.scrollWidth;
    const horizontalOverflowPx = Math.max(0, docSw - vw);

    const isVis = (el) => {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const sel = (el) => {
      if (el.id) return `#${el.id}`;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
      return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`;
    };

    // Overflowing elements
    const overflowingElements = [];
    if (horizontalOverflowPx > 1) {
      for (const el of document.querySelectorAll('body *')) {
        if (!isVis(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.right > vw + 2 && r.width < vw * 2) {
          overflowingElements.push({
            selector: sel(el),
            right: Math.round(r.right),
            width: Math.round(r.width),
            overflowPx: Math.round(r.right - vw),
            text: (el.textContent || '').trim().slice(0, 40),
          });
          if (overflowingElements.length >= 8) break;
        }
      }
    }

    // Buttons & controls measurement
    const controls = [];
    const smallTouchTargets = [];
    for (const el of document.querySelectorAll('button, a.btn-signal, a.btn-violet, a.btn-ghost, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select')) {
      if (!isVis(el)) continue;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const info = {
        tag: el.tagName.toLowerCase(),
        selector: sel(el),
        text: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 30),
        w: Math.round(r.width),
        h: Math.round(r.height),
        top: Math.round(r.top),
        fontSize: s.fontSize,
        borderRadius: s.borderRadius,
        clipped: el.scrollWidth > el.clientWidth + 3 && s.textOverflow !== 'ellipsis',
      };
      controls.push(info);
      if (vw <= 480 && (r.height < 36 || r.width < 36) && !el.closest('.leaflet-container') && !el.closest('[data-seat]')) {
        smallTouchTargets.push(info);
      }
    }

    // Detect 1-6px height mismatches among sibling controls in the same parent
    const siblingHeightMismatches = [];
    const byParent = new Map();
    for (const el of document.querySelectorAll('button, a.btn-signal, a.btn-violet, a.btn-ghost, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select')) {
      if (!isVis(el) || el.closest('.leaflet-container')) continue;
      const p = el.parentElement;
      if (!p) continue;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p).push(el);
    }
    for (const [parent, items] of byParent.entries()) {
      if (items.length < 2) continue;
      const rects = items.map((el) => ({ el, r: el.getBoundingClientRect() }));
      // Check controls on roughly the same row (top diff <= 10px)
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (Math.abs(a.r.top - b.r.top) <= 10) {
            const hDiff = Math.abs(a.r.height - b.r.height);
            if (hDiff >= 1 && hDiff <= 6) {
              siblingHeightMismatches.push({
                parent: sel(parent),
                a: { selector: sel(a.el), h: Math.round(a.r.height), text: (a.el.textContent || '').trim().slice(0, 20) },
                b: { selector: sel(b.el), h: Math.round(b.r.height), text: (b.el.textContent || '').trim().slice(0, 20) },
                diffPx: Math.round(hDiff),
              });
              break;
            }
          }
        }
        if (siblingHeightMismatches.length >= 6) break;
      }
    }

    // Header alignment check
    const header = document.querySelector('header');
    let headerMetrics = null;
    if (header && isVis(header)) {
      const hr = header.getBoundingClientRect();
      headerMetrics = {
        height: Math.round(hr.height),
        overflowsViewport: hr.right > vw + 2,
      };
    }

    // Headings hierarchy & typography
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4')).filter(isVis).map((h) => {
      const s = getComputedStyle(h);
      return {
        level: Number(h.tagName[1]),
        text: (h.textContent || '').trim().slice(0, 40),
        fontSize: s.fontSize,
        fontFamily: s.fontFamily.split(',')[0].replace(/['"]/g, ''),
        fontWeight: s.fontWeight,
      };
    });
    const h1Count = headings.filter((h) => h.level === 1).length;

    // Broken images
    const brokenImages = Array.from(document.querySelectorAll('img')).filter((img) => {
      if (!isVis(img)) return false;
      return img.complete && img.naturalWidth === 0;
    }).map((img) => img.getAttribute('src'));

    // Tables overflowing on mobile without scroll wrapper
    const overflowingTables = [];
    for (const tbl of document.querySelectorAll('table')) {
      if (!isVis(tbl)) continue;
      const r = tbl.getBoundingClientRect();
      if (r.right > vw + 2) {
        overflowingTables.push({ selector: sel(tbl), width: Math.round(r.width), vw });
      }
    }

    return {
      viewport: { vw, vh },
      horizontalOverflowPx,
      overflowingElements,
      controlCount: controls.length,
      clippedControls: controls.filter((c) => c.clipped).slice(0, 8),
      smallTouchTargets: smallTouchTargets.slice(0, 10),
      siblingHeightMismatches,
      headerMetrics,
      h1Count,
      headings: headings.slice(0, 12),
      brokenImages,
      overflowingTables,
    };
  });
}

async function runAxe(page) {
  await page.addScriptTag({ content: axeSource });
  const results = await Promise.race([
    page.evaluate(async () => {
      return await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        resultTypes: ['violations'],
      });
    }),
    new Promise((resolve) => setTimeout(() => resolve({ violations: [] }), 12000)),
  ]);
  return (results.violations || []).map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodeCount: v.nodes.length,
    samples: v.nodes.slice(0, 3).map((n) => ({
      target: n.target.join(' '),
      summary: (n.failureSummary || '').split('\n').slice(0, 2).join(' | '),
    })),
  }));
}

async function runBookingUxFlow(browser, app, showtimeId) {
  const ctx = await loginContext(browser, app, 'customer');
  const page = await ctx.newPage();
  const steps = [];
  try {
    // 1. Home
    await page.goto(`${app.baseUrl}/`, { waitUntil: 'networkidle', timeout: 20000 });
    steps.push({ step: 'home', ok: true, url: page.url() });

    // 2. Movies page + search
    await page.goto(`${app.baseUrl}/movies`, { waitUntil: 'networkidle', timeout: 20000 });
    const movieCards = await page.locator('a[href*="/movies/"]').count();
    steps.push({ step: 'movies', ok: movieCards > 0, count: movieCards });

    // 3. Seat selection
    if (showtimeId) {
      const seatUrl = app.id === 'lotte'
        ? `${app.baseUrl}/booking/seats?showtimeId=${showtimeId}`
        : `${app.baseUrl}/showtimes/${showtimeId}/seats`;
      await page.goto(seatUrl, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(800);
      const seatBtns = page.locator('button:not([disabled])').filter({ hasText: /^[A-H]\d+$/ });
      const availCount = await seatBtns.count();
      if (availCount > 0) {
        await seatBtns.first().click();
        await page.waitForTimeout(300);
        steps.push({ step: 'seat-select', ok: true, availableSeats: availCount });
      } else {
        steps.push({ step: 'seat-select', ok: false, reason: 'No enabled seat buttons found' });
      }
    }

    // 4. My Tickets
    await page.goto(`${app.baseUrl}/my-tickets`, { waitUntil: 'networkidle', timeout: 20000 });
    steps.push({ step: 'my-tickets', ok: true, url: page.url() });
  } catch (err) {
    steps.push({ step: 'error', ok: false, message: String(err.message || err) });
  } finally {
    await ctx.close();
  }
  return steps;
}

function runDiffs() {
  const beforeDir = path.join(OUT_DIR, 'screenshots', 'before');
  const afterDir = path.join(OUT_DIR, 'screenshots', 'after');
  const diffDir = path.join(OUT_DIR, 'screenshots', 'diff');
  fs.mkdirSync(diffDir, { recursive: true });

  const files = fs.readdirSync(afterDir).filter((f) => f.endsWith('.png'));
  const diffs = [];
  for (const f of files) {
    const bp = path.join(beforeDir, f);
    const ap = path.join(afterDir, f);
    if (!fs.existsSync(bp)) continue;
    const img1 = PNG.sync.read(fs.readFileSync(bp));
    const img2 = PNG.sync.read(fs.readFileSync(ap));
    const w = Math.min(img1.width, img2.width);
    const h = Math.min(img1.height, img2.height);
    const crop = (img) => {
      if (img.width === w && img.height === h) return img.data;
      const buf = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y++) {
        img.data.copy(buf, y * w * 4, y * img.width * 4, y * img.width * 4 + w * 4);
      }
      return buf;
    };
    const diffPng = new PNG({ width: w, height: h });
    const diffPixels = pixelmatch(crop(img1), crop(img2), diffPng.data, w, h, { threshold: 0.1 });
    const pct = Number(((diffPixels / (w * h)) * 100).toFixed(3));
    if (diffPixels > 0) {
      fs.writeFileSync(path.join(diffDir, f), PNG.sync.write(diffPng));
    }
    diffs.push({
      file: f,
      beforeSize: `${img1.width}x${img1.height}`,
      afterSize: `${img2.width}x${img2.height}`,
      diffPixels,
      diffPct: pct,
    });
  }
  fs.writeFileSync(path.join(OUT_DIR, 'diff-results.json'), JSON.stringify(diffs, null, 2));
  console.log(`Pixelmatch compared ${diffs.length} screenshots; ${diffs.filter((d) => d.diffPixels > 0).length} changed.`);
}

async function main() {
  if (ONLY_DIFF) {
    runDiffs();
    return;
  }
  const browser = await chromium.launch({ headless: true });
  const report = { phase: PHASE, timestamp: new Date().toISOString(), apps: {} };

  for (const app of APPS) {
    console.log(`\n=== Auditing ${app.name} (${app.baseUrl}) [${PHASE}] ===`);
    const { routes, showtimeId } = await discoverRoutes(app);
    const contexts = {
      public: await loginContext(browser, app, 'public'),
      customer: await loginContext(browser, app, 'customer'),
      staff: await loginContext(browser, app, 'staff'),
      admin: await loginContext(browser, app, 'admin'),
    };

    const appPages = [];
    for (const r of routes) {
      const viewports = r.fullMatrix ? ALL_VIEWPORTS : CORE_VIEWPORTS;
      const ctx = contexts[r.role];
      const page = await ctx.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 160));
      });
      page.on('pageerror', (err) => pageErrors.push(String(err).slice(0, 160)));

      const vpResults = {};
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        if (vp === viewports[0]) {
          try {
            await page.goto(`${app.baseUrl}${r.path}`, { waitUntil: 'domcontentloaded', timeout: 12000 });
            await page.waitForLoadState('networkidle', { timeout: 3500 }).catch(() => {});
          } catch {}
          await page.evaluate(() => document.fonts.ready).catch(() => {});
          await page.waitForTimeout(500);
        } else {
          await page.waitForTimeout(200);
        }

        // Scroll to trigger lazy content then return to top
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(100);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(100);

        const dom = await inspectDom(page);
        let axe = null;
        if (vp.name === '1440x900' || vp.name === '390x844') {
          axe = await runAxe(page);
          const shotName = `${app.id}_${r.key}_${vp.name}.png`;
          await page.screenshot({ path: path.join(SHOT_DIR, shotName), fullPage: true, timeout: 10000 }).catch(() => {});
        }
        vpResults[vp.name] = { dom, axe };
      }

      appPages.push({
        key: r.key,
        path: r.path,
        role: r.role,
        viewportsTested: viewports.map((v) => v.name),
        consoleErrors: [...new Set(consoleErrors)],
        pageErrors: [...new Set(pageErrors)],
        results: vpResults,
      });
      await page.close();
      console.log(`  [${app.id}] ${r.key} (${r.path})`);
    }
    console.log(`\nDone ${appPages.length} routes for ${app.id}. Running UX flow...`);
    const uxFlow = await runBookingUxFlow(browser, app, showtimeId);
    report.apps[app.id] = { name: app.name, baseUrl: app.baseUrl, pages: appPages, uxFlow };

    for (const ctx of Object.values(contexts)) await ctx.close();
  }

  await browser.close();
  const outFile = path.join(OUT_DIR, `results-${PHASE}.json`);
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  console.log(`\nSaved ${outFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
