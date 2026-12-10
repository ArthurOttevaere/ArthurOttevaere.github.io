// Icon set — single-stroke, currentColor

const Icon = {
  // Brand mark — the "a." monogram, redrawn in the site's own display face
  // (Archivo, width 125 / weight 900) with the square period replaced by the
  // round orange dot that runs through the whole site. The letter takes
  // currentColor; the dot takes --logo-dot when a surface overrides it (the
  // footer paints it in its own ink), otherwise the accent.
  // Regenerate the outline with tools/extract-glyph.py if the face changes.
  Logo: (p) => (
    <svg viewBox="0 0 1098 552" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M240 552Q189 552 145 545Q101 538 68.5 520.5Q36 503 18 472.5Q0 442 0 394Q0 331 33.5 294.5Q67 258 129 240.5Q191 223 276.5 218Q362 213 467 213V202Q467 175 453 158.5Q439 142 413.5 134.5Q388 127 353 127Q332 127 306 130.5Q280 134 261 143.5Q242 153 242 172V176H14Q13 172 13 169.5Q13 167 13 163Q13 116 52.5 79Q92 42 170 21Q248 0 362 0Q467 0 540.5 17.5Q614 35 652.5 73Q691 111 691 175V372Q691 388 699 399.5Q707 411 723 411H778V532Q760 539 725.5 545.5Q691 552 653 552Q599 552 565 542.5Q531 533 513 517Q495 501 487 482H479Q450 503 414.5 519Q379 535 336 543.5Q293 552 240 552ZM307 426Q322 426 348 422.5Q374 419 401.5 410Q429 401 448 386Q467 371 467 347V314Q380 314 325.5 322.5Q271 331 246 346Q221 361 221 382Q221 401 233.5 410.5Q246 420 266 423Q286 426 307 426Z"/>
      <circle cx="963" cy="405" r="135" style={{ fill: 'var(--logo-dot, var(--accent))' }}/>
    </svg>
  ),
  // Paper plane — used for the contact form's send-launch animation.
  Send: (p) => (
    <svg viewBox="0 0 21 21" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="m1.5 9l16-6.535L14.7 17zm16-6.5l-11 10m0 0v5l3-3"/>
    </svg>
  ),
  Sun: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" />
    </svg>
  ),
  Moon: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
    </svg>
  ),
  Download: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 4v12m0 0 4-4m-4 4-4-4" />
      <path d="M5 20h14" />
    </svg>
  ),
  Arrow: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  ),
  ArrowUR: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  ),
  Github: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.48 2 2 6.58 2 12.21c0 4.5 2.87 8.32 6.84 9.67.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.36-3.37-1.36-.46-1.18-1.11-1.49-1.11-1.49-.91-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.55 2.34 1.1 2.91.84.09-.66.35-1.1.63-1.36-2.22-.26-4.55-1.13-4.55-5.03 0-1.11.39-2.02 1.03-2.73-.1-.26-.45-1.3.1-2.7 0 0 .84-.27 2.75 1.04A9.42 9.42 0 0 1 12 6.85c.85 0 1.7.12 2.5.34 1.91-1.31 2.75-1.04 2.75-1.04.55 1.4.2 2.44.1 2.7.64.71 1.03 1.62 1.03 2.73 0 3.91-2.34 4.77-4.57 5.02.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.6.69.49A10.04 10.04 0 0 0 22 12.21C22 6.58 17.52 2 12 2Z" />
    </svg>
  ),
  Notion: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466l1.823 1.447zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.561.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.746.327-.746.933l-.001.001zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952l1.448.327s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933l3.222-.186zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.215-1.632z"/>
    </svg>
  ),
  Linkedin: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5ZM.22 8h4.56v14H.22V8Zm7.42 0H12v1.92h.06c.6-1.13 2.07-2.32 4.27-2.32 4.56 0 5.4 3 5.4 6.9V22h-4.56v-6.5c0-1.55-.03-3.55-2.17-3.55-2.18 0-2.51 1.7-2.51 3.44V22H7.64V8Z" />
    </svg>
  ),
  Mail: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  Check: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="m4 12 5 5L20 6" pathLength="1" />
    </svg>
  ),
  Dot: (p) => (
    <svg viewBox="0 0 8 8" {...p}><circle cx="4" cy="4" r="4" fill="currentColor" /></svg>
  ),
  Search: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),
  Menu: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 12h18M3 6h18M3 18h18"/>
    </svg>
  ),
  Close: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  ),
  // Auto theme = half sun (day) / half moon (night), for the "Auto" accent swatch.
  AutoTheme: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="6"/>
      <path d="M12 6a6 6 0 0 1 0 12z" fill="currentColor" stroke="none"/>
      <path d="M12 4V2M4 12H2M6.3 6.3 4.9 4.9M6.3 17.7 4.9 19.1M12 20v2"/>
    </svg>
  ),
  // Vertical arrow used for the date-sort toggle (rotate 180° for ascending).
  ArrowDown: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 5v14M6 13l6 6 6-6"/>
    </svg>
  ),

  // Grid-density control on the Projects page.
  Columns: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="4" width="6.4" height="16" rx="1.4"/>
      <rect x="14.6" y="4" width="6.4" height="16" rx="1.4"/>
    </svg>
  ),

  // ── Interest icons (About page marquee) ──────────────────────────
  Music: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M9 18V5l12-2v13"/>
      <circle cx="6" cy="18" r="3"/>
      <circle cx="18" cy="16" r="3"/>
    </svg>
  ),
  Football: (p) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title xmlns="">football</title>
    <path fill="currentColor" d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10s10-4.49 10-10S17.51 2 12 2m6.23 15H16l-1.25 2.5c-.86.32-1.78.5-2.75.5s-1.89-.18-2.75-.5L8 17H5.77a8 8 0 0 1-1.63-3.53L6 10.99L4.78 8.56a8.02 8.02 0 0 1 4.79-4.19L12 5.99l2.43-1.62c2.11.68 3.84 2.21 4.79 4.19L18 11l1.86 2.48A8.1 8.1 0 0 1 18.24 17Z"/><path fill="currentColor" d="m8.5 11l1.5 4h4l1.5-4L12 8.5z"/>
    </svg>
  ),
  Stock: (p) => (
    <svg viewBox="0 0 1024 1024" fill="currentColor" {...p}>
      <path d="M904 747H120c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h784c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8M165.7 621.8l39.7 39.5c3.1 3.1 8.2 3.1 11.3 0l234.7-233.9l97.6 97.3a32.11 32.11 0 0 0 45.2 0l264.2-263.2c3.1-3.1 3.1-8.2 0-11.3l-39.7-39.6a8.03 8.03 0 0 0-11.3 0l-235.7 235l-97.7-97.3a32.11 32.11 0 0 0-45.2 0L165.7 610.5a7.94 7.94 0 0 0 0 11.3"/>
    </svg>
  ),
  Chip: (p) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title xmlns="">technology</title>
    <path fill="currentColor" d="M17.504 7.501H7.5v10.003h10.003z"/><path fill="currentColor" d="M21.505 5.5v-2h-2v-2h-2.001v2h-2v-2h-2.001v2h-2v-2H9.501v2h-2v-2H5.5v2h-2v2h-2v2.001h2v2h-2v2.001h2v2h-2v2.001h2v2h-2v2.001h2v2h2v2.001h2.001v-2h2v2h2.001v-2h2v2h2.001v-2h2v2h2.001v-2h2v-2h2.001v-2.001h-2v-2h2v-2.001h-2v-2h2V9.501h-2v-2h2V5.5zm-2 14.004H5.5V5.501h14.003z"/>
    </svg>
  ),
  Flag: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M5 21V4"/>
      <path d="M5 4.5c4-2.2 8 1.8 12-.3v8.4c-4 2.1-8-1.9-12 .3"/>
      <path d="M5 4.4l6 3.6M11 8.1l6-3.9M5 12.6l6 3.6M11 16.6l6-3.9"/>
    </svg>
  ),
  // Formula 1 — stylised "F1" wordmark with speed lines (monochrome).
  F1: (p) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title xmlns="">f1</title>
    <path fill="currentColor" d="M9.6 11.24h7.91L19.75 9H9.39c-2.85 0-3.62.34-5.17 1.81C2.71 12.3 0 15 0 15h3.38c.77-.75 2.2-2.13 2.85-2.75c.92-.87 1.37-1.01 3.37-1.01M20.39 9l-6 6H18l6-6zm-3.25 2.61H9.88c-2.22 0-2.6.12-3.55 1.07C5.44 13.57 4 15 4 15h3.15l.75-.75c.49-.49.75-.55 1.78-.55h5.37z"/>
    </svg>
  ),
  Apple: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M17.05 12.94c-.02-2.18 1.78-3.23 1.86-3.28-1.01-1.48-2.59-1.69-3.15-1.71-1.34-.13-2.61.79-3.29.79-.68 0-1.72-.77-2.83-.75-1.46.02-2.8.85-3.55 2.16-1.51 2.62-.39 6.5 1.09 8.63.72 1.04 1.58 2.21 2.71 2.17 1.09-.04 1.5-.7 2.82-.7 1.31 0 1.68.7 2.83.68 1.17-.02 1.91-1.06 2.62-2.11.83-1.21 1.17-2.38 1.19-2.44-.03-.01-2.28-.88-2.3-3.46zM14.9 6.35c.6-.73 1.01-1.74.9-2.75-.87.04-1.92.58-2.54 1.3-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22z"/>
    </svg>
  ),
  Plane: (p) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title xmlns="">plane</title>
    <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9.5V5.782c0-.821.326-1.608.906-2.188a1.547 1.547 0 0 1 2.188 0c.58.58.906 1.367.906 2.188V9.5l6.496 3.712a1 1 0 0 1 .504.868v1.42l-7-2v4l1.055.703a1 1 0 0 1 .445.832V21l-3.225-.922a1 1 0 0 0-.55 0L8.5 21v-1.965a1 1 0 0 1 .445-.832L10 17.5v-4l-7 2v-1.42a1 1 0 0 1 .504-.868z"/>
    </svg>
  ),
  Planet: (p) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title xmlns="">astronomy-planet-saturn-1</title>
    <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 0 0-17 0M.75 23.25L23.25.75M9.48 20.12L20.12 9.48M3.799 14.24L14.24 3.8"/>
    </svg>
  ),

  /* ── Attachment glyphs ────────────────────────────────────────────
     Used by the "Attachments" block on a project page. Which one shows
     up is picked from the file extension — see ATT_TYPES in pages.jsx. */
  FileDoc: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>
      <path d="M14 3v5h5"/>
      <path d="M9 13h6M9 17h4"/>
    </svg>
  ),
  FileSlides: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 4h18"/>
      <path d="M4.5 4v10a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V4"/>
      <path d="M12 16v3M9 21l3-2 3 2"/>
    </svg>
  ),
  FileSheet: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2"/>
      <path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>
    </svg>
  ),
  FileZip: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="2.75" y="3.75" width="18.5" height="4" rx="1"/>
      <path d="M4.25 7.75h15.5v10.5a2 2 0 0 1-2 2h-11.5a2 2 0 0 1-2-2z"/>
      <path d="M10 12h4"/>
    </svg>
  ),
  FileCode: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>
      <path d="M14 3v5h5"/>
      <path d="m10.5 12.5-1.5 1.75 1.5 1.75M13.5 12.5 15 14.25l-1.5 1.75"/>
    </svg>
  ),
  FileLink: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M18.4 11.6 12 18a4 4 0 0 1-5.66-5.66l7.07-7.07a2.75 2.75 0 0 1 3.89 3.89l-7.07 7.07a1.5 1.5 0 0 1-2.12-2.12l6.36-6.36"/>
    </svg>
  ),

  /* ══════════════════════════════════════════════════════════════════
     PASTE NEW ICONS HERE
     ------------------------------------------------------------------
     1. On the icon site, copy the "SVG" code (must use fill="currentColor"
        or stroke="currentColor" — that's what makes it follow the site's
        color automatically).
     2. Copy the block below, paste it just above this comment, and swap
        PASTE_SVG_HERE for the code you copied.
     3. Add  {...p}  right after the last attribute on the <svg> tag,
        e.g.  ...viewBox="0 0 24 24" {...p}>
     4. Rename "NewIcon" to whatever you like (e.g. "Guitar", "Camera").
     5. Use that exact name as the `icon` value for the interest in data.js.

     NewIcon: (p) => (
       PASTE_SVG_HERE
     ),
     ══════════════════════════════════════════════════════════════════ */
};

