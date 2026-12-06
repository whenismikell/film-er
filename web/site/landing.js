/* film-er landing: the page's own script. The kit (assets/) runs the page; this does what it has no part for:

   1. sizes the hero's film cards to the frame they stand in, and keeps the frame's still shader from
      drawing the same picture on every frame;
   2. deals the next film into the hero's swipe loop. The motion itself is CSS (landing.css); this only changes
      what a card shows, and only while that card is off screen or covered;
   3. opens the live demo: from 700px in the dialog's iPhone frame (the app in an iframe, /app/?embed=1); below
      that the "Try the demo" links simply open the app, which shows its own full-screen sheet;
   4. the nav: marks the link of the section on screen, slides one pill between the links, and fades the bar's
      "Try the demo" in as the hero's own scrolls under the bar;
   5. the four steps answer the visitor: a search that searches, a card to swipe, a showdown to settle, and
      tonight's pick showing the film they chose;
   6. counts the catalogue's numbers up, a section at a time, as each comes on screen (counter.js). */

const BODY_H = 912;                 // the iPhone bezel's body, as PhoneFrame.tsx measures it (the live demo)
const CARD_W = 353, CARD_H = 530;   // the app's film card on an iPhone 16
const wide = matchMedia('(min-width: 700px)');
const phoneWidth = matchMedia('(max-width: 639px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ 1. the hero's cards, sized to their frame */
const heroDeck = document.querySelector('[data-fl-hero]');
function fitHero() {
  if (!heroDeck) return;
  const box = heroDeck.parentElement, w = box.clientWidth, h = box.clientHeight;
  // whole, with room above and below and room at the sides for the card to lean; a frame too short for that
  // shows the card from the top at a readable size, cut by the frame's foot
  const side = Math.min(1, (w - 120) / CARD_W);
  const whole = Math.min(side, (h - 96) / CARD_H);
  const cut = whole < 0.62;
  const s = Math.max(0.3, cut ? Math.min(side, 0.9) : whole);
  heroDeck.style.setProperty('--fl-s', s.toFixed(4));
  // a swiped card leaves the frame wholly: half the frame, half the card, and room for its lean
  heroDeck.style.setProperty('--fl-out', `${Math.round((w / 2) / s + CARD_W / 2 + 140)}px`);
  heroDeck.toggleAttribute('data-cut', cut);
}
if (heroDeck) {
  fitHero();
  new ResizeObserver(fitHero).observe(heroDeck.parentElement);
}

/* ------------------------------------------------------------------ 1b. the hero's red frame is a still picture
   Its shader (the kit's silk-folds, held still with speed 0) is drawn when it comes on screen, changes size
   or its colours change, and never on every frame. The kit runs a moving hero ground's frame loop whatever
   its speed, so it drew the same picture 60 times a second, a full-frame shader that took GPU and main
   thread time from the swipe and the scrolling. Its effects clock is stopped (fx.setClock: every effect
   holds that moment and draws only when asked; this page has the one effect). */
const heroFx = document.querySelector('.hero [data-fx]');
if (heroFx) {
  let still = false;
  try { still = JSON.parse(heroFx.dataset.fxParams || '{}').speed === 0; } catch { /* a moving frame keeps its loop */ }
  if (still) import('./assets/effects/fx.js').then(({ default: fx }) => fx.setClock(6)).catch(() => { /* the kit draws it as before */ });
}

/* ------------------------------------------------------------------ 2. the swipe loop's films
   Real films from the catalogue, all ranked close to Drive (2011) by the app's own scorer (pipeline/README.md).
   dir: 1 is a right swipe (kept), -1 a left one (passed). */
const POSTER = 'https://image.tmdb.org/t/p/w500/';
const FILMS = [
  { title: 'Collateral (2004)', time: '2h 0m', rate: '7.2', poster: 'nV5316WUsVij8sVXLCF1g7TFitg.jpg', dir: 1 },
  { title: 'Baby Driver (2017)', time: '1h 53m', rate: '7.4', poster: 'tYzFuYXmT8LOYASlFCkaPiAFAl0.jpg', dir: -1 },
  { title: 'Nightcrawler (2014)', time: '1h 58m', rate: '7.7', poster: 'j9HrX8f7GbZQm1BrBiR40uFQZSb.jpg', dir: 1 },
  { title: 'Heat (1995)', time: '2h 50m', rate: '7.9', poster: 'umSVjVdbVwtx5ryCA2QXL44Durm.jpg', dir: 1 },
  { title: 'Thief (1981)', time: '2h 3m', rate: '7.2', poster: 'bpjRGwfYJ71bU0hNhLIz7g3t6Oy.jpg', dir: -1 },
  { title: 'Sicario (2015)', time: '2h 2m', rate: '7.4', poster: 'lz8vNyXeidqqOdJW9ZjnDAMb5Vr.jpg', dir: 1 },
];

const loop = document.querySelector('[data-fl-loop]');
if (loop) {
  const A = loop.querySelector('.fl-card--a'), B = loop.querySelector('.fl-card--b');
  const film = i => FILMS[((i % FILMS.length) + FILMS.length) % FILMS.length];
  // A label's words change inside its own text node. Replacing the node (textContent) is a change to the
  // page's tree, and the kit's :has() rules then make the browser restyle the whole page (about 650
  // elements) at every swap; changing the words in place restyles nothing.
  const say = (el, text) => {
    const t = el.firstChild;
    if (t && t.nodeType === 3 && !t.nextSibling) { if (t.data !== text) t.data = text; }
    else el.textContent = text;
  };
  const show = (card, f) => {
    if (card.dataset.film === f.title) return;
    card.dataset.film = f.title;
    card.dataset.dir = f.dir < 0 ? 'left' : 'right';   // a card swipes the film it shows
    card.querySelectorAll('img').forEach(img => { img.src = POSTER + f.poster; });   // the poster and its soft copy
    say(card.querySelector('[data-fl-title]'), f.title);
    say(card.querySelector('[data-fl-time]'), f.time);
    say(card.querySelector('[data-fl-rate]'), f.rate);
  };
  /* Everything is read from card A's own clock, never counted, so a pause, a hidden tab or a late timer
     cannot put the films out of step with the motion. In cycle k (two swipes):
       A swipes film 2k (0-28.5%), is outside or invisible from 28.5% to 59.5%, and then shows film 2k + 2;
       B swipes film 2k + 1 (58-78.5%), is outside or invisible from 78.5% to 9.5% of the next cycle, and
       then shows film 2k + 3. Each change falls in the middle of the card's hidden stretch. */
  const sync = () => {
    const clock = A.getAnimations().find(a => a.animationName === 'fl-a');
    const t = clock && clock.effect ? clock.effect.getComputedTiming() : null;
    if (!t || t.progress == null) return;
    const k = t.currentIteration || 0, p = t.progress;
    show(A, film(2 * k + (p >= 0.4 ? 2 : 0)));
    show(B, film(2 * k + (p >= 0.85 ? 3 : 1)));
  };
  A.dataset.film = FILMS[0].title; B.dataset.film = FILMS[1].title;   // what the markup already shows
  setInterval(() => { if (!document.hidden) sync(); }, 150);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  // The kit starts a loop again from the top when the pointer enters its frame (assets/motion/motion.js). This
  // swipe never starts again for a pointer: the event is stopped on its way down to the frame, before the kit's
  // listener there hears it.
  const host = loop.closest('[data-ui-pause-host]') || loop;
  addEventListener('pointerenter', e => { if (e.target === host) e.stopImmediatePropagation(); }, true);
  sync();
  // The posters to come, fetched once the page has loaded and decoded one after the other, so a card never
  // comes back empty and no poster is decoded at the moment a card first shows it. The images are kept, so
  // the browser keeps their decoded pictures for the cards.
  const kept = [];
  const preload = () => FILMS.slice(2).reduce((prev, f) => prev.then(() => {
    const img = new Image();
    img.src = POSTER + f.poster;
    kept.push(img);
    return img.decode ? img.decode().catch(() => {}) : null;
  }), Promise.resolve());
  if (document.readyState === 'complete') preload(); else addEventListener('load', preload, { once: true });

  // Under 640px the kit holds loops still and adds no pause button. This page runs the hero's swipe there too
  // (landing.css says why), so it adds the kit's own button for it and pauses the loop off screen, as the kit does above 640px.
  if (phoneWidth.matches && !reduced.matches) {
    import('./assets/ui/ui.js').then(({ default: ui }) => {
      ui.pausable(host, { pause: () => loop.classList.add('is-m-paused'), resume: () => loop.classList.remove('is-m-paused') });
    }).catch(() => { /* without the button the loop still stops off screen */ });
    new IntersectionObserver(es => es.forEach(e => loop.classList.toggle('is-m-off', !e.isIntersecting)), { rootMargin: '48px' }).observe(loop);
  }
}

/* ------------------------------------------------------------------ 3. the live demo */
const dialog = document.getElementById('demo');
if (dialog && typeof dialog.showModal === 'function') {
  const live = dialog.querySelector('[data-fl-live]'), frame = dialog.querySelector('iframe');
  // the app's own scale for its phone: min(0.8, (viewport height - 72) / 912)
  const fitLive = () => live.style.setProperty('--fl-s', Math.min(0.8, (innerHeight - 72) / BODY_H).toFixed(4));
  // The dialog shows the app in a frame, which the server must allow (X-Frame-Options SAMEORIGIN, not DENY). It
  // is asked once; until a yes comes back, or on a no, the link itself opens the app on its own page, where it
  // stands in the same iPhone frame, so no visitor ever sees a refused frame.
  let framable = false;
  if (wide.matches && window.fetch) {
    fetch(frame.dataset.src, { method: 'HEAD', cache: 'no-store' })
      .then(r => { framable = r.ok && !/deny/i.test(r.headers.get('x-frame-options') || ''); })
      .catch(() => {});
  }
  const open = e => {
    // a phone, a click meant for a new tab, or a server that refuses frames: the link itself opens the app
    if (!wide.matches || !framable || (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0))) return;
    if (e) e.preventDefault();
    if (!frame.getAttribute('src')) frame.src = frame.dataset.src;   // the app starts on the first open and keeps its session
    fitLive();
    if (!dialog.open) dialog.showModal();
  };
  document.querySelectorAll('[data-demo]').forEach(a => a.addEventListener('click', open));
  dialog.querySelector('[data-demo-close]').addEventListener('click', () => dialog.close());
  // a click on the stage round the phone closes it, as a click on a backdrop does
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.matches('[data-demo-stage]')) dialog.close(); });
  addEventListener('resize', () => { if (dialog.open) fitLive(); });
}

