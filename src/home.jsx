// =============================================================================
//  home.jsx — the landing: name + project folder, the dot that becomes the intro.
//
//  THE PAGE, IN ONE PARAGRAPH
//  The name on the left, the project folder on the right as the object of the
//  page (hover it: the front tips toward you and the sheets fan out). The hero
//  is pinned for the first three screens: as you scroll, the orange dot of
//  "ARTHUR●" grows into a full-screen page where the intro fills in word by
//  word, and that page contracts into the dot of "Let's talk●", the contact
//  heading that follows. One gesture, three acts, native scroll only.
// =============================================================================

const { useState, useEffect, useMemo, useRef } = React;

function Home({ ready }){
  const rootRef = useRef(null);
  useReveals(rootRef, []);
  return (
    <div className="page page-home" ref={rootRef}>
      <NightSky/>
      <HeroScene ready={ready}/>
      <ContactBlock/>
    </div>
  );
}

/* ── Hero + intro veil ─────────────────────────────────────────────────── */
function HeroScene({ ready }){
  const P = PROFILE();
  const animated = !reduceMotion();

  const nameRef  = useRef(null);
  const dotRef   = useRef(null);
  const veilRef  = useRef(null);
  const innerRef = useRef(null);
  const footRef  = useRef(null);
  const discRef  = useRef(null);
  const discInRef = useRef(null);
  const wordRefs = useRef([]);
  useRunaway(dotRef);                            // five clicks on the dot: see run.jsx

  const full  = (P.name || 'Arthur Ottevaere').trim().split(/\s+/);
  const first = (full.shift() || '').toUpperCase();
  const last  = full.join(' ').toUpperCase();
  const words = useMemo(() => fillWords(P.tagline || ''), [P.tagline]);

  // Letters are individual spans so each can carry its own width — that is
  // what lets the name breathe under the cursor.
  const letters = (word, key) => Array.from(word).map((c, i) => (
    <span className="v" key={key + i}>{c === ' ' ? ' ' : c}</span>
  ));

  useEffect(() => {
    const nameEl = nameRef.current, dot = dotRef.current, veil = veilRef.current;
    if (!nameEl) return;
    const hero  = nameEl.closest('.hero');
    const lines = Array.prototype.slice.call(nameEl.querySelectorAll('.hero-line'));
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion();
    let mx = -1e5, my = -1e5, raf = 0, settled = false, alive = true, named = false;
    let catchK = 0;                                // scale written on the catch disc
    // On a phone a flick of the thumb carries the page past the whole opening
    // (or closing) of the dot in a frame or two, so it jumped between a dot and
    // the full screen. There the disc and the words chase the scroll instead,
    // closing most of the gap in about a fifth of a second. A mouse or a
    // trackpad already scrolls smoothly, so there they follow the page exactly.
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let ys = -1, lastT = 0;
    // On a phone the disc is not a clip-path: animating one repaints the whole
    // full-screen layer (and its text) on every frame, which an iPhone cannot
    // keep up with, so the page froze for a moment and then jumped. There the
    // disc is a round box the compositor only moves and scales, clipping the
    // words; the box inside it takes the exact opposite transform, so the
    // words stay still on the screen and are cut by the edge of the disc,
    // just as the clip-path cuts them on a computer.
    const DISC_R = 320;                            // half of .veil-disc in the stylesheet
    if (coarse && veilRef.current) veilRef.current.classList.add('is-disc');
    const CATCH_R = 60;                            // half of its size in the stylesheet
    const HANDOFF = 56;                            // px radius where the disc takes over
    const narrow = () => window.innerWidth <= 860;

    // The name is a justified block. One size for both lines: as big as the
    // last name allows, and never taller than the folder beside it. Then each
    // line picks the width axis that runs it exactly edge to edge. The last
    // name rests at 68, not at the axis' 62, so that when the cursor opens
    // some of its letters the others have room to tighten (see breathe).
    function fit(){
      const W = nameEl.clientWidth * (narrow() ? .88 : 1);   // phones: a touch inside the margins
      if (!W || !lines.length) return;
      nameEl.querySelectorAll('.v').forEach(v => { v.style.fontVariationSettings = ''; });
      lines.forEach(l => { l.style.transform = ''; });
      const word = l => l.querySelector('.hero-word');
      const wAt = (l, st) => { word(l).style.fontStretch = st + '%'; return l.offsetWidth; };
      const l2 = lines[lines.length - 1];
      nameEl.style.fontSize = '100px';
      let fs = 100 * W / wAt(l2, 68);
      const inner = hero.clientHeight - parseFloat(getComputedStyle(hero).paddingTop) - 90;
      fs = Math.min(fs, (narrow() ? inner * .36 : inner * .74) / 1.64);
      nameEl.style.fontSize = fs.toFixed(2) + 'px';
      lines.forEach(l => {
        let lo = 62, hi = 125;
        if (wAt(l, hi) <= W) lo = hi;
        else for (let k = 0; k < 12; k++){ const m = (lo + hi) / 2; if (wAt(l, m) > W) hi = m; else lo = m; }
        word(l).style.fontStretch = lo.toFixed(2) + '%';
        l.dataset.base = lo; l.dataset.w = l.offsetWidth;
      });
      // the folder: as wide as its column allows on a desktop; on a phone,
      // whatever height is left between the name and the buttons
      const fold = hero.querySelector('.hero-fold'), hf = hero.querySelector('.hf');
      if (fold && hf){
        const fw = fold.clientWidth, cs = getComputedStyle(hero);
        let s;
        if (narrow()){
          const pitch = hero.querySelector('.hero-pitch');
          const ctas = hero.querySelector('.hero-ctas').offsetHeight;   // two rows on the narrowest screens
          const used = nameEl.offsetHeight + (pitch ? pitch.offsetHeight + 16 : 0) + (ctas > 60 ? ctas + 8 : 52) + 2 * 30 + 22 + window.innerHeight * .035;
          const left = hero.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - used;
          s = Math.min(fw * .86 / 424, left / 450, 1);
        } else {
          const room = hero.clientHeight - parseFloat(cs.paddingTop) - 60;
          s = Math.min(fw * 1.02 / 424, room / 560, 1.15);
        }
        hf.style.setProperty('--s', Math.max(narrow() ? .26 : .4, s).toFixed(4));
      }
      named = true; breathe(false);
    }

    // Under the cursor the near letters open and get a little bolder. A line
    // must keep its exact width so the folder beside it never moves: the far
    // letters tighten to pay for it, the near ones only open as much as the
    // far ones can give back, and anything left over is taken back by a scale,
    // which never touches layout.
    function breathe(on){
      lines.forEach(line => {
        const base = +line.dataset.base, W = +line.dataset.w; if (!W) return;
        const vs = Array.prototype.slice.call(line.querySelectorAll('.v'));
        const ks = vs.map(v => { if (!on) return 0; const r = v.getBoundingClientRect();
          return smooth(1 - Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my) / 200); });
        const sk = ks.reduce((a, k) => a + k, 0), budget = ks.reduce((a, k) => a + (1 - k) * (base - 62), 0) * .9;
        const A = sk > 0 ? Math.min(30, budget / sk) : 0;
        const set = d => vs.forEach((v, i) => {
          const wd = clamp(base + ks[i] * A - d * (1 - ks[i]), 62, 125);
          v.style.fontVariationSettings = on ? "'wdth' " + wd.toFixed(1) + ", 'wght' " + Math.round(850 + ks[i] * 26) : '';
        });
        set(0);
        let w = line.offsetWidth;
        if (w > W + .5){
          const sens = vs.reduce((a, v, i) => a + (1 - ks[i]) * v.offsetWidth / Math.max(62, base), 0);
          let d = 0;
          for (let it = 0; it < 3 && w > W + .5 && sens > 0; it++){ d += (w - W) / sens; set(d); w = line.offsetWidth; }
        }
        line.style.transform = w > W + .5 ? 'scale(' + (W / w).toFixed(4) + ')' : '';
      });
    }

    function frame(){
      raf = 0;
      const vh = window.innerHeight, vw = window.innerWidth, y = window.scrollY;
      const now = performance.now();
      if (!coarse || ys < 0) ys = y;
      else {
        ys += (y - ys) * (1 - Math.exp(-Math.min(64, now - lastT) / 75));
        if (Math.abs(y - ys) < .5) ys = y;
      }
      lastT = now;
      if (ys !== y) schedule();                    // keep chasing until it lands
      const G0 = .18 * vh, G1 = .86 * vh, F0 = .95 * vh, F1 = 2.0 * vh;

      // the name breathes only while the hero is still the page
      const on = hover && mx > -1e4 && y < .25 * vh && !hero.classList.contains('is-track');
      if (on || named){ breathe(on); named = on; }

      if (!veil || !dot) return;

      const fd  = document.getElementById('contact-dot');
      const fdr = fd ? fd.getBoundingClientRect() : null;
      // The disc is home while "Let's talk" is still low on the screen (62%
      // down), so by the time the heading is in view the dot is at rest.
      const S1 = fdr ? (y + fdr.top + fdr.height / 2 - .62 * vh) : Infinity;
      const S0 = Math.max(F1 + .08 * vh, S1 - .8 * vh);

      // Once the hand-off is complete, leave the finished scene alone.
      if (ys >= S1 && settled) return;
      settled = ys >= S1;
      const dr = dot.getBoundingClientRect();
      const c0 = { x: dr.left + dr.width / 2, y: dr.top + dr.height / 2, r: dr.width / 2 };

      let show = false, cx = 0, cy = 0, r = 0, t, fade = 1, k = 0;
      // progress reads the chased scroll (ys); the next dot's position is
      // its real one, so the disc still lands exactly on it
      if (ys > G0 && ys < G1){                     // the dot opens
        t = easeIO((ys - G0) / (G1 - G0));
        show = true; cx = c0.x; cy = c0.y;
        r = lerp(c0.r, coverRadius(cx, cy, vw, vh), t);
      } else if (ys >= G1 && ys < S0){             // it holds the screen
        show = true; cx = c0.x; cy = c0.y; r = coverRadius(cx, cy, vw, vh);
      } else if (fdr && ys >= S0 && ys < S1){      // it closes into the next dot
        t = easeIO((ys - S0) / (S1 - S0));
        cx = fdr.left + fdr.width / 2; cy = fdr.top + fdr.height / 2;
        const dotR = Math.max(1, fdr.width / 2);
        r = lerp(coverRadius(cx, cy, vw, vh), dotR, t);
        fade = 1 - clamp(t * 1.8, 0, 1);           // the words leave before the disc does
        // The end of the collapse belongs to the disc that lives inside the
        // heading: a fixed overlay is painted a frame behind a touch scroll,
        // and at this size the lag shows. The disc travels with the page and
        // rides on the compositor, so it can neither drift nor smear.
        if (r > HANDOFF) show = true;
        else k = r / CATCH_R;
      }
      veil.style.visibility = show ? 'visible' : 'hidden';
      let textOn = fade;
      if (coarse){
        if (show && discRef.current && discInRef.current){
          const sc = Math.max(.001, r / DISC_R);
          discRef.current.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0) scale(' + sc.toFixed(5) + ')';
          discInRef.current.style.transform = 'translate3d(' + (DISC_R - cx / sc).toFixed(2) + 'px,' + (DISC_R - cy / sc).toFixed(2) + 'px,0) scale(' + (1 / sc).toFixed(5) + ')';
        }
      } else if (show) veil.style.clipPath = 'circle(' + r.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
      if (innerRef.current) innerRef.current.style.opacity = textOn.toFixed(3);
      // While the disc is on screen, or the catch disc is still landing, the
      // dot of "Let's talk." may not open into its typing bubble (contact.jsx):
      // the three dots and the disc must never meet.
      if (fd){
        const held = show || k > 0;
        if (held !== fd.classList.contains('held')) fd.classList.toggle('held', held);
        if (held && fd.classList.contains('typing')) fd.classList.remove('typing');
      }
      if (fd && Math.abs(k - catchK) > .0005){
        catchK = k;
        fd.style.setProperty('--catch', k.toFixed(4));
      }
      // iOS tints the strip behind the Dynamic Island with <meta theme-color>.
      // Keep it on whatever is actually at the top of the screen, so the
      // orange runs under the island instead of stopping at a grey bar.
      if (window.__topAccent) window.__topAccent(show && Math.hypot(cx - vw / 2, cy) < r);

      // the intro fills in, word by word
      const f = clamp((ys - F0) / (F1 - F0), 0, 1);
      const spans = wordRefs.current, spread = 3.4, head = f * (spans.length + spread);
      spans.forEach((s, i) => { if (s) s.style.opacity = (.2 + .8 * clamp((head - i) / spread, 0, 1)).toFixed(3); });
      if (footRef.current) footRef.current.classList.toggle('on', f > .72);
    }

    function schedule(){ if (!raf) raf = requestAnimationFrame(frame); }
    function onMove(e){ mx = e.clientX; my = e.clientY; schedule(); }
    function onLeave(){ mx = my = -1e5; schedule(); }
    function relayout(){ if (!alive) return; settled = false; fit(); schedule(); }

    // the dot is about to run on the name: every letter back to its rest, now
    const onTrack = () => { if (named){ breathe(false); named = false; } };

    fit();
    if (!animated){
      // nothing moves, but the name still waits for its font, and for a resize
      const refit = () => { if (alive) fit(); };
      window.addEventListener('resize', refit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
      const t = setTimeout(refit, 400);
      return () => { alive = false; clearTimeout(t); window.removeEventListener('resize', refit); };
    }
    frame();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', relayout);
    window.addEventListener('ao:track', onTrack);
    if (hover){
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    const t1 = setTimeout(relayout, 400);

    return () => {
      alive = false;
      if (window.__topAccent) window.__topAccent(false);
      clearTimeout(t1);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', relayout);
      window.removeEventListener('ao:track', onTrack);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [animated]);

  return (
    <>
      <section className={'hero-scene' + (animated ? ' is-animated' : '')}>
        <div className="hero-sticky">
          <div className={'hero' + (ready ? ' in' : '')}>
            <div className="hero-row">
              <div className="hero-left">
                <h1 className="hero-name" ref={nameRef} aria-label={P.name}>
                  <span className="hero-line hero-l1">
                    <span className="mask"><span className="mask-in" style={{ '--i': 0 }}>
                      <span className="hero-word" aria-hidden="true">{letters(first, 'a')}</span>
                    </span></span>
                    {/* outside the mask: the splash closes onto the dot where
                        it rests, then the name rises beside it */}
                    <span className="hero-dot" id="hero-dot" ref={dotRef}><i/></span>
                  </span>
                  <span className="hero-line hero-l2">
                    <span className="mask"><span className="mask-in" style={{ '--i': 1 }}>
                      <span className="hero-word" aria-hidden="true">{letters(last, 'b')}</span>
                    </span></span>
                  </span>
                </h1>
                {P.pitch ? <p className="hero-pitch">{emphasise(P.pitch)}</p> : null}
                <div className="hero-ctas">
                  <ChipBtn to="/work/" icon="folder">View projects</ChipBtn>
                  <GetInTouch/>
                </div>
              </div>
              <div className="hero-fold">
                <HeroFolder ready={ready}/>
              </div>
            </div>
          </div>
        </div>
      </section>

      {animated ? (
        <div className="veil" ref={veilRef} aria-hidden="false">
          {/* on a computer both spans are display:contents; on a phone the
              disc clips the words and the inner span holds them still */}
          <span className="veil-disc" ref={discRef}><span className="veil-disc-in" ref={discInRef}>
          <div className="veil-inner" ref={innerRef}>
            <p className="veil-text">
              {words.map((o, i) => {
                const props = { key: i, className: 'wd', ref: el => { wordRefs.current[i] = el; } };
                return o.em ? <em {...props}>{o.w}{' '}</em> : <span {...props}>{o.w}{' '}</span>;
              })}
            </p>
            <div className="veil-foot on-accent" ref={footRef}>
              <IntroCta/>
            </div>
          </div>
          </span></span>
        </div>
      ) : (
        <section className="intro-static">
          <div className="shell veil-inner">
            <p className="veil-text">{emphasise(P.tagline || '')}</p>
            <div className="veil-foot on-accent on"><IntroCta/></div>
          </div>
        </section>
      )}
    </>
  );
}

/* ── The way out of the intro ──────────────────────────────────────────────
   The orange page is the one moment the whole screen belongs to a single
   idea, so it is also the best place to send people to the long version of
   the story. The link is a real button, not a footnote. */
function IntroCta(){
  return <ChipBtn to="/about/" icon="me">About me</ChipBtn>;
}

/* ── The project folder ────────────────────────────────────────────────────
   The object of the landing. Three project sheets (homeDeck in data.js)
   peek out of a glass pocket; hover it and the front tips toward you and the
   sheets rise and fan out. A sheet opens its project, the pocket /work/.
   On a phone nothing hovers: the first tap opens it, and only then do the
   sheets and the pocket behave as links. A tap elsewhere closes it. */

// The folder is drawn at one size (424 × 354 for the pocket) and scaled as a
// whole, so the clip paths can stay in plain units. Bottom corners are
// continuous-curvature and the same on both layers; the back stops 3 units
// short so no sliver of it shows under the pocket.
const FOLDER_BACK  = 'M0 24 C0 11 11 0 24 0 L146 0 C160 0 166 5 174 14 L182 23 C188 29 194 31 204 31 L400 31 C413 31 424 42 424 55 L424 312 C424 341 414 351 385 351 L39 351 C10 351 0 341 0 312 Z';
const FOLDER_FRONT = 'M0 168 C0 152 12 140 28 140 L176 140 C214 140 222 80 262 80 L396 80 C412 80 424 92 424 108 L424 314 C424 344 414 354 384 354 L40 354 C10 354 0 344 0 314 Z';

// A spring, sub-stepped on real elapsed time so a throttled tab still settles
// the same way. Both springs of the folder may overshoot past their target.
function Spring(x, k, c){ this.x = x; this.v = 0; this.t = x; this.k = k; this.c = c; }
Spring.prototype.step = function(dt){
  while (dt > 0){ const h = Math.min(.008, dt); dt -= h;
    this.v += (this.k * (this.t - this.x) - this.c * this.v) * h; this.x += this.v * h; }
};

// The pocket's outline, sampled once, then projected exactly the way the
// browser draws the tipped front (rotateX about its bottom edge, seen through
// the parent's 1500px perspective from 212 / -160): the clip of the glass.
let FRONT_PTS = null;
function frontOutline(o){
  if (!FRONT_PTS){
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'), pe = document.createElementNS(NS, 'path');
    svg.style.cssText = 'position:absolute;width:0;height:0'; pe.setAttribute('d', FOLDER_FRONT);
    svg.appendChild(pe); document.body.appendChild(svg);
    const L = pe.getTotalLength(); FRONT_PTS = [];
    for (let i = 0; i < 140; i++){ const q = pe.getPointAtLength(L * i / 140); FRONT_PTS.push([q.x, q.y]); }
    svg.remove();
  }
  const a = o * -30 * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), D = 1500, PX = 212, PY = -160, Y0 = 560;
  return 'polygon(' + FRONT_PTS.map(([x, y]) => {
    const dy = (206 + y) - Y0, Y = Y0 + dy * c, Z = dy * sn, k = D / (D - Z);
    return (PX + (x - PX) * k).toFixed(1) + 'px ' + (PY + (Y - PY) * k).toFixed(1) + 'px';
  }).join(',') + ')';
}

// Rest and open targets for the two springs, and the order the sheets leave
// in: each follows the master target a few ms late (middle, right, left).
const FOLD_REST = { front: 0, out: .36 }, FOLD_OPEN = { front: 1, out: 1 };
const FOLD_LAG  = [110, 0, 55];

function FolderSheet({ p, n }){
  return (
    <span className="pf-sheet-c">
      <span className="fc-img"><CoverArt cover={p.cover} title="" eager sizes="240px"/></span>
      <span className="fc-t">{p.short || splitTitle(p)[0]}</span>
      <span className="fc-d">{p.summary}</span>
      <span className="fc-f">
        {(p.tags || []).slice(0, 2).map(t => <span key={t}>{t}</span>)}
        <em>{String(n).padStart(2, '0')}</em>
      </span>
    </span>
  );
}

function HeroFolder({ ready }){
  const all   = PROJS();
  const picks = DATA().homeDeck;
  const chosen = (Array.isArray(picks) && picks.length)
    ? picks.map(id => all.find(p => p.id === id)).filter(Boolean)
    : [...all].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const list = chosen.slice(0, 3).map((p, i) => ({ p, n: i + 1 }));
  // back → front: the second pick on the left, the third in the middle, the
  // first in front on the right
  const sheets = list.length === 3 ? [list[1], list[2], list[0]] : list.slice().reverse();

  const ref = useRef(null);
  const eng = useRef(null);
  const [open, setOpen] = useState(false);

  // the engine: springs → CSS variables, one rAF loop while anything moves
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const real   = Array.prototype.slice.call(el.querySelectorAll('.hf-in > .pf-sheet'));
    const ghosts = Array.prototype.slice.call(el.querySelectorAll('.hf-glass .pf-sheet'));
    const glass  = el.querySelector('.hf-glass');
    const still  = reduceMotion();
    const f = {
      front: new Spring(0, 230, 21), out: new Spring(0, 200, 18),
      tx: new Spring(0, 120, 16), ty: new Spring(0, 120, 16),
      sh: real.map(() => ({ o: new Spring(0, 200, 17), l: new Spring(0, 300, 22) })),
      hist: [], raf: 0, last: 0, timers: [],
    };
    eng.current = f;
    const springs = () => [f.front, f.out, f.tx, f.ty].concat(...f.sh.map(s => [s.o, s.l]));
    const idle = () => springs().every(s => Math.abs(s.t - s.x) < 1e-4 && Math.abs(s.v) < 1e-4);

    function paint(now){
      const o1 = Math.max(0, f.front.x);   // never past shut: a backward tip would shrink the front off the back's edges
      glass.style.clipPath = frontOutline(o1);
      el.style.setProperty('--o1', o1.toFixed(4));
      el.style.setProperty('--tx', f.tx.x.toFixed(3) + 'deg');
      el.style.setProperty('--ty', f.ty.x.toFixed(3) + 'deg');
      f.sh.forEach((s, i) => {
        const st = real[i].style, gs = ghosts[i] && ghosts[i].style;
        const o2 = s.o.x.toFixed(4), lift = (s.l.x * 22 * clamp(s.o.x, 0, 1)).toFixed(2) + 'px', lr = (s.l.x * (i - 1) * -2).toFixed(2) + 'deg';
        st.setProperty('--o2', o2); st.setProperty('--lift', lift); st.setProperty('--lr', lr);
        if (gs){ gs.setProperty('--o2', o2); gs.setProperty('--lift', lift); gs.setProperty('--lr', lr); }   // the copy behind the glass moves with it
      });
    }
    function loop(now){
      const dt = Math.min(.5, (now - f.last) / 1000); f.last = now;
      [f.front, f.out, f.tx, f.ty].forEach(s => s.step(dt));
      f.hist.push([now, f.out.t]); while (f.hist.length > 2 && f.hist[1][0] < now - 300) f.hist.shift();
      f.sh.forEach((s, i) => {
        let t = f.out.t;
        for (let j = f.hist.length - 1; j >= 0; j--) if (f.hist[j][0] <= now - (FOLD_LAG[i] || 0)){ t = f.hist[j][1]; break; }
        s.o.t = t; s.o.step(dt); s.l.step(dt);
      });
      paint(now);
      f.raf = idle() ? 0 : requestAnimationFrame(loop);
    }
    f.kick = () => {
      if (still){ springs().forEach(s => { s.x = s.t; s.v = 0; }); f.sh.forEach(s => { s.o.x = s.o.t = f.out.t; }); paint(); return; }
      if (!f.raf){ f.last = performance.now(); f.raf = requestAnimationFrame(loop); }
    };
    f.set = (front, out) => { f.front.t = front; f.out.t = out; f.kick(); };
    paint();

    const hoverable = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const lean = e => {
      if (!hoverable() || f.out.t < .9) return;
      const r = el.getBoundingClientRect();
      f.ty.t = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * 7;
      f.tx.t = -clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * 4;
      f.kick();
    };
    el.addEventListener('pointermove', lean);
    const lifts = real.map((s, i) => {
      const on = () => { if (hoverable()){ f.sh[i].l.t = 1; f.kick(); } };
      const off = () => { f.sh[i].l.t = 0; f.kick(); };
      s.addEventListener('pointerenter', on); s.addEventListener('pointerleave', off);
      return () => { s.removeEventListener('pointerenter', on); s.removeEventListener('pointerleave', off); };
    });
    return () => {
      if (f.raf) cancelAnimationFrame(f.raf);
      f.timers.forEach(clearTimeout);
      el.removeEventListener('pointermove', lean);
      lifts.forEach(u => u());
      eng.current = null;
    };
  }, []);

  // the entrance: once the name is up, the front lets the sheets out of the
  // pocket and shuts flush behind them
  useEffect(() => {
    const f = eng.current; if (!f || !ready) return;
    const later = (ms, fn) => f.timers.push(setTimeout(fn, ms));
    later(1050, () => { if (!f.opened){ f.front.t = .38; f.kick(); } });
    later(1140, () => { if (!f.opened){ f.out.t = FOLD_REST.out; f.kick(); } });
    later(1380, () => { if (!f.opened){ f.front.t = FOLD_REST.front; f.kick(); } });
  }, [ready]);

  // open ↔ rest. Closing: the sheets start sinking first, the front follows
  // 80 ms later; opening: everything at once (the sheets lag by themselves).
  useEffect(() => {
    const f = eng.current; if (!f) return;
    clearTimeout(f.shut);
    if (open){ f.opened = true; f.set(FOLD_OPEN.front, FOLD_OPEN.out); return; }
    if (!f.opened) return;
    f.out.t = FOLD_REST.out; f.tx.t = 0; f.ty.t = 0; f.kick();
    f.shut = setTimeout(() => { f.front.t = FOLD_REST.front; f.kick(); }, 80);
  }, [open]);

  // a tap elsewhere closes it on a phone
  useEffect(() => {
    if (!open) return;
    const away = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const hover = () => window.matchMedia('(hover: hover)').matches;
  const firstTap = e => { if (!open && !hover()){ e.preventDefault(); setOpen(true); } };
  const total = all.length;

  return (
    <div ref={ref} className="hf"
         onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(true); }}
         onPointerLeave={e => { if (e.pointerType === 'mouse') setOpen(false); }}
         onFocus={e => { if (e.target.matches(':focus-visible')) setOpen(true); }}  // keyboard only: a tap must not open and follow in one go
         onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="hf-in">
        <div className="hf-floor"/>
        <svg className="pf-back" viewBox="0 0 424 354" aria-hidden="true">
          <defs>
            <linearGradient id="pf-back-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FF6A2E"/><stop offset="1" stopColor="#E8440F"/>
            </linearGradient>
          </defs>
          <path d={FOLDER_BACK} fill="url(#pf-back-g)"/>
        </svg>
        {sheets.map(({ p, n }, i) => (
          <Link key={p.id} to={projectPath(p.id)} className={'pf-sheet pf-s' + (i + 1)}
                tabIndex={open ? 0 : -1} onClick={firstTap} aria-label={p.title}>
            <FolderSheet p={p} n={n}/>
          </Link>
        ))}
        <div className="hf-shade" style={{ clipPath: "path('" + FOLDER_BACK + "')" }}/>
        <div className="hf-glass" aria-hidden="true">
          <div className="hf-glass-s">
            <svg className="pf-back" viewBox="0 0 424 354"><path d={FOLDER_BACK} fill="url(#pf-back-g)"/></svg>
            {sheets.map(({ p, n }, i) => (
              <span key={p.id} className={'pf-sheet pf-s' + (i + 1)}><FolderSheet p={p} n={n}/></span>
            ))}
            <div className="hf-shade" style={{ clipPath: "path('" + FOLDER_BACK + "')" }}/>
          </div>
        </div>
        <Link to="/work/" className="pf-front" onClick={firstTap}
              aria-label={'Projects — view all ' + total}
              style={{ clipPath: "path('" + FOLDER_FRONT + "')" }}>
          <span className="hf-tint"/>
          <span className="pf-label">Projects</span>
          <span className="pf-count">{total} projects ›</span>
        </Link>
        <svg className="pf-edge" viewBox="0 0 424 354" aria-hidden="true">
          <defs>
            <linearGradient id="pf-edge-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset=".2" stopColor="#fff" stopOpacity=".6"/><stop offset=".55" stopColor="#fff" stopOpacity="0"/>
            </linearGradient>
          </defs>
          <path d={FOLDER_FRONT} fill="none" stroke="url(#pf-edge-g)" strokeWidth="1.2"/>
        </svg>
      </div>
    </div>
  );
}

