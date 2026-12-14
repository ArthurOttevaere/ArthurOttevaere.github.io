// =============================================================================
//  touch.jsx — "Get in touch", the hero button that divides into the two ways
//  of reaching me: LinkedIn, and the email address (a click copies it).
//
//  At rest it is the ghost ChipBtn, to the pixel. Under the pointer its round
//  end fills the button, pinches and lets go as two pieces INSIDE the button's
//  own outline: neither outer edge ever moves, so the gap with "View projects"
//  is the same before, during and after. The piece under the pointer takes the
//  room and says its name; the icons stay where they are, on the outer sides.
//  Copying runs the two pieces back together into one orange "Email copied".
//
//  On a phone the first tap divides it into two equal halves, the second one
//  acts. Tapping elsewhere or scrolling closes it.
//
//  The liquid outline is computed (one path per drop): Safari draws no SVG
//  filter on HTML. Styles: site.css, "Get in touch".
// =============================================================================

const { useLayoutEffect: useTouchLayout, useRef: useTouchRef } = React;

const GT_GAP = 6;

// distance from (x, u) to a lying capsule, u counted from the shared axis
function gtCap(b, x, u){
  const q = Math.max(Math.abs(x - b.x) - Math.max(0, (b.w - b.h) / 2), 0);
  return Math.hypot(q, u) - b.h / 2;
}

/* Both bodies lie on one axis, so the merged shape is a profile: at each step
   along it, how far out does the shape reach. k is how far they stick. */
function gtDrops(bs, k, cy){
  let lo = 1e9, hi = -1e9, H = 0;
  for (const b of bs){ lo = Math.min(lo, b.x - b.w / 2); hi = Math.max(hi, b.x + b.w / 2); H = Math.max(H, b.h / 2); }
  // they only stick once each shows past the other; nested, they are one plain pill
  const [p, b] = bs;
  const kk = k * clamp(Math.min(Math.abs(b.x + b.w / 2 - p.x - p.w / 2), Math.abs(b.x - b.w / 2 - p.x + p.w / 2)) / (b.h * .7) - .1, 0, 1);
  const f = (a, u) => {
    const d = gtCap(p, a, u), e = gtCap(b, a, u);
    if (kk < .01) return Math.min(d, e);
    const m = Math.max(kk - Math.abs(d - e), 0) / kk;
    return Math.min(d, e) - m * m * kk / 4;
  };
  const out = a => {
    if (f(a, H) < 0) return H;
    let i = 0, o = H;
    for (let n = 0; n < 14; n++){ const m = (i + o) / 2; if (f(a, m) < 0) i = m; else o = m; }
    return i;
  };
  const edge = (i, o) => { for (let n = 0; n < 16; n++){ const m = (i + o) / 2; if (f(m, 0) < 0) i = m; else o = m; } return i; };
  const drops = [];
  let from = null, prev = lo - 4;
  for (let a = lo - 4; a <= hi + 5; a += .5){
    const inside = f(a, 0) < 0;
    if (inside && from === null) from = edge(a, prev);
    if (!inside && from !== null){
      const to = edge(prev, a), n = Math.max(40, Math.ceil(to - from)), A = [], B = [];
      for (let i = 0; i <= n; i++){
        const s = from + (to - from) * (1 - Math.cos(Math.PI * i / n)) / 2, u = out(s);
        A.push(s.toFixed(2) + ' ' + (cy - u).toFixed(2));
        B.push(s.toFixed(2) + ' ' + (cy + u).toFixed(2));
      }
      drops.push({ from, to, d: 'M' + A.join('L') + 'L' + B.reverse().join('L') + 'Z' });
      from = null;
    }
    prev = a;
  }
  return drops;
}