/* ------------------------------------------------------------------ 4. the nav
   a. the section on screen: aria-current="location" on its link, read from the scroll position (the section
      that holds the middle of the screen; none over the hero or the footer).
   b. the pill: it stands behind the current section's link and slides to the next one as the page scrolls;
      the pointer never moves it (a link under the pointer lights its own pill, in CSS).
   c. the bar's "Try the demo": --fl-cta runs from 0 to 1 with the part of the hero's button that has
      scrolled under the bar, so it fades in exactly as the hero's is cut away.
   The page's layout is read only when it can have changed (at the start, when the fonts are in, on load, on
   a resize, when the page changes height) and kept in page coordinates; a scroll then only compares numbers
   with the scroll position, and writes only what changed. (Reading the sections' boxes on every scroll
   frame, between writes, made the browser lay the page out again up to three times a frame whenever
   anything had changed since the last one: a counting number, a pulse of the diagram.) */
const navLinks = document.querySelector('.nav__links');
const spy = [...document.querySelectorAll('.nav__links .nav__link[href^="#"]')]
  .map(a => ({ a, sec: document.getElementById(a.getAttribute('href').slice(1)) }))
  .filter(x => x.sec);
const pill = navLinks && navLinks.querySelector('.fl-navpill');
const navCta = document.querySelector('[data-fl-navcta]');
const heroCta = document.querySelector('.hero .btn--primary');
const navBar = document.querySelector('header.nav');
{
  let spans = [], links = new Map(), ctaTop = 0, ctaH = 0, barBottom = 0, vh = innerHeight, y = scrollY;
  let current = null, ctaP = -1, queued = false;
  // the page position of the box itself, without the hero entrance's passing transform
  const pageTop = el => { let t = 0; for (let n = el; n; n = n.offsetParent) t += n.offsetTop; return t; };
  const measure = () => {
    vh = innerHeight; y = scrollY;
    spans = spy.map(({ a, sec }) => { const r = sec.getBoundingClientRect(); return { a, top: r.top + y, bottom: r.bottom + y }; });
    if (pill) {
      const base = navLinks.getBoundingClientRect();
      links = new Map(spy.map(({ a }) => {
        const r = a.getBoundingClientRect();
        return [a, a.offsetParent ? { x: r.left - base.left + navLinks.scrollLeft, w: r.width } : null];
      }));
    }
    if (heroCta && navBar) { ctaTop = pageTop(heroCta); ctaH = heroCta.offsetHeight; barBottom = navBar.getBoundingClientRect().bottom; }
  };
  const placePill = () => {
    if (!pill) return;
    const at = current && links.get(current);
    if (!at) { pill.classList.remove('is-on'); return; }
    const fresh = !pill.classList.contains('is-on');
    pill.classList.toggle('is-jump', fresh);
    pill.style.setProperty('--px', `${at.x.toFixed(1)}px`);
    pill.style.setProperty('--pw', `${at.w.toFixed(1)}px`);
    if (fresh) { void pill.offsetWidth; pill.classList.remove('is-jump'); }   // it appears in place, then slides
    pill.classList.add('is-on');
  };
  const render = () => {
    queued = false;
    // a. and b.: the section that holds the middle of the screen
    const mid = y + vh / 2;
    const hit = spans.find(s => s.top <= mid && s.bottom > mid);
    const now = hit ? hit.a : null;
    if (now !== current) {
      if (current) current.removeAttribute('aria-current');
      if (now) now.setAttribute('aria-current', 'location');
      current = now;
      placePill();
    }
    // c.
    if (navCta && ctaH) {
      const p = Math.round(clamp((y + barBottom - ctaTop) / ctaH, 0, 1) * 1000) / 1000;
      if (p !== ctaP) {
        ctaP = p;
        navCta.style.setProperty('--fl-cta', String(p));
        navCta.classList.toggle('is-away', p === 0);
      }
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  // a change of layout: measure again, put the pill on its link's new place, and show the result
  const remeasure = () => { measure(); placePill(); queue(); };
  addEventListener('scroll', () => { y = scrollY; queue(); }, { passive: true });
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  // the page's height changes when something above a section grows or shrinks (it is first called at once)
  if ('ResizeObserver' in window) {
    let h = -1;
    new ResizeObserver(es => { const nh = es[es.length - 1].contentRect.height; if (nh !== h) { h = nh; remeasure(); } }).observe(document.body);
  }
  measure();
  render();
}

/* ------------------------------------------------------------------ 5a. step 1: the search searches
   The field asks the app's own API (/api/search, as web/src/lib/api.ts does) and lists what it finds; the
   panel shows as many whole rows as it has room for (landing.css). Choosing a row puts that film on
   step 2's card. Where there is no API (a static preview), it searches the films this page already shows. */
const search = document.querySelector('[data-fl-search]');
if (search) {
  const input = search.querySelector('input'), list = search.querySelector('.fl-results');
  const clear = search.querySelector('[data-fl-clear]'), cancel = search.querySelector('[data-fl-cancel]');
  const stock = list.innerHTML, first = input.value;
  const ARROW = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const T = 'https://image.tmdb.org/t/p/w92/';
  const LOCAL = [
    ['Drive', 2011, '602vevIURmpDfzbnv5Ubi6wIkQm.jpg'], ['Drive', 1997, 'bJiau5UDnDIjemil7z3d7kUbUHm.jpg'], ['Driven', 2001, '8tJ4Ya8yEyxCMihDumEyvwvUuLB.jpg'],
    ['Driven', 2019, '5szS3NXiycrTL67AunS7TLG0EE0.jpg'], ['Drive Thru', 2007, 'kvWbBxshh4cuXsfEeBq4EWGCFDi.jpg'], ['Drive Hard', 2014, 'wSujXhZJPvwKtMhIAuIuXZ93gYO.jpg'],
    ['Collateral', 2004, 'nV5316WUsVij8sVXLCF1g7TFitg.jpg'], ['Baby Driver', 2017, 'tYzFuYXmT8LOYASlFCkaPiAFAl0.jpg'], ['Nightcrawler', 2014, 'j9HrX8f7GbZQm1BrBiR40uFQZSb.jpg'],
    ['Heat', 1995, 'umSVjVdbVwtx5ryCA2QXL44Durm.jpg'], ['Thief', 1981, 'bpjRGwfYJ71bU0hNhLIz7g3t6Oy.jpg'], ['Sicario', 2015, 'lz8vNyXeidqqOdJW9ZjnDAMb5Vr.jpg'],
    ['No Country for Old Men', 2007, '6d5XOczc226jECq0LIX0siKtgHR.jpg'], ['Reservoir Dogs', 1992, 'xi8Iu6qyTfyZVDVy60raIOYJJmk.jpg'], ['A Bittersweet Life', 2005, 'iqUGAIQqHMMscatykpR6hVBxezA.jpg'],
  ].map(([title, year, poster]) => ({ title, year, poster: T + poster }));
  const row = hit => {
    const li = document.createElement('li');
    li.setAttribute('role', 'button'); li.tabIndex = 0;
    const img = document.createElement('img');
    img.alt = ''; img.width = 92; img.height = 138; img.decoding = 'async';
    if (hit.poster) img.src = hit.poster;
    const text = document.createElement('span'), b = document.createElement('b'), small = document.createElement('small');
    b.textContent = hit.title; small.textContent = hit.year || '';
    text.append(b, small);
    li.append(img, text);
    li.insertAdjacentHTML('beforeend', ARROW);
    return li;
  };
  const show = hits => {
    if (!hits.length) { list.innerHTML = '<li class="fl-none">No films found</li>'; return; }
    list.replaceChildren(...hits.slice(0, 6).map(row));
  };
  // a result chosen here is the film on step 2's card
  const tryBox = document.querySelector('[data-fl-try]'), tryImg = tryBox && tryBox.querySelector('.fl-poster img');
  const arm = () => list.querySelectorAll('li:not(.fl-none)').forEach(li => { li.setAttribute('role', 'button'); li.tabIndex = 0; });
  const choose = li => {
    const img = li && li.querySelector('img');
    if (!img || !img.src || !tryImg) return;
    list.querySelectorAll('.is-on').forEach(x => x.classList.remove('is-on'));
    li.classList.add('is-on');
    const big = new Image();
    big.src = img.src.replace(/\/t\/p\/w\d+\//, '/t/p/w500/');
    tryBox.classList.add('is-swap');
    const swap = () => { tryImg.src = big.src; tryBox.classList.remove('is-swap'); };
    (big.decode ? big.decode() : Promise.resolve()).then(swap, swap);
  };
  list.addEventListener('click', e => choose(e.target.closest('li[role="button"]')));
  list.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const li = e.target.closest('li[role="button"]'); if (li) { e.preventDefault(); choose(li); } } });
  arm();
  let timer = 0, ctl = null, api = true;
  const run = async () => {
    const q = input.value.trim();
    clear.hidden = !input.value;
    if (ctl) ctl.abort();
    if (!q || q === first) { list.innerHTML = stock; arm(); return; }
    const local = () => show(LOCAL.filter(f => f.title.toLowerCase().includes(q.toLowerCase())));
    if (!api) return local();
    ctl = new AbortController();
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, { signal: ctl.signal });
      if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('no api');
      show(await res.json());
    } catch (e) {
      if (e.name === 'AbortError') return;
      api = false; local();
    }
  };
  input.addEventListener('input', () => { clearTimeout(timer); clear.hidden = !input.value; timer = setTimeout(run, 180); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(timer); run(); input.blur(); } });
  clear.addEventListener('click', () => { input.value = ''; run(); input.focus(); });
  cancel.addEventListener('click', () => { input.value = first; run(); input.blur(); });
}