/* ── The night sky (dark theme only) ───────────────────────────────────────
   Nothing animates on its own: only your scroll (parallax) and your
   cursor (the links between stars) move it, and the whole thing stops the
   moment you do. One viewport-sized fixed canvas, not a page-tall one, so an
   endless sky costs a fixed amount of memory. */
function NightSky(){
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const hover = window.matchMedia('(hover: hover)').matches;
    const LINK = 118, REACH = 210, PARALLAX = .55;
    let w = 0, h = 0, raf = 0, mx = -9999, my = -9999, stars = [];
    let night = true, fg = '#fafafa', accent = '#FF6E40', fade = 1, sy = 0;
    const wrap = (v, max) => ((v % max) + max) % max;

    function readTheme(){
      const cs = getComputedStyle(document.documentElement);
      fg     = (cs.getPropertyValue('--ink')    || '#ffffff').trim();
      accent = (cs.getPropertyValue('--accent') || '#FF6E40').trim();
      night  = document.documentElement.getAttribute('data-theme') === 'dark';
    }
    function populate(){
      if (!w || !h) return;
      const n = Math.round(Math.max(34, Math.min(105, (w * h) / 17000)));
      stars = Array.from({ length: n }, () => {
        const depth = Math.random();
        return { x: Math.random() * w, y: Math.random() * h, r: .5 + depth * 1.3, a: .13 + depth * .34, p: PARALLAX * (.3 + .7 * depth) };
      });
    }
    function resize(){
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
    }
    function skyFade(){
      const foot = document.querySelector('.foot');
      if (!foot) return 1;
      return clamp(foot.getBoundingClientRect().top / window.innerHeight, 0, 1);
    }
    function draw(){
      ctx.clearRect(0, 0, w, h);
      if (!night || fade <= .001) return;
      const pts = stars.map(s => ({ x: s.x, y: wrap(s.y - sy * s.p, h), r: s.r, a: s.a }));
      if (hover && mx > -9998){
        const near = pts.filter(p => Math.hypot(p.x - mx, p.y - my) < REACH);
        ctx.strokeStyle = accent; ctx.lineWidth = .7;
        for (let i = 0; i < near.length; i++){
          for (let j = i + 1; j < near.length; j++){
            const a = near[i], b = near[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d > LINK) continue;
            const mid = Math.hypot((a.x + b.x) / 2 - mx, (a.y + b.y) / 2 - my);
            ctx.globalAlpha = (1 - d / LINK) * (1 - mid / REACH) * .5 * fade;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const p of pts){
        const k = hover ? Math.max(0, 1 - Math.hypot(p.x - mx, p.y - my) / REACH) : 0;
        ctx.globalAlpha = Math.min(1, p.a + k * .42) * fade;
        ctx.fillStyle = k > .45 ? accent : fg;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * .5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function render(){ raf = 0; sy = window.scrollY; fade = skyFade(); draw(); }
    function schedule(){ if (!raf) raf = requestAnimationFrame(render); }
    function onMove(e){ mx = e.clientX; my = e.clientY; schedule(); }
    function onLeave(){ mx = my = -9999; schedule(); }
    function onResize(){ resize(); schedule(); }
    function onTheme(){ readTheme(); schedule(); }

    readTheme(); resize(); render();
    const obs = new MutationObserver(onTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="sky" aria-hidden="true"/>;
}

Object.assign(window, { Home, FOLDER_BACK, FOLDER_FRONT });   // the folder paths are reused by the Projects title (work.jsx)