/* Everything that moves. Returns its own clean-up. */
function gtEngine(gt, email){
  const $ = s => gt.querySelector(s);
  const btn = $('.cb'), word = $('.cb-t'), okT = $('.gt-ok span'), okI = $('.gt-ok svg'), zone = $('.gt-zone'), live = $('.gt-live');
  const still = reduceMotion();
  // critically damped: the outer edges arrive and stop, they never overshoot
  const spring = (k, c) => ({ x: 0, v: 0, t: 0, k, c });
  const ps = ['linkedin', 'mail'].map(id => ({
    mail: id === 'mail', a: $('.gt-a-' + id), el: $('.gt-p-' + id), path: $('.gt-b-' + id),
    ic: $('.gt-p-' + id + ' .gt-ic'), lb: $('.gt-p-' + id + ' .gt-lb'), lw: 0,
    x: spring(330, 36.4), w: spring(330, 36.4), h: spring(330, 36.4), c: spring(330, 36.4), o: spring(420, 41),
  }));
  const goo = spring(260, 32);
  const all = [goo]; ps.forEach(q => all.push(q.x, q.w, q.h, q.c, q.o));

  let W = 0, H = 0, R = 0, D = 0, END = 0;       // END: centre of the round end
  let open = false, stage = 'rest', clock = 0, t0 = 0, opened = -9, hot = -1, press = -1;
  // wall: when it opened (or copied), in real time, so a slow frame never eats a click
  let raf = 0, last = 0, wall = 0, touch = false, armed = 0, px = -1, py = -1, mute = null, grace = 0, after = 0, y0 = 0;

  function measure(){
    W = btn.offsetWidth; H = btn.offsetHeight; R = H / 2; D = H - 10; END = W - 5 - D / 2;
    ps.forEach(q => { q.lw = q.lb.offsetWidth; });
    okT.style.marginLeft = word.offsetLeft + 'px';
    okI.style.left = END + 'px';
  }

  const at = (l, r, c, h = H) => ({ x: (l + r) / 2, w: r - l, c, h });
  // [LinkedIn, email] for each stage; c is the centre of the icon
  function layout(s){
    if (s === 'rest') return [0, 1].map(() => at(END - D / 2, END + D / 2, END, D));
    if (s === 'done') return [at(0, W, R), at(0, W, END)];
    const w0 = hot === 0 ? W - GT_GAP - H : hot === 1 ? H : (W - GT_GAP) / 2, m = w0 + GT_GAP / 2;
    if (s === 'fill') return [at(0, Math.min(W, m + R), R), at(Math.max(0, m - R), W, END)];
    return [at(0, w0, hot < 0 ? w0 / 2 : R), at(w0 + GT_GAP, W, hot < 0 ? (w0 + GT_GAP + W) / 2 : W - R)];
  }
  function aim(){
    const L = layout(stage);
    ps.forEach((q, i) => {
      const t = L[i], s = press === i ? 2.4 : 0;
      q.x.t = t.x; q.w.t = t.w - s; q.h.t = t.h - s; q.c.t = t.c;
      q.o.t = q.mail || stage === 'open' ? 1 : 0;
    });
    goo.t = stage === 'open' && clock - t0 < .26 ? 17 : stage === 'done' ? 12 : 0;
    gt.classList.toggle('split', stage !== 'rest' && !(stage === 'fill' && open));
    gt.classList.toggle('done', stage === 'done');
  }
  // the hit areas take the final layout at once and meet in the middle of the
  // gap: nothing you aim at moves. A finger gets a little more height.
  function hits(){
    const m = layout('open')[0].w + GT_GAP / 2, e = touch ? 8 : 0;
    [[0, m], [m, W]].forEach(([l, r], i) => {
      Object.assign(ps[i].a.style, { left: l + 'px', width: r - l + 'px', top: -e + 'px', height: H + 2 * e + 'px' });
    });
    Object.assign(zone.style, { left: 0, width: W + 6 + 'px', top: '-6px', height: H + 12 + 'px' });
  }
  function settle(){ for (const s of all){ s.x = s.t; s.v = 0; } }
  function step(dt){
    if (still){ settle(); return true; }
    let calm = true;
    for (const s of all){
      s.v += ((s.t - s.x) * s.k - s.v * s.c) * dt; s.x += s.v * dt;
      if (Math.abs(s.v) > .05 || Math.abs(s.t - s.x) > .01) calm = false;
    }
    if (calm) settle();
    return calm;
  }
  function draw(){
    const bs = ps.map(q => ({ x: q.x.x, w: Math.max(q.w.x, q.h.x), h: q.h.x }));
    const own = ['', ''], alone = [false, false];
    for (const d of gtDrops(bs, Math.max(0, goo.x), R)){
      const mine = [0, 1].filter(i => bs[i].x >= d.from && bs[i].x <= d.to);
      if (!mine.length) continue;
      own[mine[0]] = d.d;
      if (mine.length === 1) alone[mine[0]] = true;
    }
    ps.forEach((q, i) => {
      const b = bs[i], l = b.x - b.w / 2, es = q.el.style;
      q.path.setAttribute('d', own[i]);
      // a piece takes the orange once it has let go of the other
      const on = stage === 'done' || (stage === 'open' && alone[i] && (press === i || (hot === i && clock - opened > .12)));
      q.path.classList.toggle('on', on); q.el.classList.toggle('on', on);
      es.width = b.w + 'px'; es.height = b.h + 'px'; es.transform = `translate(${l}px,${R - b.h / 2}px)`;
      const c = q.c.x - l, o = clamp(q.o.x, 0, 1);
      q.ic.style.transform = `translateX(${c}px) scale(${(.5 + .5 * o).toFixed(3)})`;
      // LinkedIn shows once it stands clear of the envelope
      q.ic.style.opacity = q.mail ? 1 : o * clamp((Math.abs(q.c.x - ps[1].c.x) - 20) / 18, 0, 1);
      q.el.classList.toggle('named', stage === 'open' && hot === i && q.w.x > q.w.t - 14);
      q.lb.style.left = (q.mail ? c - 16 - q.lw : c + 15) + 'px';
    });
  }
  function go(s){ stage = s; t0 = clock; }
  function tick(now){
    const dt = Math.min(.04, (now - last) / 1000); last = now; clock += dt;
    if (stage === 'fill' && clock - t0 > (open ? .085 : .1)) go(open ? 'open' : 'rest');
    if (stage === 'done' && now - wall > 2200){
      // stays shut until the pointer really moves again
      mute = [px, py]; open = false; gt.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); go('rest');
    }
    aim();
    let calm = true;
    for (let i = 0, m = Math.max(1, Math.ceil(dt / .004)); i < m; i++) calm = step(dt / m);
    draw();
    raf = calm && clock - t0 > .5 && stage !== 'done' ? 0 : requestAnimationFrame(tick);
  }
  function wake(){ if (!raf){ last = performance.now(); raf = requestAnimationFrame(tick); } }

  function setHot(i){ if (i === hot || !open) return; hot = i; hits(); wake(); }
  function pick(){
    if (!open || px < 0) return;
    const r = gt.getBoundingClientRect(), y = py - r.top;
    if (y < -6 || y > H + 6) return;
    setHot(px - r.left < layout('open')[0].w + GT_GAP / 2 ? 0 : 1);
  }
  function setOpen(v){
    clearTimeout(grace); clearTimeout(after);
    if (v === open || stage === 'done') return;
    open = v; gt.classList.toggle('open', v); btn.setAttribute('aria-expanded', String(v));
    if (v){
      opened = clock; wall = performance.now(); hot = -1; y0 = window.scrollY; hits();
      // the side under the pointer is known before the first frame: one
      // movement to the final shape, not a split and then a correction
      if (!touch) pick();
      go(stage === 'fill' ? 'open' : 'fill');
    } else { press = -1; go('fill'); }
    wake();
  }
  async function copy(){
    let ok = false;
    try { await navigator.clipboard.writeText(email); ok = true; } catch (_){
      const t = document.createElement('textarea');
      t.value = email; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e){}
      t.remove();
    }
    if (!ok){ window.location.href = 'mailto:' + email; return; }
    const key = gt.querySelector('.gt-a:focus-visible');
    clearTimeout(grace); press = hot = -1;
    live.textContent = ''; requestAnimationFrame(() => { live.textContent = 'Email address copied: ' + email; });
    open = true; gt.classList.add('open'); go('done'); wall = performance.now(); wake();
    // the address is written under the button, if the hero has a line left for it
    const hero = gt.closest('.hero-sticky');
    gt.classList.toggle('no-ad', !!hero && btn.getBoundingClientRect().bottom + 28 > hero.getBoundingClientRect().bottom);
    if (key) btn.focus();
  }

  const offs = [];
  const on = (el, t, f, o) => { el.addEventListener(t, f, o); offs.push(() => el.removeEventListener(t, f, o)); };
  on(gt, 'pointerenter', e => {
    if (e.pointerType === 'touch') return;
    touch = false; mute = null; px = e.clientX; py = e.clientY; setOpen(true);
  });
  on(gt, 'pointermove', e => {
    if (e.pointerType === 'touch') return;
    clearTimeout(grace); px = e.clientX; py = e.clientY;
    if (mute){ if (Math.hypot(px - mute[0], py - mute[1]) < 8) return; mute = null; }
    if (stage !== 'done'){ setOpen(true); pick(); }
  });
  on(gt, 'pointerleave', e => {
    if (e.pointerType === 'touch') return;
    px = -1; mute = null; press = -1; clearTimeout(grace);
    grace = setTimeout(() => { if (!gt.querySelector(':focus-visible')) setOpen(false); }, 150);
  });
  on(gt, 'pointerdown', e => {
    touch = e.pointerType === 'touch';
    const i = ps.findIndex(q => q.a === e.target);
    if (i >= 0 && stage === 'open' && performance.now() - wall > 200){ press = i; wake(); }
  });
  const up = () => { if (press >= 0){ press = -1; wake(); } };
  on(window, 'pointerup', up); on(window, 'pointercancel', up);
  on(gt, 'click', e => {
    const q = ps.find(x => x.a === e.target), key = e.detail === 0;
    if (stage === 'done'){ e.preventDefault(); return; }
    if (!open){ e.preventDefault(); armed = performance.now() + 300; setOpen(true); return; }
    if (!q){ e.preventDefault(); if (key) setOpen(false); return; }
    // a click sent before the button had divided was meant for the button
    if (!key && (touch ? performance.now() < armed : performance.now() - wall < 200)){ e.preventDefault(); return; }
    if (q.mail){ e.preventDefault(); copy(); }
    else if (touch) after = setTimeout(() => setOpen(false), 350);
  });
  on(gt, 'focusin', e => {
    if (!e.target.matches(':focus-visible') || stage === 'done') return;
    touch = false; setOpen(true); setHot(ps.findIndex(q => q.a === e.target));
  });
  on(gt, 'focusout', e => { if (!gt.contains(e.relatedTarget) && px < 0 && !touch) setOpen(false); });
  on(gt, 'keydown', e => { if (e.key === 'Escape') setOpen(false); });
  on(document, 'pointerdown', e => { if (open && !gt.contains(e.target)) setOpen(false); });
  on(window, 'scroll', () => { if (open && Math.abs(window.scrollY - y0) > 24) setOpen(false); }, { passive: true });

  // the face arriving, or a phone turned, changes the size of the button
  const fit = () => { measure(); hits(); aim(); if (!raf) settle(); draw(); };
  fit();
  const ro = new ResizeObserver(() => { if (btn.offsetWidth !== W || btn.offsetHeight !== H) fit(); });
  ro.observe(btn);
  return () => { offs.forEach(f => f()); ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(grace); clearTimeout(after); };
}