/* ------------------------------------------------------------------ 5b. step 2: a card to swipe
   The card follows the pointer (the app's own lean: a degree for every 18px), shows its stamp as it goes,
   and past the threshold flies off that side. A moment later it is dealt back, to swipe again. It never
   moves by itself. */
const tryCard = document.querySelector('[data-fl-try]');
if (tryCard) {
  const card = tryCard.querySelector('.fl-card');
  const THRESHOLD = 70, RETURN_MS = 1000;
  let x0 = 0, dx = 0, held = false, busy = false, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const set = (x, op = 1) => {
    tryCard.style.setProperty('--dx', `${x.toFixed(1)}px`);
    tryCard.style.setProperty('--rot', `${(x / 18).toFixed(2)}deg`);
    tryCard.style.setProperty('--op', op);
    tryCard.style.setProperty('--yes', clamp(x / THRESHOLD, 0, 1).toFixed(2));
    tryCard.style.setProperty('--no', clamp(-x / THRESHOLD, 0, 1).toFixed(2));
  };
  const state = (...on) => { for (const c of ['is-free', 'is-gone', 'is-back']) tryCard.classList.toggle(c, on.includes(c)); };
  const fling = dir => {
    busy = true;
    state('is-gone');
    const far = dir * (tryCard.closest('.panel').clientWidth / 2 + card.offsetWidth);
    tryCard.style.setProperty('--dx', `${far}px`);
    tryCard.style.setProperty('--rot', `${dir * 22}deg`);
    tryCard.style.setProperty('--op', 0);
    tryCard.style.setProperty(dir > 0 ? '--yes' : '--no', 1);
    later(() => {                       // dealt back: it fades up in place
      state('is-back'); set(0, 0);
      void card.offsetWidth;
      state('is-free'); set(0, 1);
      busy = false;
    }, RETURN_MS);
  };
  /* For the whole gesture the page holds the grabbing cursor and nothing on it answers the pointer
     (html.gesture-grabbing, landing.css): the cursor never turns to a text cursor or a link's hand over
     what it passes, and no text is selected. Nothing under the pointer can hear it then, so the move and
     the release are heard on the window. A touch has no cursor: it keeps the card's own capture. */
  const root = document.documentElement;
  let pid = null;
  const move = e => { if (held && e.pointerId === pid) { dx = e.clientX - x0; set(dx); } };
  const release = e => {
    if (!held || (e && e.pointerId != null && e.pointerId !== pid)) return;
    held = false; pid = null;
    root.classList.remove('gesture-grabbing');
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', release);
    removeEventListener('pointercancel', release);
    removeEventListener('blur', release);
    if (Math.abs(dx) >= THRESHOLD) fling(Math.sign(dx));
    else { state('is-free'); set(0); }
  };
  card.addEventListener('pointerdown', e => {
    if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
    timers.forEach(clearTimeout); timers = [];
    held = true; x0 = e.clientX; dx = 0; pid = e.pointerId;
    tryCard.classList.add('is-user'); state(); set(0);
    if (e.pointerType === 'touch') {
      card.setPointerCapture(e.pointerId);
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerup', release, { once: true });
      card.addEventListener('pointercancel', release, { once: true });
    } else {
      e.preventDefault();   // no text selection starts with the drag
      root.classList.add('gesture-grabbing');
      addEventListener('pointermove', move);
      addEventListener('pointerup', release);
      addEventListener('pointercancel', release);
      addEventListener('blur', release);   // the window losing focus mid-drag ends the gesture
    }
  });
  // the keyboard swipes too: the arrow keys, as in the app. A screen reader hears the film on the card (step 1
  // can change it) and the two keys.
  card.tabIndex = 0;
  const name = () => card.setAttribute('aria-label',
    `${(card.querySelector('.fl-title')?.textContent || 'A film').trim()}: right arrow keeps it, left arrow passes`);
  name();
  card.addEventListener('focus', name);
  card.addEventListener('keydown', e => {
    if (busy || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    timers.forEach(clearTimeout); timers = [];
    tryCard.classList.add('is-user'); state('is-free'); set(0);
    void card.offsetWidth;
    fling(e.key === 'ArrowRight' ? 1 : -1);
  });
}

/* ------------------------------------------------------------------ 5c. steps 3 and 4: the showdown settles the pick
   The film the visitor chooses becomes the champion, and step 4 shows that film as tonight's pick under the
   app's own confetti (a port of web/src/components/Confetti.tsx), kept inside the pick's card. Untouched,
   both panels stay as written. */
const duel = document.querySelector('[data-fl-duel]'), pick = document.querySelector('[data-fl-pick]');
if (duel && pick) {
  const PALETTE = ['#fa5c4d', '#ffcc33', '#66ccf2', '#fa8cbf', '#8ce699', '#ffffff'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let raf = 0, canvas = null;
  const confetti = (duration = 1.4, n = 70) => {
    if (reduced.matches) return;
    cancelAnimationFrame(raf);
    if (!canvas) { canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); pick.append(canvas); }
    const ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = pick.clientWidth, H = pick.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const pieces = Array.from({ length: n }, () => ({
      spawn: rnd(0, duration), x: rnd(-0.02, 1.02), vx: rnd(-30, 30), vy: rnd(60, 160), sway: rnd(8, 30), swayFreq: rnd(1.5, 3.5),
      spin: rnd(-6, 6), phase: rnd(0, Math.PI * 2), w: Math.random() < 0.5 ? 10 : 7, h: Math.random() < 0.5 ? 6 : 7,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)], round: Math.random() < 1 / 3, life: rnd(4.5, 7),
    }));
    const start = performance.now();
    const frame = now => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of pieces) {
        const age = t - p.spawn;
        if (age < 0 || age >= p.life) { if (age < 0) alive = true; continue; }
        const y = -14 + p.vy * age + 0.5 * 420 * age * age * 0.35;
        if (y > H + 20) continue;
        alive = true;
        const x = p.x * W + p.vx * age + Math.sin(age * p.swayFreq + p.phase) * p.sway;
        ctx.globalAlpha = age > p.life - 1 ? Math.max(0, p.life - age) : 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.phase + p.spin * age);
        const w = p.w * Math.max(0.15, Math.abs(Math.cos(age * p.spin * 0.7 + p.phase)));
        ctx.fillStyle = p.color;
        if (p.round) { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-w / 2, -p.h / 2, w, p.h);
        ctx.restore();
      }
      if (alive) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(frame);
  };
  // the confetti waits until the pick's card is on screen (on a phone step 4 stands below step 3)
  let owed = false, seen = false;
  new IntersectionObserver(es => {
    seen = es[es.length - 1].isIntersecting;
    if (seen && owed) { owed = false; confetti(); }
  }, { threshold: 0.6 }).observe(pick);

  const slots = [...duel.querySelectorAll('.fl-slot')];
  const poster = pick.querySelector('[data-fl-pick-poster]'), title = pick.querySelector('[data-fl-pick-title]'), meta = pick.querySelector('[data-fl-pick-meta]');
  for (const slot of slots) {
    slot.addEventListener('click', () => {
      for (const s of slots) { s.classList.toggle('is-champ', s === slot); s.setAttribute('aria-pressed', String(s === slot)); }
      duel.classList.add('is-picked');
      poster.src = 'https://image.tmdb.org/t/p/w342/' + slot.dataset.poster;
      title.textContent = slot.dataset.title;
      meta.textContent = slot.dataset.meta;
      pick.classList.remove('is-new'); void pick.offsetWidth; pick.classList.add('is-new');
      if (seen) confetti(); else owed = true;
    });
  }
}

