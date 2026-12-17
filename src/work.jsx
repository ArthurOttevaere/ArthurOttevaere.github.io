// =============================================================================
//  work.jsx — the projects index (/work/) and one page per project
//  (/work/<id>/). Everything on a project page is optional: a project with
//  only the required fields in data.js still gets a complete page, and each
//  block simply disappears when its field is empty.
// =============================================================================

const { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } = React;

/* ── The title ─────────────────────────────────────────────────────────────
   On the home page “Projects” is written on the folder; here the folder is
   opened. The period of the title unfolds into that same folder (FOLDER_BACK
   / FOLDER_FRONT, home.jsx) and the first three projects of the grid rise out
   of it, then it closes back into the dot. A mouse over the word opens it
   again; a new filter makes it peek for a second at what it now holds. Phones
   get the entrance only. */
function ProjectsTitle({ list, filter }){
  const [open, setOpen]   = useState(false);
  const [shown, setShown] = useState(list);        // what the sheets show
  const hover = useRef(false);
  const timer = useRef(0);
  const lastFilter = useRef(filter);

  // The entrance waits for the words: it starts when the reveal marks the
  // title `.in` (after the page transition), not when the component mounts.
  const holdRef = useRef(null);
  useEffect(() => {
    const h1 = holdRef.current && holdRef.current.querySelector('.page-title');
    if (!h1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let a = 0, b = 0;
    const go = () => {
      a = setTimeout(() => setOpen(true), 650);
      b = setTimeout(() => { if (!hover.current) setOpen(false); }, 2100);
    };
    let mo = null;
    if (h1.classList.contains('in')) go();
    else {
      mo = new MutationObserver(() => { if (h1.classList.contains('in')){ mo.disconnect(); go(); } });
      mo.observe(h1, { attributes: true, attributeFilter: ['class'] });
    }
    return () => { if (mo) mo.disconnect(); clearTimeout(a); clearTimeout(b); clearTimeout(timer.current); };
  }, []);

  useEffect(() => {
    if (filter === lastFilter.current){ setShown(list); return; }   // a new sort: follow quietly
    lastFilter.current = filter;
    clearTimeout(timer.current);
    if (hover.current){
      // already open: the sheets drop back in, change, and rise again
      setOpen(false);
      timer.current = setTimeout(() => { setShown(list); if (hover.current) setOpen(true); }, 170);
      return;
    }
    setShown(list);
    setOpen(true);
    timer.current = setTimeout(() => { if (!hover.current) setOpen(false); }, 1150);
  }, [list, filter]);

  const enter = e => { if (e.pointerType !== 'mouse') return; hover.current = true; clearTimeout(timer.current); setOpen(true); };
  const leave = e => { if (e.pointerType !== 'mouse') return; hover.current = false; setOpen(false); };

  // back → front: the first card of the grid is the sheet on top
  const sheets = shown.slice(0, 3).reverse();
  const folder = (
    <span className={'tf' + (open ? ' open' : '')} aria-hidden="true">
      <svg className="tf-back" viewBox="0 0 424 354">
        <defs>
          <linearGradient id="tf-back-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF6A2E"/><stop offset="1" stopColor="#E8440F"/>
          </linearGradient>
        </defs>
        <path d={FOLDER_BACK} fill="url(#tf-back-g)"/>
      </svg>
      {sheets.map((p, i) => (
        <Link key={p.id} to={projectPath(p.id)} className={'tf-s tf-s' + (i + 1 + (3 - sheets.length))} tabIndex={-1}>
          <span className="tf-img"><CoverArt cover={p.cover} title="" sizes="96px" eager/></span>
          <i/><i/>
        </Link>
      ))}
      <svg className="tf-front" viewBox="0 0 424 354">
        <defs>
          <linearGradient id="tf-front-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(255,176,140)" stopOpacity=".92"/><stop offset="1" stopColor="rgb(255,134,92)" stopOpacity=".95"/>
          </linearGradient>
          <linearGradient id="tf-edge-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset=".2" stopColor="#fff" stopOpacity=".7"/><stop offset=".55" stopColor="#fff" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <path d={FOLDER_FRONT} fill="url(#tf-front-g)" stroke="url(#tf-edge-g)" strokeWidth="2"/>
      </svg>
    </span>
  );

  return (
    <div ref={holdRef} className={'tf-hold' + (open ? ' is-open' : '')} onPointerEnter={enter} onPointerLeave={leave}>
      <Words as="h1" className="page-title" text="Projects" dot dotKids={folder}/>
    </div>
  );
}

/* ── Index ─────────────────────────────────────────────────────────────── */
function Projects(){
  const projects = PROJS();
  const rootRef  = useRef(null);
  // Tabs by field (Optimisation, Machine learning…), in the order data.js
  // gives them; a field with no project yet is left out.
  const cats = useMemo(() => {
    const order = (DATA().fields || []).filter(f => projects.some(p => p.field === f));
    const rest = Array.from(new Set(projects.map(p => p.field).filter(f => f && order.indexOf(f) < 0)));
    return ['All'].concat(order, rest);
  }, [projects]);
  const [filter, setFilter] = useState('All');
  const [sort, setSort]     = useState('desc');

  const list = useMemo(() => {
    const l = (filter === 'All' ? projects.slice() : projects.filter(p => p.field === filter));
    l.sort((a, b) => sort === 'desc' ? projDateKey(b) - projDateKey(a) : projDateKey(a) - projDateKey(b));
    // The pinned project leads the default order; asking for oldest first is
    // asking for a date order, so it stops jumping the queue then.
    if (sort === 'desc'){
      const fi = l.findIndex(p => p.featured);
      if (fi > 0) l.unshift(l.splice(fi, 1)[0]);
    }
    return l;
  }, [filter, sort, projects]);

  // A filter is pressed again and again, so it does not stage anything: the
  // cards stay in place, keep their images, and the grid only fades across.
  const gridRef = useRef(null);
  const filtered = useRef(false);
  useLayoutEffect(() => {
    if (!filtered.current){ filtered.current = true; return; }
    const grid = gridRef.current;
    if (!grid) return;
    settleReveals(grid);
    grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, [filter, sort]);

  useReveals(rootRef, [filter, sort]);

  // The ink pill belongs to the row, not to a filter, so it can slide between
  // them. It takes its place before it learns to move.
  const filtersRef = useRef(null);
  const dotRef = useRef(null);
  useLayoutEffect(() => {
    const box = filtersRef.current, pill = dotRef.current;
    if (!box || !pill) return;
    const place = () => {
      const on = box.querySelector('.filter.on');
      if (!on) return;
      pill.style.width = on.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    };
    place();
    const ro = new ResizeObserver(place);           // a wrap, or the font landing
    box.querySelectorAll('.filter').forEach(el => ro.observe(el));
    return () => ro.disconnect();
  }, [filter]);
  useEffect(() => {
    const id = requestAnimationFrame(() => { if (dotRef.current) dotRef.current.classList.add('live'); });
    return () => cancelAnimationFrame(id);
  }, []);

  const count = c => c === 'All' ? projects.length : projects.filter(p => p.field === c).length;

  return (
    <div className="page" ref={rootRef}>
      <div className="shell">
        <header className="page-head">
          <ProjectsTitle list={list} filter={filter}/>
          <p className="lede rv rv-up" style={{ '--d': '.1s' }}>{COPY('workLede', 'A mix of coursework and weekend builds. Each one is a small bet on a tool I wanted to get fluent in.')}</p>
        </header>

        <div className="work-bar">
          <div className="filters" ref={filtersRef}>
            <span className="filter-pill" ref={dotRef} aria-hidden="true"/>
            {cats.map(c => (
              <button key={c} type="button" aria-pressed={filter === c}
                      className={'filter' + (filter === c ? ' on' : '')}
                      onClick={() => setFilter(c)}>
                {c} <span className="n">{count(c)}</span>
              </button>
            ))}
          </div>
          <button type="button" className={'sort' + (sort === 'asc' ? ' asc' : '')}
                  onClick={() => setSort(s => s === 'desc' ? 'asc' : 'desc')}
                  aria-label={sort === 'desc' ? 'Sorted newest first — switch to oldest first' : 'Sorted oldest first — switch to newest first'}>
            <span className="sort-k">Sort</span>
            <span className="sort-w" aria-hidden="true"><span>Newest first</span><span>Oldest first</span></span>
            <Icon.ArrowDown/>
          </button>
        </div>

        {list.length === 0
          ? <p className="empty">Nothing in this bucket yet.</p>
          : (
            <div className="work-grid" ref={gridRef}>
              {list.map((p, i) => (
                <ProjectCard key={p.id} p={p} size="sm" delay={(i % 3) * .07} flag={p.featured} eager={i < 3}/>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

/* ── One project ───────────────────────────────────────────────────────── */
function ProjectPage({ id }){
  const p = projById(id);
  const rootRef = useRef(null);
  useReveals(rootRef, [id]);
  if (!p) return <NotFound/>;

  const sections = projSections(p);
  const gallery  = projGallery(p);
  const files    = projAttachments(p);
  const skills   = projSkills(p);
  const links    = projLinks(p);
  const repo     = links.find(l => /github\./i.test(l.url));
  const others   = links.filter(l => l !== repo);

  return (
    <article className="page" ref={rootRef}>
      <header className="shell pp-head">
        <Link to="/work/" className="back" aria-label="All projects">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4"/></svg>
          <span>All projects</span>
        </Link>
        <Words as="h1" className="pp-title" text={p.title} dot/>
        {p.subtitle ? <p className="pp-sub rv rv-up">{p.subtitle}</p> : null}

        <div className="pp-cover rv rv-media">
          <CoverArt cover={p.cover} title={p.title} eager priority
                    sizes="(max-width:1376px) calc(100vw - 2 * clamp(24px,4.6vw,48px)), 1184px"/>
          {p.coverCredit ? (p.coverSource
            ? <a className="pp-credit" href={p.coverSource} target="_blank" rel="noopener noreferrer">{p.coverCredit}</a>
            : <span className="pp-credit">{p.coverCredit}</span>) : null}
        </div>

        <div className={'pp-intro' + (repo ? ' has-repo' : '')}>
          <div className="pp-intro-l">
            <p className="pp-lead rv rv-up">{p.summary}</p>
            {(p.metrics || []).length ? (
              <dl className="pp-kpis rv rv-up" style={{ '--d': '.05s' }}>
                {p.metrics.slice(0, 3).map((m, i) => <div key={i}><dt>{m.value}</dt><dd>{m.label}</dd></div>)}
              </dl>
            ) : null}
            {others.length ? (
              <div className="pp-links rv rv-up" style={{ '--d': '.08s' }}>
                {others.map((l, i) => <ProjectLink key={i} url={l.url} label={l.label} btn/>)}
              </div>
            ) : null}
          </div>
          {repo ? <RepoFolder url={repo.url} p={p}/> : null}
        </div>

      </header>

      <div className="shell pp-body">
        <Rail p={p} toc={sections.filter(s => s.title).map(s => s.title)}/>
        <div className="pp-content">
          {sections.map((s, i) => <Section key={i} s={s} n={i + 1}/>)}
          {gallery.length ? <Gallery items={gallery} n={sections.length + 1} title={p.galleryTitle}/> : null}
          {files.length ? (
            <Attachments items={files} title={p.attachmentsTitle}
                         n={sections.length + (gallery.length ? 1 : 0) + 1}/>
          ) : null}
        </div>
      </div>

      {skills.length ? <Takeaways items={skills}/> : null}
      <Outro p={p}/>
    </article>
  );
}

// Small link that knows what it points at (GitHub, Notion, a file, anything else).
function ProjectLink({ url, label, btn }){
  const k = linkKind(url);
  if (!k) return null;
  if (btn){
    const icon = k.icon === 'Github' ? 'gh' : /\.(pdf|docx?|pptx?|xlsx?)($|\?)/i.test(url) ? 'doc' : 'out';
    return (
      <ChipBtn href={url} icon={icon} ghost className="cb-sm" target="_blank" rel="noopener noreferrer"
               onClick={e => e.stopPropagation()}>{label || k.label}</ChipBtn>
    );
  }
  const Glyph = Icon[k.icon] || Icon.ArrowUR;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="link-arrow"
       onClick={e => e.stopPropagation()}>
      <Glyph/> <span>{label || k.label}</span>
    </a>
  );
}

/* ── The code, as the home page's folder ───────────────────────────────────
   Same outline and oranges as the landing folder: hover it and the front
   tips toward you while three files of the repo fan out. The file names are
   the language's usual suspects, so they read as "a repo" at a glance. */
const RF_BACK  = 'M0 24 C0 11 11 0 24 0 L146 0 C160 0 166 5 174 14 L182 23 C188 29 194 31 204 31 L400 31 C413 31 424 42 424 55 L424 312 C424 341 414 351 385 351 L39 351 C10 351 0 341 0 312 Z';
const RF_FRONT = 'M0 168 C0 152 12 140 28 140 L176 140 C214 140 222 80 262 80 L396 80 C412 80 424 92 424 108 L424 314 C424 344 414 354 384 354 L40 354 C10 354 0 344 0 314 Z';
function repoFiles(p){
  const t = (Array.isArray(p.tags) ? p.tags : []).join(' ').toLowerCase();
  if (/python/.test(t)) return ['README.md', 'main.py', /excel|openpyxl/.test(t) ? 'data.xlsx' : 'requirements.txt'];
  if (/\br\b/.test(t))   return ['README.md', 'analysis.R', 'data.csv'];
  if (/power ?bi|excel/.test(t)) return ['README.md', 'dashboard.pbix', 'sales.xlsx'];
  return ['README.md', 'index.js', 'package.json'];
}
function RepoFolder({ url, p }){
  const name = url.replace(/\/+$/, '').split('/').pop();
  const parts = name.split(/(?<=[-_])|(?=\.)/);          // let a long repo name break after its dashes, or before a dot
  const lang = (Array.isArray(p.tags) && p.tags[0]) || 'Code';
  const files = repoFiles(p);
  return (
    <a className="rf rv rv-up" href={url} target="_blank" rel="noopener noreferrer"
       aria-label={name + ' on GitHub'} style={{ '--d': '.12s' }}>
      <span className="rf-floor" aria-hidden="true"/>
      <svg className="rf-back" viewBox="0 0 424 354" aria-hidden="true">
        <defs><linearGradient id="rf-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF6A2E"/><stop offset="1" stopColor="#E8440F"/></linearGradient></defs>
        <path d={RF_BACK} fill="url(#rf-b)"/>
      </svg>
      {files.map((f, i) => (
        <span className={'rf-sheet s' + (i + 1)} key={f} aria-hidden="true">
          <b>{f}</b>
          {/\.(xlsx|csv)$/.test(f) ? <em/> : <><i/><i className="s"/><i/><i className="s"/></>}
        </span>
      ))}
      <svg className="rf-shade" viewBox="0 0 424 354" aria-hidden="true">
        <defs><linearGradient id="rf-s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#501000" stopOpacity=".55"/><stop offset=".34" stopColor="#501000" stopOpacity=".18"/><stop offset=".6" stopColor="#501000" stopOpacity="0"/></linearGradient></defs>
        <path d={RF_BACK} fill="url(#rf-s)"/>
      </svg>
      <span className="rf-front">
        <svg viewBox="0 0 424 354" aria-hidden="true">
          <defs>
            <linearGradient id="rf-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFA880" stopOpacity=".94"/><stop offset="1" stopColor="#FF784A" stopOpacity=".97"/></linearGradient>
            <radialGradient id="rf-r" cx=".62" cy=".3" r=".7"><stop offset="0" stopColor="#FFE6D6" stopOpacity=".45"/><stop offset="1" stopColor="#FFE6D6" stopOpacity="0"/></radialGradient>
            <linearGradient id="rf-e" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stopColor="#fff" stopOpacity=".6"/><stop offset=".55" stopColor="#fff" stopOpacity="0"/></linearGradient>
          </defs>
          <path d={RF_FRONT} fill="url(#rf-t)"/><path d={RF_FRONT} fill="url(#rf-r)"/>
          <path d={RF_FRONT} fill="none" stroke="url(#rf-e)" strokeWidth="1.2"/>
        </svg>
        <Icon.Github className="rf-gh"/>
        <span className="rf-label">{parts.map((x, i) => <React.Fragment key={i}>{x}{i < parts.length - 1 ? <wbr/> : null}</React.Fragment>)}</span>
        <span className="rf-count">{lang} · on GitHub</span>
      </span>
    </a>
  );
}

// The spec sheet, sticky beside the text: when, what kind of work, with what,
// and the page's contents underneath, quiet, following your reading.
const TOOL_TINT = {
  python: ['#3572A5', 'Py'], sql: ['#C9771B', 'SQ'], excel: ['#1F7A4C', 'Xl'], powerbi: ['#E2B10C', 'BI', '#2A2200'],
  dax: ['#E2B10C', 'Dx', '#2A2200'], canva: ['#00A9B3', 'Ca'], r: ['#276DC3', 'R'], pandas: ['#150458', 'pd'],
  'scikit-learn': ['#F7931E', 'sk'], numpy: ['#4D77CF', 'np'], javascript: ['#E8CF1E', 'JS', '#2A2400'],
  fastapi: ['#05998B', 'Fa'], flask: ['#2B2B2B', 'Fl'], 'next.js': ['#111', 'N'], supabase: ['#3ECF8E', 'Sb', '#0B2A1C'],
  openpyxl: ['#1F7A4C', 'xl'], xgboost: ['#1A73E8', 'XG'], lightgbm: ['#2E7D32', 'LG'], nltk: ['#3B5B92', 'nl'],
  networkx: ['#2C6E91', 'nx'], gephi: ['#5A5A5A', 'Ge'], xpressmosel: ['#A4262C', 'Xp'], fastf1: ['#E10600', 'F1'],
  orangedatamining: ['#F28A1C', 'Or', '#2A1500'], github: ['#181717', 'GH'], notion: ['#1F1F1F', 'N'], latex: ['#008080', 'TeX'],
  react: ['#149ECA', 'Re'], claudecode: ['#D97757', 'Cl'],
};
function toolTint(t){
  const k = String(t).toLowerCase().replace(/\s+/g, '');
  return TOOL_TINT[k] || TOOL_TINT[String(t).toLowerCase()] || ['var(--ink-2)', String(t).replace(/[^A-Za-z0-9]/g, '').slice(0, 2), 'var(--paper)'];
}
const RAIL_ICO = {
  cat:  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M1.5 6 8 3l6.5 3L8 9z"/><path d="M4.5 7.5v3c0 1 1.6 2 3.5 2s3.5-1 3.5-2v-3"/></svg>,
  solo: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="5.4" r="2.4"/><path d="M3.4 13.4c.5-2.4 2.3-3.7 4.6-3.7s4.1 1.3 4.6 3.7"/></svg>,
  team: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="5.6" cy="5.4" r="2.1"/><circle cx="11" cy="6" r="1.7"/><path d="M1.8 13c.4-2.2 1.9-3.4 3.8-3.4s3.4 1.2 3.8 3.4M10.4 9.7c1.9-.2 3.4.9 3.8 3.3"/></svg>,
  time: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 4.8V8l2.2 1.4"/></svg>,
};
function Rail({ p, toc }){
  const label = projDateLabel(p);
  const m = String(label).match(/^(.*?)\s*(\d{4})$/);
  const year = m ? m[2] : label, rest = m ? m[1] : '';
  const MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Sept: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
  const when = rest.replace(/[A-Z][a-z]+/, w => MONTHS[w] || w);
  const solo = /^solo/i.test(p.role || '');
  const tags = [
    p.cat ? ['cat', p.cat] : null,
    p.team ? ['team', p.team] : solo ? ['solo', String(p.role).replace(/\s*[—–-]\s*/, ', ')] : null,
    p.duration ? ['time', p.duration] : null,
  ].filter(Boolean);
  const tools = Array.isArray(p.tags) ? p.tags : [];
  const ctx = p.context && p.context !== p.cat ? p.context : '';

  const railRef = useRef(null);
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !toc.length) return;
    const secs = [...document.querySelectorAll('.pp-content [data-toc]')];
    const links = [...rail.querySelectorAll('.toc a')], th = rail.querySelector('.toc-th');
    let cur = -1, raf = 0;
    const spy = () => {
      raf = 0;
      const line = window.innerHeight * .36;
      let i = 0;
      secs.forEach((s, j) => { if (s.getBoundingClientRect().top < line) i = j; });
      if (i === cur) return;
      cur = i;
      links.forEach((a, j) => { a.classList.toggle('on', j === i); a.classList.toggle('past', j < i); });
      const a = links[i];
      if (a && th){ th.style.transform = 'translateY(' + a.offsetTop + 'px)'; th.style.height = a.offsetHeight + 'px'; }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(spy); };
    spy();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [p.id]);
  const go = (e, i) => {
    e.preventDefault();
    const s = document.querySelectorAll('.pp-content [data-toc]')[i];
    if (s) scrollToEl(s, -110);
  };

  return (
    <aside className="rail rv rv-fade" ref={railRef}>
      <div className="rail-facts">
        <p className="rail-when"><b>{year}</b>{when ? <span>{when}</span> : null}</p>
        {ctx ? <p className="rail-ctx">{ctx}</p> : null}
        {tags.length ? (
          <ul className="rail-tags">{tags.map(([k, v]) => <li key={k}>{RAIL_ICO[k]}{v}</li>)}</ul>
        ) : null}
        {tools.length ? (
          <ul className="rail-tools" aria-label="Built with">
            {tools.map(t => { const [bg, ab, fg] = toolTint(t); return (
              <li key={t}><i style={{ background: bg, color: fg || '#fff' }} aria-hidden="true">{ab}</i>{t}</li>
            ); })}
          </ul>
        ) : null}
      </div>
      {toc.length > 1 ? (
        <nav className="toc" aria-label="Contents">
          <p className="toc-h">Contents</p>
          <ul>
            <span className="toc-th" aria-hidden="true"/>
            {toc.map((t, i) => <li key={i}><a href={'#s' + (i + 1)} onClick={e => go(e, i)}>{t}</a></li>)}
          </ul>
        </nav>
      ) : null}
    </aside>
  );
}

// A body section. `body` entries are a string (paragraph) or one of
// { h: "…" } · { list: […] } · { quote: "…" } — real structure, no HTML in data.js.
function Section({ s, n }){
  const body = Array.isArray(s.body) ? s.body : (s.body ? [s.body] : []);
  const list = Array.isArray(s.list) ? s.list : [];
  const bullets = (items, key) => (
    <ul key={key}>{items.map((t, j) => <li key={j}><span>{t}</span></li>)}</ul>
  );
  return (
    <section className="sec rv rv-up" data-toc={s.title ? '' : undefined}>
      {s.title ? <h2 className="sec-h">{s.title}</h2> : null}
      <div className="prose">
        {body.map((b, i) => {
          if (typeof b === 'string')      return <p key={i}>{b}</p>;
          if (b && b.h)                   return <h3 key={i}>{b.h}</h3>;
          if (b && Array.isArray(b.list)) return bullets(b.list, i);
          if (b && b.quote)               return <blockquote className="quote" key={i}>{b.quote}</blockquote>;
          return null;
        })}
        {list.length ? bullets(list, 'l') : null}
      </div>
    </section>
  );
}

/* ── Gallery — the images, stacked and big; click one to open it full screen
   No carousel: nothing is hidden behind an arrow, and the page reads as one
   column of evidence under the text. Portrait shots keep a sane width. ─── */
function Gallery({ items, n, title }){
  const [zoom, setZoom] = useState(-1);
  const [thumb, setThumb] = useState(null);
  const closing = useRef(false);
  const fit = e => {
    const img = e.currentTarget, fig = img.closest('.shot');
    if (fig && img.naturalHeight > img.naturalWidth * 1.02) fig.classList.add('is-tall');
  };
  const frame = i => document.querySelectorAll('.shot-frame')[i];
  // The screenshot on the page opens into the lightbox, and is shown behind the
  // full-size file until that lands, so the picture never goes blank mid-gesture.
  const open = (i, e) => {
    const img = e.currentTarget.querySelector('img');
    closing.current = false;
    morph(() => { setThumb({ i, src: img.currentSrc || img.src }); setZoom(i); },
          e.currentTarget, () => document.querySelector('.lb img'));
  };
  // …and closes onto the one you ended on, wherever that is on the page.
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    morph(() => setZoom(-1), document.querySelector('.lb img'), () => {
      const el = frame(zoom);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) jumpTo(window.scrollY + r.top - (window.innerHeight - r.height) / 2);
      return el;
    });
  }, [zoom]);
  return (
    <section className="sec rv rv-up">
      <div className="sec-n">{String(n).padStart(2, '0')}</div>
      <h2 className="sec-h">{title || 'Results'}</h2>
      <div className="shots">
        {items.map((g, i) => (
          <figure className="shot" key={i}>
            <button type="button" className="shot-frame" onClick={e => open(i, e)}
                    aria-label={'Open image ' + (i + 1) + ' full screen'}>
              <Img src={g.src} alt={g.caption || ''} onLoad={fit} eager={i < 2}
                   sizes="(max-width:900px) calc(100vw - 2 * clamp(24px,4.6vw,48px)), 860px"/>
            </button>
            <figcaption className="shot-cap">
              <span className="shot-n">{String(i + 1).padStart(2, '0')}</span>
              {g.caption ? <span>{g.caption}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
      {zoom >= 0 ? <Lightbox items={items} index={zoom} thumb={thumb} onIndex={setZoom} onClose={close}/> : null}
    </section>
  );
}

/* A finger on the lightbox: sideways changes the picture, down puts it away.
   It works on the element directly, a frame at a time, with no React in the
   loop. A quick flick counts as much as a long drag (velocity in px/ms, Emil
   Kowalski's .11), the first and last pictures resist instead of stopping dead,
   and a second finger or a zoomed page hands the gesture back to the browser. */
function useLightboxGestures(rootRef, figRef, scrimRef, { index, count, onIndex, onClose }){
  useEffect(() => {
    const lb = rootRef.current, fig = figRef.current, scrim = scrimRef.current;
    if (!lb || !fig) return;
    let id = null, axis = '', x0 = 0, y0 = 0, t0 = 0, dx = 0, dy = 0, busy = false;
    const settle = (transform, ms, then) => {
      fig.style.transition = reduceMotion() ? 'none' : 'transform ' + ms + 'ms var(--ease-pill)';
      fig.style.transform = transform;
      if (then) setTimeout(then, reduceMotion() ? 0 : ms);
    };
    const release = () => { settle('', 280); scrim.style.transition = ''; scrim.style.opacity = ''; };
    const down = e => {
      if (e.pointerType === 'mouse' || id !== null || busy || e.target.closest('button')) return;
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;
      id = e.pointerId; axis = ''; dx = dy = 0;
      x0 = e.clientX; y0 = e.clientY; t0 = performance.now();
      fig.style.transition = scrim.style.transition = 'none';       // the finger leads
    };
    const move = e => {
      if (e.pointerId !== id) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      if (!axis){
        if (Math.hypot(dx, dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        lb.setPointerCapture(id);
      }
      if (axis === 'x'){
        const edge = (dx > 0 && index === 0) || (dx < 0 && index === count - 1);
        fig.style.transform = 'translateX(' + (edge ? dx * .25 : dx) + 'px)';
      } else {
        const d = dy > 0 ? dy : dy * .25, pull = Math.max(d, 0);
        fig.style.transform = 'translateY(' + d + 'px) scale(' + (1 - Math.min(pull / 1600, .12)) + ')';
        scrim.style.opacity = 1 - Math.min(pull / 420, .7);
      }
    };
    const up = e => {
      if (e.pointerId !== id) return;
      id = null;
      if (!axis) return;
      const moved = axis === 'x' ? dx : dy;
      const fast = Math.abs(moved) / Math.max(1, performance.now() - t0) > .11;
      if (e.type === 'pointercancel'){ release(); return; }
      if (axis === 'y'){
        if (dy > 0 && (dy > 120 || fast)) onClose(); else release();
        return;
      }
      const dir = dx < 0 ? 1 : -1, next = index + dir, w = lb.clientWidth;
      if (next < 0 || next >= count || !(Math.abs(dx) > w * .25 || fast)){ release(); return; }
      busy = true;
      settle('translateX(' + (-dir * w) + 'px)', 180, () => {
        fig.style.transition = 'none';
        fig.style.transform = 'translateX(' + (dir * w * .3) + 'px)';
        ReactDOM.flushSync(() => onIndex(next));
        void fig.offsetWidth;                                  // commit the start state
        settle('', 280);
      });
    };
    lb.addEventListener('pointerdown', down);
    lb.addEventListener('pointermove', move);
    lb.addEventListener('pointerup', up);
    lb.addEventListener('pointercancel', up);
    return () => {
      lb.removeEventListener('pointerdown', down);
      lb.removeEventListener('pointermove', move);
      lb.removeEventListener('pointerup', up);
      lb.removeEventListener('pointercancel', up);
    };
  }, [index, count, onIndex, onClose]);
}

// Portalled to <body> so it escapes any transformed ancestor.
function Lightbox({ items, index, thumb, onIndex, onClose }){
  const rootRef = useRef(null), figRef = useRef(null), scrimRef = useRef(null), closeRef = useRef(null);
  useLightboxGestures(rootRef, figRef, scrimRef, { index, count: items.length, onIndex, onClose });

  // A dialog takes the focus with it and gives it back. preventScroll, because
  // the page underneath must not move: the close already handles where it lands.
  useEffect(() => {
    const before = document.activeElement;
    closeRef.current.focus({ preventScroll: true });
    return () => { if (before && before.focus) before.focus({ preventScroll: true }); };
  }, []);

  // The neighbours are fetched ahead, so a swipe lands on a picture.
  useEffect(() => {
    [index - 1, index + 1].forEach(i => {
      const g = items[i], set = g ? imgSet(g.src) : null;
      if (!g) return;
      const next = new Image();
      next.sizes = '100vw';
      if (set) next.srcset = set.srcset;
      next.src = g.src;
    });
  }, [index, items]);

  useEffect(() => {
    function onKey(e){
      if (e.key === 'Escape')     onClose();
      if (e.key === 'Tab'){
        // the page behind is out of reach while this is open
        const stops = Array.from(rootRef.current.querySelectorAll('button:not(:disabled)'));
        const at = stops.indexOf(document.activeElement);
        e.preventDefault();
        stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      }
      if (e.key === 'ArrowRight') onIndex(Math.min(index + 1, items.length - 1));
      if (e.key === 'ArrowLeft')  onIndex(Math.max(index - 1, 0));
    }
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (window.__lenis) window.__lenis.stop();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (window.__lenis) window.__lenis.start();
    };
  }, [index, items.length, onIndex, onClose]);

  const g = items[index];
  if (!g) return null;
  return ReactDOM.createPortal((
    <div className="lb" ref={rootRef} role="dialog" aria-modal="true" aria-label={g.caption || 'Image'} onMouseDown={onClose}>
      <div className="lb-scrim" ref={scrimRef} aria-hidden="true"/>
      <button type="button" className="lb-close" ref={closeRef} onClick={onClose} aria-label="Close"><Icon.Close/></button>
      <figure ref={figRef} onMouseDown={e => e.stopPropagation()}>
        <Img key={g.src} src={g.src} alt={g.caption || ''} eager priority sizes="100vw"
             style={thumb && thumb.i === index ? { background: 'center / cover url("' + thumb.src + '")' } : undefined}/>
        {g.caption ? <figcaption>{g.caption}</figcaption> : null}
      </figure>
      {items.length > 1 ? (
        <div className="lb-nav" onMouseDown={e => e.stopPropagation()}>
          <button type="button" disabled={index === 0} onClick={() => onIndex(Math.max(index - 1, 0))} aria-label="Previous image">
            <Icon.Arrow style={{ transform: 'rotate(180deg)' }}/>
          </button>
          <span className="mono">{index + 1} / {items.length}</span>
          <button type="button" disabled={index === items.length - 1} onClick={() => onIndex(Math.min(index + 1, items.length - 1))} aria-label="Next image">
            <Icon.Arrow/>
          </button>
        </div>
      ) : null}
    </div>
  ), document.body);
}

/* ── The files that come with the project ──────────────────────────────── */
function Attachments({ items, n, title }){
  return (
    <section className="sec rv rv-up">
      <div className="sec-n">{String(n).padStart(2, '0')}</div>
      <h2 className="sec-h">{title || 'Attachments'}</h2>
      <div className="rows">
        {items.map((a, i) => {
          const Glyph = Icon[a.icon] || Icon.FileLink;
          return (
            <a className="row" key={i} href={a.url} target="_blank" rel="noopener noreferrer"
               aria-label={'Open ' + a.label + ' (' + a.kind + ')'}>
              <span className="row-ico"><Glyph/></span>
              <span className="row-text">
                <span className="row-label">{a.label}</span>
                {a.note ? <span className="row-note">{a.note}</span> : null}
              </span>
              <span className="row-kind">{a.kind}</span>
              {a.local ? <Icon.Download className="row-go dl"/> : <Icon.ArrowUR className="row-go"/>}
            </a>
          );
        })}
      </div>
    </section>
  );
}

/* ── What I took away — the last piece of content, in its own panel so it
   never reads as part of the navigation that follows it. ──────────────── */
function Takeaways({ items }){
  return (
    <section className="takeaways">
      <div className="shell">
        <div className="take-panel rv rv-up">
          <h2 className="take-h">What I took away<span className="dot"/></h2>
          <div className="take-grid">
            {items.map((s, i) => (
              <div className="take" key={i}>
                <span className="take-name">{s.name}</span>
                {s.note ? <span className="take-note">{s.note}</span> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The way out: every project as a hand of cards ─────────────────────────
   The cards overlap, the one you are reading raised with an orange edge and a
   "You're here" tag. Pointing at a card lifts it and slides every card after
   it aside, so it is uncovered rather than brought forward: the stacking
   order never changes and no card ever jumps over another. Which card you
   are on is read from where the cards are GOING (their target layout), not
   where they are mid-move, and the gap beside an uncovered card keeps the
   current one, so nothing flickers. Under it, previous / next as one pill. */
function Outro({ p }){
  const all  = PROJS().slice().sort((a, b) => projDateKey(b) - projDateKey(a));
  const here = Math.max(0, all.findIndex(x => x.id === p.id));
  const prev = all.length > 1 ? all[(here - 1 + all.length) % all.length] : null;
  const next = all.length > 1 ? all[(here + 1) % all.length] : null;
  const rowRef = useRef(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const cards = [...row.querySelectorAll('.pd-card')], hit = row.querySelector('.pd-hit'), tag = row.querySelector('.pd-here');
    const cap = row.parentNode.querySelector('.pd-cap'), sub = row.parentNode.querySelector('.pd-sub');
    const N = cards.length;
    let H = undefined, W = 150, step = 58, spread = 104, capT = 0;
    // the hand always fits its column: the overlap grows on a narrow screen
    const fit = () => {
      W = cards[0].offsetWidth;
      step = Math.min(58, Math.max(14, (row.clientWidth - W - 8) / Math.max(1, N - 1)));
      cards.forEach((c, j) => { c.style.marginLeft = j ? -(W - step) + 'px' : '0px'; });
      spread = W - step + 12;
    };
    const dxOf = (j, h) => h == null || h === N - 1 ? 0 : (j <= h ? -spread / 2 : spread / 2);
    const zoneAt = (x, h) => {
      for (let j = N - 1; j >= 0; j--){                 // the topmost card wins: later cards lie on earlier ones
        const L = cards[j].offsetLeft + dxOf(j, h);
        if (x >= L && x < L + W) return j;
      }
      return -1;
    };
    const placeTag = () => {
      const c = cards[here];
      tag.style.setProperty('--hx', c.offsetLeft + W / 2 + dxOf(here, H) + 'px');
      tag.style.setProperty('--hy', (here === H ? -20 : -8) + 'px');
    };
    const roll = text => {
      [...cap.children].slice(0, -1).forEach(c => c.remove());   // never more than two lines in flight
      const old = cap.lastElementChild;
      if (old && old.textContent === text) return;
      const n = document.createElement('span');
      n.textContent = text; n.className = 'pre'; cap.appendChild(n);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (old) old.className = 'out'; n.className = ''; }));
      setTimeout(() => { if (old && old.parentNode) old.remove(); }, 450);
    };
    const setH = h => {
      if (h === H) return;
      H = h;
      cards.forEach((c, j) => {
        c.style.setProperty('--dx', dxOf(j, h) + 'px');
        c.style.setProperty('--dy', (j === h ? -20 : j === here ? -8 : 0) + 'px');
        c.style.setProperty('--rt', (j === h ? 0 : ((j % 3) - 1) * 2) + 'deg');
        c.classList.toggle('lift', j === h);
      });
      placeTag();
      hit.classList.toggle('off', h == null);
      const k = h == null ? here : h;
      clearTimeout(capT);                               // the caption follows once the pointer settles
      capT = setTimeout(() => {
        roll(all[k].title);
        sub.textContent = [all[k].cat, all[k].year].filter(Boolean).join(', ');
      }, h == null ? 120 : 70);
    };
    const move = e => {
      const x = e.clientX - row.getBoundingClientRect().left, j = zoneAt(x, H);
      if (j >= 0) setH(j);
      else {
        const L0 = cards[0].offsetLeft + dxOf(0, H), L1 = cards[N - 1].offsetLeft + dxOf(N - 1, H) + W;
        if (x < L0 - 8 || x > L1 + 8) setH(null);      // in a gap between cards: keep the current one
      }
    };
    const leave = () => setH(null);
    const click = e => {
      if (e.pointerType === 'touch' || H == null) move(e);
      if (H != null) cards[H].click();
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerleave', leave);
    hit.addEventListener('click', click);
    const onFocus = cards.map((c, j) => () => setH(j));
    const onBlur = () => setTimeout(() => { if (!row.contains(document.activeElement)) setH(null); });
    cards.forEach((c, j) => { c.addEventListener('focus', onFocus[j]); c.addEventListener('blur', onBlur); });
    const ro = new ResizeObserver(() => {
      tag.style.transition = 'none'; fit(); const h = H; H = undefined; setH(h == null ? null : h);
      tag.offsetWidth; tag.style.transition = '';
    });
    fit(); setH(null); ro.observe(row);
    return () => {
      ro.disconnect(); clearTimeout(capT);
      hit.removeEventListener('pointermove', move); hit.removeEventListener('pointerleave', leave); hit.removeEventListener('click', click);
      cards.forEach((c, j) => { c.removeEventListener('focus', onFocus[j]); c.removeEventListener('blur', onBlur); });
    };
  }, [p.id]);

  const Arrow = ({ d }) => (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d === 'l' ? 'M13 8H3.5M7.5 4 3.5 8l4 4' : 'M3 8h9.5M8.5 4l4 4-4 4'}/>
    </svg>
  );
  return (
    <section className="shell pd" aria-label="More projects">
      <div className="pd-row" ref={rowRef}>
        {all.map((x, i) => (
          <Link key={x.id} to={projectPath(x.id)} className={'pd-card' + (i === here ? ' here' : '')}
                aria-label={x.title} aria-current={i === here ? 'page' : undefined}>
            <CoverArt cover={x.cover} title="" sizes="150px"/>
          </Link>
        ))}
        <div className="pd-here" aria-hidden="true">
          <span>You’re here</span>
          <svg viewBox="0 0 10 7"><path d="M0 0h10L5.9 5.9a1.3 1.3 0 0 1-1.8 0z" fill="currentColor"/></svg>
        </div>
        <div className="pd-hit" aria-hidden="true"/>
      </div>
      <p className="pd-cap" aria-hidden="true"><span>{all[here].title}</span></p>
      <p className="pd-sub" aria-hidden="true">{[all[here].cat, all[here].year].filter(Boolean).join(', ')}</p>
      {prev && next ? (
        <nav className="pd-nav" aria-label="Previous and next project">
          <div className="pd-pair">
            <Link to={projectPath(prev.id)} className="pd-pn pv" aria-label={'Previous project: ' + prev.title}>
              <span className="pd-c"/><span className="pd-a"><Arrow d="l"/></span><b>{splitTitle(prev)[0]}</b>
            </Link>
            <span className="pd-sep" aria-hidden="true"/>
            <Link to={projectPath(next.id)} className="pd-pn nx" aria-label={'Next project: ' + next.title}>
              <span className="pd-c"/><span className="pd-a"><Arrow d="r"/></span><b>{splitTitle(next)[0]}</b>
            </Link>
          </div>
        </nav>
      ) : null}
    </section>
  );
}

/* ── Nothing here ──────────────────────────────────────────────────────── */
// The title has lost its full stop: the dot went for a run, and it is on the
// track right below, playing itself until someone takes over.
function NotFound(){
  return (
    <div className="page nf">
      <div className="nf-in shell">
        <p className="nf-k">Page not found</p>
        <h1 className="sec-title nf-title">This page went for a run<span className="nf-gap" aria-hidden="true"/></h1>
        <p className="lede nf-lede">The link is broken, or the page moved. Its full stop is still here, on the track below: <em>take over whenever you like.</em></p>
        <RunGame attract/>
        <div className="nf-ctas">
          <ChipBtn to="/" icon="home">Home</ChipBtn>
          <ChipBtn to="/work/" icon="folder" ghost>See the work</ChipBtn>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Projects, ProjectPage, ProjectLink, NotFound, toolTint });
