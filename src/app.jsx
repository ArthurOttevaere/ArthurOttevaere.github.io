// =============================================================================
//  app.jsx — the shell around the pages: nav, footer, theme, routing, the
//  smooth-scroll engine, and the hand-off from the boot splash to the site.
//  Routing uses real paths (/work/f1/) through the History API, so every page
//  is shareable and previews correctly; tools/build.mjs writes a small HTML
//  file for each of them.
// =============================================================================

const { useState, useEffect, useLayoutEffect, useCallback, useRef } = React;

const NAV = [
  { label: 'Projects', to: '/work/',    route: 'work' },
  { label: 'About',   to: '/about/',   route: 'about' },
  { label: 'World',   to: '/world/',   route: 'world' },
  { label: 'Contact', to: '/contact/', route: 'contact' },
];
// what the nav band shows: Home is a tab of its own, the mark stays the mark
const TABS = [{ label: 'Home', to: '/', route: 'home' }].concat(NAV);
const THEME_KEY = 'ao-theme';

/* ── The strip above the Dynamic Island ────────────────────────────────────
   iOS cannot put page content under the island: it paints that strip with
   <meta name="theme-color">. So the meta follows whatever is actually at the
   top of the screen — orange while the splash or the intro page covers it,
   paper the rest of the time — and the colour runs under the island instead
   of stopping at a rectangle of the wrong colour. */
const TOP_COLOR = { light: ['#F6F4EF', '#FF4A12'], dark: ['#0E0E11', '#FF6E40'] };
let topAccent = !!window.__splash;          // what the top of the screen shows
let topLocked = !!window.__splash;          // …and the splash owns it until it leaves

function paintTop(){
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const next = TOP_COLOR[dark ? 'dark' : 'light'][topAccent ? 1 : 0];
  if (meta.getAttribute('content') !== next) meta.setAttribute('content', next);
}
// The home scene calls this on every frame; it is ignored until the splash
// lets go, otherwise the first frame at scroll 0 would paint the strip paper
// while the whole screen is still orange.
window.__topAccent = on => { if (!topLocked && !!on !== topAccent){ topAccent = !!on; paintTop(); } };
window.__topUnlock = () => { topLocked = false; topAccent = true; window.__topAccent(false); };

/* ── Theme ─────────────────────────────────────────────────────────────────
   Follows the system by default; the toggle overrides it for the session. */
function useTheme(){
  const system = () => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const [theme, setTheme] = useState(() => {
    try { return sessionStorage.getItem(THEME_KEY) || system(); } catch (e) { return system(); }
  });
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    paintTop();
  }, [theme]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = e => {
      try { if (sessionStorage.getItem(THEME_KEY)) return; } catch (_) {}
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // The new theme opens as a disc from the button, the same gesture as the
  // dot of the home page. Page and nav are one picture while it grows, and the
  // icon turns inside it. With a finger the button sits in the orange menu,
  // which barely changes colour: there the page simply crossfades.
  const turns = useRef(0);
  const toggle = useCallback(e => {
    const flip = () => setTheme(t => {
      const next = t === 'light' ? 'dark' : 'light';
      try { sessionStorage.setItem(THEME_KEY, next); } catch (_) {}
      return next;
    });
    if (!document.startViewTransition || reduceMotion()){ flip(); return; }
    const root = document.documentElement, b = e && e.currentTarget && e.currentTarget.getBoundingClientRect();
    const disc = !!b && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (disc){
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      root.style.setProperty('--tx', x + 'px'); root.style.setProperty('--ty', y + 'px');
      root.style.setProperty('--tr', Math.ceil(coverRadius(x, y, window.innerWidth, window.innerHeight)) + 'px');
    }
    const turn = ++turns.current;
    root.classList.add('theme-shift'); root.classList.toggle('theme-disc', disc);
    const vt = document.startViewTransition(() => ReactDOM.flushSync(flip));
    vt.ready.catch(() => {});
    // a second click overtakes the first: only the last one tidies up
    vt.finished.catch(() => {}).then(() => { if (turn === turns.current) root.classList.remove('theme-shift', 'theme-disc'); });
  }, []);
  return [theme, toggle];
}

/* The moon and the sun are one drawing. A disc with a bite is the moon; the
   bite slides off, the disc shrinks, the rays come out, and it is the sun. It
   is worked out on a spring, so a second click turns it around midway. Like
   before, it shows where the button leads: the moon by day. */