/* ------------------------------------------------------------------ 6. the counting numbers
   Each [data-count] is written in the page as its finished number. Numbers count in groups, one group to a
   section ([data-count-group]: the ranking heading's number; the three facts under the posters), and each
   group is watched on its own: it counts up only when that group itself is well on screen, so scrolling to
   one section never sets off another's. counter.js (Motion's animate, built from web/site/src/counter.ts)
   counts every number from 0: one with a base (data-count-from) races to it, then runs on to its value at
   the original pace, slowing to a stop. Until its group counts, a number shows zeros. Without script, or
   under reduced motion, the written number simply stands. */
const counts = [...document.querySelectorAll('[data-count]')];
if (counts.length && !reduced.matches && 'IntersectionObserver' in window) {
  let lib = null;
  const load = () => lib || (lib = import('./counter.js'));
  const groups = new Map();
  for (const el of counts) {
    const g = el.closest('[data-count-group]') || el;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(el);
  }
  // From the start each number shows zeros in its own format (0, 0.00 million). Its finished digits stay in
  // the box, hidden, and hold exactly the real number's width and height; the zeros and then the counting
  // digits are drawn over them, so nothing round a number ever moves. A screen reader hears the finished
  // number all along; the drawn digits are hidden from it.
  const zero = d => new Intl.NumberFormat('en-US', { minimumFractionDigits: Number(d.countDecimals || 0), maximumFractionDigits: Number(d.countDecimals || 0) }).format(0) + (d.countSuffix || '');
  for (const el of counts) {
    const final = el.textContent;
    const size = document.createElement('span'), shown = document.createElement('span'), said = document.createElement('span');
    size.className = 'fl-count__size'; size.setAttribute('aria-hidden', 'true'); size.textContent = final;
    shown.className = 'fl-count__shown'; shown.setAttribute('aria-hidden', 'true'); shown.textContent = zero(el.dataset);
    said.className = 'fl-sr'; said.textContent = final;
    el.replaceChildren(size, shown, said);
    el.setAttribute('data-on', '');
  }
  const run = els => load().then(({ count }) => els.forEach((el, i) => {
    const d = el.dataset;
    count(el.querySelector('.fl-count__shown'), { to: Number(d.count), base: Number(d.countFrom || 0), decimals: Number(d.countDecimals || 0), suffix: d.countSuffix || '', delay: i * 0.12 });
  })).catch(() => els.forEach(el => { el.querySelector('.fl-count__shown').textContent = el.querySelector('.fl-count__size').textContent; }));   // the counter could not load: the written numbers stand
  // a group counts once it is at least 60% inside the screen and clear of the bottom 15%
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      run(groups.get(e.target));
    }
  }, { threshold: 0.6, rootMargin: '0px 0px -15% 0px' });
  groups.forEach((_, g) => io.observe(g));
  // the bundle is fetched a little before the first group is due
  const early = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { early.disconnect(); load().catch(() => {}); } }, { rootMargin: '600px' });
  groups.forEach((_, g) => early.observe(g));
}

