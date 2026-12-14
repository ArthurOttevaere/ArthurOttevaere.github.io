// =============================================================================
//  run.jsx — the dot goes for a run.
//
//  Three things live here, all built on the one orange dot:
//   · RunGame     — a one-button runner: the dot sprints down a track and
//                   clears athletics hurdles. Distance in km, pace per km,
//                   a personal best kept in this browser.
//   · RunOverlay  — the game full-screen, from anywhere: type "run", the
//                   Konami code, or window.dispatchEvent(new Event('ao:run')).
//   · useRunaway  — click the dot of ARTHUR● five times and it runs along the
//                   top of its own name and back (home.jsx wires it).
//  The 404 page embeds the game in attract mode (the dot plays itself).
// =============================================================================

const { useState: useStateR, useEffect: useEffectR, useRef: useRefR } = React;

const RUN_PB_KEY = 'ao-run-pb';
const readPB  = () => { try { return +(localStorage.getItem(RUN_PB_KEY) || 0) || 0; } catch (e) { return 0; } };
const writePB = m  => { try { localStorage.setItem(RUN_PB_KEY, String(Math.round(m))); } catch (e) {} };

const fmtKm   = m => m < 1000 ? Math.floor(m) + ' m' : (m / 1000).toFixed(2) + ' km';
function fmtPace(speedMs){                        // m/s → "4:32 /km"
  if (!(speedMs > 0)) return '–:–– /km';
  const s = Math.round(1000 / speedMs);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' /km';
}
function fmtTime(sec){
  const s = Math.round(sec);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/* ── The game ──────────────────────────────────────────────────────────── */
// The world is in CSS pixels and 1 px = 1 cm, so 330 px/s is 3.3 m/s — a
// 5:03 /km jog — and the cap of 760 px/s is a 2:12 /km sprint.
const G        = 2700;      // gravity, px/s²
const JUMP_V   = 780;       // take-off speed
const HOLD_G   = .42;       // gravity while the button is held on the way up
const HOLD_MAX = .2;        // s of hold that still counts
const V0 = 330, V_MAX = 760, V_ACC = 11;   // px/s, px/s², per second of race

function RunGame({ attract = false, autoFocus = false, onFirstPlay }){
  const wrapRef   = useRefR(null);
  const canvasRef = useRefR(null);
  const [hud, setHud]   = useStateR({ state: attract ? 'attract' : 'ready', m: 0, pace: V0 / 100, pb: readPB(), split: null, newPb: false, t: 0 });
  const firstPlay = useRefR(onFirstPlay);
  firstPlay.current = onFirstPlay;

  useEffectR(() => {
    const wrap = wrapRef.current, cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, ground = 0, dpr = 1, raf = 0, last = 0, alive = true, visible = true;
    let col = {};

    function colours(){
      const cs = getComputedStyle(document.documentElement);
      const v = n => cs.getPropertyValue(n).trim();
      col = { ink: v('--ink'), accent: v('--accent'), muted: v('--muted'), faint: v('--faint'), rule: v('--rule-2'), mono: v('--f-mono') || 'monospace' };
    }
    function size(){
      const r = wrap.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(280, Math.round(r.width)); H = Math.round(r.height);
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ground = H - Math.max(34, Math.round(H * .2));
    }
    colours(); size();

    // ── state
    const R = 10;                                     // dot radius
    let S;                                            // the run in progress
    function fresh(mode){
      S = {
        mode,                                         // 'attract' | 'ready' | 'run' | 'over'
        x: Math.round(Math.min(110, W * .16)), y: 0, vy: 0,
        onGround: true, held: false, holdT: 0, squash: 0, gait: 0,
        speed: V0, dist: 0, time: 0, obs: [], nextGap: 520,
        nextSplit: 400, shake: 0, crashAt: null,
      };
    }
    fresh(attract ? 'attract' : 'ready');
    let pb = readPB();
    let hudT = 0;
    const pushHud = (extra) => setHud(h => ({ ...h, state: S.mode, m: S.mode === 'attract' ? 0 : S.dist, pace: S.speed / 100, pb, t: S.time, ...extra }));

    // ── obstacles: athletics hurdles, a tall barrier, and pairs
    function spawn(){
      const v = S.speed, k = clamp((v - V0) / (V_MAX - V0), 0, 1);
      const r = Math.random();
      const x = W + 30;
      if (r < .16 + k * .14 && S.dist > 120){         // a pair, cleared in one jump
        const h = 22 + Math.random() * 6;
        S.obs.push({ x, w: 16, h, kind: 'hurdle' }, { x: x + 30, w: 16, h, kind: 'hurdle' });
      } else if (r < .42){                            // the barrier
        S.obs.push({ x, w: 12, h: 40 + Math.random() * (10 + k * 10), kind: 'wall' });
      } else {
        S.obs.push({ x, w: 18, h: 24 + Math.random() * 14, kind: 'hurdle' });
      }
      // room to land and take off again, shrinking a little as you speed up
      const air = 2 * JUMP_V / G;
      S.nextGap = v * (air + .32) + Math.random() * v * (1.05 - k * .45) + 40;
    }

    // ── input
    function press(){
      if (S.mode === 'attract' || S.mode === 'ready' || S.mode === 'over'){
        if (S.mode === 'over' && performance.now() - S.crashAt < 450) return;   // no instant restarts by accident
        fresh('run'); pushHud({ split: null, newPb: false });
        if (firstPlay.current) firstPlay.current();
      }
      if (S.onGround){ S.vy = -JUMP_V; S.onGround = false; S.squash = -.35; S.holdT = 0; }
      S.held = true;
    }
    function release(){ S.held = false; }

    const isTyping = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const onKey = e => {
      if (!visible || isTyping(document.activeElement)) return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W'){
        e.preventDefault();
        if (e.type === 'keydown'){ if (!e.repeat) press(); } else release();
      }
    };
    const onDown = e => { e.preventDefault(); press(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    wrap.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    // ── the attract mode jumps for itself, a beat before each obstacle
    function autopilot(){
      const o = S.obs.find(o => o.x + o.w > S.x - R);
      if (!o) { S.held = false; return; }
      const lead = o.x - (S.x + R);
      const want = o.kind === 'wall' || o.h > 34;
      if (S.onGround && lead > 0 && lead < S.speed * (want ? .17 : .13)){
        S.vy = -JUMP_V; S.onGround = false; S.squash = -.35; S.holdT = 0; S.held = want;
      }
      if (!S.onGround && S.vy > 0) S.held = false;
    }

    function hit(o){
      const cx = S.x, cy = ground - R - S.y;
      const rx = o.x + 2, ry = ground - o.h + 2, rw = o.w - 4, rh = o.h - 2;
      const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
      return (cx - nx) ** 2 + (cy - ny) ** 2 < (R - 1.5) ** 2;
    }

    function step(dt){
      if (S.mode === 'over' || S.mode === 'ready'){ S.shake = Math.max(0, S.shake - dt); S.squash *= Math.pow(.001, dt); return; }
      if (S.mode === 'attract') autopilot();
      S.time += dt;
      if (S.mode === 'run') S.speed = Math.min(V_MAX, V0 + V_ACC * S.time);
      else S.speed = 360;
      const dx = S.speed * dt;
      S.dist += dx / 100;

      // vertical
      if (!S.onGround){
        const holding = S.held && S.vy < 0 && S.holdT < HOLD_MAX;
        if (holding) S.holdT += dt;
        S.vy += G * (holding ? HOLD_G : 1) * dt;
        S.y -= S.vy * dt;
        if (S.y <= 0){ S.y = 0; S.vy = 0; S.onGround = true; S.squash = .45; }
      }
      S.squash *= Math.pow(.002, dt);
      if (S.onGround) S.gait += dt * S.speed / 34;

      // obstacles
      S.nextGap -= dx;
      if (S.nextGap <= 0) spawn();
      S.obs.forEach(o => { o.x -= dx; });
      S.obs = S.obs.filter(o => o.x + o.w > -20);
      if (S.obs.some(hit)){
        if (S.mode === 'attract'){ S.obs = []; S.nextGap = 300; return; }   // the demo never loses
        S.mode = 'over'; S.crashAt = performance.now(); S.shake = .18; S.squash = .6;
        const newPb = S.dist > pb + .5 && S.dist >= 50;   // 10 m is not a record
        if (S.dist > pb){ pb = S.dist; writePB(pb); }
        pushHud({ newPb });
        return;
      }

      // splits
      if (S.mode === 'run' && S.dist >= S.nextSplit){
        pushHud({ split: { lap: S.nextSplit / 400, time: fmtTime(S.time), at: performance.now() } });
        S.nextSplit += 400;                         // one lap of a track
      }
      hudT += dt;
      if (hudT > .1){ hudT = 0; pushHud({}); }
    }

    // ── drawing
    function draw(){
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (S.shake > 0) ctx.translate((Math.random() - .5) * 6 * (S.shake / .18), 0);

      // the track: one line, a tick every metre, a numbered marker every 10 m
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, ground + .75); ctx.lineTo(W, ground + .75); ctx.stroke();
      const offPx = (S.dist * 100);
      ctx.strokeStyle = col.rule; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -(offPx % 100); x < W; x += 100){ ctx.moveTo(x, ground + 6); ctx.lineTo(x, ground + 10); }
      ctx.stroke();
      ctx.fillStyle = col.muted; ctx.font = '10.5px ' + col.mono; ctx.textBaseline = 'top';
      const first = Math.floor(offPx / 1000);
      for (let i = first; i < first + Math.ceil(W / 1000) + 2; i++){
        const x = i * 1000 - offPx + S.x;
        if (x < -60 || x > W + 60 || i <= 0) continue;
        ctx.fillRect(x, ground + 4, 1, 12);
        ctx.fillText((i * 10) + ' m', x + 5, ground + 9);
      }

      // hurdles: two legs, a top bar; the barrier is a solid block
      S.obs.forEach(o => {
        const top = ground - o.h;
        ctx.fillStyle = col.ink;
        if (o.kind === 'wall'){
          ctx.fillRect(o.x, top, o.w, o.h);
        } else {
          ctx.fillRect(o.x, top, o.w, 4);             // the bar
          ctx.fillRect(o.x + o.w - 2.5, top, 2.5, o.h);   // the leg you see
          ctx.fillRect(o.x + o.w - 6, ground - 1.5, 9, 1.5);  // its foot
        }
      });

      // the dot: a little bounce on every stride, stretched in the air,
      // squashed when it lands
      let sx = 1, sy = 1, lift = 0;
      if (S.mode === 'over'){
        sx = 1.25; sy = .78;
      } else if (S.onGround){
        const b = Math.abs(Math.sin(S.gait));
        lift = (S.mode === 'ready') ? 0 : b * 3.2;
        const q = S.squash + (S.mode === 'ready' ? 0 : (1 - b) * .08);
        sx = 1 + q * .5; sy = 1 - q * .5;
      } else {
        const st = clamp(Math.abs(S.vy) / JUMP_V, 0, 1) * .16;
        sx = 1 - st; sy = 1 + st;
      }
      const cy = ground - S.y - lift - R * sy;
      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.ellipse(S.x, cy, R * sx, R * sy, 0, 0, Math.PI * 2);
      ctx.fill();
      // its shadow, shrinking as it rises
      if (S.y > 1){
        const k = clamp(1 - S.y / 150, .25, 1);
        ctx.fillStyle = col.faint; ctx.globalAlpha = .45 * k;
        ctx.beginPath(); ctx.ellipse(S.x, ground - .5, R * k, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    function loop(now){
      raf = 0;
      if (!alive) return;
      const dt = Math.min(1 / 30, (now - (last || now)) / 1000);
      last = now;
      step(dt); draw();
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf && alive && visible && !document.hidden){ last = 0; raf = requestAnimationFrame(loop); } };
    kick();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
    io.observe(wrap);
    const onVis = () => { if (!document.hidden) kick(); else if (S.mode === 'run') { /* a hidden tab pauses the race */ } };
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => { size(); draw(); });
    ro.observe(wrap);
    const mo = new MutationObserver(() => { colours(); draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (autoFocus) wrap.focus({ preventScroll: true });

    return () => {
      alive = false; cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); mo.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      wrap.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, [attract]);

  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const go = coarse ? 'Tap' : 'Space';
  const splitOn = hud.split && hud.state === 'run' && performance.now() - hud.split.at < 2200;

  return (
    <div className="rg">
      <div className="rg-hud">
        <span className="rg-dist">{fmtKm(hud.m)}</span>
        <span className="rg-pace">{hud.state === 'run' ? fmtPace(hud.pace) : ''}</span>
        <span className="rg-pb">{hud.pb > 0 ? 'PB ' + fmtKm(hud.pb) : 'No PB yet'}</span>
      </div>
      <div className="rg-stage" ref={wrapRef} tabIndex={-1} role="application"
           aria-label={'Running game. Press ' + go + ' to jump; hold it to jump higher.'}>
        <canvas ref={canvasRef} aria-hidden="true"/>
        <div className={'rg-msg' + (hud.state === 'run' && !splitOn ? '' : ' on')} aria-live="polite">
          {hud.state === 'attract' ? <><b>{go}</b> to race the dot</> : null}
          {hud.state === 'ready'   ? <><b>{go}</b> to start · hold to jump higher</> : null}
          {hud.state === 'run' && splitOn ? <>Lap {hud.split.lap} · <b>{hud.split.time}</b></> : null}
          {hud.state === 'over' ? (
            <>{hud.newPb ? <span className="rg-new">New PB</span> : <span className="rg-dnf">DNF</span>}
              {' '}{fmtKm(hud.m)} in {fmtTime(hud.t)} · <b>{go}</b> to go again</>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ── Full-screen, from anywhere ────────────────────────────────────────── */
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];

function RunOverlay(){
  const [open, setOpen] = useStateR(false);
  const closeRef = useRefR(null);

  useEffectR(() => {
    let typed = '', kon = 0;
    const isTyping = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      kon = (k === KONAMI[kon]) ? kon + 1 : (k === KONAMI[0] ? 1 : 0);
      if (kon === KONAMI.length){ kon = 0; setOpen(true); return; }
      if (e.key.length === 1){
        typed = (typed + k).slice(-3);
        if (typed === 'run' && location.pathname !== '/404' && !document.querySelector('.nf .rg')) { typed = ''; setOpen(true); }
      }
    };
    const onEvt = () => setOpen(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('ao:run', onEvt);
    return () => { document.removeEventListener('keydown', onKey); window.removeEventListener('ao:run', onEvt); };
  }, []);

  useEffectR(() => {
    if (!open) return;
    const back = document.activeElement;
    const key = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    if (window.__lenis) window.__lenis.stop();
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
      if (window.__lenis) window.__lenis.start();
      if (back && back.focus) back.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="ro" role="dialog" aria-modal="true" aria-label="The dot run">
      <div className="ro-top shell">
        <span className="tag">The dot run<span className="dot"/></span>
        <button className="ro-close" ref={closeRef} onClick={() => setOpen(false)} aria-label="Close the game">
          <span className="tag">Esc</span><Icon.Close/>
        </button>
      </div>
      <div className="ro-mid shell">
        <h2 className="ro-title">Race the dot<span className="dot"/></h2>
        <p className="ro-sub">One button. Clear the hurdles, hold to jump higher. It only gets faster.</p>
        <RunGame autoFocus/>
      </div>
    </div>
  );
}

/* ── Five clicks and it's gone ─────────────────────────────────────────── */
/* The dot of ARTHUR● does a shuttle run on its own name: up onto the R, over
   the tops of the letters (each one gives under it), a skid on the A, a
   sprint back and one last leap, at the top of which it opens into a pill
   with its time. The pill closes into the dot, and the dot drops home.

   It only ever crosses the clear space above the name, and the words it says
   sit on the dot's own orange, so nothing is read through anything else. On a
   phone there is no room for a pill between the nav and the name: the dot
   leaps into the nav instead, and the band itself turns orange for a moment.

   The real dot never moves: the scroll scene measures it every frame. A
   stand-in takes its place. Its whole path is worked out first (parabolas,
   squash, stretch) and handed over as ONE list of transforms, so there is no
   seam between two strides and the compositor plays it whatever the page is
   doing. Lengths are in em of the name, so a phone runs the same race. */
const LAP_KEY = 'ao-lap-best';
const LAP_G   = 21.5;                                  // gravity, em/s²
// where a foot can land on a letter, as a share of its width: the stems of
// an H or a U, the middle of a T, the point of an A
const FOOT = { A: .5, H: .13, U: .14, T: .42, R: .42, N: .13, M: .12, L: .14, K: .14 };

/* The path: segments added one after the other, then sampled. A point is the
   foot of the dot (x, and y upward), its squash q (> 0 flat, < 0 tall), and
   how much of the stretch along its flight it takes (air). */
function lapPath(){
  const segs = []; let T = 0;
  const add = (d, f) => { segs.push({ a: T, d, f }); T += d; };
  return {
    add, now: () => T,
    at(t){
      let s = segs[segs.length - 1];
      for (const q of segs) if (t < q.a + q.d){ s = q; break; }
      return s.f(clamp((t - s.a) / s.d, 0, 1));
    },
    // from → to, rising `h` above the higher of the two
    leap(p, q, h, way){
      const top = Math.max(p.y, q.y) + h, up = Math.sqrt(2 * (top - p.y) / LAP_G), dn = Math.sqrt(2 * (top - q.y) / LAP_G), d = up + dn;
      add(d, u => {
        const t = u * d, y = t < up ? top - LAP_G * (up - t) ** 2 / 2 : top - LAP_G * (t - up) ** 2 / 2;
        // beside a letter it goes straight up first, or comes straight down last
        const k = way === 'up' ? smooth((u - .42) / .58) : u;
        return { x: lerp(p.x, q.x, k), y, q: 0, air: smooth(u / .16) * smooth((1 - u) / .16) };
      });
    },
  };
}
/* One transform per frame, at 60 a second. size(t) is the scale of the dot. */
function lapFrames(path, em, r, size){
  const T = path.now(), n = Math.ceil(T * 60), out = [];
  for (let i = 0; i <= n; i++){
    const t = T * i / n, p = path.at(t), a = path.at(Math.max(0, t - .008)), b = path.at(Math.min(T, t + .008));
    const vx = (b.x - a.x) / .016, vy = (b.y - a.y) / .016, v = Math.hypot(vx, vy);
    const st = Math.min(.2, v * .03) * (p.air || 0), deg = Math.atan2(-vy, vx) * 180 / Math.PI, S = size(t);
    const sx = S * (1 + (p.q || 0) * .9), sy = S * (1 - (p.q || 0));
    // the foot stays on the ground whatever the size or the squash
    const y = -p.y * em + r * (1 - sy);
    out.push({ transform: `translate(${(p.x * em).toFixed(2)}px,${y.toFixed(2)}px) ` +
      (st > .004 ? `rotate(${deg.toFixed(1)}deg) scale(${(S * (1 + st)).toFixed(4)},${(S * (1 - st * .8)).toFixed(4)})`
                 : `rotate(0deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`) });
  }
  return out;
}

function useRunaway(dotRef){
  useEffectR(() => {
    const dot = dotRef.current;
    if (!dot) return;
    let n = 0, resetT = 0, stop = null;               // stop: ends the run in progress, at once

    function escape(){
      const hero = dot.closest('.hero'), name = dot.closest('.hero-name');
      const letters = Array.from(dot.closest('.hero-line').querySelectorAll('.v'));
      const still = reduceMotion();
      const startY = window.scrollY, made = [], anims = [];
      let alive = true, away = null;
      const el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; (parent || document.body).appendChild(e); if (!parent) made.push(e); return e; };
      const play = (e, frames, opt) => { const a = e.animate(frames, { fill: 'both', easing: 'linear', ...opt }); anims.push(a); return a.finished; };

      // the name stops breathing under the cursor: the track has to hold still
      hero.classList.add('is-track');
      window.dispatchEvent(new Event('ao:track'));

      const d = dot.offsetWidth, r = d / 2, em = parseFloat(getComputedStyle(name).fontSize);
      const R = dot.getBoundingClientRect(), hx = R.left + r, foot = R.top + d;
      const vw = document.documentElement.clientWidth;

      const end = () => {
        if (!alive) return;
        alive = false; stop = null;
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', quit);
        document.removeEventListener('pointerdown', away);
        hero.classList.remove('is-track');
        dot.style.visibility = '';
        anims.forEach(a => a.cancel());
        made.forEach(e => e.remove());
      };
      // scrolling on (or leaving) takes the dot back on the spot: the intro needs it
      const quit = () => {
        const left = made.filter(e => e.classList.contains('lap')).map(e => [e, getComputedStyle(e).clipPath]);
        end();
        left.forEach(([e, clip]) => { document.body.appendChild(e); e.style.clipPath = clip; e.style.pointerEvents = 'none';
          e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); });
      };
      const onScroll = () => { if (Math.abs(window.scrollY - startY) > 30) quit(); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', quit);
      stop = end;

      // ── the pill, measured before anything moves
      const pill = el('div', 'lap');
      pill.setAttribute('role', 'status');
      const say = el('span', 'lap-t', pill), race = el('button', 'lap-go', pill);
      race.type = 'button'; race.textContent = 'Race me';

      // ── the track: a foothold on every letter, from the last to the first
      const cap = (() => {
        const c = document.createElement('canvas').getContext('2d');
        c.font = '850 100px ' + getComputedStyle(name).fontFamily;
        return (c.measureText('H').actualBoundingBoxAscent || 69) / 100;
      })();
      const spot = letters.map(l => { const b = l.getBoundingClientRect(); const f = FOOT[l.textContent]; return (b.left + b.width * (f == null ? .5 : f) - hx) / em; });
      const back = letters.map(l => { const b = l.getBoundingClientRect(); return (b.left + b.width * .5 - hx) / em; });
      const N = letters.length, on = i => ({ x: spot[i], y: cap });
      const S = Math.max(1, 15 / d);                  // on a phone the dot is tiny: it runs a little bigger

      const path = lapPath(), steps = [];
      const land = (i, t, f) => steps.push({ i, t, f });
      const home = { x: 0, y: 0 };
      const ground = (p, T, f) => path.add(T, u => ({ x: p.x, y: p.y, ...f(u) }));

      // 1 · winds up, then jumps onto the last letter
      ground(home, .34, u => ({ q: .34 * smooth(u / .72) * (1 - .5 * smooth((u - .86) / .14)) }));
      const t0 = path.now();
      path.leap(home, on(N - 1), .24, 'up');
      land(N - 1, path.now(), .8);

      // 2 · out: a stride per letter, its weight on each for a moment. The
      // ground speed never stops between two strides, only the height does.
      const C = .064;
      const stride = (p, q, P, q0, q1) => {
        const air = P - C, h = LAP_G * air * air / 8;
        path.add(P, u => {
          const t = u * P, k = (t - C / 2) / air;
          const x = lerp(p.x, q.x, u);
          if (k <= 0) return { x, y: p.y, q: q0 * Math.cos(t / (C / 2) * Math.PI / 2) };
          if (k >= 1) return { x, y: q.y, q: q1 * Math.sin((t - C / 2 - air) / (C / 2) * Math.PI / 2) };
          return { x, y: cap + 4 * h * k * (1 - k), q: 0, air: smooth(k / .2) * smooth((1 - k) / .2) };
        });
      };
      let p = on(N - 1);
      for (let i = N - 2; i >= 0; i--){
        const q = on(i), P = .25 + .035 * i / Math.max(1, N - 2);    // it warms up
        stride(p, q, P, i === N - 2 ? .3 : .17, i ? .17 : .3);
        land(i, path.now(), .7); p = q;
      }

      // 3 · the edge: it slides, teeters over the side, sits back, crouches
      const skid = path.now();
      path.add(.62, u => {
        const lean = -.085 * Math.sin(Math.PI * Math.min(1, u / .62)) * (1 - .25 * u) + .012 * Math.sin(Math.PI * clamp((u - .62) / .38, 0, 1));
        return { x: p.x + lean, y: p.y, q: .3 * (1 - smooth(u / .3)) + .05 * Math.sin(u * 22) * (1 - u) * smooth(u / .3) + .34 * smooth((u - .66) / .24) * (1 - .4 * smooth((u - .92) / .08)) };
      });
      land(0, path.now() - .03, .9);

      // 4 · the sprint back, two letters to a stride
      const list = []; for (let i = 2; i < N - 1; i += 2) list.push(i);
      let from = { x: spot[0], y: cap };
      list.forEach((i, j) => {
        const q = { x: back[i], y: cap };
        // the middle of an H or a U is a hole: take the far stem
        if (/[HUNMV]/.test(letters[i].textContent)){ const b = letters[i].getBoundingClientRect(); q.x = (b.left + b.width * .86 - hx) / em; }
        stride(from, q, .29, j ? .2 : .2, .2); land(i, path.now(), .9); from = q;
      });
      const last = { x: spot[N - 1], y: cap };
      stride(from, last, .25, .2, .3); land(N - 1, path.now(), 1);
      ground(last, .07, u => ({ q: .3 * (1 - smooth(u)) }));

      // 5 · the last leap stops at its highest point, where the pill opens
      const nav = document.querySelector('.nav'), nb = (nav || dot).getBoundingClientRect();
      const pace = .95 + Math.random() * .1;
      const gap = clamp(em * .16, 12, 22);
      const top = foot - cap * em - gap - pill.offsetHeight;
      const band = !!nav && top < nb.bottom + 8;      // no room above the name: the nav it is
      if (band){ pill.classList.add('in-nav'); pill.style.width = nb.width + 'px'; pill.style.height = nb.height + 'px'; }
      const ph = pill.offsetHeight, rad = band ? parseFloat(getComputedStyle(nav).borderTopLeftRadius) || 18 : ph / 2;
      const py = band ? nb.top : top, cy = py + ph / 2;            // the pill's top, its middle
      const apex = { x: 0, y: (foot - cy - r * S) / em };
      const rise = Math.max(.02, apex.y - cap), upT = Math.max(.2, Math.sqrt(2 * rise / LAP_G));
      path.add(upT, u => ({ x: lerp(last.x, 0, 1 - (1 - u) ** 1.6), y: cap + (apex.y - cap) * (1 - (1 - u) ** 2), q: 0, air: smooth(u / .2) * smooth((1 - u) / .5) }));
      const lap = (path.now() - t0) * pace;

      let best = 0; try { best = +localStorage.getItem(LAP_KEY) || 0; } catch (e) {}
      const isBest = best && lap < best - .005;
      if (!best || isBest) try { localStorage.setItem(LAP_KEY, lap.toFixed(3)); } catch (e) {}
      say.innerHTML = still ? 'Back from a run' : (isBest ? 'New best: ' : 'There and back in ') + '<b>' + lap.toFixed(2) + ' s</b>';

      const pw = pill.offsetWidth, pl = band ? nb.left : clamp(hx - pw / 2, 12, vw - 12 - pw);
      pill.style.left = pl + 'px'; pill.style.top = py + 'px';
      const rr = r * S, shut = `inset(${ph / 2 - rr}px ${pw - (hx - pl) - rr}px ${ph / 2 - rr}px ${hx - pl - rr}px round ${rr}px)`, wide = `inset(0px 0px 0px 0px round ${rad}px)`;
      pill.style.clipPath = shut; pill.style.visibility = 'hidden';

      // reading time, which waits while the pointer is on the pill
      const read = async ms => {
        let was = performance.now();
        while (alive && ms > 0){
          await new Promise(f => setTimeout(f, 80));
          const now = performance.now();
          if (!pill.matches(':hover') && !pill.contains(document.activeElement)) ms -= now - was;
          was = now;
        }
      };
      let hurry; const asked = new Promise(f => { hurry = f; });
      // a tap anywhere else puts it away
      away = e => { if (pill.style.visibility === '' && !pill.contains(e.target)) hurry(); };
      document.addEventListener('pointerdown', away);
      race.addEventListener('click', () => { window.dispatchEvent(new Event('ao:run')); race.blur(); hurry(); });

      (async () => {
        if (still){
          pill.style.visibility = ''; pill.style.clipPath = wide;
          await play(pill, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
          await Promise.race([read(3600), asked]);
          await play(pill, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
          return end();
        }
        const run = el('div', 'runaway' + (band ? ' over-nav' : ''));
        run.style.cssText = `left:${R.left}px;top:${R.top}px;width:${d}px;height:${d}px`;
        dot.style.visibility = 'hidden';

        const T = path.now() * 1000 * pace;
        steps.forEach(s => {
          const l = letters[s.i];
          l.style.transformOrigin = '50% ' + (foot - l.getBoundingClientRect().top) + 'px';
          play(l, [{ transform: 'none' }, { transform: `scaleY(${1 - .075 * s.f})`, offset: .2, easing: 'cubic-bezier(.3,0,.3,1)' },
                   { transform: `scaleY(${1 + .016 * s.f})`, offset: .6, easing: 'ease-in-out' }, { transform: 'none' }],
               { duration: 380, delay: Math.max(0, s.t * 1000 * pace - 22), easing: 'ease-out', fill: 'none' }).catch(() => {});
        });
        // what the skid kicks up
        [[-.2, .13, .3], [-.3, .07, .22], [-.13, .2, .18]].forEach(([dx, dy, k], i) => {
          const c = el('div', 'runaway'), w = d * S * k;
          c.style.cssText = `left:${hx + spot[0] * em - d * S * .3 - w / 2}px;top:${foot - cap * em - w}px;width:${w}px;height:${w}px;opacity:0`;
          play(c, [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${dx * em}px,${-dy * em}px)`, opacity: .9, offset: .5, easing: 'cubic-bezier(.6,0,.9,.5)' },
                   { transform: `translate(${dx * 1.35 * em}px,${dy * .5 * em}px) scale(.2)`, opacity: 0 }], { duration: 430, delay: skid * 1000 * pace + i * 22, fill: 'forwards' }).catch(() => {});
        });

        await play(run, lapFrames(path, em, r, t => lerp(1, S, smooth(t / .3))), { duration: T });

        // the dot is at the top of its leap: it opens
        pill.style.visibility = '';
        const E = 'cubic-bezier(.22,1,.3,1)';
        play(pill, [{ clipPath: shut }, { clipPath: wide }], { duration: 560, easing: E }).catch(() => {});
        [say, race].forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 130 + i * 70, easing: E }).catch(() => {}));
        await Promise.race([read(4200), asked]);
        if (!alive) return;
        [say, race].forEach(e => play(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out' }).catch(() => {}));
        await play(pill, [{ clipPath: wide }, { clipPath: shut }], { duration: 380, delay: 60, easing: 'cubic-bezier(.5,0,.2,1)' });

        // 6 · it drops home, bounces twice, catches its breath
        const down = lapPath(), fall = Math.sqrt(2 * apex.y / LAP_G);
        down.add(fall, u => ({ x: 0, y: apex.y * (1 - u * u), q: 0, air: smooth(u / .3) * smooth((1 - u) / .1) }));
        ground2(.07, .36);
        down.leap(home, home, Math.min(.2, apex.y * .16)); ground2(.06, .2);
        down.leap(home, home, .035); 
        down.add(1.5, u => ({ x: 0, y: 0, q: .16 * Math.exp(-u * 9) * Math.cos(u * 26) - .07 * Math.sin(u * Math.PI * 4) * (1 - u) * smooth(u / .2) }));
        function ground2(T2, a){ down.add(T2, u => ({ x: 0, y: 0, q: a * Math.sin(Math.PI * u) })); }
        pill.remove();
        await play(run, lapFrames(down, em, r, t => lerp(S, 1, smooth(t / (fall * 1.6)))), { duration: down.now() * 1000 });
        end();
      })().catch(() => {});                           // a cancelled run ends here
    }

    const onClick = () => {
      if (stop || window.scrollY > 40) return;
      // not while the splash is closing or the name is still rising
      if (document.getElementById('boot') || !dot.closest('.hero.in')) return;
      clearTimeout(resetT);
      resetT = setTimeout(() => { n = 0; }, 1600);   // five in a row, not five in a day
      n += 1;
      // the ball hops, the dot (what you click) stays: fast clicks never miss
      const ball = dot.firstElementChild;
      ball.getAnimations().forEach(a => a.cancel());
      if (n >= 5){ n = 0; escape(); return; }
      if (reduceMotion()) return;
      // each click it gets a little more restless: a hop, higher every time
      const h = 22 + n * 24, q = .1 + n * .04;
      ball.animate([
        { transform: `scale(${1 + q},${1 - q})`, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translateY(${-h}%) scale(${1 - q * .5},${1 + q * .5})`, offset: .36, easing: 'cubic-bezier(.6,0,.8,.3)' },
        { transform: `scale(${1 + q},${1 - q})`, offset: .66, easing: 'ease-out' },
        { transform: `scale(${1 - q * .3},${1 + q * .3})`, offset: .84, easing: 'ease-in-out' },
        { transform: 'none' },
      ], { duration: 360 + n * 45 });
    };
    dot.addEventListener('click', onClick);
    return () => { dot.removeEventListener('click', onClick); clearTimeout(resetT); if (stop) stop(); };
  }, []);
}

Object.assign(window, { RunGame, RunOverlay, useRunaway });