/* ── Chip buttons ─────────────────────────────────────────────────────────
   Every button on the site. A round end carries an icon of where the button
   leads; on hover the round end widens until it is the whole button, and the
   icon acts the destination out. The icons are drawn in an 18-unit box and
   every moving part turns around a fixed point of that box (CSS sets
   transform-box: view-box), so nothing drifts between browsers. Parts drawn
   as paper are filled with --cb-face, the colour of the round end, so they
   hide what lies behind them. Motion lives in site.css (.cb-*). */
const CB_STROKE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const CB_ENV = <><rect className="cb-face" x="2.5" y="4" width="13" height="10" rx="1.8"/><path d="M3 4.6 9 9.2l6-4.6"/></>;
const CB_ICONS = {
  // the front of the folder folds down from its bottom edge, a sheet rises
  folder: () => (
    <svg className="cbi cbi-folder" viewBox="0 0 18 18" {...CB_STROKE}>
      <path d="M2.5 13.1V4.9c0-.8.6-1.4 1.4-1.4h3l1.6 1.7h5.6c.8 0 1.4.6 1.4 1.4v6.5c0 .8-.6 1.4-1.4 1.4H3.9c-.8 0-1.4-.6-1.4-1.4z"/>
      <svg x="0" y="0" width="18" height="14.4" viewBox="0 0 18 14.4" overflow="hidden">
        <g className="sh"><rect className="cb-face" x="5" y="6.6" width="8" height="7" rx=".9"/><path d="M6.9 8.7h4.2"/></g>
      </svg>
      <path className="fr" d="M2.5 8.3h13v4.8c0 .8-.6 1.4-1.4 1.4H3.9c-.8 0-1.4-.6-1.4-1.4z" fill="currentColor"/>
    </svg>
  ),
  // the flap folds flat against the top edge, then opens upward
  mail: () => (
    <svg className="cbi cbi-mail" viewBox="0 0 18 18" {...CB_STROKE}>
      <path className="fo" d="M3 4 9 .2 15 4"/>
      <rect className="cb-face" x="2.5" y="4" width="13" height="10" rx="1.8"/>
      <path className="fc" d="M3 4.6 9 9.2l6-4.6"/>
    </svg>
  ),
  // an open envelope: hover seals it, only the press sends it off (.cb-fly)
  send: () => (
    <svg className="cbi cbi-send" viewBox="0 0 18 18" {...CB_STROKE}>
      <g className="env"><path className="fo" d="M3 4 9 .2 15 4"/>
        <rect className="cb-face" x="2.5" y="4" width="13" height="10" rx="1.8"/>
        <path className="fc" d="M3 4.6 9 9.2l6-4.6"/></g>
    </svg>
  ),
  // a neutral bust: the head lifts, the shoulders square up
  me: () => (
    <svg className="cbi cbi-me" viewBox="0 0 18 18" {...CB_STROKE}>
      <path className="sd" d="M3.6 15c.5-2.6 2.6-4.2 5.4-4.2s4.9 1.6 5.4 4.2"/>
      <circle className="hd" cx="9" cy="6.4" r="2.9"/>
    </svg>
  ),
  // the roof lifts off the house
  home: () => (
    <svg className="cbi cbi-home" viewBox="0 0 18 18" {...CB_STROKE}>
      <path d="M4.2 8.4V14c0 .3.2.5.5.5h8.6c.3 0 .5-.2.5-.5V8.4"/>
      <path d="M7.4 14.5v-3.4h3.2v3.4"/>
      <path className="rf" d="M2.6 9.2 9 3.6l6.4 5.6"/>
    </svg>
  ),
  // the page's corner folds down and a line is written
  doc: () => (
    <svg className="cbi cbi-doc" viewBox="0 0 18 18" {...CB_STROKE}>
      <path d="M10.6 2.5H5.4c-.8 0-1.4.6-1.4 1.4v10.2c0 .8.6 1.4 1.4 1.4h7.2c.8 0 1.4-.6 1.4-1.4V5.9z"/>
      <path d="M10.6 2.5v3.4H14"/>
      <path className="ln" d="M6.8 9.2h4.4M6.8 11.8h2.8"/>
    </svg>
  ),
  // the link chain's arrow leaves the box
  out: () => (
    <svg className="cbi cbi-out" viewBox="0 0 18 18" {...CB_STROKE}>
      <path d="M8 3.8H5.2c-.8 0-1.4.6-1.4 1.4v7.6c0 .8.6 1.4 1.4 1.4h7.6c.8 0 1.4-.6 1.4-1.4V10"/>
      <g className="ar"><path d="M10.5 3.5h4v4M14.3 3.7 8.6 9.4"/></g>
    </svg>
  ),
  // the GitHub mark, turning a little
  gh: () => (
    <svg className="cbi cbi-gh" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
  ),
  // the cross turns a quarter
  x: () => (
    <svg className="cbi cbi-x" viewBox="0 0 18 18" {...CB_STROKE}><path d="M5 5l8 8M13 5l-8 8"/></svg>
  ),
};

// <ChipBtn icon="folder" to="/work/">View projects</ChipBtn>
// to → in-app link · href → plain link · neither → <button>. `ghost` is the outlined one.
function ChipBtn({ icon = 'out', ghost, to, href, className, children, ...rest }){
  const cls = 'cb' + (ghost ? ' cb-ghost' : '') + (className ? ' ' + className : '');
  const Ico = CB_ICONS[icon] || CB_ICONS.out;
  const inner = (
    <>
      <span className="cb-c" aria-hidden="true"/>
      <span className="cb-i" aria-hidden="true"><Ico/></span>
      <span className="cb-t">{children}</span>
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{inner}</a>;
  return <button type="button" className={cls} {...rest}>{inner}</button>;
}

window.Icon = Icon;
window.ChipBtn = ChipBtn;
window.CB_ICONS = CB_ICONS;