/* ------------------------------------------------------------------ 6b. the ranking diagram never starts over for the pointer
   The kit starts a looping diagram again from its first beat when the pointer enters its frame
   (assets/diagrams/diagram.js); this one keeps playing. The event is stopped on its way down, before the
   kit's listener on the frame hears it. */
const dgFrame = document.querySelector('#engine .frame');
if (dgFrame) addEventListener('pointerenter', e => { if (e.target === dgFrame) e.stopImmediatePropagation(); }, true);

/* ------------------------------------------------------------------ 7. the ranking section's dots
   The section's dots drift only while it is on screen. They are two sliding layers (landing.css .fl-drift):
   the section's, and the diagram frame's own, which is the same ruling: its offset puts its dots exactly on
   the section's grid, and its slide is set to the section's clock. */
const engine = document.getElementById('engine');
if (engine && 'IntersectionObserver' in window) {
  const ground = engine.querySelector(':scope > .fl-drift'), inner = engine.querySelector('.frame > .fl-drift');
  const align = () => {
    if (ground && inner) {
      const a = ground.getBoundingClientRect(), b = inner.getBoundingClientRect();
      const off = v => `${(-(((v % 22) + 22) % 22)).toFixed(2)}px`;
      inner.style.setProperty('--fl-dx', off(b.left - a.left));
      inner.style.setProperty('--fl-dy', off(b.top - a.top));
    }
    const slides = document.getAnimations().filter(x => x.animationName === 'fl-drift');
    for (const x of slides.slice(1)) x.currentTime = slides[0].currentTime;
  };
  new IntersectionObserver(es => { engine.classList.toggle('is-drift', es[es.length - 1].isIntersecting); align(); }).observe(engine);
  if (inner) new ResizeObserver(align).observe(inner);
  addEventListener('load', align, { once: true });
}