function themeMark(k){
  const mix = (a, b) => a + (b - a) * k, n = v => v.toFixed(2);
  const cx = mix(12.64, 12), cy = mix(11.36, 12), r = mix(8, 4.1);         // the disc
  const bx = mix(14.75, 23.5), by = mix(9.25, .5), br = 7.425;             // the bite
  const dx = bx - cx, dy = by - cy, d = Math.hypot(dx, dy);
  if (d >= r + br) return `M${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx - r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx + r)} ${n(cy)}Z`;
  const a = (d * d + r * r - br * br) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const mx = cx + dx * a / d, my = cy + dy * a / d, ox = -dy * h / d, oy = dx * h / d;
  // round the disc the long way, back along the bite
  return `M${n(mx + ox)} ${n(my + oy)}A${n(r)} ${n(r)} 0 ${a > 0 ? 1 : 0} 1 ${n(mx - ox)} ${n(my - oy)}A${br} ${br} 0 ${d - a < 0 ? 1 : 0} 0 ${n(mx + ox)} ${n(my + oy)}Z`;
}
function ThemeIcon({ sun }){
  const ref = useRef(null), s = useRef({ x: sun ? 1 : 0, v: 0, raf: 0 });
  useLayoutEffect(() => {
    const svg = ref.current, m = s.current, to = sun ? 1 : 0;
    const path = svg.querySelector('path'), rays = svg.querySelectorAll('line');
    const draw = () => {
      path.setAttribute('d', themeMark(clamp(m.x, 0, 1.04)));
      svg.style.transform = `rotate(${(m.x * 90).toFixed(2)}deg)`;
      rays.forEach((l, i) => {                        // one after the other, round the disc
        const k = clamp((m.x - .5 - i * .022) / .34, 0, 1.1);
        l.setAttribute('y1', (12 - 7.6).toFixed(2)); l.setAttribute('y2', (12 - 7.6 - 1.5 * k).toFixed(2));
        l.style.opacity = clamp(k * 4, 0, 1);
      });
    };
    let last = 0;
    const tick = now => {
      let dt = Math.min(.032, last ? (now - last) / 1000 : .016); last = now;
      for (; dt > 0; dt -= .004){ m.v += ((to - m.x) * 85 - m.v * 17) * Math.min(dt, .004); m.x += m.v * Math.min(dt, .004); }
      const calm = Math.abs(to - m.x) < .001 && Math.abs(m.v) < .01;
      if (calm){ m.x = to; m.v = 0; }
      draw();
      m.raf = calm ? 0 : requestAnimationFrame(tick);
    };
    if (reduceMotion()) m.x = to;
    draw();
    if (m.x !== to) m.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(m.raf);
  }, [sun]);
  return (
    <svg ref={ref} className="th" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path/>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <line key={i} x1="12" x2="12" transform={`rotate(${i * 45} 12 12)`}/>)}
    </svg>
  );
}

function ThemeButton({ theme, toggle, className }){
  const next = theme === 'light' ? 'dark' : 'light';
  return (
    <button type="button" className={className || 'nav-icon nav-theme'} onClick={toggle}
            title={'Switch to ' + next + ' mode'} aria-label={'Switch to ' + next + ' mode'}>
      <ThemeIcon sun={theme === 'dark'}/>
    </button>
  );
}