function GetInTouch(){
  const P = PROFILE(), ref = useTouchRef(null);
  const both = !!P.email && !!P.linkedin && P.linkedin !== '#';
  useTouchLayout(() => both ? gtEngine(ref.current, P.email) : undefined, [both, P.email]);
  // with only one way left there is nothing to divide: the plain button, to the form
  if (!both) return (
    <ChipBtn href="#contact" icon="mail" ghost
             onClick={e => { e.preventDefault(); scrollToEl(document.getElementById('contact'), -60); }}>
      Get in touch
    </ChipBtn>
  );
  const Mail = CB_ICONS.mail;
  return (
    <div className="gt" ref={ref}>
      <button type="button" className="cb cb-ghost" aria-expanded="false"><span className="cb-t">Get in touch</span></button>
      <span className="gt-ring" aria-hidden="true"/>
      <svg className="gt-body" aria-hidden="true"><path className="gt-b-linkedin"/><path className="gt-b-mail"/></svg>
      <span className="gt-zone"/>
      <span className="gt-p gt-p-linkedin" aria-hidden="true">
        <span className="gt-lb">LinkedIn</span>
        <span className="gt-ic">
          <svg className="cbi cbi-in" viewBox="0 0 24 24" fill="currentColor">
            <path className="d" d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5Z"/>
            <path d="M.22 8h4.56v14H.22V8Zm7.42 0H12v1.92h.06c.6-1.13 2.07-2.32 4.27-2.32 4.56 0 5.4 3 5.4 6.9V22h-4.56v-6.5c0-1.55-.03-3.55-2.17-3.55-2.18 0-2.51 1.7-2.51 3.44V22H7.64V8Z"/>
          </svg>
        </span>
      </span>
      <span className="gt-p gt-p-mail" aria-hidden="true">
        <span className="gt-lb">Email</span>
        <span className="gt-ic"><Mail/></span>
      </span>
      <a className="gt-a gt-a-linkedin" href={P.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" draggable="false"/>
      <a className="gt-a gt-a-mail" href={'mailto:' + P.email} aria-label="Copy email address" draggable="false"/>
      <span className="gt-ok" aria-hidden="true">
        <span>Email copied</span>
        <svg viewBox="0 0 20 20"><path pathLength="1" d="M4.4 10.6 8.4 14.4 15.6 6"/></svg>
      </span>
      <span className="gt-ad" aria-hidden="true">{P.email}</span>
      <span className="gt-live" role="status"/>
    </div>
  );
}

window.GetInTouch = GetInTouch;