/* ------------------------------------------------------------------ 8. the films turn over
   A click on a poster turns it over to the film's details, as a tap does in the app. The details are the
   app's own records (GET /api/films/{id}, read on 2026-11-28), keyed by the poster's file name. */
const DETAILS = {
  "602vevIURmpDfzbnv5Ubi6wIkQm.jpg": {"title": "Drive (2011)", "summary": "Driver is a skilled Hollywood stuntman who moonlights as a getaway driver for criminals. Though he projects an icy exterior, lately he's been warming up to a pretty neighbor named Irene and her young son, Benicio. When Irene's husband gets out of jail, he enlists Driver's help in a million-dollar heist. The job goes horribly wrong, and Driver must risk his life to protect Irene and Benicio from the vengeful masterminds behind the robbery.", "directors": "Nicolas Winding Refn", "cast": "Ryan Gosling, Carey Mulligan, Bryan Cranston, Albert Brooks, Oscar Isaac", "genres": "Drama · Thriller · Crime"},
  "6d5XOczc226jECq0LIX0siKtgHR.jpg": {"title": "No Country for Old Men (2007)", "summary": "Llewelyn Moss stumbles upon dead bodies, $2 million and a hoard of heroin in a Texas desert, but methodical killer Anton Chigurh comes looking for it, with local sheriff Ed Tom Bell hot on his trail. The roles of prey and predator blur as the violent pursuit of money and justice collide.", "directors": "Joel Coen, Ethan Coen", "cast": "Javier Bardem, Tommy Lee Jones, Josh Brolin, Woody Harrelson, Kelly Macdonald", "genres": "Crime · Thriller · Western"},
  "xi8Iu6qyTfyZVDVy60raIOYJJmk.jpg": {"title": "Reservoir Dogs (1992)", "summary": "A botched robbery indicates a police informant, and the pressure mounts in the aftermath at a warehouse. Crime begets violence as the survivors -- veteran Mr. White, newcomer Mr. Orange, psychopathic parolee Mr. Blonde, bickering weasel Mr. Pink and Nice Guy Eddie -- unravel.", "directors": "Quentin Tarantino", "cast": "Harvey Keitel, Tim Roth, Michael Madsen, Chris Penn, Steve Buscemi", "genres": "Crime · Thriller"},
  "iqUGAIQqHMMscatykpR6hVBxezA.jpg": {"title": "A Bittersweet Life (2005)", "summary": "Kim Sun-woo is an enforcer and manager for a hotel owned by a cold, calculative crime boss, Kang who assigns Sun-woo to a simple errand while he is away on a business trip; to shadow his young mistress, Hee-soo, for fear that she may be cheating on him with a younger man with the mandate that he must kill them both if he discovers their affair.", "directors": "Kim Jee-woon", "cast": "Lee Byung-hun, Kim Yeong-cheol, Shin Min-a, Kim Roi-ha, Lee Ki-young", "genres": "Action · Drama · Crime"},
  "bpjRGwfYJ71bU0hNhLIz7g3t6Oy.jpg": {"title": "Thief (1981)", "summary": "Frank is an expert professional safecracker, specialized in high-profile diamond heists. He plans to use his ill-gotten income to retire from crime and build a nice life for himself complete with a home, wife and kids. To accelerate the process, he signs on with a top gangster for a big score.", "directors": "Michael Mann", "cast": "James Caan, Tuesday Weld, Robert Prosky, Willie Nelson, Jim Belushi", "genres": "Crime · Thriller · Drama"},
  "lz8vNyXeidqqOdJW9ZjnDAMb5Vr.jpg": {"title": "Sicario (2015)", "summary": "An idealistic FBI agent is enlisted by a government task force to aid in the escalating war against drugs at the border area between the U.S. and Mexico.", "directors": "Denis Villeneuve", "cast": "Emily Blunt, Benicio del Toro, Josh Brolin, Victor Garber, Jon Bernthal", "genres": "Action · Crime · Thriller"},
};
for (const item of [...document.querySelectorAll('.fl-wall > *')]) {
  const img = item.matches('img') ? item : item.querySelector('img');
  const d = img && DETAILS[img.getAttribute('src').split('/').pop()];
  if (!d) continue;
  const flip = document.createElement('div'), inner = document.createElement('div');
  const front = document.createElement('div'), back = document.createElement('div'), scroll = document.createElement('div');
  flip.className = 'fl-flip'; inner.className = 'fl-flip__in';
  front.className = 'fl-flip__face fl-flip__front'; back.className = 'fl-flip__face fl-flip__back'; scroll.className = 'fl-flip__scroll';
  flip.setAttribute('role', 'button'); flip.tabIndex = 0; flip.setAttribute('aria-pressed', 'false');
  flip.setAttribute('aria-label', `${d.title}: show the film's details`);
  const title = document.createElement('div'); title.className = 'fl-flip__title'; title.textContent = d.title;
  scroll.append(title);
  for (const [label, text] of [['Summary', d.summary], ['Directed by', d.directors], ['Starring', d.cast], ['Genres', d.genres]]) {
    if (!text) continue;
    const sec = document.createElement('div'), b = document.createElement('b'), span = document.createElement('span');
    sec.className = 'fl-flip__sec'; b.textContent = label; span.textContent = text;
    sec.append(b, span); scroll.append(sec);
  }
  item.replaceWith(flip);
  front.append(item); back.append(scroll); inner.append(front, back); flip.append(inner);
  // the turn itself is a CSS transition (landing.css), so a second click mid-turn reverses it from where it is
  const turn = () => { const on = flip.classList.toggle('is-flipped'); flip.setAttribute('aria-pressed', String(on)); };
  flip.addEventListener('click', turn);
  flip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });
}