/* ── CV button (one language → a direct download, several → a menu) ────── */
function CvButton(){
  const links = useCvLinks();
  const [open, setOpen] = useState(false);
  const [hov, setHov] = useState(-1);
  const [hy, setHy] = useState(4);
  const ref = useRef(null);
  useEffect(() => {
    if (!open){ setHov(-1); return; }
    const down = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const key  = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  if (!links.length) return null;
  if (links.length === 1) {
    return (
      <a className="nav-cv" href={links[0].href} target="_blank" rel="noopener noreferrer">
        <span className="cvd-rise" aria-hidden="true"/>CV <Icon.Download/>
      </a>
    );
  }
  // The menu drops out of the button itself: the CV pill widens and grows
  // down into an orange box holding the languages. One ink lozenge glides
  // from item to item under the pointer (hy is its offset).
  return (
    <span className="nav-cv-wrap" ref={ref}>
      <span className={'cvd' + (open ? ' open' : '')}>
        <span className="cvd-rise" aria-hidden="true"/>
        <button type="button" className="cvd-hd" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          CV
          <svg className="cvd-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
        </button>
        <span className="cvd-bd"><span className="cvd-clip">
          <span className="cvd-rule" aria-hidden="true"/>
          <span className={'cvd-its' + (hov >= 0 ? ' hov' : '')} role="menu" aria-hidden={!open}
                onPointerLeave={() => setHov(-1)}>
            <span className="cvd-hl" aria-hidden="true" style={{ '--hy': hy + 'px' }}/>
            {links.map((c, i) => (
              <a key={c.lang} href={c.href} target="_blank" rel="noopener noreferrer" role="menuitem"
                 className={hov === i ? 'h' : ''} tabIndex={open ? 0 : -1}
                 onPointerEnter={e => { setHov(i); setHy(e.currentTarget.offsetTop); }}
                 onFocus={e => { setHov(i); setHy(e.currentTarget.offsetTop); }}
                 onClick={() => setTimeout(() => setOpen(false), 350)}>
                <span className="cvd-tg">{c.lang.toUpperCase()}</span><span className="cvd-nm">{c.label}</span>
                <svg className="cvd-dl" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <g className="cvd-arw"><path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5"/></g><path d="M3 14h10"/>
                </svg>
              </a>
            ))}
          </span>
        </span></span>
      </span>
    </span>
  );
}

/* ── Nav ───────────────────────────────────────────────────────────────── */
// A detached band that stays put: the tabs on the left, the mark in the
// middle, the CV on the right. The selection is drawn with Archivo's width
// axis — the page you are on is set wide, the one under the pointer opens,
// the rest stay condensed — so the nav speaks the same type as the hero.
// On a phone the tabs give way to the orange dot, which floods the screen
// into the menu (Menu below).
function Nav({ route, theme, toggle, menuOpen, setMenuOpen }){
  const toggleMenu = e => {
    // the flood grows out of the burger, so the menu needs to know where it is
    // and how far it has to reach to cover the farthest corner
    const r = e.currentTarget.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const far = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
    const s = document.documentElement.style;
    s.setProperty('--dot-x', cx.toFixed(1) + 'px');
    s.setProperty('--dot-y', cy.toFixed(1) + 'px');
    s.setProperty('--flood', (far / 20 * 1.04).toFixed(2));
    setMenuOpen(o => !o);
  };
  return (
    <header className={'nav' + (menuOpen ? ' menu-on' : '')}>
      <nav className="nav-links" aria-label="Primary">
        {TABS.map(n => (
          <Link key={n.route} to={n.to} className={'nav-link' + (route === n.route ? ' on' : '')}
                aria-current={route === n.route ? 'page' : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      <Link to="/" className="nav-logo" aria-label="Home"><Icon.Logo/></Link>
      <span className="nav-right">
        <ThemeButton theme={theme} toggle={toggle}/>
        <CvButton/>
        <button type="button" className="nav-burger" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen} onClick={toggleMenu}>
          {/* three bars: each one's outer span slides, its inner one turns,
              so the closing and the opening can run in two beats */}
          <span className="ln" aria-hidden="true"><i/></span>
          <span className="ln" aria-hidden="true"><i/></span>
          <span className="ln" aria-hidden="true"><i/></span>
        </button>
      </span>
    </header>
  );
}

function Menu({ open, route, close, theme, toggle }){
  const P = PROFILE();
  const bodyRef = useRef(null);
  // The page you are on is set wide (Archivo's width axis), but on a phone a
  // long word set wide runs off the screen. Each label gets the widest
  // setting that still fits its row, measured on a hidden copy so a running
  // transition never skews the reading.
  useLayoutEffect(() => {
    const body = bodyRef.current; if (!body) return;
    const fit = () => {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0';
      body.appendChild(probe);
      body.querySelectorAll('.menu-link').forEach(a => {
        const lbl = a.querySelector('.lbl'), n = a.querySelector('.n');
        const cs = getComputedStyle(lbl);
        ['fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','textTransform'].forEach(k => { probe.style[k] = cs[k]; });
        probe.textContent = lbl.textContent;
        const room = a.clientWidth - (n ? n.offsetWidth + 12 : 0) - 4;
        let w = 125;
        for (; w > 62; w -= 3){
          probe.style.fontVariationSettings = "'wdth' " + w;
          if (probe.offsetWidth <= room) break;
        }
        a.style.setProperty('--wmax', Math.max(62, w));
      });
      probe.remove();
    };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    if (window.__lenis) window.__lenis.stop();
    // the screen turns orange, so the strip under the Dynamic Island does too
    const was = topAccent;
    topAccent = true; paintTop();
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
      if (window.__lenis) window.__lenis.start();
      topAccent = was; paintTop();
    };
  }, [open, close]);
  return (
    <div className={'menu' + (open ? ' open' : '')} aria-hidden={!open}>
      <span className="menu-flood" aria-hidden="true"/>
      <div className="menu-body" ref={bodyRef}>
      {TABS.map((n, i) => (
        <Link key={n.route} to={n.to} className={'menu-link' + (route === n.route ? ' on' : '')}
              style={{ '--i': i }} tabIndex={open ? 0 : -1} onClick={close}
              aria-current={route === n.route ? 'page' : undefined}>
          <span className="n">{String(i + 1).padStart(2, '0')}</span><span className="lbl">{n.label}</span>
        </Link>
      ))}
      <div className="menu-foot">
        <span className="menu-socials">
          {P.linkedin && P.linkedin !== '#' ? <a className="soc" href={P.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" tabIndex={open ? 0 : -1}><Icon.Linkedin/></a> : null}
          {P.github && P.github !== '#' ? <a className="soc" href={P.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" tabIndex={open ? 0 : -1}><Icon.Github/></a> : null}
          {P.email ? <a className="soc" href={'mailto:' + P.email} aria-label="Email" tabIndex={open ? 0 : -1}><Icon.Mail/></a> : null}
        </span>
        <ThemeButton theme={theme} toggle={toggle} className="soc"/>
      </div>
      </div>
    </div>
  );
}

/* ── Reading progress + back to top ────────────────────────────────────── */
function Progress(){
  const ref = useRef(null);
  useScrollFrame(() => {
    const el = ref.current; if (!el) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    el.style.setProperty('--p', p.toFixed(4));
    el.classList.toggle('at-top', window.scrollY < 8);
  }, []);
  return <div className="progress at-top" ref={ref} aria-hidden="true"/>;
}

// The back-to-top button is a round chip: an ink disc with the orange
// round end inside, carrying an arrow. It steps aside once the footer comes
// into view, since the footer has its own way back up.
function ToTop(){
  const [show, setShow] = useState(false);
  useScrollFrame(() => {
    const foot = document.querySelector('.foot');
    const footIn = foot ? foot.getBoundingClientRect().top < window.innerHeight - 24 : false;
    setShow(window.scrollY > window.innerHeight * 1.1 && !footIn);
  }, []);
  return (
    <button type="button" className={'to-top' + (show ? ' show' : '')} tabIndex={show ? 0 : -1}
            aria-label="Back to top" title="Back to top"
            onClick={() => {
              if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.1 });
              else window.scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
            }}>
      <span className="to-top-c" aria-hidden="true"/>
      <svg className="to-top-i" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M9 15V3.6M4 8.4 9 3.4l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
}

/* ── Footer — an orange band, edge to edge: the pages on the left, the
   stickers in the middle, where I am on the right ─────────────────────── */
/* The tiles are stickers: a white die-cut edge, the orange face and a solid
   white glyph, each slightly tilted, overlapping like a row stuck on by hand.
   Both outlines are rounded squares traced by an unsteady hand: points along
   the outline drift a little (a seeded random walk, eased back so the shape
   closes) and a smooth curve goes through them. 200-unit box. */
function wobSquare(seed, m, r, amp){
  let t = seed * 7919 + 13;
  const rnd = () => { t = (t * 9301 + 49297) % 233280; return t / 233280 - .5; };
  const S = 200, side = S - 2 * m - 2 * r, arc = Math.PI * r / 2, L = 4 * (side + arc);
  const at = u => {
    let d = ((u % 1) + 1) % 1 * L;
    const st = [[m + r, m], [S - m, m + r], [S - m - r, S - m], [m, S - m - r]], dir = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const cn = [[S - m - r, m + r, -Math.PI / 2], [S - m - r, S - m - r, 0], [m + r, S - m - r, Math.PI / 2], [m + r, m + r, Math.PI]];
    for (let k = 0; k < 4; k++){
      if (d <= side) return [st[k][0] + dir[k][0] * d, st[k][1] + dir[k][1] * d, dir[k][1], -dir[k][0]];
      d -= side;
      if (d <= arc){ const a = cn[k][2] + d / r; return [cn[k][0] + r * Math.cos(a), cn[k][1] + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
      d -= arc;
    }
    return [st[0][0], st[0][1], 0, -1];
  };
  const N = 32, raw = [];
  let w = 0;
  for (let i = 0; i < N; i++){ w = w * .6 + rnd() * amp; raw.push(w); }
  const drift = raw[N - 1] - raw[0];
  const pts = raw.map((v, i) => { const [x, y, nx, ny] = at(i / N); const o = v - drift * i / N; return [x + nx * o, y + ny * o]; });
  const f = n => n.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < N; i++){
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
const STICKER_GLYPHS = {
  mail: `<path d="M48 66C78 62.5 124 62.5 153 66.5C155.5 90 155 115 152.5 137C122 140.5 79 140 49 136.5C46 113 46 89 48 66Z"/>
    <path class="ln" stroke-width="8" d="M55 74C73 90 88 101 100.5 107.5C113 101 128 90 146 74"/>`,
  linkedin: `<path d="M57.5 63.5C57 56 62.5 51 69.5 51.2C77 51.5 81.5 57 81 64C80.5 71 75 75.5 68.5 75.2C62 74.8 58 70 57.5 63.5Z"/>
    <path d="M58.5 86.5C65.5 84.5 73.5 84.8 80.5 86.5L81.5 147.5C74 149.5 66 149.3 58.5 147.5Z"/>
    <path d="M96 147.5L95 86.5C101.5 84.8 108.5 84.8 114.5 86.5L114.8 95C120.5 87.5 129 83.5 139.5 84.5C155 86 161.5 97.5 161.5 113L162 147.5C155 149.5 147.5 149.3 140.5 147.5L140.5 117C140.5 106.5 136.5 101.5 129 101.5C120.5 101.5 115.5 108 115.5 117.5L116 147.5C109 149.5 102.5 149.3 96 147.5Z"/>`,
  github: `<path d="M60 94C58.5 81.5 62 71 68.5 63L67 43C76.5 45 85 49.5 91.5 55.5C97 54.3 103.5 54.3 109 55.5C115.5 49.5 124 45 133.5 43L132 63C138.5 71 142 81.5 140.5 94C138 113 121.5 125 100.3 125C79 125 62.5 113 60 94Z"/>
    <path d="M82.5 117C77.5 131 76 150 78.5 167.5C92.5 170 108 170 122 167.5C124.5 150 123 131 118 117C113 121.5 107 123.5 100.3 123.5C93.5 123.5 87.5 121.5 82.5 117Z"/>
    <path class="tl" stroke-width="11.5" d="M80 156C66 158 56 152 52.5 141C50 133 53.5 126.5 59.5 125.5"/>`,
  cv: `<path d="M62 44C80 42.5 104 42.5 121 44L143 66.5C144.5 95 144.5 128 143 157C116 159 89 159 62 157C60 120 60 81 62 44Z"/>
    <path class="hole" d="M120 44.5L120.5 67.5L142.5 67Z"/>
    <path class="ln" stroke-width="7" d="M77 104H127M77 121H127M77 138H108"/>
    <path class="ln" stroke-width="7" d="M93 78.5C88 74.5 79.5 76 78.5 84C77.5 92.5 85.5 96 92.5 92M98.5 75.5L104.5 94.5L110.5 75.5"/>`,
  check: `<path class="ln tk" stroke-width="16" d="M58 104L88 133L144 72"/>`,
};
const STICKER_TILT = [9, -8, 7, -10];
const STICKER_CUT  = STICKER_TILT.map((_, i) => wobSquare(11 + i * 17, 2, 48, 2.2));
const STICKER_FACE = STICKER_TILT.map((_, i) => wobSquare(5 + i * 29, 15, 38, 1.4));

function Footer(){
  const P = PROFILE();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const TZ = 'Europe/Amsterdam';
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  // how Rotterdam's clock sits against the visitor's
  const gap = Math.round((new Date(now.toLocaleString('en-US', { timeZone: TZ })) - new Date(now.toLocaleString('en-US'))) / 36e5);
  const offset = gap === 0 ? 'same time as you' : gap > 0 ? gap + 'h ahead of you' : -gap + 'h behind you';
  const updated = new Date(document.lastModified).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const hasMail = P.email && P.email !== '#';

  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const copyMail = useCallback(e => {
    if (!hasMail) return;
    e.preventDefault();
    const done = () => {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    };
    if (navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(P.email).then(done).catch(() => { window.location.href = 'mailto:' + P.email; });
    } else {
      window.location.href = 'mailto:' + P.email;
    }
  }, [hasMail, P.email]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cv = useCvLinks();
  const socials = [
    { id: 'mail',     label: 'Email',    href: hasMail ? 'mailto:' + P.email : '#', ext: false },
    { id: 'linkedin', label: 'LinkedIn', href: P.linkedin && P.linkedin !== '#' ? P.linkedin : '#', ext: true },
    { id: 'github',   label: 'GitHub',   href: P.github && P.github !== '#' ? P.github : '#', ext: true },
    { id: 'cv',       label: 'My CV',    href: cv.length ? cv[0].href : '#', ext: true },
  ].filter(s => s.href !== '#');

  return (
    <footer className="foot">
      <div className="shell foot-inner">
        <svg width="0" height="0" className="stk-defs" aria-hidden="true">
          <filter id="stk-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.25" result="s"/>
            <feComposite in="s" in2="SourceGraphic" operator="in" result="g"/>
            <feComponentTransfer in="g" result="k"><feFuncA type="linear" slope=".16"/></feComponentTransfer>
            <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="k"/></feMerge>
          </filter>
        </svg>
        <div className="foot-idx">
          <nav className="foot-list" aria-label="Pages">
            <span className="foot-eyebrow">Pages</span>
            {NAV.map(n => <Link key={n.route} to={n.to} className="foot-link">{n.label}</Link>)}
          </nav>
          <div className="stks" style={{ '--n': socials.length }}>
            {socials.map((s, i) => {
              const isMail = s.id === 'mail';
              const done = isMail && copied;
              return (
                <a key={s.id}
                   className={'stk' + (done ? ' copied' : '')}
                   href={s.href}
                   style={{ '--r': STICKER_TILT[i % 4] + 'deg' }}
                   aria-label={isMail ? 'Copy email address' : s.label}
                   target={s.ext ? '_blank' : undefined}
                   rel="noopener noreferrer"
                   onClick={e => { if (isMail) copyMail(e); }}>
                  <span className="stk-in">
                    <span className="stk-sh" aria-hidden="true"/>
                    <svg viewBox="0 0 200 200" aria-hidden="true">
                      <path className="stk-cut" d={STICKER_CUT[i % 4]}/>
                      <path className="stk-face" d={STICKER_FACE[i % 4]} filter="url(#stk-grain)"/>
                      <g className="stk-gl" dangerouslySetInnerHTML={{ __html: STICKER_GLYPHS[done ? 'check' : s.id] }}/>
                    </svg>
                  </span>
                  <span className="stk-tip" aria-hidden="true">{done ? 'Copied' : isMail ? 'Copy my email' : s.label}</span>
                </a>
              );
            })}
          </div>

          <div className="foot-list foot-list-r">
            <span className="foot-eyebrow">Currently</span>
            <span>Rotterdam, NL · {time}</span>
            <span>{offset}</span>
            <span>Updated {updated}</span>
          </div>
        </div>

        <div className="foot-base">
          <span className="foot-brand"><Icon.Logo/> {P.name}</span>
          <button type="button" className="foot-top" onClick={() => {
            if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.1 });
            else window.scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
          }}>Back to top <Icon.ArrowDown/></button>
        </div>
      </div>
    </footer>
  );
}

/* ── App ───────────────────────────────────────────────────────────────── */
// The addresses already seen since this page load. A page stages itself in
// full once; after that it only has to show up (see `.is-again`, `.is-back`).
const seen = new Set();

// Where you were on each history entry, so going back puts you there again. It
// lives in memory on purpose: a reload forgets it and starts at the top, where
// the splash needs the dot of the name to be.
const scrollAt = new Map();
const newEntry = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let entry = (history.state && history.state.id) || newEntry();
history.replaceState(Object.assign({}, history.state, { id: entry }), '');
let here = location.pathname;

const coverOf = path => document.querySelector('a.pcard[href="' + path + '"] .pcard-media');

// The share tags follow the route. Navigation never reloads the page, so the
// <head> keeps the tags of the page first loaded, and Safari / iOS build a
// link preview from the open page's own tags, not by fetching the link: share
// a project after arriving from the home page and you got the site card.
// tools/build.mjs writes every page's tags into its static HTML, so copy them
// from there rather than keep a second list here.
const SHARE_TAGS = 'meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"]';
let shareFor = location.pathname;   // the page as loaded already has its own tags
function syncShareTags(path){
  if (path === shareFor) return;
  shareFor = path;
  fetch(path.endsWith('/') ? path : path + '/')
    .then(r => r.ok ? r.text() : null)
    .then(html => {
      if (!html || shareFor !== path) return;          // a 404, or the visitor has moved on
      const next = new DOMParser().parseFromString(html, 'text/html').head.querySelectorAll(SHARE_TAGS);
      if (!next.length) return;
      document.head.querySelectorAll(SHARE_TAGS).forEach(n => n.remove());
      const frag = document.createDocumentFragment();
      next.forEach(n => frag.appendChild(document.importNode(n, true)));
      const title = document.head.querySelector('title');
      title ? title.after(frag) : document.head.appendChild(frag);
    })
    .catch(() => {});
}

function App(){
  const [theme, toggle] = useTheme();
  const [loc, setLoc]   = useState(() => { seen.add(location.pathname); return parsePath(location.pathname); });
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const firstCount = useRef(true);

  const commit = useCallback((to, push, grown) => {
    const url = new URL(to, location.origin);
    scrollAt.set(entry, window.scrollY);
    if (push){
      entry = newEntry();
      history.pushState({ id: entry }, '', url.pathname + url.search + url.hash);
    } else {
      entry = (history.state && history.state.id) || newEntry();
    }
    here = url.pathname;
    const visit = !push ? 'back' : seen.has(url.pathname) ? 'again' : '';
    const saved = push ? 0 : scrollAt.get(entry) || 0;
    seen.add(url.pathname);
    setLoc(Object.assign(parsePath(url.pathname), { visit, saved, grown }));
    if (push){
      if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    }
    if (url.hash && !saved){
      setTimeout(() => { const el = document.querySelector(url.hash); if (el) scrollToEl(el, -60); }, 140);
    }
  }, []);

  // Back where you were, before the page paints. A page that measures itself
  // after mounting (About's timeline) is not tall enough yet on the first try.
  useLayoutEffect(() => {
    if (loc.visit !== 'back') return;
    jumpTo(loc.saved);
    let tries = 0, raf = 0;
    const settle = () => {
      if (Math.abs(window.scrollY - loc.saved) < 2 || ++tries > 40) return;
      jumpTo(loc.saved);
      raf = requestAnimationFrame(settle);
    };
    raf = requestAnimationFrame(settle);
    return () => cancelAnimationFrame(raf);
  }, [loc]);

  const navigate = useCallback((to, card) => {
    setMenuOpen(false);
    const url = new URL(to, location.origin);
    if (url.pathname === location.pathname){
      const el = url.hash ? document.querySelector(url.hash) : null;
      if (el) { scrollToEl(el, -60); return; }
      if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1 });
      else window.scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
      return;
    }
    // Mount the destination on the click; CSS animates it into place. A card
    // goes further: its cover grows into the project's.
    const media = card ? card.querySelector('.pcard-media') : null;
    fly(() => commit(to, true, !!media), media, () => document.querySelector('.pp-cover'));
  }, [commit]);

  useEffect(() => { window.__nav = navigate; }, [navigate]);

  // index.html asks the browser not to restore the old scroll position on a
  // reload; this is the safety net for the ones that do it anyway. It runs
  // before the smooth-scroll engine is built, so nothing fights over it.
  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    const onPop = e => {
      setMenuOpen(false);
      const left = here;
      const update = () => commit(location.pathname + location.hash, false);
      // A swipe back on iOS has already slid the page across under the finger,
      // and playing a morph on top of it would show the same move twice.
      const native = e.hasUAVisualTransition === undefined
        ? window.matchMedia('(pointer: coarse)').matches
        : e.hasUAVisualTransition;
      if (native || location.pathname === left){ update(); return; }
      const from = document.querySelector('.pp-cover') || coverOf(location.pathname);
      fly(update, from, () => coverOf(left) || document.querySelector('.pp-cover'));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [commit]);

  // Smooth scroll — desktop pointers only, and never with reduced motion.
  useEffect(() => {
    if (reduceMotion() || !window.Lenis) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const lenis = new window.Lenis({
      lerp: .14,
      smoothWheel: true,
    });
    window.__lenis = lenis;
    let raf = 0;
    const loop = time => { lenis.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); window.__lenis = null; };
  }, []);

  // Page title + analytics
  useEffect(() => {
    const P = PROFILE();
    const base = P.name || 'Arthur Ottevaere';
    let t = base + ' — Portfolio';
    if (loc.route === 'work' && loc.sub){ const p = projById(loc.sub); t = (p ? p.title : 'Project') + ' · ' + base; }
    else if (loc.route === 'work')    t = 'Projects · ' + base;
    else if (loc.route === 'about')   t = 'About · ' + base;
    else if (loc.route === 'world')   t = 'Around the world · ' + base;
    else if (loc.route === 'contact') t = 'Contact · ' + base;
    else if (loc.route === '404')     t = 'Not found · ' + base;
    document.title = t;
    if (firstCount.current){ firstCount.current = false; return; }
    syncShareTags(location.pathname);
    const gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: location.pathname, title: t });
  }, [loc]);

  /* The splash closes into the dot: the orange screen shrinks to exactly the
     dot of the name (or the logo's dot elsewhere), then the hero rises. */
  useEffect(() => {
    const boot = document.getElementById('boot');
    if (!boot){ setReady(true); window.__topUnlock(); return; }
    const start = window.__bootStart || performance.now();
    // The greeting sequence is the point of the splash, so it always plays in
    // full — a fast load waits for it rather than cutting it in half.
    const MIN = window.__bootHold || 600;
    let dead = false;
    const wait = ms => new Promise(r => setTimeout(r, ms));

    (async () => {
      try { await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(900)]); } catch (e) {}
      await wait(Math.max(0, MIN - (performance.now() - start)));
      if (dead) return;
      if (window.__bootStop) window.__bootStop();

      const finish = () => { boot.remove(); setReady(true); };
      const heroDot = document.getElementById('hero-dot');
      const inView = el => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.top > 0 && r.bottom < window.innerHeight;
      };
      const target = inView(heroDot) ? heroDot : document.querySelector('.nav-logo svg circle');

      if (reduceMotion() || !target || !('clipPath' in boot.style)){
        boot.classList.add('fade');
        window.__topUnlock();
        setTimeout(finish, 450);
        return;
      }
      const r  = target.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const R  = coverRadius(cx, cy, window.innerWidth, window.innerHeight);
      boot.classList.add('leaving');
      boot.style.clipPath = 'circle(' + R.toFixed(0) + 'px at ' + cx.toFixed(0) + 'px ' + cy.toFixed(0) + 'px)';
      void boot.offsetWidth;                                  // commit the start state
      setTimeout(() => {
        boot.classList.add('closing');
        window.__topUnlock();                 // the top of the screen turns to paper
        boot.style.clipPath = 'circle(' + Math.max(4, r.width / 2).toFixed(0) + 'px at ' + cx.toFixed(0) + 'px ' + cy.toFixed(0) + 'px)';
        setTimeout(() => setReady(true), 620);                 // the name rises as it lands
        setTimeout(finish, 1000);
      }, 170);
    })();

    return () => { dead = true; };
  }, []);

  let Page;
  if (loc.route === 'work')         Page = loc.sub ? <ProjectPage id={loc.sub}/> : <Projects/>;
  else if (loc.route === 'about')   Page = <About/>;
  else if (loc.route === 'world')   Page = <World/>;
  else if (loc.route === 'contact') Page = <Contact/>;
  else if (loc.route === '404')     Page = <NotFound/>;
  else                              Page = <Home ready={ready}/>;

  return (
    <>
      <a className="sr-only" href="#main">Skip to content</a>
      <Progress/>
      <Nav route={loc.route} theme={theme} toggle={toggle} menuOpen={menuOpen} setMenuOpen={setMenuOpen}/>
      <Menu open={menuOpen} route={loc.route} close={() => setMenuOpen(false)} theme={theme} toggle={toggle}/>
      <main id="main" className={'page-wrap' + (loc.route === 'home' ? ' page-home' : '') + (loc.visit ? ' is-' + loc.visit : '') + (loc.grown ? ' is-grown' : '')} key={loc.route + '/' + loc.sub}>
        {Page}
      </main>
      <Footer/>
      <ToTop/>
      <RunOverlay/>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