/* ------------------------------------------------------------------ 8b. quick clicks select nothing
   A double or triple click asks the browser to select the word or the paragraph under it, which spills onto
   the text round a control. On the poster cards and the credits line the extra clicks still turn the card
   or open and close the credits (each one is its own click), but their selection is stopped before it starts. */
for (const el of document.querySelectorAll('.fl-flip, #try .credits > summary')) {
  el.addEventListener('mousedown', e => { if (e.detail > 1) e.preventDefault(); });
}

/* ------------------------------------------------------------------ 9. the credits: an accordion
   The credits open and close by height, from the line down: everything above them stays where it is. The
   <details> element keeps its meaning (and opens without script); script only animates it. */
const credits = document.querySelector('#try .credits');
if (credits) {
  const summary = credits.querySelector('summary'), body = credits.querySelector('.credits__body');
  let anim = null;
  summary.addEventListener('click', e => {
    if (reduced.matches || !body.animate) return;   // the plain <details> toggle
    e.preventDefault();
    const opening = !credits.open || credits.classList.contains('is-closing');
    const from = credits.open ? body.getBoundingClientRect().height : 0;   // a closed <details> reports its hidden content at full height
    if (anim) anim.cancel();
    credits.classList.toggle('is-closing', !opening);
    if (opening) credits.open = true;
    const to = opening ? body.scrollHeight : 0;
    anim = body.animate([{ height: `${from}px`, opacity: opening ? 0.4 : 1 }, { height: `${to}px`, opacity: opening ? 1 : 0 }],
      { duration: opening ? 320 : 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    anim.onfinish = () => { anim = null; if (!opening) { credits.open = false; credits.classList.remove('is-closing'); } };
  });
}
