/* Tanishq Narula: interaction layer for every page.
 *
 *  - doors: hover cracks a door, a click swings it open and walks you through into the room behind it
 *    (the category page, preloaded in a frame), back swings it shut. Same spring as the reference.
 *  - the ability card on the portrait: a holographic card that tilts on springs and flips.
 *  - the project questionnaire behind every "Get in touch" / "Say hello" / "Contact".
 *  - rooms: a page opened inside a door talks to the home page instead of navigating itself.
 *  - fallbacks: if React has not hydrated, the clock, the flip calendar, the cord and the menu still work.
 *
 *  INQUIRY DELIVERY. A finished questionnaire opens WhatsApp with the message written out (INQUIRY.whatsapp).
 *  If WhatsApp cannot open, the visitor's email app opens instead (INQUIRY.email).
 *  Set `endpoint` to your email API to receive inquiries directly (JSON POST, see sendInquiry()).
 */
(() => {
  'use strict';
  if (window.__tn) return; window.__tn = true;

  const INQUIRY = Object.assign({
    endpoint: '',                 // e.g. 'https://api.example.com/inquiry' (POST, JSON body). Empty: WhatsApp, then email.
    whatsapp: '916378211535',     // first: the inquiry opens in WhatsApp, ready to send
    email: 'tanishqnarula60@gmail.com',   // if WhatsApp can't open
  }, window.TN_INQUIRY || {});

  const D = document, root = D.documentElement, W = window;
  const $ = (s, r = D) => r.querySelector(s);
  const $$ = (s, r = D) => Array.from(r.querySelectorAll(s));
  const mq = q => W.matchMedia(q);
  const reduced = () => mq('(prefers-reduced-motion: reduce)').matches;
  const canHover = () => mq('(hover: hover) and (pointer: fine)').matches;
  const EMBED = root.classList.contains('embed') || /[?&]embed\b/.test(location.search);
  if (EMBED) root.classList.add('embed');
  const path = location.pathname.replace(/index\.html$/, '');
  const IS_HOME = path === '/' || path === '';
  const MODE_KEY = 'tn-mode';
  const NAME = 'Tanishq Narula';

  const DOORS = [
    { route: '/web-developer/', title: 'Web Development', sub: 'Modern web apps, from idea to launch',
      items: ['Responsive websites & web applications', 'CRM & business management software', 'Clean, modern front-end code', 'Performance-minded builds', 'From first idea to deployment'] },
    { route: '/app-developer/', title: 'AI & Automation', sub: 'Intelligent apps and smarter workflows',
      items: ['Intelligent, AI-powered applications', 'Automating repetitive workflows', 'AI features inside real products', 'Experimenting with new models & tools', 'Learning by building'] },
    { route: '/ui-ux-designer/', title: 'UI/UX Design', sub: 'Interfaces that feel effortless',
      items: ['User flows & wireframes', 'Clean, intuitive interfaces', 'Interactive prototypes', 'Consistent design systems', 'Designs that are ready to build'] },
    { route: '/graphic-designer/', title: 'Client Work', sub: 'Real projects for real clients',
      items: ['Freelance graphic design since 2024', 'Digital creatives & social media', 'Visual communication for brands', 'Web projects for real clients', 'Working closely with every client'] },
  ];
  const CAL_WORDS = ['Software', 'AI Systems', 'Automations', 'Web Apps', 'Interfaces'];

  /* ------------------------------------------------------------------ is React running this page? */
  // one feature failing must never take the others down with it
  const safe = (name, fn) => { try { fn(); } catch (e) { try { console.error('[tn] ' + name, e); } catch (x) {} } };
  const hasFiber = el => !!el && Object.keys(el).some(k => k.startsWith('__reactFiber$') || k.startsWith('__reactProps$'));
  const reactAlive = () => hasFiber(D.getElementById('cordHit')) || hasFiber(D.getElementById('main')) || hasFiber($('.hdr')) || hasFiber($('.rn'));

  /* ------------------------------------------------------------------ a spring (critically damped by default) */
  // same integrator the doors already use: tension/friction, interruptible, starts from wherever it is
  function spring({ tension = 170, friction = 26, mass = 1 } = {}, onFrame) {
    let x = 0, target = 0, v = 0, running = false, last = 0;
    const step = now => {
      if (!running) return;
      if (!last) last = now;
      const dt = Math.min((now - last) / 1000, 0.064); last = now;
      const f = -tension * (x - target) - friction * v;
      v += (f / mass) * dt; x += v * dt;
      if (Math.abs(v) < 0.001 && Math.abs(x - target) < 0.001) { x = target; v = 0; running = false; onFrame(x); return; }
      onFrame(x); requestAnimationFrame(step);
    };
    return {
      set(t, vel) { target = t; if (vel !== undefined) v = vel; if (!running) { running = true; last = 0; requestAnimationFrame(step); } },
      snap(t) { x = target = t; v = 0; running = false; onFrame(x); },
      get: () => x, vel: () => v, stop() { running = false; },
    };
  }

  /* ------------------------------------------------------------------ scroll lock that never touches layout */
  const swallow = e => e.preventDefault();
  const keyStop = e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key) && !e.target.closest('input,textarea,select,[contenteditable]')) e.preventDefault(); };
  let holds = 0;
  function holdScroll(on) {
    holds = Math.max(0, holds + (on ? 1 : -1));
    const lenis = W.__lenis;
    if (on && holds === 1) {
      lenis?.stop?.();
      addEventListener('wheel', swallow, { passive: false });
      addEventListener('touchmove', swallow, { passive: false });
      addEventListener('keydown', keyStop);
    } else if (!on && holds === 0) {
      lenis?.start?.();
      removeEventListener('wheel', swallow);
      removeEventListener('touchmove', swallow);
      removeEventListener('keydown', keyStop);
    }
  }
  // the dialogs can scroll inside themselves while the page is held
  const scrollableInside = el => !!el?.closest?.('.modal__panel, .holo, .tnv__phone');
  addEventListener('wheel', e => { if (holds && scrollableInside(e.target)) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  // ...and the full-size viewer's own scroller and video controls (scrubbing a recording on a phone is a drag)
  addEventListener('touchmove', e => { if (holds && e.target?.closest?.('.tnv__phone, .tnv__box video')) e.stopImmediatePropagation(); }, { capture: true, passive: true });

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================================================================== theme: one key, one toggle */
  function setMode(dark, animate = true) {
    const apply = () => {
      if (dark) root.dataset.mode = 'dark'; else delete root.dataset.mode;
      try { localStorage.setItem(MODE_KEY, dark ? 'dark' : 'light'); } catch (e) {}
      $('#cordHit')?.setAttribute('aria-checked', String(dark));
      $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1A1818' : '#EEEAE6');
    };
    if (animate && D.startViewTransition && !reduced()) D.startViewTransition(apply); else apply();
  }
  // React owns the cord when it is running (pull it, or click it). If it is not, a click still switches the light.
  addEventListener('click', e => {
    if (!e.target.closest('#cordHit') || reactAlive()) return;
    e.preventDefault();
    setMode(root.dataset.mode !== 'dark');
    const cv = $('canvas.cord__cv');
    if (cv && !reduced()) cv.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }, true);
  addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'cordHit' && !reactAlive()) { e.preventDefault(); setMode(root.dataset.mode !== 'dark'); }
  });

  /* ================================================================== the loader never sticks */
  if (root.classList.contains('tn-return')) {
    const l = D.getElementById('loader');
    if (l) { l.classList.add('out'); l.style.display = 'none'; }
    D.body.classList.add('ready'); W.dispatchEvent(new Event('intro:ready'));
  }
  setTimeout(() => {
    const l = D.getElementById('loader');
    if (l && !l.classList.contains('out')) {
      l.classList.add('out'); D.body.classList.add('ready');
      W.dispatchEvent(new Event('intro:ready'));
      setTimeout(() => { l.style.display = 'none'; }, 950);
    }
  }, EMBED ? 0 : 3600);

  /* ================================================================== header: translucent once you scroll */
  let stuckRaf = 0;
  const stuck = () => { stuckRaf = 0; const h = $('.hdr'); if (h) h.classList.toggle('stuck', scrollY > 10); };
  addEventListener('scroll', () => { if (!stuckRaf) stuckRaf = requestAnimationFrame(stuck); }, { passive: true });
  stuck();

  /* ================================================================== back to top: progress ring, and dark over dark */
  function lumUnder(x, y, skip) {
    const els = D.elementsFromPoint ? D.elementsFromPoint(x, y) : [];
    for (const el of els) {
      if (skip && skip.contains(el)) continue;
      for (let n = el; n && n !== D.documentElement; n = n.parentElement) {
        const c = getComputedStyle(n).backgroundColor, m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
        if (m && (m[4] === undefined || +m[4] > 0.5)) return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
      }
    }
    return root.dataset.mode === 'dark' ? 0.08 : 0.95;
  }
  let ttRaf = 0;
  function totop() {
    ttRaf = 0;
    const b = $('button.totop'); if (!b) return;
    const max = D.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    b.style.setProperty('--len', (2 * Math.PI * 24).toFixed(2));
    b.style.setProperty('--p', p.toFixed(4));
    const r = b.getBoundingClientRect();
    if (r.width) b.dataset.on = lumUnder(r.left + r.width / 2, r.top + r.height / 2, b) < 0.45 ? 'dark' : 'light';
    if (!reactAlive()) b.classList.toggle('show', scrollY > innerHeight * 0.7);
  }
  addEventListener('scroll', () => { if (!ttRaf) ttRaf = requestAnimationFrame(totop); }, { passive: true });
  // the trip back up goes through the smooth-scroll engine when it is running: a native smooth scroll gets cancelled
  // by a scroll that is still gliding, which is why it only worked sometimes. Every page, every back-to-top button.
  addEventListener('click', e => {
    if (e.button) return;
    const b = e.target.closest('button.totop, [data-nav="top"], .sf__bot button');
    if (!b) return;
    if (b.matches('.sf__bot button') && !/top/i.test(b.textContent + ' ' + (b.getAttribute('aria-label') || ''))) return;
    e.preventDefault(); e.stopPropagation();
    const L = W.__lenis;
    if (L && typeof L.scrollTo === 'function') {
      L.start && L.start();
      L.scrollTo(0, { duration: reduced() ? 0 : 1.15, easing: x => 1 - Math.pow(1 - x, 3), force: true });
    } else scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    const top = D.getElementById('main') || D.querySelector('main');
    if (top && e.detail === 0) { top.setAttribute('tabindex', '-1'); top.focus({ preventScroll: true }); }   // keyboard users land at the top too
  }, true);
  addEventListener('resize', totop);
  new MutationObserver(() => totop()).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

  /* ================================================================== fallbacks for a page React did not pick up */
  function startFallbacks() {
    if (reactAlive() || EMBED) return;
    // clock
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const tick = () => {
      const d = new Date(), h = d.getHours();
      const t = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
      $$('.clock__time').forEach(e => { if (e.textContent !== t) e.textContent = t; });
      $$('.clock__date').forEach(e => { e.textContent = `${d.getDate()} ${M[d.getMonth()]}, ${d.getFullYear()}`; });
      $$('.clock__ds').forEach(e => { e.textContent = `${d.getDate()} ${M[d.getMonth()].slice(0, 3)}`; });
    };
    tick(); setInterval(tick, 15000);
    // flip calendar: the same rhythm React uses (1.25 s turn, 1.7 s rest)
    const cal = D.getElementById('cal');
    if (cal) {
      const face = $('.cal__face', cal), page = $('.cal__page', cal), leaf = $('.cal__leaf', cal), n = CAL_WORDS.length;
      const put = (el, i) => { $('.cal__word', el).textContent = CAL_WORDS[i]; $('.cal__no', el).textContent = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`; };
      let i = 0;
      const turn = () => {
        if (D.hidden) return setTimeout(turn, 600);
        const next = (i + 1) % n;
        if (reduced() || !leaf.animate) { put(face, i = next); put(page, (i + 1) % n); return setTimeout(turn, 2400); }
        face.animate([{ opacity: 1 }, { opacity: 1, offset: 0.285 }, { opacity: 0, offset: 0.295 }, { opacity: 0 }], { duration: 1250, fill: 'forwards' });
        const a = leaf.animate([{ transform: 'translateZ(.004em) rotateX(0deg)' }, { transform: 'translateZ(.004em) rotateX(352deg)' }], { duration: 1250, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' });
        a.onfinish = () => { put(face, i = next); leaf.getAnimations({ subtree: true }).forEach(x => x.cancel()); put(page, (i + 1) % n); setTimeout(turn, 1700); };
      };
      if (face && page && leaf) { put(face, 0); put(page, 1); setTimeout(turn, 1300); }
    }
    // mobile wall of doors: scroll moves you along it
    const sec = D.getElementById('works'), row = sec && $('.doors__row', sec);
    if (sec && row) {
      const mob = () => {
        if (innerWidth >= 640) { row.style.transform = ''; return; }
        const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight; if (span <= 0) return;
        const p = Math.min(1, Math.max(0, -r.top / span)), kids = row.children;
        if (kids.length > 1) row.style.transform = `translate3d(${(-(3 * p) * (kids[1].offsetLeft - kids[0].offsetLeft)).toFixed(2)}px,0,0)`;
        const k = Math.min(3, Math.round(3 * p));
        $$('.doors__dots i', sec).forEach((d, j) => d.classList.toggle('on', j === k));
        fillInfo(k); $('#dinfo')?.classList.add('on');
      };
      addEventListener('scroll', mob, { passive: true }); addEventListener('resize', mob); mob();
    }
  }
  addEventListener('load', () => setTimeout(() => safe('fallbacks', startFallbacks), 1200));

  // menu, back to top, see my work: only when React is not there to do it
  function buildMenu() {
    let m = D.getElementById('navm');
    if (m) return m;
    m = D.createElement('div');
    m.className = 'navm'; m.id = 'navm'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Menu');
    const items = [['Home', '/'], ['Web Development', '/web-developer/'], ['AI & Automation', '/app-developer/'], ['UI/UX Design', '/ui-ux-designer/'], ['Client Work', '/graphic-designer/'], ['My story', '/#about'], ['About', '/photographer/'], ['Contact', '/contact/']];
    m.innerHTML = `<div class="shell navm__top"><a href="/" class="brand" aria-label="${NAME} home"><span>Tanishq.</span></a>
      <button type="button" class="close-btn" id="navClose" aria-label="Close menu" style="min-height:44px;min-width:44px;display:inline-flex;align-items:center;gap:.4rem;color:#fff">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l16 16M20 4 4 20"/></svg>Close</button></div>
      <nav class="shell navm__nav" aria-label="Menu links"><ul>${items.map(([l, h], i) => `<li><a href="${h}" class="navm__item" style="--d:${80 + i * 45}ms"><small>0${i + 1}</small><span>${esc(l)}</span></a></li>`).join('')}</ul></nav>
      <div class="shell navm__bot"><span>Jaipur, India</span><a href="mailto:tanishqnarula60@gmail.com" style="color:rgba(255,255,255,.7)">tanishqnarula60@gmail.com</a><a href="/contact/" id="navStart" style="color:#fff">Start a project →</a></div>`;
    D.body.appendChild(m);
    return m;
  }
  const setMenu = open => {
    const m = buildMenu();
    m.classList.toggle('open', open); D.body.classList.toggle('nav-open', open);
    $$('#menuBtn, .mob-hdr__btn--menu').forEach(b => b.setAttribute('aria-expanded', String(open)));
    if (open) setTimeout(() => $('#navClose', m)?.focus(), 60);
  };
  addEventListener('click', e => {
    if (reactAlive()) return;
    if (e.target.closest('#menuBtn, .mob-hdr__btn--menu')) { e.preventDefault(); setMenu(!D.getElementById('navm')?.classList.contains('open')); return; }
    if (e.target.closest('#navClose')) { setMenu(false); return; }
    if (e.target.closest('#navm a')) { setMenu(false); return; }
    if (e.target.closest('.cta-explore-btn, button.sf__ghost:not([data-tn-hire])')) { e.preventDefault(); const w = D.getElementById('works'); if (w) w.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); else location.href = '/#works'; }
  });

  /* ================================================================== the project questionnaire */
  // two people use this: a client with a project, and a recruiter with a role. The first answer picks the path.
  const HIRE_OPT = 'I\'m hiring: a full-time role or an internship';
  const HIRE_STEPS = [
    { name: 'role', q: 'What kind of role is it?', opts: [['Full-time role', 'Software engineering, full-stack or AI'], ['Internship', 'Including ones that can lead to a full-time role'],
      ['Part-time or contract', 'A fixed term or a few hours a week'], ['Not decided yet', 'Happy to talk it through']] },
    { name: 'start', q: 'When would it start?', opts: [['As soon as possible'], ['Within 1 to 3 months'], ['Later this year'], ['Just exploring for now']] },
    { name: 'where', q: 'Where is the role?', opts: [['Remote'], ['On-site'], ['Hybrid'], ['Not decided yet']] },
  ];
  const STEPS = [
    { name: 'service', q: 'What brings you here?', opts: [[HIRE_OPT, 'Tell me about the role and the team'],
      ['Website or web app', 'A new site, a web app or an upgrade'], ['AI tool or automation', 'Smart features or a workflow that runs itself'],
      ['UI/UX design', 'Flows, wireframes and interface design'], ['Graphic design', 'Social creatives, posters and brand visuals'],
      ['Something else', 'Tell me about it in the last step']] },
    { name: 'size', q: 'How big is the project?', opts: [
      ['Small', 'A single page, a fix or a few creatives'], ['Medium', 'A full website, a tool or a design set'],
      ['Large', 'A product, a platform or ongoing work'], ['Not sure yet', 'We can figure it out together']] },
    { name: 'timeline', q: 'When do you want to start?', opts: [['Within a month'], ['In 1 to 3 months'], ['I\'m flexible'], ['Just exploring for now']] },
    { name: 'client', q: 'Who is this for?', opts: [['A business'], ['A startup'], ['An agency, for one of its clients'], ['A personal project']] },
  ];
  let tq = null, tqStep = 0, tqLast = null, tqMode = 'project', tqBase = 0;
  function buildInquiry() {
    if (tq) return tq;
    tq = D.createElement('div');
    tq.className = 'modal tq'; tq.id = 'tq'; tq.hidden = true;
    tq.setAttribute('role', 'dialog'); tq.setAttribute('aria-modal', 'true'); tq.setAttribute('aria-labelledby', 'tqTitle');
    const opt = (name, [v, sub]) => `<label class="tq__opt"><span>${esc(v)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><input type="radio" name="${name}" value="${esc(v)}"><i aria-hidden="true"></i></label>`;
    tq.innerHTML = `<div class="modal__panel">
      <button type="button" class="x-btn" data-tq-close aria-label="Close"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      <div id="tqForm">
        <div class="mhead"><div class="mhead__tag"><span class="mhead__dot" aria-hidden="true"></span><span class="mhead__eyebrow" id="tqEye">Let's work together</span></div>
          <h2 class="mhead__title" id="tqTitle">Tell me what brings you here.</h2><small class="tq__min" id="tqMin">Five quick questions, then I'll get back to you.</small></div>
        <form class="mform" novalidate>
          <div class="tq__top" aria-hidden="true"><span id="tqStepLbl">1 of 5</span><span class="tq__bar"><i id="tqBar"></i></span></div>
          ${STEPS.map((s, i) => `<fieldset data-step="${i}"${i ? ' data-mode="project" hidden' : ''}><legend tabindex="-1">${esc(s.q)}</legend>${s.opts.map(o => opt(s.name, o)).join('')}</fieldset>`).join('')}
          ${HIRE_STEPS.map((s, i) => `<fieldset data-step="${i + 1}" data-mode="hire" hidden><legend tabindex="-1">${esc(s.q)}</legend>${s.opts.map(o => opt(s.name, o)).join('')}</fieldset>`).join('')}
          <fieldset data-step="4" hidden><legend tabindex="-1">Last step: how do I reach you?</legend>
            <div class="mfield"><label class="mfield__lbl" for="tqName">Name</label><div class="mfield__box"><input class="mfield__input" id="tqName" name="name" autocomplete="name" maxlength="80" placeholder="Your name" required></div></div>
            <div class="mfield"><label class="mfield__lbl" for="tqEmail">Email</label><div class="mfield__box"><input class="mfield__input" id="tqEmail" name="email" type="email" autocomplete="email" maxlength="120" placeholder="you@company.com" required></div></div>
            <div class="mfield" data-hire-only hidden><label class="mfield__lbl" for="tqCompany">Company</label><div class="mfield__box"><input class="mfield__input" id="tqCompany" name="company" autocomplete="organization" maxlength="100" placeholder="Where you're hiring for"></div></div>
            <div class="mfield"><label class="mfield__lbl" for="tqPhone">Phone <span style="text-transform:none;letter-spacing:0;opacity:.7">(optional)</span></label><div class="mfield__box"><input class="mfield__input" id="tqPhone" name="phone" type="tel" autocomplete="tel" maxlength="20" placeholder="With country code"></div></div>
            <div class="mfield"><label class="mfield__lbl" for="tqAbout" id="tqAboutLbl">About the project</label><div class="mfield__box"><textarea class="mfield__input" id="tqAbout" name="project" rows="4" maxlength="1500" placeholder="What are you building, and what should it achieve? Links help." required></textarea></div></div>
          </fieldset>
          <p class="tq__err" id="tqErr" role="alert"></p>
          <div class="tq__bot">
            <button type="button" class="tq__back" id="tqBack" hidden>Back</button>
            <span class="tq__note" id="tqNote">Pick one to continue</span>
            <button type="submit" class="pill pill--dark pill--arrow mform__submit-btn" id="tqNext" hidden><span class="pill__in"><span id="tqNextLbl">Send on WhatsApp</span><span class="pill__badge pill__badge--wa"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z"/></svg></span></span></button>
          </div>
        </form>
      </div>
      <div class="msuccess" id="tqDone" role="status" aria-live="polite" hidden>
        <div class="msuccess__badge" aria-hidden="true"><svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 2c2.2 13.8 7.9 19.6 22 22-14.1 2.4-19.8 8.2-22 22-2.2-13.8-7.9-19.6-22-22 14.1-2.4 19.8-8.2 22-22Z"/></svg></div>
        <h2 class="msuccess__title" id="tqDoneT" tabindex="-1">Thank you</h2>
        <p class="msuccess__desc" id="tqDoneP"></p>
        <div class="msuccess__actions" id="tqDoneA"></div>
        <button type="button" class="pill pill--dark msuccess__close-btn" data-tq-close><span class="pill__in">Close</span></button>
      </div>
    </div>`;
    D.body.appendChild(tq);
    const form = $('form', tq);
    tq.addEventListener('click', e => { if (e.target === tq || e.target.closest('[data-tq-close]')) closeInquiry(); });
    tq.addEventListener('mousemove', e => { const p = $('.modal__panel', tq), r = p.getBoundingClientRect(); p.style.setProperty('--mouse-x', `${e.clientX - r.left}px`); p.style.setProperty('--mouse-y', `${e.clientY - r.top}px`); });
    form.addEventListener('change', e => {
      if (e.target.type !== 'radio' || tqStep >= 4) return;
      if (e.target.name === 'service') setTqMode(e.target.value === HIRE_OPT ? 'hire' : 'project');
      $('#tqErr', tq).textContent = ''; setTimeout(() => goStep(tqStep + 1), reduced() ? 0 : 220);
    });
    $('#tqBack', tq).addEventListener('click', () => goStep(tqStep - 1));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (tqStep < 4) { if (!form.querySelector(`fieldset[data-step="${tqStep}"]:not([hidden]) input:checked`)) return err('Pick one to continue.'); return goStep(tqStep + 1); }
      const f = new FormData(form), data = Object.fromEntries(f.entries());
      data.mode = tqMode;
      if (!data.name || data.name.trim().length < 2) return err('Please add your name.', '#tqName');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((data.email || '').trim())) return err('Please add an email I can reply to.', '#tqEmail');
      if (!data.project || data.project.trim().length < 15) return err(tqMode === 'hire' ? 'A sentence or two about the role, please.' : 'A sentence or two about the project, please.', '#tqAbout');
      submitInquiry(data, 'questionnaire');
    });
    tq.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); closeInquiry(); return; }
      if (e.key !== 'Tab') return;
      const f = $$('button:not([hidden]), input, textarea, [tabindex="0"]', tq).filter(n => n.offsetParent !== null && !n.disabled && !n.closest('[hidden]'));
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && D.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    return tq;
  }
  function err(msg, focus) { $('#tqErr', tq).textContent = msg; if (focus) $(focus, tq)?.focus(); const p = $('.modal__panel', tq); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); }
  // the path: a project (clients) or a role (recruiters). Same five steps, different questions in the middle,
  // different words around them, and a recruiter's message goes out by email first.
  const MAIL_ICON = '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  let waIcon = null;
  function setTqMode(m) {
    if (m === tqMode && tq.dataset.mode === m) return;
    tqMode = m; tq.dataset.mode = m;
    // answers from the other path don't travel with this one
    $$(`fieldset[data-mode]:not([data-mode="${m}"]) input:checked`, tq).forEach(x => { x.checked = false; });
    const hire = m === 'hire';
    $('#tqEye', tq).textContent = hire ? 'Hiring' : 'Start a project';
    $('#tqTitle', tq).textContent = hire ? 'Tell me about the role.' : 'Tell me what you need built.';
    $('#tqMin', tq).textContent = hire ? 'A few quick questions, then I\'ll reply within a day.' : 'Five quick questions, then I\'ll get back to you.';
    $$('[data-hire-only]', tq).forEach(x => { x.hidden = !hire; });
    $('#tqAboutLbl', tq).textContent = hire ? 'About the role' : 'About the project';
    $('#tqAbout', tq).placeholder = hire ? 'The team, what the role involves, and a link to the job post if there is one.' : 'What are you building, and what should it achieve? Links help.';
    const badge = $('#tqNext .pill__badge', tq);
    if (badge) { if (!waIcon) waIcon = badge.innerHTML; badge.innerHTML = hire ? MAIL_ICON : waIcon; badge.classList.toggle('pill__badge--wa', !hire); }
    $('#tqNextLbl', tq).textContent = hire ? 'Send by email' : 'Send on WhatsApp';
  }
  function goStep(i) {
    tqStep = Math.max(tqBase, Math.min(4, i));
    $$('fieldset[data-step]', tq).forEach(f => { f.hidden = +f.dataset.step !== tqStep || (f.dataset.mode && f.dataset.mode !== tqMode); });
    const n = 5 - tqBase;
    $('#tqStepLbl', tq).textContent = `${tqStep + 1 - tqBase} of ${n}`;
    $('#tqBar', tq).style.setProperty('--p', ((tqStep + 1 - tqBase) / n).toFixed(2));
    $('#tqBack', tq).hidden = tqStep === tqBase;
    $('#tqNext', tq).hidden = tqStep < 4;
    $('#tqNote', tq).textContent = tqStep < 4 ? 'Pick one to continue' : 'I usually reply within a day.';
    $('#tqErr', tq).textContent = '';
    const fs = $(`fieldset[data-step="${tqStep}"]:not([hidden])`, tq);
    const first = fs.querySelector('input:checked') || fs.querySelector('input, textarea');
    setTimeout(() => (tqStep < 4 ? fs.querySelector('legend') : first)?.focus({ preventScroll: true }), 30);
    if (tqStep < 4 && first) first.tabIndex = 0;
  }
  function openInquiry(prefill) {
    buildInquiry();
    tqLast = D.activeElement;
    $('#tqForm', tq).hidden = false; $('#tqDone', tq).hidden = true;
    if (prefill !== 'keep') {
      $('form', tq).reset();
      if (prefill === 'hire') {                      // "Hiring? Let's talk": straight onto the recruiter path
        const h = $(`input[name="service"][value="${HIRE_OPT.replace(/"/g, '\\"')}"]`, tq); if (h) h.checked = true;
        tqBase = 1; tq.dataset.mode = ''; setTqMode('hire'); goStep(1);
      } else { tqBase = 0; tq.dataset.mode = ''; setTqMode('project'); goStep(0); }
    }
    tq.hidden = false; holdScroll(true);
    requestAnimationFrame(() => requestAnimationFrame(() => tq.classList.add('open', 'on')));
  }
  function closeInquiry() {
    if (!tq || tq.hidden) return;
    tq.classList.remove('open', 'on');
    setTimeout(() => { tq.hidden = true; }, reduced() ? 0 : 380);
    holdScroll(false);
    tqLast?.focus?.({ preventScroll: true });
  }
  W.tnOpenInquiry = openInquiry;

  function inquiryText(d) {
    const hire = d.mode === 'hire';
    const lines = [`Hi Tanishq 👋`, '', hire ? 'I\'d like to talk to you about a role.' : 'I\'d like to talk about a project.', ''];
    (hire ? [['Role', d.role], ['Start', d.start], ['Where', d.where], ['Company', d.company], ['Name', d.name], ['Email', d.email], ['Phone', d.phone]]
          : [['What I need', d.service], ['Size', d.size], ['Timeline', d.timeline], ['For', d.client], ['Name', d.name], ['Email', d.email], ['Phone', d.phone]])
      .forEach(([k, v]) => { if (v && String(v).trim()) lines.push(`${k}: ${String(v).trim()}`); });
    lines.push('', hire ? 'About the role:' : 'About the project:', (d.project || '').trim());
    return lines.join('\n');
  }
  const subjectOf = d => d.mode === 'hire'
    ? 'Opportunity for Tanishq' + (d.role ? ' · ' + d.role : '') + (d.company ? ' at ' + d.company.trim() : '') + (d.name ? ' — ' + d.name.trim() : '')
    : 'New project inquiry' + (d.service ? ' · ' + d.service : '') + (d.name ? ' — ' + d.name.trim() : '');
  // Gmail in the browser, for anyone whose computer has no mail app set up (mailto then does nothing)
  const gmailUrl = d => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(INQUIRY.email)}&su=${encodeURIComponent(subjectOf(d))}&body=${encodeURIComponent(inquiryText(d))}`;
  // THE place to wire the email API: with INQUIRY.endpoint set, every inquiry POSTs
  // { name, email, phone, service, size, timeline, client, project, source, page, message, sentAt } as JSON.
  async function sendInquiry(d, source) {
    const payload = Object.assign({}, d, { source, page: location.href, message: inquiryText(d), sentAt: new Date().toISOString() });
    if (INQUIRY.endpoint) {
      const r = await fetch(INQUIRY.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error('inquiry endpoint ' + r.status);
      return { via: 'api' };
    }
    return { via: 'mail' };
  }
  const mailUrl = d => `mailto:${INQUIRY.email}?subject=${encodeURIComponent(subjectOf(d))}&body=${encodeURIComponent(inquiryText(d))}`;
  const waUrl = d => `https://wa.me/${INQUIRY.whatsapp}?text=${encodeURIComponent(inquiryText(d))}`;
  // WhatsApp must open inside the click itself (a browser blocks a window opened later), so this stays synchronous.
  // If the browser refuses the new window, the email app opens with the same message instead.
  function openChannel(d) {
    if (d.mode === 'hire') { try { location.href = mailUrl(d); } catch (e) {} return 'hire'; }   // recruiters: email first
    let w = null;
    try { w = W.open(waUrl(d), '_blank'); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) {} return 'whatsapp'; }
    try { location.href = mailUrl(d); } catch (e) {}
    return 'mail';
  }
  function showDone(d, via, failed) {
    buildInquiry();
    const first = (d.name || '').trim().split(/\s+/)[0];
    $('#tqDoneT', tq).textContent = via === 'api' ? `Thanks${first ? ', ' + first : ''}!` : via === 'hire' ? `Thanks${first ? ', ' + first : ''}` : 'Almost there';
    if (via === 'hire') {
      $('#tqDoneP', tq).textContent = 'Your email app should now have the message ready: press send and I\'ll reply within a day. If nothing opened, use Gmail, WhatsApp or copy it below.';
      $('#tqDoneA', tq).innerHTML =
        `<a class="pill pill--outline msuccess__action-btn" href="${esc(gmailUrl(d))}" target="_blank" rel="noopener noreferrer"><span class="pill__in">Open in Gmail</span></a>`
        + `<a class="pill pill--outline msuccess__action-btn" href="${esc(waUrl(d))}" target="_blank" rel="noopener noreferrer"><span class="pill__in">WhatsApp instead</span></a>`
        + `<button type="button" class="pill pill--outline msuccess__action-btn" id="tqCopy"><span class="pill__in">Copy message</span></button>`
        + `<p class="msuccess__alt" style="flex-basis:100%;margin:.35rem 0 0">Or write to <a href="${esc(mailUrl(d))}">${esc(INQUIRY.email)}</a></p>`;
      $('#tqCopy', tq)?.addEventListener('click', async ev => { const el = ev.currentTarget.querySelector('.pill__in'); try { await navigator.clipboard.writeText(`To: ${INQUIRY.email}\nSubject: ${subjectOf(d)}\n\n${inquiryText(d)}`); el.textContent = 'Copied'; } catch (e) { el.textContent = 'Copy failed'; } });
      if (!tq.classList.contains('on')) openInquiry('keep');
      $('#tqForm', tq).hidden = true; $('#tqDone', tq).hidden = false;
      setTimeout(() => $('#tqDoneT', tq).focus(), 40);
      return;
    }
    $('#tqDoneP', tq).textContent =
      via === 'api' ? 'Your inquiry is in. I\'ll reply soon.' :
      via === 'mail' ? 'WhatsApp could not open here, so your email app has the message ready instead. Press send there and I\'ll reply soon.' :
      (failed ? 'The form could not send just now, so WhatsApp has your message ready instead. Press send there.'
              : 'WhatsApp has opened with your message ready to go. Press send there and I\'ll reply soon.');
    $('#tqDoneA', tq).innerHTML = via === 'api' ? '' :
      (via === 'mail'
        ? `<a class="pill pill--outline msuccess__action-btn" href="${esc(waUrl(d))}" target="_blank" rel="noopener noreferrer"><span class="pill__in">Try WhatsApp again</span></a>`
        : `<a class="pill pill--outline msuccess__action-btn" href="${esc(waUrl(d))}" target="_blank" rel="noopener noreferrer"><span class="pill__in">Open WhatsApp</span></a>`
          + `<a class="pill pill--outline msuccess__action-btn" href="${esc(mailUrl(d))}"><span class="pill__in">Send by email instead</span></a>`)
      + `<button type="button" class="pill pill--outline msuccess__action-btn" id="tqCopy"><span class="pill__in">Copy message</span></button>`
      + (via === 'api' ? '' : `<p class="msuccess__alt" style="flex-basis:100%;margin:.35rem 0 0">Or write to <a href="${esc(mailUrl(d))}">${esc(INQUIRY.email)}</a></p>`);
    $('#tqCopy', tq)?.addEventListener('click', async ev => { const el = ev.currentTarget.querySelector('.pill__in'); try { await navigator.clipboard.writeText(inquiryText(d)); el.textContent = 'Copied'; } catch (e) { el.textContent = 'Copy failed'; } });
    if (!tq.classList.contains('on')) openInquiry('keep');
    $('#tqForm', tq).hidden = true; $('#tqDone', tq).hidden = false;
    setTimeout(() => $('#tqDoneT', tq).focus(), 40);
  }
  function submitInquiry(d, source) {
    buildInquiry();
    if (!INQUIRY.endpoint) {                       // no API yet: straight to WhatsApp, inside this same click
      showDone(d, openChannel(d));
      return;
    }
    const btn = $('#tqNext', tq), lbl = $('#tqNextLbl', tq);
    btn.disabled = true; lbl.textContent = 'Sending…';
    sendInquiry(d, source).then(() => showDone(d, 'api'))
      .catch(() => showDone(d, openChannel(d), true))
      .finally(() => { btn.disabled = false; lbl.textContent = tqMode === 'hire' ? 'Send by email' : 'Send on WhatsApp'; });
  }

  // "Hiring? Let's talk" (footers, the recruiter section): the questionnaire, straight onto the recruiter path.
  // Captured before anything else so the old "View My Work" fallback can't treat it as a scroll link.
  addEventListener('click', e => {
    const b = e.target.closest?.('[data-tn-hire]');
    if (!b || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation();
    if (D.getElementById('navm')?.classList.contains('open')) D.getElementById('navClose')?.click();
    openInquiry('hire');
  }, true);

  // every "get in touch" opens the questionnaire, over whatever page (or room) you are on
  const CONTACT_SEL = '.cta-talk-btn, button.sf__btn, a.sf__btn, #navStart, a[href="#inquiry"], [data-contact], #mSend';
  addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let t = e.target.closest(CONTACT_SEL);
    const navContact = e.target.closest('.hdr .nav a[href^="/contact"], .rn a[href^="/contact"], #navm a[href^="/contact"], #navm button.navm__item');
    if (!t && navContact && (navContact.tagName === 'A' || /contact/i.test(navContact.textContent))) t = navContact;
    if (!t) return;
    if (t.closest('#tq')) return;
    e.preventDefault(); e.stopPropagation();
    if (D.getElementById('navm')?.classList.contains('open')) { D.getElementById('navClose')?.click(); }
    openInquiry();
  }, true);

  // the contact page's own form goes through the same pipeline
  addEventListener('submit', e => {
    const form = e.target;
    if (!form.matches || !form.matches('main form.mform') || form.closest('#tq')) return;
    e.preventDefault(); e.stopPropagation();
    const g = n => (form.querySelector(`[name="${n}"]`) || {}).value || '';
    const d = { name: g('name'), email: g('email'), phone: g('phone'), project: g('project') || g('message') };
    const bad = !d.name.trim() ? 'name' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim()) ? 'email' : d.project.trim().length < 5 ? 'project' : null;
    if (bad) { form.querySelector(`[name="${bad}"]`)?.focus(); form.querySelector(`[name="${bad}"]`)?.closest('.mfield__box')?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 }); return; }
    submitInquiry(d, 'contact-page');
  }, true);

  /* ================================================================== rooms: a page opened inside a door */
  if (EMBED) {
    const post = m => { try { parent.postMessage(m, location.origin); } catch (e) {} };
    addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || a.target === '_blank' || a.hasAttribute('download') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.hash && !u.hash.startsWith('#works')) return;   // an anchor inside the room
      e.preventDefault(); e.stopPropagation();
      closePanel();                                            // the phone menu, if it was open, is shut for next time
      if ((u.pathname === '/' || u.pathname === '') && (!u.hash || u.hash === '#works')) post({ wall: 'close' });
      else post({ wall: 'go', to: u.pathname + u.hash });
    }, true);
    // the room's own menu (buttons, not links): the home page holding the room takes it from here
    addEventListener('click', e => {
      const b = e.target.closest('[data-nav]'); if (!b || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = b.dataset.nav; if (to === 'top' || b.hasAttribute('aria-current')) return;
      e.preventDefault(); e.stopPropagation();
      closePanel();
      post({ wall: 'go', to });
    }, true);
    function closePanel() { D.getElementById('rn')?.classList.remove('open'); root.classList.remove('rn-lock'); $('#rnMenu')?.setAttribute('aria-expanded', 'false'); }
    // the room is drawn and can be shown: tell the home page now, not when every image and video header has arrived
    const ready = () => post({ wall: 'ready' });
    if (D.readyState === 'loading') addEventListener('DOMContentLoaded', ready, { once: true }); else ready();
    addEventListener('keydown', e => { if (e.key === 'Escape' && !W.__tnLb && !$('#tq:not([hidden])') && !$('.lb.open, #lb.open') && !D.getElementById('rn')?.classList.contains('open')) post({ wall: 'close' }); });
    let liveT = 0;
    addEventListener('message', e => {
      if (e.source !== parent || !e.data) return;
      const m = e.data;
      if (m.wall === 'mode') { if (m.mode === 'dark') root.dataset.mode = 'dark'; else delete root.dataset.mode; }
      if (m.wall === 'enter') {
        root.classList.remove('out'); scrollTo(0, 0); requestAnimationFrame(() => root.classList.add('in'));
        // the first recording starts as the room opens, not after its entrance has finished
        clearTimeout(liveT); liveT = setTimeout(() => { W.__live = true; W.__pickVideo && W.__pickVideo(); }, 260);
      }
      if (m.wall === 'exit') { clearTimeout(liveT); W.__live = false; root.classList.add('out'); root.classList.remove('in'); $$('video').forEach(v => v.pause()); }
      if (m.wall === 'reset') root.classList.remove('out', 'in');
      if (m.wall === 'top') scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
      // someone is reaching for this room's door: start buffering its first recording (the light copy: about 1 MB)
      // (the light copy is about 1 MB, so it buffers whole; the sharper one only fetches its header)
      if (m.wall === 'warm') { const v = $('#stack video'); if (v && v.paused) { const light = /-m\.mp4/.test(v.getAttribute('src') || ''); if (v.preload !== 'auto') v.preload = light ? 'auto' : 'metadata'; } }
    });
  }

  /* ================================================================== doors (home page) */
  let fillInfo = () => {};
  if (IS_HOME && !EMBED) safe('doors', initDoors);

  function initDoors() {
    const sec = () => D.getElementById('works');
    const units = () => $$('#works .unit');
    const ANG = 72, WALK = 70 / 72;
    const springs = DOORS.map((_, i) => spring({ tension: 120, friction: 14 }, o => {
      const u = units()[i]; if (!u) return;
      const door = $('.door', u), v = Math.max(0, o);   // the frame's door stop: it never swings outward
      if (door) door.style.transform = `rotateY(${(v * ANG).toFixed(3)}deg)`;
      u.style.setProperty('--o', v.toFixed(4));
    }));
    let busy = false, active = -1, token = 0, px = -1, py = -1, walkRaf = 0;
    const MOB = mq('(max-width: 639.98px)');
    const info = () => D.getElementById('dinfo');
    fillInfo = i => {
      const d = info(), x = DOORS[i]; if (!d || !x) return;
      $('.dinfo__h', d).textContent = x.title; $('.dinfo__t', d).textContent = x.sub;
      $('.dinfo__p', d).innerHTML = x.items.map(s => `<li>${esc(s)}</li>`).join('');
    };
    const indexOf = el => { const w = el && el.closest ? el.closest('#works .doorway') : null; return w ? units().findIndex(u => u.contains(w)) : -1; };

    // React's own door handlers stay quiet: this engine drives the doors on every device
    ['mouseover', 'mouseout', 'focusin', 'focusout'].forEach(type => addEventListener(type, e => {
      const i = indexOf(e.target); if (i < 0) return;
      e.stopPropagation();
      if (type === 'focusin' && e.target.matches(':focus-visible')) { set(i); prefetch(i); }
      if (type === 'focusout' && (px < 0 || indexOf(D.elementFromPoint(px, py)) < 0)) set(-1);
    }, true));

    // hover: the door cracks open and its note sits centred in the space of the doors that fade back
    function show(i) {
      const my = ++token, s = sec(), us = units(), d = info(); if (!s || !d) return;
      us.forEach((u, k) => u.classList.toggle('on', k === i));
      s.classList.add('focus');
      springs.forEach((sp, k) => sp.set(k === i ? 0.14 : 0));
      const wall = $('.doors__wall', s);
      const visible = us.filter(u => getComputedStyle(u).visibility !== 'hidden' && u.offsetWidth);
      const vi = visible.indexOf(us[i]); if (vi < 0 || !wall || visible.length < 3) return;
      const wr = wall.getBoundingClientRect(), r = us[i].getBoundingClientRect();
      const toRight = vi < 2 && visible[vi + 2];
      const a = (toRight ? visible[vi + 1] : (visible[vi - 2] || visible[vi - 1])).getBoundingClientRect();
      const b = (toRight ? visible[vi + 2] : visible[vi - 1]).getBoundingClientRect();
      const left = Math.min(a.left, b.left), right = Math.max(a.right, b.right);
      const place = () => {
        if (my !== token || active !== i) return;
        fillInfo(i);
        const w = Math.min(right - left, 22 * 16);
        d.style.width = w + 'px';
        d.style.left = (left - wr.left + (right - left - w) / 2) + 'px';
        d.style.top = (r.top - wr.top + r.height * 0.5 - d.offsetHeight / 2) + 'px';
        d.classList.add('on');
      };
      if (d.classList.contains('on')) { d.classList.remove('on'); setTimeout(place, 130); } else place();
    }
    // keep = the door being walked through: everything else settles, that one stays where it is
    function hide(keep = -1) {
      token++;
      sec()?.classList.remove('focus');
      units().forEach(u => u.classList.remove('on'));
      info()?.classList.remove('on');
      springs.forEach((sp, k) => { if (k !== keep) sp.set(0); });
    }
    const set = i => { if (busy) return; if (i === active) return; active = i; if (i < 0) hide(); else show(i); };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || MOB.matches) return;
      px = e.clientX; py = e.clientY; set(indexOf(e.target));
    }, { passive: true });
    addEventListener('scroll', () => { if (px >= 0 && !MOB.matches) set(indexOf(D.elementFromPoint(px, py))); }, { passive: true });
    D.documentElement.addEventListener('pointerleave', () => set(-1));
    addEventListener('blur', () => set(-1));

    // the page behind a door is fetched before anyone knocks, so walking in is instant: all four rooms load
    // quietly once the doors come into view (phones have no hover to hint with), and browsers that can prerender
    // a page (Chrome) get speculation rules, so the room is often fully drawn before the walk even ends
    const fetched = new Set();
    function prefetch(i) {
      if (i < 0 || fetched.has(i) || !DOORS[i]) return; fetched.add(i);
      const l = D.createElement('link'); l.rel = 'prefetch'; l.href = DOORS[i].route; D.head.appendChild(l);
      try { fetch(DOORS[i].route, { credentials: 'same-origin', priority: 'low' }).catch(() => {}); } catch (x) {}   // Safari ignores rel=prefetch
    }
    // the zoom is one big layer: build it as soon as a finger or the mouse reaches a door, not on the first zoom frame
    const arm = e => { const i = indexOf(e.target), s = sec(); if (i >= 0 && s && !s.style.willChange) { s.style.willChange = 'transform'; s.classList.add('tn-armed'); } };
    addEventListener('pointerover', arm, { passive: true }); addEventListener('pointerdown', arm, { passive: true });

    /* ---------------------------------------------------------------- the rooms live inside this page
       As on the reference: every room loads once, quietly, in a frame behind its door while you stand at the wall.
       Walking through a door opens that room, already drawn, out of the dark of the doorway, and leaving it you
       back out and the door swings shut. No page loads in between, so nothing can freeze, and a link from one room
       to another backs you out of one door and walks you in through the next. A room that isn't loaded yet when
       the walk ends is loaded as a page instead. */
    const wall = D.createElement('div');
    wall.className = 'wallv tn-wall'; wall.id = 'tnWall';
    D.body.appendChild(wall);
    const frames = [], ready = [], TITLE = D.title;
    let cur = -1, inWall = false, pushed = false, afterLeave = null;
    const modeMsg = () => ({ wall: 'mode', mode: root.dataset.mode === 'dark' ? 'dark' : 'light' });
    const toFrame = (i, m) => { try { frames[i]?.contentWindow?.postMessage(m, location.origin); } catch (x) {} };
    function loadRoom(i) {
      if (i < 0 || !DOORS[i] || frames[i]) return;
      const f = D.createElement('iframe');
      f.src = DOORS[i].route + '?embed'; f.title = DOORS[i].title; f.tabIndex = -1;
      f.setAttribute('allow', 'autoplay; fullscreen'); f.setAttribute('allowfullscreen', '');
      f.addEventListener('load', () => roomReady(i), { once: true });
      frames[i] = f; wall.appendChild(f);
    }
    // a room is ready as soon as its page is drawn (it says so itself); the frame's load event is only the fallback
    function roomReady(i) {
      if (ready[i]) return;
      ready[i] = true; toFrame(i, modeMsg()); if (warmed.has(i)) toFrame(i, { wall: 'warm' });
      W.dispatchEvent(new CustomEvent('tn:room', { detail: i }));
    }
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data) return;
      const i = frames.findIndex(f => f && f.contentWindow === e.source); if (i < 0) return;
      if (e.data.wall === 'ready') roomReady(i);
      // the rope (or the phone's switch) pulled inside a room: the home page follows, and passes it on to the other rooms
      if (e.data.wall === 'set-mode') { const dark = e.data.mode === 'dark'; if ((root.dataset.mode === 'dark') !== dark) setMode(dark, false); }
    });
    const warmed = new Set();
    const warmRoom = i => { if (i < 0 || warmed.has(i)) return; warmed.add(i); if (ready[i]) toFrame(i, { wall: 'warm' }); };
    new MutationObserver(() => frames.forEach((f, i) => f && toFrame(i, modeMsg()))).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    // one room at a time, while the browser is idle, so loading them never gets in the way of the doors
    function loadAll(first = 0) {
      const order = [first, ...DOORS.map((_, k) => k).filter(k => k !== first)];
      const step = () => {
        const k = order.find(x => !frames[x]); if (k === undefined) return;
        loadRoom(k);
        let moved = false;
        const next = () => { if (moved) return; moved = true; removeEventListener('tn:room', mine); W.requestIdleCallback ? W.requestIdleCallback(step, { timeout: 800 }) : setTimeout(step, 150); };
        const mine = e => { if (e.detail === k) next(); };
        if (ready[k]) next(); else { addEventListener('tn:room', mine); setTimeout(next, 2500); }
      };
      step();
    }
    // a door someone reaches for loads first
    const want = e => { const i = indexOf(e.target); if (i >= 0) { loadRoom(i); warmRoom(i); prefetch(i); } };
    addEventListener('pointerover', want, { passive: true }); addEventListener('pointerdown', want, { passive: true });
    (() => {
      const s = sec(); if (!s) return;
      const all = () => loadAll(0);
      if (!('IntersectionObserver' in W)) return setTimeout(all, 2500);
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); setTimeout(all, 300); } }, { rootMargin: '0px 0px 60% 0px' });
      io.observe(s);
    })();

    // "Magic happens behind the doors" is painted on as the wall comes into view, as on the reference
    (() => {
      const s = sec(); if (!s || reduced() || !('IntersectionObserver' in W) || root.classList.contains('tn-return')) return;
      if (s.getBoundingClientRect().top < innerHeight * 0.82) return;          // already on screen: leave it painted
      s.classList.remove('in'); s.classList.add('pre');
      const io = new IntersectionObserver(es => {
        if (!es.some(x => x.isIntersecting)) return;
        io.disconnect();
        s.classList.add('in');
        requestAnimationFrame(() => s.classList.remove('pre'));
      }, { rootMargin: '0px 0px -18% 0px' });
      io.observe(s);
      setTimeout(() => { s.classList.add('in'); s.classList.remove('pre'); }, 9000);   // never leave the doors hidden
    })();

    // click: the handle presses, the door swings open, and you walk through the gap beside it
    addEventListener('click', e => {
      const i = indexOf(e.target); if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      enter(i);
    }, true);

    function enter(i) {
      if (busy || inWall) return;
      const s = sec(), u = units()[i]; if (!s || !u) return;
      loadRoom(i); warmRoom(i); prefetch(i);
      hide(i); active = -1; busy = true;
      root.classList.add('tn-walking');
      $('#doorCursor')?.classList.remove('on');
      s.classList.add('lift');
      u.classList.add('press'); setTimeout(() => u.classList.remove('press'), 380);
      const r = reduced();
      setTimeout(() => springs[i].set(WALK), r ? 0 : 40);
      setTimeout(() => through(i), r ? 0 : 120);               // the walk starts while the door is still swinging
    }
    // the page fallback: only when the room's frame couldn't load in time
    function go(i) {
      try { sessionStorage.setItem('tnDoor', String(i)); } catch (e) {}
      location.href = DOORS[i].route;
    }
    const ARCH = () => MOB.matches ? 'inset(32% 30% 20% 30% round 50vw 50vw 6px 6px)' : 'inset(30% 41% 18% 41% round 50vw 50vw 6px 6px)';
    const FULL = 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)';
    // the walk has reached the dark of the doorway: the room opens out of it
    function handoff(i) {
      if (ready[i]) return reveal(i);
      // still loading: rest in the dark of the doorway for a moment, then load it as a page
      walkIn(i, false); loadRoom(i);
      let done = false;
      const on = e => { if (e.detail === i) finish(true); };
      const finish = ok => { if (done) return; done = true; removeEventListener('tn:room', on); if (ok) reveal(i); else go(i); };
      addEventListener('tn:room', on);
      setTimeout(() => finish(false), 1400);
    }
    function reveal(i) {
      const f = frames[i]; if (!f) return go(i);
      cur = i; inWall = true;
      frames.forEach((x, k) => x && x.classList.toggle('cur', k === i));
      wall.classList.add('on', 'tn-live');
      veil?.classList.remove('on');
      toFrame(i, { wall: 'enter' });
      wall.getAnimations().forEach(a => a.cancel());
      if (!reduced()) wall.animate([{ clipPath: ARCH(), transform: 'scale(1.06)' }, { clipPath: FULL, transform: 'none' }], { duration: 720, easing: 'cubic-bezier(.2,.9,.25,1)' });
      try {
        const st = history.state;
        // past Next's router on purpose: the home page stays the page it is, only the address changes
        if (!(st && st.tnWall === i)) History.prototype.pushState.call(history, { tnWall: i }, '', DOORS[i].route);
        pushed = true;
      } catch (e) { pushed = false; }
      try { D.title = f.contentDocument?.title || DOORS[i].title; } catch (e) { D.title = DOORS[i].title; }
      try { f.contentWindow.focus(); } catch (e) {}
    }
    // leaving a room: it sinks back into the dark, the arch closes, you back out of the doorway and the door shuts
    function leaveWall() {
      if (!inWall) return;
      inWall = false;
      const i = cur;
      D.title = TITLE;
      toFrame(i, { wall: 'exit' });
      wall.classList.remove('tn-live');
      wall.getAnimations().forEach(a => a.cancel());
      const end = () => { wall.classList.remove('on'); wall.getAnimations().forEach(a => a.cancel()); frames[i]?.classList.remove('cur'); toFrame(i, { wall: 'reset' }); backOut(i); };
      if (reduced()) return end();
      const a = wall.animate([{ clipPath: FULL, transform: 'none', opacity: 1 }, { clipPath: ARCH(), transform: 'scale(1.04)', opacity: 0 }],
        { duration: 460, delay: 140, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' });
      let ended = false; const once = () => { if (!ended) { ended = true; end(); } };
      a.onfinish = once; setTimeout(once, 900);
    }
    function backOut(i) {
      const s = sec(), u = units()[i]; if (!s || !u) return;
      cancelAnimationFrame(walkRaf);
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/.exec(s.style.transform || '');
      const X = m ? +m[1] : 0, Y = m ? +m[2] : 0, S = m ? +m[3] : 1;
      const Dur = reduced() ? 1 : 720, t0 = performance.now(), ease = x => 1 - Math.pow(1 - x, 3);
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        cancelAnimationFrame(walkRaf);
        s.style.transform = ''; s.style.transformOrigin = '';
        s.classList.remove('through', 'lift');
        root.classList.remove('tn-walking');
        $('.hdr')?.classList.remove('away'); $('.mob-hdr')?.classList.remove('away'); $('#cord')?.classList.remove('away');
        springs[i].set(0);
        if (holds) { holds = 1; holdScroll(false); }
        busy = false;
        const then = afterLeave; afterLeave = null;
        if (then) setTimeout(then, 60); else u.querySelector('.doorway')?.focus({ preventScroll: true });
      };
      const step = now => {
        const p = Math.min(1, (now - t0) / Dur), e = ease(p), sc = Math.exp(Math.log(S) * (1 - e));
        s.style.transform = `translate(${(X * (1 - e)).toFixed(2)}px, ${(Y * (1 - e)).toFixed(2)}px) scale(${sc.toFixed(4)})`;
        if (p < 1) walkRaf = requestAnimationFrame(step); else finish();
      };
      walkRaf = requestAnimationFrame(step);
      setTimeout(() => springs[i].set(0), reduced() ? 0 : Dur * 0.55);   // the door starts to shut as you clear it
      setTimeout(finish, Dur + 450);                                     // never left half way if frames stall
    }
    function exitRoom(then) {
      afterLeave = then || null;
      const st = history.state;
      if (pushed && st && st.tnWall !== undefined) {
        pushed = false; history.back();                        // the address goes back to home; popstate backs out
        setTimeout(() => { if (inWall) leaveWall(); }, 500);
      } else leaveWall();
    }
    // what a room asks for: its navbar, its footer, "Back to the doors" and Escape all come here
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data || cur < 0 || e.source !== frames[cur]?.contentWindow) return;
      const m = e.data;
      if (m.wall === 'close') { if (inWall) exitRoom(null); return; }
      if (m.wall !== 'go' || !inWall) return;
      const to = String(m.to || '');
      let n = -1, href = null;
      if (/^door:\d$/.test(to)) n = +to.slice(5);
      else if (to === 'home') href = '/';
      else if (to === 'about') href = '/photographer/';
      else if (to === 'contact') href = '/contact/';
      else {
        try { const u = new URL(to, location.origin); n = DOORS.findIndex(d => d.route === u.pathname || d.route === u.pathname + '/'); if (n < 0) href = u.pathname + u.search + u.hash; } catch (x) { return; }
      }
      if (n === cur) { toFrame(cur, { wall: 'top' }); return; }
      if (n >= 0 && DOORS[n]) { exitRoom(() => openDoor(n)); return; }
      const toTop = () => { W.__lenis ? W.__lenis.scrollTo(0, { duration: 1 }) : scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); };
      if (href === '/' || href === '/#home') { exitRoom(toTop); return; }
      if (href === '/#about') { exitRoom(() => { const a = D.getElementById('about'); if (a) { const y = a.getBoundingClientRect().top + scrollY; W.__lenis ? W.__lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' }); } }); return; }
      if (href) location.href = href;                          // another page altogether: just go there
    });
    addEventListener('popstate', e => {
      const st = e.state;
      if (st && st.tnWall !== undefined && DOORS[st.tnWall]) {   // forward, into a room: walk back in rather than reload
        e.stopImmediatePropagation();
        if (!inWall && !busy) openDoor(st.tnWall);
        return;
      }
      if (inWall) { pushed = false; leaveWall(); }
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && inWall) exitRoom(null); });

    // walking through: the whole wall scales up around the dark gap beside the open door until it fills the
    // screen, then the room (the page behind the door) takes over from that same dark
    function through(i) {
      const s = sec(), u = units()[i];
      const op = $('.opening', u).getBoundingClientRect(), dr = $('.door', u).getBoundingClientRect();
      const gapL = Math.min(Math.max(dr.right, op.left), op.right - 6);
      const gw = Math.max(op.right - gapL, 10), gh = op.height || 300;
      const cx = (gapL + op.right) / 2, cy = op.top + gh * 0.5;
      holdScroll(true);
      $('.hdr')?.classList.add('away'); $('.mob-hdr')?.classList.add('away'); $('#cord')?.classList.add('away');
      const sr = s.getBoundingClientRect();
      s.style.transformOrigin = `${(cx - sr.left).toFixed(1)}px ${(cy - sr.top).toFixed(1)}px`;
      s.classList.add('through');
      const tx = innerWidth / 2 - cx, ty = innerHeight / 2 - cy;
      const sEnd = Math.min(60, Math.max(innerWidth / gw, innerHeight / gh) * 1.15);
      const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const t0 = performance.now(), Dur = reduced() ? 1 : 640;     // a quick walk: nobody should wait to see the work
      let handed = false;
      const hand = () => { if (!handed) { handed = true; handoff(i); } };
      const step = now => {
        const p = Math.min(1, (now - t0) / Dur), k = ease(p), sc = Math.exp(Math.log(sEnd) * k), f = Math.min(1, k * 1.6);
        s.style.transform = `translate(${(tx * f).toFixed(2)}px, ${(ty * f).toFixed(2)}px) scale(${sc.toFixed(4)})`;
        // the dark of the gap fills the screen: the room opens out of it
        if (p >= 0.84 || sc >= sEnd / 1.15) hand();
        if (p < 1) walkRaf = requestAnimationFrame(step);
      };
      walkRaf = requestAnimationFrame(step);
      setTimeout(hand, Dur + 200);                             // a browser that stops sending frames still gets you in
    }
    let veil = null;
    function walkIn(i, load = true) {
      if (!veil) { veil = D.createElement('div'); veil.className = 'wallv tn-veil'; veil.setAttribute('aria-hidden', 'true'); D.body.appendChild(veil); }
      veil.classList.add('on');
      if (load) setTimeout(() => go(i), reduced() ? 0 : 110);  // once the dark has landed: the page can rest on it while the room loads
    }

    // coming back: you arrive at the wall with that door still open, and it swings shut behind you
    function closeBehind(i) {
      const s = sec(), u = units()[i]; if (!s || !u) return;
      cancelAnimationFrame(walkRaf);
      s.style.transform = ''; s.style.transformOrigin = '';
      s.classList.remove('through', 'lift', 'pre'); s.classList.add('in');
      veil?.classList.remove('on');
      root.classList.remove('tn-walking');
      $('.hdr')?.classList.remove('away'); $('.mob-hdr')?.classList.remove('away'); $('#cord')?.classList.remove('away');
      if (holds) { holds = 1; holdScroll(false); }
      busy = false;
      const top = doorY(i);
      W.__lenis?.scrollTo?.(top, { immediate: true });
      scrollTo({ top, behavior: 'auto' });
      springs[i].snap(WALK);
      setTimeout(() => { springs[i].set(0); u.querySelector('.doorway')?.focus({ preventScroll: true }); }, reduced() ? 0 : 520);
    }
    // where the page stands to face door i: the wall's top on a computer; on a phone the wall is pinned and
    // scrolling slides it along, a quarter of the way per door
    function doorY(i) {
      const s = sec(); if (!s) return scrollY;
      const top = s.getBoundingClientRect().top + scrollY;
      return MOB.matches ? top + (Math.min(3, Math.max(0, i)) / 3) * Math.max(0, s.offsetHeight - innerHeight) : top;
    }
    let back = null, next = null;
    try {
      const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      back = sessionStorage.getItem('tnDoor'); sessionStorage.removeItem('tnDoor');
      next = sessionStorage.getItem('tnNext'); sessionStorage.removeItem('tnNext');
      if (!(location.hash === '#works' || (nav && nav.type === 'back_forward'))) back = next = null;   // only when you really came back
    } catch (e) {}
    if (back !== null && DOORS[+back]) {
      const go = () => {
        closeBehind(+back);
        // a room's link to another room: out of one door, then in through the next
        if (next !== null && DOORS[+next] && +next !== +back) { loadRoom(+next); setTimeout(() => openDoor(+next), reduced() ? 0 : 700); }
      };
      if (D.readyState === 'complete') setTimeout(go, 60); else addEventListener('load', () => setTimeout(go, 60), { once: true });
    }
    // the browser's back button can bring this page back from its cache, frozen mid-walk: swing the door shut
    addEventListener('pageshow', e => {
      if (!e.persisted || inWall) return;                     // a room still open in its frame is where you left it
      let i = -1; try { i = +sessionStorage.getItem('tnDoor'); sessionStorage.removeItem('tnDoor'); } catch (x) {}
      const open = springs.findIndex(sp => sp.get() > 0.5);
      closeBehind(i >= 0 && DOORS[i] ? i : Math.max(0, open));
    });

    // from the nav or a link on this page: go to the doors, face the right one, then open it and walk in
    function openDoor(i) {
      if (busy || inWall || !DOORS[i]) return;
      const s = sec(); if (!s) return;
      loadRoom(i); warmRoom(i); prefetch(i);
      const top = doorY(i);
      const far = Math.abs(scrollY - top) > 4;
      if (far) { if (W.__lenis) W.__lenis.scrollTo(top, { duration: 0.9 }); else scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' }); }
      const t0 = performance.now();
      const settle = () => {
        if (Math.abs(scrollY - top) > 24 && performance.now() - t0 < 1600) return requestAnimationFrame(settle);
        // a phone's wall glides to the door after the scroll lands: let it arrive before the door opens
        setTimeout(() => enter(i), MOB.matches && far && !reduced() ? 420 : 0);
      };
      requestAnimationFrame(settle);
    }
    W.tnOpenDoor = openDoor;
    addEventListener('click', e => {
      const a = e.target.closest('.hdr .nav a[href], #navm a[href], .sf .work a[href]');
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
      const n = DOORS.findIndex(d => d.route === u.pathname || d.route === u.pathname + '/');
      if (n < 0) return;
      e.preventDefault(); e.stopPropagation();
      if (D.getElementById('navm')?.classList.contains('open')) D.getElementById('navClose')?.click();
      openDoor(n);
    }, true);
  }

  /* ================================================================== motion: things arrive as you reach them */
  function initMotion() {
    // runs inside the rooms opened behind the doors too: their footer ("Hiring, or building something?") arrives
    // and lights up the same way it does on a room opened on its own
    const groups = [
      ['.sf__eye, .sf__h, .sf__p, .sf__cta, .sf__cols > div', 90],                            // the footer, on every page (its last row always shows)
      ['main#main.shell > div:first-child > *', 80],                                              // About, contact, privacy: their opening lines
      ['main#main.shell > div:nth-child(2) > *', 110],                                            // About: the cards
      ['main#main section > *:not(form)', 70],
    ];
    const seen = new Set();
    const els = [];
    groups.forEach(([sel, step]) => {
      let k = 0, parent = null;
      $$(sel).forEach(el => {
        if (seen.has(el) || el.closest('#works, #home, #about, .hero, .doors, .story, .modal, .holo, .navm')) return;
        if (el.parentElement !== parent) { parent = el.parentElement; k = 0; }
        seen.add(el);
        el.setAttribute('data-tn-r', '');
        el.style.setProperty('--tn-d', Math.min(k++ * step, 600) + 'ms');
        els.push(el);
      });
    });
    const show = el => el.classList.add('tn-in');
    if (!('IntersectionObserver' in W) || reduced()) { els.forEach(show); }
    else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0 });
      els.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) requestAnimationFrame(() => show(el)); else io.observe(el); });
      // at the end of the page everything is shown, whatever the observer thought
      const atEnd = () => { if (innerHeight + scrollY >= D.documentElement.scrollHeight - 4) els.forEach(show); };
      addEventListener('scroll', atEnd, { passive: true });
    }
    // "Have an idea? Let's build it.": the line lights up once it is read
    $$('.sf').forEach(sf => {
      const h2 = $('.sf__h', sf); if (!h2) return;
      if (!('IntersectionObserver' in W) || reduced()) { h2.classList.add('tn-lit'); return; }
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(() => h2.classList.add('tn-lit'), 350); } }, { threshold: 0.6 });
      io.observe(h2);
    });
    // the main buttons lean toward the pointer, a few pixels, on a spring
    if (canHover() && !reduced()) {
      $$('.sf__btn, .sf__ghost, .cta-talk-btn, .cta-explore-btn, .fig__card').forEach(el => {
        let raf = 0;
        const sx = spring({ tension: 260, friction: 22 }, () => draw()), sy = spring({ tension: 260, friction: 22 }, () => draw());
        const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; el.style.translate = `${sx.get().toFixed(2)}px ${sy.get().toFixed(2)}px`; }); };
        el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); sx.set(((e.clientX - r.left) / r.width - 0.5) * 10); sy.set(((e.clientY - r.top) / r.height - 0.5) * 8); });
        el.addEventListener('pointerleave', () => { sx.set(0); sy.set(0); });
      });
    }
  }
  if (D.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(() => safe('motion', initMotion), 50)); else setTimeout(() => safe('motion', initMotion), 50);

  /* ================================================================== internal links load the page fully, so every page starts clean */
  addEventListener('click', e => {
    if (e.defaultPrevented || EMBED || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname) return;            // same page: let the hash scroll
    e.preventDefault(); e.stopPropagation();
    if (roomSwap(DOORS.findIndex(d => d.route === u.pathname || d.route === u.pathname + '/'))) return;
    location.href = u.href;
  }, true);
  // from one room straight to another (a room opened on its own, not inside the home page): go back to the doors,
  // back out of this one and walk in through the next, the same as from inside the home page
  function roomSwap(n) {
    const me = DOORS.findIndex(d => d.route === path || d.route === path + '/');
    if (EMBED || me < 0 || n < 0 || n === me) return false;
    try { sessionStorage.setItem('tnDoor', String(me)); sessionStorage.setItem('tnNext', String(n)); } catch (x) { return false; }
    location.href = '/#works';
    return true;
  }
  // the rooms' own phone menu uses buttons (door:0 … door:3) rather than links
  addEventListener('click', e => {
    if (EMBED || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const b = e.target.closest('[data-nav^="door:"]'); if (!b || b.hasAttribute('aria-current')) return;
    const n = +b.dataset.nav.slice(5);
    const me = DOORS.findIndex(d => d.route === path || d.route === path + '/');
    if (me < 0 || n === me || !DOORS[n]) return;
    e.preventDefault(); e.stopPropagation();
    const rn = D.getElementById('rn'); rn?.classList.remove('open'); root.classList.remove('rn-lock');
    roomSwap(n);
  }, true);

  /* ================================================================== the story line: from the first chapter's dot to the last */
  function initStory() {
    if (!D.getElementById('about')) return;
    const measure = () => {
      const sec = D.getElementById('about'); if (!sec) return;
      const line = $('.story__line', sec), list = $('.story__list', sec), chs = $$('.ch', sec);
      if (!line || !list || chs.length < 2) return;
      const mark = c => list.offsetTop + c.offsetTop + (c.firstElementChild ? c.firstElementChild.offsetTop : 0) + 8;
      const last = chs[chs.length - 1];
      const firstY = mark(chs[0]);
      const endY = list.offsetTop + last.offsetTop + last.offsetHeight - parseFloat(getComputedStyle(last).paddingBottom || 0);
      [$('.story__rail', sec), $('.story__dtrack', sec), $('.story__ttrack', sec)].forEach(el => {
        if (!el) return;
        el.style.setProperty('--r0', firstY + 'px');
        el.style.setProperty('--rh', Math.max(0, endY - firstY) + 'px');
      });
    };
    measure();
    addEventListener('resize', measure);
    addEventListener('load', () => { measure(); setTimeout(measure, 1500); setTimeout(measure, 4000); });
    D.fonts?.ready.then(measure);
    // React may hand back fresh elements while you scroll: keep the marks on whatever is there now
    addEventListener('scroll', () => { const r = $('#about .story__rail'); if (r && !r.style.getPropertyValue('--rh')) measure(); }, { passive: true });
  }
  if (IS_HOME && !EMBED) safe('story', initStory);

  /* ================================================================== the story, arriving as you read it */
  // Each chapter comes in when you reach it: its date, then the title, the company and each line, rising out of
  // a soft blur. The heading gets the gold light the footer has. The left column (the year, its date, the counter
  // and the bar) is left exactly as the site draws it. Everything hangs on data attributes React never touches.
  function initStoryMotion() {
    const sec = D.getElementById('about'); if (!sec) return;
    const still = reduced() || !('IntersectionObserver' in W);

    // chapters: each part waits, then rises in turn
    const io = still ? null : new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.setAttribute('data-tn-in', ''); io.unobserve(e.target);
    }), { threshold: 0.12 });
    const prime = () => {
      $$('#about .ch').forEach(ch => {
        if (ch.hasAttribute('data-tn-ch')) return;
        ch.setAttribute('data-tn-ch', '');
        const parts = [$('.ch__date', ch), $('.ch__t', ch), $('.ch__org', ch), ...$$('.ch__b > li', ch)].filter(Boolean);
        parts.forEach((el, k) => { el.setAttribute('data-tn-s', ''); el.style.setProperty('--tn-d', Math.min(k * 70, 560) + 'ms'); });
        if (still) ch.setAttribute('data-tn-in', ''); else io.observe(ch);
      });
    };
    prime();
    new MutationObserver(prime).observe(sec, { childList: true, subtree: true });
    addEventListener('scroll', () => {                         // nothing stays hidden once you are past the story
      if (sec.getBoundingClientRect().bottom < innerHeight * 0.6) $$('#about .ch:not([data-tn-in])').forEach(ch => ch.setAttribute('data-tn-in', ''));
    }, { passive: true });


    // the heading lights up once it is on screen
    const h2 = $('.story__h', sec);
    if (h2) {
      if (still) h2.setAttribute('data-tn-lit', '');
      else { const ho = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { ho.disconnect(); setTimeout(() => h2.setAttribute('data-tn-lit', ''), 250); } }, { threshold: 0.6 }); ho.observe(h2); }
    }
  }
  if (IS_HOME && !EMBED) safe('story motion', initStoryMotion);


  /* ================================================================== the ability card (home page) */
  if (IS_HOME && !EMBED) safe('card', initCard);

  function initCard() {
    const CARD_IMG = '/images/profile/tanishq-card-v3.webp';
    let layer = null, card = null, lastFocus = null, open = false, loadedOnce = false;
    const tilt = { rx: 0, ry: 0, px: 0, py: 0, lift: 0 };
    const paint = () => {
      if (!card) return;
      card.style.setProperty('--rx', tilt.rx.toFixed(2) + 'deg');
      card.style.setProperty('--ry', tilt.ry.toFixed(2) + 'deg');
      card.style.setProperty('--px', tilt.px.toFixed(3));
      card.style.setProperty('--py', tilt.py.toFixed(3));
      card.style.setProperty('--lift', tilt.lift.toFixed(3));
    };
    // tilt on critically damped springs (damping 1, response ~.4s): they start from wherever the card is
    const cl = v => Math.max(-1.15, Math.min(1.15, v));      // a fast flick can never tip the card over
    const sx = spring({ tension: 240, friction: 31 }, v => { v = cl(v); tilt.px = v; tilt.ry = v * 16; paint(); });
    const sy = spring({ tension: 240, friction: 31 }, v => { v = cl(v); tilt.py = v; tilt.rx = -v * 12; paint(); });
    const sl = spring({ tension: 200, friction: 28 }, v => { tilt.lift = v; paint(); });

    function build() {
      if (layer) return;
      layer = D.createElement('div');
      layer.className = 'holo'; layer.id = 'holo'; layer.hidden = true;
      layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', 'Tanishq\'s ability card');
      layer.innerHTML = `<div class="holo__ld" id="holoLd" aria-hidden="true"><div class="cl"><p class="cl__name">Tanishq Narula</p><div class="cl__line"><i></i></div><p class="cl__row"><span>Loading the card</span><b>0%</b></p></div></div>
      <div class="holo__stage">
        <div class="tc" id="tc" role="button" tabindex="0" aria-label="Tanishq Narula's ability card. Press to flip it." aria-pressed="false">
          <i class="tc__aura" aria-hidden="true"></i>
          <span class="tc__in" aria-hidden="true">
            <span class="tc__face tc__front">
              <span class="tc__top"><span class="tc__badge">TN</span><span>AI · Web · UI/UX</span></span>
              <span class="tc__win"><i class="tc__grid"></i><i class="tc__ring"></i><img class="tc__me" src="/images/profile/tanishq-card-v3.webp" alt="" decoding="async"><i class="tc__wsh"></i></span>
              <span class="tc__name">Tanishq Narula</span>
              <span class="tc__role">Software Developer · AI Builder · Designer</span>
              <i class="tc__rule"></i>
              <span class="tc__tag">Thinks in code.<br>Dreams in pixels.</span>
              <span class="tc__foot"><span>Jaipur, India</span><span>Edition 2026</span></span>
              <i class="tc__foil"></i><i class="tc__glare"></i><i class="tc__sweep"></i>
            </span>
            <span class="tc__face tc__back">
              <span class="tc__top"><span class="tc__badge">TN</span><span>Behind the doors</span></span>
              <span class="tc__mono">TN</span>
              <span class="tc__btag">Half code, half canvas,<br>fully curious.</span>
              <ul class="tc__doors"><li>Web Development</li><li>AI &amp; Automation</li><li>UI/UX Design</li><li>Client Work</li></ul>
              <span class="tc__foot"><span>github · tanishqnarula12</span><span>B.Tech IT · SKIT</span></span>
              <i class="tc__foil"></i><i class="tc__glare"></i>
            </span>
          </span>
        </div>
        <p class="tc__hint"><span class="tc__hm">Move across the card</span><span class="tc__ht">Tilt your phone or drag it</span> · tap to flip</p>
      </div>
      <button type="button" class="holo__x" id="holoClose"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>Close</button>`;
      D.body.appendChild(layer);
      card = $('#tc', layer);

      // pointer: a mouse tilts the card where it hovers; a finger drags it 1:1 and lets go with its speed
      let moved = 0;
      const toUnit = e => { const r = card.getBoundingClientRect(); return { x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)) }; };
      card.addEventListener('pointerenter', () => { if (!reduced()) sl.set(1); });
      card.addEventListener('pointermove', e => {
        if (reduced()) return;
        const p = toUnit(e);
        if (e.pointerType === 'mouse' && !drag) { sx.set(p.x); sy.set(p.y); return; }
        if (drag) {
          moved = Math.max(moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
          const r = card.getBoundingClientRect();
          const x = Math.max(-1, Math.min(1, drag.bx + (e.clientX - drag.x0) / (r.width / 2)));
          const y = Math.max(-1, Math.min(1, drag.by + (e.clientY - drag.y0) / (r.height / 2)));
          const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
          drag.vx = (x - drag.lx) / dt; drag.vy = (y - drag.ly) / dt; drag.lx = x; drag.ly = y; drag.t = now;
          sx.snap(x); sy.snap(y);
        }
      });
      card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { sx.set(0); sy.set(0); sl.set(0); } });
      card.addEventListener('pointerdown', e => {
        card.classList.add('live');
        if (e.pointerType === 'mouse') return;
        try { card.setPointerCapture(e.pointerId); } catch (x) {}
        drag = { x0: e.clientX, y0: e.clientY, bx: sx.get(), by: sy.get(), lx: sx.get(), ly: sy.get(), vx: 0, vy: 0, t: performance.now() };
        moved = 0; sl.set(1);
      });
      const release = () => {
        card.classList.remove('live');
        if (!drag) return;
        const d = drag; drag = null;
        sx.set(0, Math.max(-6, Math.min(6, d.vx))); sy.set(0, Math.max(-6, Math.min(6, d.vy))); sl.set(0);   // hand the finger's speed to the spring
      };
      card.addEventListener('pointerup', release);
      card.addEventListener('pointercancel', release);
      const flip = () => {
        const f = !card.classList.contains('flip');
        card.classList.toggle('flip', f);
        card.setAttribute('aria-pressed', String(f));
      };
      card.addEventListener('click', () => {
        if (moved > 10) { moved = 0; return; }             // that was a drag, not a tap
        flip();
      });
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
      layer.addEventListener('click', e => { if (e.target === layer || e.target.classList.contains('holo__stage')) hide(); });
      $('#holoClose', layer).addEventListener('click', hide);
      layer.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); hide(); }
        if (e.key === 'Tab') { e.preventDefault(); (D.activeElement === card ? $('#holoClose', layer) : card).focus(); }
      });
    }
    let gyroOn = false, base = null;
    const onTilt = e => {
      if (!open || drag || e.gamma == null || e.beta == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      const ang = (screen.orientation && screen.orientation.angle) || W.orientation || 0;
      let gx = e.gamma - base.g, gy = e.beta - base.b;
      if (ang === 90) [gx, gy] = [gy, -gx]; else if (ang === -90 || ang === 270) [gx, gy] = [-gy, gx];
      sx.set(Math.max(-1, Math.min(1, gx / 22))); sy.set(Math.max(-1, Math.min(1, gy / 22))); sl.set(1);
    };
    function startGyro() {
      if (gyroOn || reduced() || canHover() || !('DeviceOrientationEvent' in W)) return;
      const go = () => { gyroOn = true; base = null; addEventListener('deviceorientation', onTilt); };
      const ask = W.DeviceOrientationEvent && W.DeviceOrientationEvent.requestPermission;
      if (typeof ask === 'function') ask.call(W.DeviceOrientationEvent).then(r => { if (r === 'granted') go(); }).catch(() => {});
      else go();
    }
    function stopGyro() { if (!gyroOn) return; gyroOn = false; removeEventListener('deviceorientation', onTilt); }
    let drag = null;
    function show() {
      build();
      startGyro();                                          // inside the tap that opened it: iOS only asks then
      if (open) return;
      open = true; lastFocus = D.activeElement;
      card.classList.remove('flip'); card.setAttribute('aria-pressed', 'false');
      sx.snap(0); sy.snap(0); sl.snap(0);
      layer.classList.remove('ready');
      const ld = $('#holoLd', layer), bar = $('.cl__line i', ld), pct = $('.cl__row b', ld);
      ld.classList.remove('out'); bar.style.transform = 'scaleX(0)'; pct.textContent = '0%';
      layer.hidden = false; holdScroll(true);
      $('.hdr')?.classList.add('away'); $('#cord')?.classList.add('away');
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
      // the loader counts up while the card's art and type arrive; it never pretends to finish early
      let done = false;
      const img = new Image(); img.decoding = 'async'; img.src = CARD_IMG;
      Promise.all([(img.decode ? img.decode() : Promise.resolve()).catch(() => {}), D.fonts ? D.fonts.ready : null]).then(() => { done = true; });
      const MIN = reduced() ? 0 : (loadedOnce ? 520 : 1300), t0 = performance.now();
      const easeOut = x => 1 - Math.pow(1 - x, 3);
      const tick = now => {
        if (!open) return;
        const t = MIN ? Math.min(1, (now - t0) / MIN) : 1;
        const p = done ? easeOut(t) : Math.min(0.92, easeOut(t) * 0.92);
        bar.style.transform = `scaleX(${p.toFixed(3)})`; pct.textContent = Math.round(p * 100) + '%';
        if (done && t >= 1) {
          loadedOnce = true;
          setTimeout(() => {
            if (!open) return;
            ld.classList.add('out'); layer.classList.add('ready');
            setTimeout(() => card.focus({ preventScroll: true }), 120);
          }, reduced() ? 0 : 160);
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    function hide() {
      if (!open) return;
      open = false; stopGyro();
      layer.classList.remove('on');                       // the card fades with the room, not before it
      setTimeout(() => { if (!open) { layer.hidden = true; layer.classList.remove('ready'); } }, reduced() ? 0 : 420);
      holdScroll(false);
      $('.hdr')?.classList.remove('away'); $('#cord')?.classList.remove('away');
      (lastFocus && lastFocus.focus ? lastFocus : D.getElementById('holoOpen'))?.focus({ preventScroll: true });
    }
    // the tag on the portrait opens it (a click on the masked portrait itself shatters the mask)
    addEventListener('click', e => {
      if (e.button || !e.target.closest('#holoOpen, #fig')) return;
      if (e.target.closest('#holoOpen') || (canHover() && !e.target.closest('.tn-portal'))) { e.preventDefault(); show(); }
    });
    // warm the card's picture once the page has settled, so it opens fully drawn
    addEventListener('load', () => setTimeout(() => { const i = new Image(); i.decoding = 'async'; i.src = '/images/profile/tanishq-card-v3.webp'; }, 1500), { once: true });
  }

  /* ================================================================== the portrait: an iron mask over the face (home page)
     A vanilla port of the Unmask Portal component (21st.dev, WebGL2). The mask is cut into glass-like Voronoi
     shards; under the pointer they crack, lift and tip away to show the face beneath. A click, tap, Enter or
     Space shatters every shard, the next one (or Escape) puts them back. Dark mode only: in light mode the
     portrait shows on its own, still. The edges fade out (tn.css), so the picture sinks into the hero's
     background. Without WebGL2 the mask stays still. */
  function initPortal() {
    const fig = D.getElementById('fig');
    if (!fig || fig.querySelector('.tn-portal')) return;

    const DIR = '/images/profile/portal/';
    const LOOK = { mask: DIR + 'tn-mask-dark.webp', reveal: DIR + 'tn-face-dark.webp', glow: '#40ff99' };
    const PORTRAIT = '/images/profile/tanishq-hero-v3.webp';
    const isDark = () => root.dataset.mode === 'dark';
    const S = { hoverEffect: 'shatter', shardDensity: 1, revealSize: 30, lift: 1, parallax: 1, grain: 2.5, vignette: 0.9, sparks: true };
    const reduce = reduced();
    const LABEL = 'Portrait of Tanishq Narula behind an iron mask. Move over it to crack the mask; click to shatter it.';

    const host = D.createElement('div');
    host.className = 'tn-portal';
    host.innerHTML = '<img class="tn-portal__still" alt="" aria-hidden="true" draggable="false" decoding="async">'
      + '<canvas class="tn-portal__gl" aria-hidden="true"></canvas><canvas class="tn-portal__fx" aria-hidden="true"></canvas>'
      + '<button type="button" class="tn-portal__hit" aria-pressed="false"></button>';
    const still = host.children[0], canvas = host.children[1], sparkCanvas = host.children[2], button = host.children[3];
    button.setAttribute('aria-label', LABEL);
    const setStill = () => { host.classList.toggle('off', !isDark()); still.src = isDark() ? LOOK.mask : PORTRAIT; };
    setStill();
    fig.insertBefore(host, D.getElementById('holoOpen'));
    fig.classList.add('tn-has-portal');

    const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true });
    const spark = sparkCanvas.getContext('2d');
    if (!gl || !spark) return;

    const MAX_PIXEL_RATIO = 2, FOCUS_X = 0.5, FOCUS_Y = 0.6, THICKNESS = 0.014, GROW = 1.006, CAMERA_DISTANCE = 3.2,
      STRIDE = 10, MAX_SPARKS = 1600, MAX_COLUMNS = 36;

    // the edges fade out through a CSS mask on the canvas (tn.css), so the shards stay solid and seamless here
    const FADE_GLSL = '';
    const BACK_VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() { vUv = aPosition * 0.5 + 0.5; gl_Position = vec4(aPosition, 0.999, 1.0); }`;
    // one picture spread over the whole area, drawn into a texture once per size
    const COMPOSE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec2 uScale;
uniform float uZoom;
uniform float uGamma;
uniform float uVignette;
void main() {
  vec2 q = vUv - 0.5;
  vec3 c = texture(uSource, (q * uZoom) * uScale + 0.5).rgb;
  c = pow(max(c * (1.0 - dot(q, q) * uVignette), 0.0), vec3(uGamma));
  outColor = vec4(c, 1.0);
}`;
    // the face beneath, lit by the glow where the shards have lifted
    const BACK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uUnder;
uniform vec2 uCursor;
uniform vec2 uTilt;
uniform vec2 uFocus;
uniform vec3 uGlow;
uniform float uHeight;
uniform float uUnit;
uniform float uHover;
uniform float uOpen;
uniform float uBurst;
uniform float uTime;
uniform float uGrain;
${FADE_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
void main() {
  vec3 c = texture(uUnder, vUv + uTilt * 0.012 * uUnit).rgb;
  vec2 w = vec2(vUv.x, vUv.y * uHeight);
  float d = length(w - uCursor) / uUnit;
  float pool = exp(-d * d / 0.075) * uHover * (1.0 - uOpen) * smoothstep(0.0, 0.25, d);
  c = mix(c, c * (0.62 + 0.5 * uGlow), pool * 0.55);
  c += uGlow * 0.08 * pool;
  c += uGlow * 0.28 * uBurst * (1.0 - smoothstep(0.0, 0.9, length(w - uFocus) / uUnit));
  c += (hash(floor(gl_FragCoord.xy) * 0.37 + fract(uTime * 7.0)) - 0.5) * uGrain;
  outColor = vec4(c, 1.0);
}`;
    const SHARD_VERTEX = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec2 aUv;
in float aEdge;
in float aSide;
uniform mat4 uProjection;
uniform mat4 uView;
uniform mat4 uModel;
out vec2 vUv;
out vec3 vNormal;
out vec3 vWorld;
out float vEdge;
out float vSide;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vUv = aUv; vEdge = aEdge; vSide = aSide;
  gl_Position = uProjection * uView * world;
}`;
    // a shard: the mask on its face, dark lit edges on its sides
    const SHARD_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vNormal;
in vec3 vWorld;
in float vEdge;
in float vSide;
out vec4 outColor;
uniform sampler2D uTop;
uniform vec2 uTilt;
uniform vec3 uEye;
uniform vec3 uGlow;
uniform float uCrack;
uniform float uLift;
uniform float uAlpha;
uniform float uFlash;
uniform float uUnit;
${FADE_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 view = normalize(uEye - vWorld);
  vec3 light = normalize(vec3(-0.45, 0.7, 0.8));
  vec3 fill = normalize(vec3(0.8, 0.2, 0.5));
  vec3 col;
  if (vSide > 0.5) {
    // at rest a wall wears the picture, so the seams between flat shards never show; it darkens as it cracks
    vec3 rim = vec3(0.035, 0.045, 0.04) + uGlow * 0.9 * (uCrack * 0.55 + uLift * 0.9) + vec3(0.12) * pow(max(dot(n, light), 0.0), 6.0);
    col = mix(texture(uTop, vUv).rgb, rim, clamp(uCrack * 2.0 + uLift * 4.0 + uFlash, 0.0, 1.0));
  } else {
    vec3 t = texture(uTop, vUv + uTilt * 0.02 * uUnit).rgb;
    float tip = 1.0 - n.z;
    float diffuse = mix(1.0, 0.55 + 0.6 * max(dot(n, light), 0.0) + 0.15 * max(dot(n, fill), 0.0), clamp(tip * 6.0, 0.0, 1.0));
    float spec = pow(max(dot(reflect(-view, n), light), 0.0), 38.0) * clamp(tip * 8.0, 0.0, 1.0);
    col = t * diffuse + vec3(0.85, 1.0, 0.92) * spec * 0.55;
    float edge = smoothstep(0.075, 0.0, vEdge);
    col += uGlow * edge * (uCrack * 1.15 + uFlash * 2.0 + uLift * 0.72);
  }
  float alpha = uAlpha;
  outColor = vec4(col * alpha, alpha);
}`;

    const createProgram = (vs, fs, attributes) => {
      const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs), program = gl.createProgram();
      gl.attachShader(program, v); gl.attachShader(program, f);
      attributes.forEach((name, i) => gl.bindAttribLocation(program, i, name));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
      const uniforms = {};
      const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < total; i++) { const name = gl.getActiveUniform(program, i).name; uniforms[name] = gl.getUniformLocation(program, name); }
      return { program, uniforms };
    };
    const back = createProgram(BACK_VERTEX, BACK_FRAGMENT, ['aPosition']);
    const compose = createProgram(BACK_VERTEX, COMPOSE_FRAGMENT, ['aPosition']);
    const shard = createProgram(SHARD_VERTEX, SHARD_FRAGMENT, ['aPosition', 'aNormal', 'aUv', 'aEdge', 'aSide']);
    if (!back || !compose || !shard) return;

    // keeps the side of the bisector nearer the site
    const clipPolygon = (polygon, mx, my, nx, ny) => {
      const out = [], side = p => (p[0] - mx) * nx + (p[1] - my) * ny;
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i], b = polygon[(i + 1) % polygon.length], da = side(a), db = side(b);
        if (da <= 0) out.push(a);
        if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      return out;
    };
    // a Voronoi cut of the whole area, finer over the face, every shard's face and side walls in one buffer
    const buildShards = (height, density, unit, focusX, focusY) => {
      let seed = 7;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const columns = Math.min(MAX_COLUMNS, Math.max(4, Math.round((10 * density) / unit)));
      const rows = Math.max(4, Math.round(columns * height * 1.04));
      const sites = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) sites.push([(i + 0.15 + rand() * 0.7) / columns, ((j + 0.15 + rand() * 0.7) / rows) * height]);
      const extra = Math.round(60 * density * density);
      for (let k = 0; k < extra; k++) {
        const angle = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.28 * unit;
        sites.push([focusX + Math.cos(angle) * r * 0.9, focusY + Math.sin(angle) * r]);
      }
      const vertices = [], indices = [], shards = [];
      sites.forEach((site, i) => {
        let polygon = [[0, 0], [1, 0], [1, height], [0, height]];
        for (let j = 0; j < sites.length && polygon.length; j++) {
          if (j === i) continue;
          const o = sites[j];
          polygon = clipPolygon(polygon, (site[0] + o[0]) / 2, (site[1] + o[1]) / 2, o[0] - site[0], o[1] - site[1]);
        }
        const rnd = rand(), axisJ = rand();
        if (polygon.length < 3) return;
        let cx = 0, cy = 0;
        polygon.forEach(p => { cx += p[0]; cy += p[1]; });
        cx /= polygon.length; cy /= polygon.length;
        const start = indices.length;
        const add = (x, y, z, n, edge, side) => { vertices.push(x, y, z, n[0], n[1], n[2], cx + x, (cy + y) / height, edge, side); return vertices.length / STRIDE - 1; };
        const points = polygon.map(p => [(p[0] - cx) * GROW, (p[1] - cy) * GROW]);
        const centre = add(0, 0, 0, [0, 0, 1], 1, 0);
        const ring = points.map(p => add(p[0], p[1], 0, [0, 0, 1], 0, 0));
        ring.forEach((a, k) => indices.push(centre, a, ring[(k + 1) % ring.length]));
        points.forEach((p, k) => {
          const q = points[(k + 1) % points.length], nx = q[1] - p[1], ny = p[0] - q[0], len = Math.hypot(nx, ny) || 1, n = [nx / len, ny / len, 0];
          const a = add(p[0], p[1], 0, n, 0, 1), b = add(q[0], q[1], 0, n, 0, 1);
          const c = add(q[0], q[1], -THICKNESS * unit, n, 0, 1), d = add(p[0], p[1], -THICKNESS * unit, n, 0, 1);
          indices.push(a, b, c, a, c, d);
        });
        shards.push({ cx, cy, rnd, axisJ, start, count: indices.length - start, z: 0, vz: 0, ang: 0, va: 0, ox: 0, oy: 0, crack: 0, lift: 0, flash: 0, alpha: 1,
          ax: [1, 0, 0], fa: 0, flying: false, fly: [0, 0, 0], fv: [0, 0, 0], spin: 0, back: null });
      });
      return { shards, vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
    };
    const normalize = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    const hexColor = ([r, g, b], alpha = 1) => `#${[r, g, b, Math.min(1, Math.max(0, alpha)) * 255].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
    const readColor = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const loadImage = src => new Promise((resolve, reject) => { const im = new Image(); im.decoding = 'async'; im.onload = () => resolve(im); im.onerror = reject; im.src = src; });

    // the face beneath: one triangle over the whole canvas
    const backVao = gl.createVertexArray(), backBuffer = gl.createBuffer();
    gl.bindVertexArray(backVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, backBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // the shards, rebuilt when the shape changes
    const shardVao = gl.createVertexArray(), shardBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
    gl.bindVertexArray(shardVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, shardBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    [3, 3, 2, 1, 1].reduce((offset, size, loc) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, offset * 4); return offset + size; }, 0);
    gl.bindVertexArray(null);

    const texParams = filter => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const textures = [0, 1].map(u => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); texParams(gl.LINEAR_MIPMAP_LINEAR); return t; });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    // each picture over the whole area, units 2 (mask) and 3 (face)
    const layers = [2, 3].map(unit => { const texture = gl.createTexture(), buffer = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); texParams(gl.LINEAR); return { unit, texture, buffer, width: 0, height: 0 }; });

    const projection = new Float32Array(16), model = new Float32Array(16);
    const view = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const eye = [0.5, 0.625, CAMERA_DISTANCE];
    let ready = false, frame = 0, visible = true, last = performance.now(), time = 0;
    let pointerX = 0.5, pointerY = 0.5, targetX = 0.5, targetY = 0.5, speedX = 0, speedY = 0, hover = 0, tiltX = 0, tiltY = 0, burst = 0;
    let isPointerOver = false, isOpen = false, areaWidth = 1, areaHeight = 1;
    let unit = 1, focusX = 0.5, focusY = 0.5, height = 1.25, shapeKey = '', imageAspect = [0.75, 0.75];
    let glow = readColor(LOOK.glow), sparkColor = glow.map(v => (v + (1 - v) * 0.45) * 255), openness = 0;
    let shards = [], order = [];
    const particles = [];
    const coverScale = image => { const a = areaWidth / areaHeight; return image > a ? [a / image, 1] : [1, image / a]; };

    const composeLayers = (pw, ph) => {
      const max = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), width = Math.min(max, pw), h = Math.min(max, ph), cu = compose.uniforms;
      gl.useProgram(compose.program);
      gl.bindVertexArray(backVao);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.uniform1f(cu.uVignette, S.vignette);
      layers.forEach((layer, index) => {
        gl.activeTexture(gl.TEXTURE0 + layer.unit);
        gl.bindTexture(gl.TEXTURE_2D, layer.texture);
        if (layer.width !== width || layer.height !== h) { layer.width = width; layer.height = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer.texture, 0);
        gl.viewport(0, 0, width, h);
        gl.uniform1i(cu.uSource, index);
        gl.uniform2f(cu.uScale, ...coverScale(imageAspect[index]));
        gl.uniform1f(cu.uZoom, index ? 0.985 : 1);
        gl.uniform1f(cu.uGamma, index ? 1.04 : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE0 + layer.unit);
        gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      });
      gl.bindVertexArray(null);
    };

    // the size and the shards; runs on a resize, never per frame
    const update = () => {
      const ratio = Math.min(W.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      areaWidth = Math.max(1, host.clientWidth); areaHeight = Math.max(1, host.clientHeight);
      unit = 1; focusX = FOCUS_X; focusY = (FOCUS_Y * areaHeight) / areaWidth;
      const pw = Math.round(areaWidth * ratio), ph = Math.round(areaHeight * ratio);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = sparkCanvas.width = pw; canvas.height = sparkCanvas.height = ph; }
      spark.setTransform(ratio, 0, 0, ratio, 0, 0);
      const nextHeight = Math.round((areaHeight / areaWidth) * 1000) / 1000;
      const key = `${nextHeight} ${S.shardDensity}`;
      if (key !== shapeKey) {
        shapeKey = key; height = nextHeight;
        const built = buildShards(height, S.shardDensity, unit, focusX, focusY);
        shards = built.shards; order = shards.slice();
        gl.bindBuffer(gl.ARRAY_BUFFER, shardBuffer); gl.bufferData(gl.ARRAY_BUFFER, built.vertices, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, built.indices, gl.STATIC_DRAW);
        if (isOpen) shards.forEach(s => { s.alpha = 0; s.flying = true; });
      }
      const fov = 2 * Math.atan(height / 2 / CAMERA_DISTANCE), f = 1 / Math.tan(fov / 2), near = 0.05, far = 20;
      projection.fill(0);
      projection[0] = f / (areaWidth / areaHeight); projection[5] = f;
      projection[10] = (far + near) / (near - far); projection[11] = -1; projection[14] = (2 * far * near) / (near - far);
      eye[1] = height / 2; view[12] = -eye[0]; view[13] = -eye[1]; view[14] = -eye[2];
      if (ready) composeLayers(pw, ph);
    };

    const addSparks = (x, y, amount, power) => {
      if (reduce || !S.sparks) return;
      for (let i = 0; i < amount && particles.length < MAX_SPARKS; i++) {
        const angle = Math.random() * Math.PI * 2, push = (40 + Math.random() * 220) * power;
        particles.push({ x: x * areaWidth, y: (1 - y / height) * areaHeight, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push - 40 * power,
          life: 0, max: 0.35 + Math.random() * 0.7, size: 0.6 + Math.random() * 1.6, gravity: 260 });
      }
    };
    const shatter = () => {
      burst = reduce ? 0 : 1;
      shards.forEach(s => {
        const dx = s.cx - pointerX, dy = s.cy - pointerY, d = Math.hypot(dx, dy) || 1, push = 0.7 + s.rnd * 1.1 + 0.45 / (0.25 + d / unit);
        s.flying = true; s.back = null; s.fly = [s.ox, s.oy, s.z];
        s.fv = reduce ? [0, 0, 0] : [(dx / d) * push * 0.34 * unit, ((dy / d) * push * 0.34 + 0.3) * unit, (0.35 + s.rnd * 0.8 + 0.18 / (0.2 + d)) * unit];
        s.ax = normalize(dy + (s.axisJ - 0.5), -dx + (s.rnd - 0.5), (s.axisJ - 0.5) * 1.4);
        s.spin = reduce ? 0 : (3 + s.rnd * 6) * (s.axisJ < 0.5 ? -1 : 1);
        s.fa = s.ang;
      });
      addSparks(pointerX, pointerY, 90, 1);
    };
    // each shard flies home, from the face outward
    const reassemble = () => {
      shards.forEach(s => {
        const d = Math.hypot(s.cx - focusX, s.cy - focusY) / unit;
        s.back = { t: reduce ? 0 : -(d * 0.55 + s.rnd * 0.18), from: s.flying ? s.fly.slice() : [s.ox, s.oy, s.z], fromA: s.fa };
        s.flying = false; s.alpha = 1;
      });
    };
    const spring = (p, v, target, k, damp, dt) => { const n = v + ((target - p) * k - v * damp) * dt; return [p + n * dt, n]; };

    // steps the pointer, the shards and the sparks; says whether anything still moves
    const simulate = dt => {
      const px = pointerX, py = pointerY, catchUp = Math.min(1, dt * 10);
      let moving = false;
      pointerX += (targetX - pointerX) * catchUp; pointerY += (targetY - pointerY) * catchUp;
      speedX += ((pointerX - px) / dt - speedX) * Math.min(1, dt * 8);
      speedY += ((pointerY - py) / dt - speedY) * Math.min(1, dt * 8);
      const hoverTarget = isPointerOver && !isOpen ? 1 : 0, openTarget = isOpen ? 1 : 0;
      openness += (openTarget - openness) * (reduce ? 1 : Math.min(1, dt * 2.5));
      hover += (hoverTarget - hover) * Math.min(1, dt * 5);
      const amount = reduce ? 0 : S.parallax;
      const leanX = isPointerOver ? (pointerX - 0.5) * amount : 0, leanY = isPointerOver ? (0.5 - pointerY / height) * amount : 0;
      tiltX += (leanX - tiltX) * Math.min(1, dt * 5); tiltY += (leanY - tiltY) * Math.min(1, dt * 5);
      moving ||= Math.abs(targetX - pointerX) > 0.0002 || Math.abs(targetY - pointerY) > 0.0002 || Math.abs(speedX) + Math.abs(speedY) > 0.01
        || Math.abs(hoverTarget - hover) > 0.001 || Math.abs(openTarget - openness) > 0.001 || Math.abs(leanX - tiltX) > 0.0005 || Math.abs(leanY - tiltY) > 0.0005;
      const radius = (S.revealSize / 100) * unit, liftScale = S.lift * unit, speed = Math.min(1.5, Math.hypot(speedX, speedY) / unit);
      shards.forEach(s => {
        if (s.flying) {
          if (s.alpha <= 0) return;
          s.fv[1] -= 1.35 * unit * dt;
          s.fv = s.fv.map(v => v * (1 - dt * 0.55));
          s.fly = s.fly.map((v, k) => v + s.fv[k] * dt);
          s.fa += s.spin * dt;
          const gone = Math.abs(s.cx + s.fly[0] - 0.5) > 0.75 || s.cy + s.fly[1] < -0.2;
          s.alpha = Math.max(0, s.alpha - dt * (reduce ? 3 : s.fly[2] > 1.3 * unit || gone ? 2.2 : 0.38));
          s.flash *= Math.exp(-dt * 6); s.crack = Math.max(0, s.crack - dt * 2); s.lift = Math.min(1, s.lift + dt * 4);
          moving = true;
          return;
        }
        if (s.back) {
          s.back.t += dt / 0.75;
          const t = Math.max(0, Math.min(1, s.back.t)), e = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
          s.ox = s.back.from[0] * (1 - e); s.oy = s.back.from[1] * (1 - e); s.z = s.back.from[2] * (1 - e); s.fa = s.back.fromA * (1 - e);
          s.alpha = Math.min(1, 0.15 + t * 1.6); s.lift = 1 - t;
          moving = true;
          if (s.back.t >= 1) {
            s.back = null; s.flash = reduce ? 0 : 1;
            s.ox = s.oy = s.z = s.fa = s.ang = s.va = s.vz = 0;
            if (Math.random() < 0.35) addSparks(s.cx, s.cy, 4, 0.5);
          }
          return;
        }
        // near the pointer a shard cracks, lifts toward you and tips away
        const dx = s.cx - pointerX, dy = s.cy - pointerY, d = Math.hypot(dx, dy), reach = radius * (0.82 + s.rnd * 0.36);
        const force = hover * Math.pow(Math.max(0, 1 - d / reach), 0.85);
        const crack = hover * Math.min(1, Math.max(0, (radius * 1.2 - d) / (radius * 0.7)));
        const outX = d ? dx / d : 0, outY = d ? dy / d : 0, push = force * (0.11 + s.rnd * 0.05) * unit;
        const zTarget = (force * (0.05 + s.rnd * 0.04) + force * speed * 0.03) * liftScale;
        const angTarget = (force * (1.3 + s.axisJ * 0.4) + (force * speed * 0.3) / unit) * S.lift;
        const oxTarget = outX * push, oyTarget = outY * push;
        if (d) s.ax = normalize(-dy, dx, 0);
        s.crack += (crack - s.crack) * Math.min(1, dt * 9);
        [s.z, s.vz] = spring(s.z, s.vz, zTarget, 140, 15, dt);
        [s.ang, s.va] = spring(s.ang, s.va, angTarget, 110, 11, dt);
        s.ox += (oxTarget - s.ox) * Math.min(1, dt * 10); s.oy += (oyTarget - s.oy) * Math.min(1, dt * 10);
        s.fa = s.ang; s.lift = Math.min(1, Math.abs(s.ang) / 1.1); s.flash *= Math.exp(-dt * 5);
        if (force > 0.4 && speed > 0.3 && Math.random() < dt * 12) addSparks(s.cx, s.cy, 1, 0.35);
        moving ||= Math.abs(s.vz) > 0.0001 || Math.abs(s.va) > 0.001 || Math.abs(zTarget - s.z) > 0.0001 || Math.abs(angTarget - s.ang) > 0.001
          || Math.abs(oxTarget - s.ox) > 0.0001 || Math.abs(oyTarget - s.oy) > 0.0001 || Math.abs(crack - s.crack) > 0.001 || s.flash > 0.003;
      });
      burst *= Math.exp(-dt * 1.4); if (burst < 0.002) burst = 0;
      return moving || burst > 0 || particles.length > 0;
    };

    // a shard's tip about its axis, then its place
    const setModel = (s, x, y, z) => {
      const [ax, ay, az] = s.ax, c = Math.cos(s.fa), n = Math.sin(s.fa), t = 1 - c;
      model[0] = t * ax * ax + c; model[1] = t * ax * ay + n * az; model[2] = t * ax * az - n * ay;
      model[4] = t * ax * ay - n * az; model[5] = t * ay * ay + c; model[6] = t * ay * az + n * ax;
      model[8] = t * ax * az + n * ay; model[9] = t * ay * az - n * ax; model[10] = t * az * az + c;
      model[12] = x; model[13] = y; model[14] = z; model[15] = 1;
    };

    const draw = dt => {
      const bu = back.uniforms, su = shard.uniforms;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(back.program);
      gl.uniform1i(bu.uUnder, 3);
      gl.uniform2f(bu.uCursor, pointerX, pointerY); gl.uniform2f(bu.uTilt, tiltX, tiltY); gl.uniform2f(bu.uFocus, focusX, focusY);
      gl.uniform3f(bu.uGlow, ...glow);
      gl.uniform1f(bu.uHeight, height); gl.uniform1f(bu.uHover, hover); gl.uniform1f(bu.uOpen, openness); gl.uniform1f(bu.uBurst, burst);
      gl.uniform1f(bu.uTime, time % 600); gl.uniform1f(bu.uGrain, S.grain / 100); gl.uniform1f(bu.uUnit, unit);
      gl.bindVertexArray(backVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // the shards on top: flat ones first, lifted ones last
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shard.program);
      gl.uniformMatrix4fv(su.uProjection, false, projection); gl.uniformMatrix4fv(su.uView, false, view);
      gl.uniform3f(su.uEye, ...eye); gl.uniform3f(su.uGlow, ...glow);
      gl.uniform1i(su.uTop, 2); gl.uniform1f(su.uUnit, unit); gl.uniform2f(su.uTilt, tiltX, tiltY);
      gl.bindVertexArray(shardVao);
      order.sort((a, b) => (a.flying ? a.fly[2] : a.z) - (b.flying ? b.fly[2] : b.z));
      for (const s of order) {
        if (s.alpha <= 0.003) continue;
        if (s.flying) setModel(s, s.cx + s.fly[0], s.cy + s.fly[1], s.fly[2]); else setModel(s, s.cx + s.ox, s.cy + s.oy, s.z);
        gl.uniformMatrix4fv(su.uModel, false, model);
        gl.uniform1f(su.uCrack, s.crack); gl.uniform1f(su.uLift, s.lift); gl.uniform1f(su.uAlpha, s.alpha); gl.uniform1f(su.uFlash, s.flash);
        gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_SHORT, s.start * 2);
      }
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      // the sparks, on their own canvas
      spark.clearRect(0, 0, areaWidth, areaHeight);
      if (!particles.length) return;
      spark.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life > p.max) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
        p.vy += p.gravity * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
        const b = Math.max(dt, 0.001);
        spark.strokeStyle = hexColor(sparkColor, (1 - p.life / p.max) * 0.95);
        spark.lineWidth = p.size;
        spark.beginPath(); spark.moveTo(p.x - p.vx * b, p.y - p.vy * b); spark.lineTo(p.x, p.y); spark.stroke();
      }
      spark.globalCompositeOperation = 'source-over';
    };

    // runs only while something moves, the portrait is on screen and the tab is visible
    const loop = () => {
      const now = performance.now(), dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
      last = now; time += dt;
      const moving = simulate(dt);
      draw(dt);
      frame = moving && visible && !D.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { if (!ready || frame || !visible || D.hidden) return; last = performance.now(); frame = requestAnimationFrame(loop); };
    const redraw = () => { if (ready && !frame) draw(0); };

    const toggle = () => {
      isOpen = !isOpen;
      button.setAttribute('aria-pressed', String(isOpen));
      if (isOpen) shatter(); else reassemble();
      wake();
    };
    const pointAt = e => {
      const box = host.getBoundingClientRect();
      targetX = (e.clientX - box.left) / box.width;
      targetY = (1 - (e.clientY - box.top) / box.height) * height;
    };
    const aimAtFace = () => { targetX = pointerX = focusX; targetY = pointerY = focusY; };
    host.addEventListener('pointermove', e => { pointAt(e); isPointerOver = true; wake(); });
    host.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; isPointerOver = false; wake(); });
    // touch has no hover: a finger cracks the mask where it lands; a tap (a click, so never a scroll) shatters it
    host.addEventListener('pointerdown', e => { if (e.button) return; pointAt(e); pointerX = targetX; pointerY = targetY; isPointerOver = true; wake(); });
    const release = e => { if (e.pointerType !== 'touch') return; isPointerOver = false; wake(); };
    W.addEventListener('pointerup', release); W.addEventListener('pointercancel', release);
    button.addEventListener('click', e => {
      if (e.detail === 0) aimAtFace(); else { pointAt(e); pointerX = targetX; pointerY = targetY; }   // keyboard: aim at the face
      toggle();
    });
    button.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) { e.preventDefault(); aimAtFace(); toggle(); } });

    // a new pair of pictures (on a theme change); the old ones stay until both are in
    let request = 0;
    const load = () => {
      if (!isDark() || ready) return;
      const id = ++request, L = LOOK;
      Promise.all([loadImage(L.mask), loadImage(L.reveal)]).then(images => {
        if (id !== request) return;
        images.forEach((im, i) => {
          gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, textures[i]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          gl.generateMipmap(gl.TEXTURE_2D);
        });
        imageAspect = images.map(im => im.naturalWidth / Math.max(1, im.naturalHeight));
        ready = true;
        update();
        host.classList.add('on');
        redraw();
      }).catch(() => {});
    };
    // light mode: the portrait alone; back to dark, the mask (a shattered one comes back whole)
    new MutationObserver(() => {
      setStill();
      if (!isDark() && isOpen) { isOpen = false; button.setAttribute('aria-pressed', 'false'); shards.forEach(s => { s.flying = false; s.back = null; s.alpha = 1; s.ox = s.oy = s.z = s.fa = s.ang = s.va = s.vz = 0; }); particles.length = 0; burst = 0; openness = 0; redraw(); }
      load();
    }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

    new ResizeObserver(() => { update(); redraw(); }).observe(host);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(host);
    D.addEventListener('visibilitychange', wake);
    update();
    aimAtFace();
    load();
  }
  if (IS_HOME && !EMBED) safe('portal', initPortal);

  /* ================================================================== project screens, full size
     Any screen in a room (a monitor's recording or design, a phone's app) opens full size: it grows out of
     the device it sits in, and shrinks back into it on close. A recording carries on from the same moment,
     and a phone design becomes a column you can scroll yourself. Over a screen, the cursor says what a click does. */
  const IS_ROOM = /^\/(web-developer|app-developer|ui-ux-designer|graphic-designer)\/?$/.test(path);
  // phones, Data Saver and slow connections get the light recordings
  function LIGHT() {
    const c = navigator.connection || {};
    return mq('(max-width: 767.98px)').matches || !!c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '');
  }
  if (IS_ROOM) safe('screens', initScreens);

  /* ================================================================== the next page is on its way before the click
     Safari holds the old page still while the next one loads, so every page change is only as quick as that
     load. A link starts loading the moment a finger touches it or the mouse rests on it (the usual 100 to 300 ms
     before the click lands), so by the time you let go most of it is already here. */
  if (!EMBED) safe('link warmup', () => {
    const done = new Set();
    const warm = e => {
      const a = e.target.closest?.('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname || /\.(pdf|mp4|jpe?g|png|webp)$/i.test(u.pathname)) return;
      const key = u.pathname; if (done.has(key)) return; done.add(key);
      const l = D.createElement('link'); l.rel = 'prefetch'; l.href = key; D.head.appendChild(l);
      try { fetch(key, { credentials: 'same-origin', priority: 'low' }).catch(() => {}); } catch (x) {}
    };
    let hoverT = 0;
    addEventListener('pointerover', e => { clearTimeout(hoverT); hoverT = setTimeout(() => warm(e), 65); }, { passive: true });
    addEventListener('touchstart', warm, { passive: true });
    addEventListener('pointerdown', warm, { passive: true });
  });

  /* ================================================================== the light switch in every room
     The rooms are not React pages, so they never had the home page's rope. This is that rope, ported line for line
     from the site's own component: the same physics (a 27-point Verlet rope), the same drawing (braided cord, brass
     cap, wooden pull) and the same switch (pull it past the catch, or tap it, or press Enter). On a phone, where the
     rope is hidden as it is on the home page, a sun / moon button sits beside the Menu button instead. Inside a door
     the room tells the home page, which passes the change on to every other room. */
  function roomToggle() {
    const dark = root.dataset.mode !== 'dark';
    setMode(dark);
    if (EMBED) { try { parent.postMessage({ wall: 'set-mode', mode: dark ? 'dark' : 'light' }, location.origin); } catch (e) {} }
  }
  function initRope() {
    if (D.getElementById('cordHit') || $('.tn-cord')) return;          // a page that has the React rope keeps it
    const t = D.createElement('div'); t.className = 'cord tn-cord'; t.id = 'tnCord';
    t.innerHTML = '<canvas class="cord__cv" aria-hidden="true"></canvas><button type="button" class="cord__hit" role="switch" aria-label="Toggle dark mode (pull the cord)"></button>';
    D.body.appendChild(t);
    const cv = t.firstChild, hit = t.lastChild, ctx = cv.getContext('2d'); if (!ctx) return;
    const mark = () => hit.setAttribute('aria-checked', String(root.dataset.mode === 'dark'));
    mark(); new MutationObserver(mark).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    const still = reduced(), h = 1 / 120;
    let u = 1, m = 300, p = 500, x = 220, f = 46, j = 70, b = 10, y = 200, v = 3.2, g = 1, pts = [], w = 0, k = 0, armed = true, C = -1,
      M = { x: 0, y: 0 }, S = null, L = null, B = null, downAt = 0, from = null, E = 0, T = 0, A = 0, P = 0;
    function layout() {
      let e; const r = parseFloat(getComputedStyle(root).fontSize) || 16, a = innerWidth, i = innerHeight;
      if (a >= 1024) { e = 4.25 * r; x = Math.min(270, Math.max(190, .3 * i)); f = 72; v = 3.7; g = 1.3; }
      else if (a >= 640) { e = 5.9 * r; x = Math.min(220, Math.max(160, .2 * i)); f = 62; v = 3.4; g = 1.2; }
      else { e = 5.7 * r; x = 70; f = 54; v = 3.1; g = 1.1; }
      j = f + 18; m = Math.min(a, 340); p = Math.round(x + f + 170); t.style.height = `${p}px`;
      u = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(m * u); cv.height = Math.round(p * u);
      const clk = $('.hdr .clock, #rn .rn__clock');
      if (clk && clk.offsetWidth) e = a >= 1200 ? Math.max(1.2 * r, a - clk.getBoundingClientRect().right - 1.4 * r) : 2.4 * r;
      const s = m - e;
      b = (x + j) / 26;
      if (pts.length) { const d = s - y; for (const q of pts) { q.x += d; q.px += d; } }
      else for (let n = 0; n <= 26; n++) { const yy = -j + n * b; pts.push({ x: s, y: yy, px: s, py: yy, w: n === 0 ? 0 : n === 26 ? .28 : 1 }); }
      y = s;
    }
    const at = e => { const l = t.getBoundingClientRect(); return { x: e.clientX - l.left, y: e.clientY - l.top }; };
    function grab(e, l) {
      wake(); C = l; const r = at(e), a = pts[l];
      M = { x: r.x - a.x, y: r.y - a.y }; L = B = r; S = { x: a.x, y: a.y }; downAt = performance.now(); from = r; E = 0;
      t.classList.add('dragging');
      addEventListener('pointermove', drag, { passive: false }); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    }
    function drag(e) { if (C < 0) return; e.preventDefault(); B = L; L = at(e); if (from) E = Math.max(E, Math.hypot(L.x - from.x, L.y - from.y)); }
    function drop() {
      if (C < 0) return;
      const e = pts[C];
      if (L && B && e) { const dx = L.x - B.x, dy = L.y - B.y; e.px = e.x - .5 * dx; e.py = e.y - .5 * dy; }
      const tap = E < 6 && performance.now() - downAt < 300;
      C = -1; S = null; L = B = null; t.classList.remove('dragging');
      removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop);
      if (tap) yank();
    }
    function yank() { wake(); k = 44 * f; if (pts[26]) pts[26].px = pts[26].x + 1.5; }
    hit.addEventListener('pointerdown', e => { e.preventDefault(); try { hit.setPointerCapture(e.pointerId); } catch (x) {} grab(e, 26); });
    hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); yank(); } });
    hit.addEventListener('click', e => { e.preventDefault(); if (e.detail === 0) yank(); });   // a click from the keyboard or a screen reader
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || C >= 0 || e.target === hit) return;
      const q = at(e); if (q.x < 0 || q.y < 0 || q.x > m || q.y > p) return;
      let l = -1, r = 11;
      for (let n = 2; n <= 26; n++) { if (!pts[n] || pts[n].y < 0) continue; const a = Math.hypot(pts[n].x - q.x, pts[n].y - q.y); if (a < r) { r = a; l = n; } }
      if (l > 0) { e.preventDefault(); grab(e, l); }
    });
    let last = null;
    addEventListener('pointermove', e => {
      if (C >= 0 || e.pointerType !== 'mouse') return;
      const q = at(e);
      if (q.x < -20 || q.y < -20 || q.x > m + 20 || q.y > p + 20) { last = null; return; }
      if (last) {
        wake();
        const dx = q.x - last.x, dy = q.y - last.y;
        for (let n = 2; n <= 26; n++) { const a = pts[n]; if (!a) continue; const i = Math.hypot(a.x - q.x, a.y - q.y); if (i < 16) { const s = (1 - i / 16) * .35; a.x += dx * s; a.y += dy * s * .5; } }
      }
      last = q;
    }, { passive: true });
    function path(c, q) {
      c.beginPath(); c.moveTo(q[0].x, q[0].y);
      for (let l = 1; l < q.length - 1; l++) c.quadraticCurveTo(q[l].x, q[l].y, (q[l].x + q[l + 1].x) / 2, (q[l].y + q[l + 1].y) / 2);
      const l = q[q.length - 1]; c.lineTo(l.x, l.y);
    }
    function knob(c) {
      c.beginPath(); c.moveTo(-3.1, 6.2); c.bezierCurveTo(-3.6, 10.5, -9.6, 13.5, -9.6, 22.5); c.bezierCurveTo(-9.6, 30.5, -5.4, 35, 0, 35);
      c.bezierCurveTo(5.4, 35, 9.6, 30.5, 9.6, 22.5); c.bezierCurveTo(9.6, 13.5, 3.6, 10.5, 3.1, 6.2); c.closePath();
    }
    function pull(c, px, py, ang, shadow) {
      c.save(); c.translate(px, py); c.rotate(ang - Math.PI / 2); c.scale(g, g);
      if (shadow) { knob(c); c.fill(); c.fillRect(-3.4, -.5, 6.8, 7.5); c.restore(); return; }
      const i = c.createLinearGradient(-3.6, 0, 3.6, 0);
      i.addColorStop(0, '#5b4a2c'); i.addColorStop(.3, '#e8d59e'); i.addColorStop(.55, '#b0924f'); i.addColorStop(1, '#4a3a1f');
      c.fillStyle = i; c.beginPath();
      if (typeof c.roundRect === 'function') c.roundRect(-3.5, -.6, 7, 7.6, 1.2); else c.rect(-3.5, -.6, 7, 7.6);
      c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-3.5, 2.6, 7, .7); c.fillRect(-3.5, 4.4, 7, .6);
      knob(c);
      const n = c.createLinearGradient(-9.6, 0, 9.6, 0);
      n.addColorStop(0, '#24150c'); n.addColorStop(.22, '#6b3f22'); n.addColorStop(.4, '#a8693d'); n.addColorStop(.58, '#7c4828'); n.addColorStop(.85, '#3b2213'); n.addColorStop(1, '#1d110a');
      c.fillStyle = n; c.fill();
      c.save(); knob(c); c.clip(); c.strokeStyle = 'rgba(30,14,6,.28)'; c.lineWidth = .55;
      for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(2.4 * q - .6, 8); c.bezierCurveTo(2.9 * q + 1, 16, 2.2 * q - 1, 26, 1.6 * q, 35); c.stroke(); }
      const s = c.createRadialGradient(-3.6, 17, .5, -3.6, 17, 9); s.addColorStop(0, 'rgba(255,226,190,.42)'); s.addColorStop(1, 'rgba(255,226,190,0)');
      c.fillStyle = s; c.fillRect(-10, 6, 20, 30);
      const o = c.createLinearGradient(0, 24, 0, 35.5); o.addColorStop(0, 'rgba(0,0,0,0)'); o.addColorStop(1, 'rgba(0,0,0,.35)');
      c.fillStyle = o; c.fillRect(-10, 6, 20, 30); c.restore();
      c.fillStyle = 'rgba(255,240,220,.38)'; c.beginPath(); c.ellipse(-4.4, 20.5, 1.1, 5.2, -.08, 0, 2 * Math.PI); c.fill();
      c.restore();
    }
    let asleep = false, calm = 0, lastMove = 0, started = false;
    function wake() { calm = 0; lastMove = performance.now(); if (asleep && started) { asleep = false; A = 0; T = 0; requestAnimationFrame(frame); } }
    function follow() {                                            // the point held by the pointer, on a stretchy leash
      if (C < 0 || !L) return;
      let ex = L.x - M.x, ey = L.y - M.y;
      const l = y, r = -j, a = C * b, i = ex - l, n = ey - r, s = Math.hypot(i, n) || 1e-6;
      let o = s - a;
      if (o > f) { const d = o - f, c = a + f + .14 * d / (1 + d / 160); ex = l + i / s * c; ey = r + n / s * c; o = f; }
      const d = Math.max(0, o), c = w; w += (d - w) * .55; k = (w - c) * 60;
      S = { x: Math.max(14, Math.min(m - 14, ex)), y: Math.min(p - 46, ey) };
    }
    function step(e) {
      P += e;
      if (C < 0) { k += (-760 * w - 21 * k) * e; w += k * e; }
      if (w > .8 * f && armed) { armed = false; roomToggle(); try { navigator.vibrate?.(12); } catch (x) {} }   // the catch: the light switches
      if (w < .22 * f) armed = true;
      const top = pts[0]; if (top) { top.x = top.px = y; top.y = top.py = -j + w; }
      const sway = still ? 0 : 16 * Math.sin(.63 * P) + 7 * Math.sin(1.71 * P + 1.3), damp = C >= 0 ? .992 : .9875;
      for (let n = 1; n <= 26; n++) {
        if (n === C) continue; const a = pts[n]; if (!a) continue;
        const i = (a.x - a.px) * damp, o = (a.y - a.py) * damp;
        a.px = a.x; a.py = a.y; a.x += i + sway * e * e * (n / 26); a.y += o + 4600 * e * e;
      }
      if (C >= 0 && S) { const a = pts[C]; if (a) { a.px = a.x; a.py = a.y; a.x = S.x; a.y = S.y; } }
      for (let it = 0; it < 16; it++) for (let n = 0; n < 26; n++) {
        const q = pts[n], l = pts[n + 1]; if (!q || !l) continue;
        const r = n === C ? 0 : q.w, a = n + 1 === C ? 0 : l.w, i = r + a; if (!i) continue;
        const dx = l.x - q.x, dy = l.y - q.y, o = Math.hypot(dx, dy) || 1e-6, d = (o - b) / o / i;
        q.x += dx * d * r; q.y += dy * d * r; l.x -= dx * d * a; l.y -= dy * d * a;
      }
      for (let n = 1; n <= 26; n++) { const q = pts[n]; if (!q) continue; if (q.x < 14) q.x = 14; else if (q.x > m - 14) q.x = m - 14; if (q.y > p - 46) q.y = p - 46; }
    }
    function draw() {
      ctx.setTransform(u, 0, 0, u, 0, 0); ctx.clearRect(0, 0, m, p);
      if (pts.length < 2) return;
      const e = pts[26], q = pts[25]; if (!e || !q) return;
      const ang = Math.atan2(e.y - q.y, e.x - q.x), sh = parseFloat(getComputedStyle(root).getPropertyValue('--cord-shadow')) || .2;
      ctx.save(); ctx.translate(7, 11); if ('filter' in ctx) ctx.filter = 'blur(3px)';
      ctx.strokeStyle = `rgba(0,0,0,${.8 * sh})`; ctx.lineWidth = v + 1; ctx.lineCap = 'round'; path(ctx, pts); ctx.stroke();
      ctx.fillStyle = `rgba(0,0,0,${sh})`; pull(ctx, e.x, e.y, ang, true); ctx.restore();
      if ('filter' in ctx) ctx.filter = 'none';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; path(ctx, pts);
      ctx.strokeStyle = '#6f6455'; ctx.lineWidth = v + 1.3; ctx.stroke(); ctx.strokeStyle = '#d6ccba'; ctx.lineWidth = v; ctx.stroke();
      const twist = []; let carry = 0;                               // the braid: a short tick every so often along the rope
      for (let a = 0; a < pts.length - 1; a++) {
        const i = pts[a], n = pts[a + 1], dx = n.x - i.x, dy = n.y - i.y, d = Math.hypot(dx, dy) || 1e-6;
        let c = carry; for (; c < d; c += 1.05 * v) twist.push({ x: i.x + dx * c / d, y: i.y + dy * c / d, tx: dx / d, ty: dy / d });
        carry = c - d;
      }
      ctx.lineWidth = Math.max(.6, .24 * v); ctx.strokeStyle = 'rgba(96,82,64,.55)'; ctx.beginPath();
      for (const s of twist) {
        if (s.y < -2) continue;
        const nx = -s.ty, ny = s.tx, r = .5 * v;
        ctx.moveTo(s.x - nx * r - s.tx * r * .7, s.y - ny * r - s.ty * r * .7); ctx.lineTo(s.x + nx * r + s.tx * r * .7, s.y + ny * r + s.ty * r * .7);
      }
      ctx.stroke();
      ctx.save(); ctx.translate(-(.2 * v), -(.05 * v)); path(ctx, pts); ctx.strokeStyle = 'rgba(255,252,244,.55)'; ctx.lineWidth = .28 * v; ctx.stroke(); ctx.restore();
      pull(ctx, e.x, e.y, ang, false);
      hit.style.transform = `translate(${e.x + 20 * Math.cos(ang) * g}px, ${e.y + 20 * Math.sin(ang) * g}px)`;
    }
    function frame(now) {
      if (!A) A = now;
      const dt = Math.min((now - A) / 1000, .05); A = now;
      follow(); T += dt;
      while (T >= h) { step(h); T -= h; }
      if (C < 0 && now - lastMove > 2500) for (const q of pts) { q.px += (q.x - q.px) * .06; q.py += (q.y - q.py) * .06; }
      draw();
      let moving = Math.abs(k) + Math.abs(w);
      for (const q of pts) moving = Math.max(moving, Math.abs(q.x - q.px) + Math.abs(q.y - q.py));
      if (C < 0 && moving < .06) { if (++calm > 30) { for (const q of pts) { q.px = q.x; q.py = q.y; } asleep = true; return; } }
      else calm = 0;
      requestAnimationFrame(frame);
    }
    layout();
    pts.forEach((q, n) => { q.y = q.py = -j - n * b * .98; q.x = q.px = y + 1.5 * Math.sin(.5 * n); });   // it starts above the screen and drops in
    asleep = true;
    let dropped = false;
    const dropIn = () => { if (dropped) return; dropped = true; started = true; for (const q of pts) q.px = q.x - .45; wake(); };
    // on its own the room drops the rope in once it has arrived; behind a door, once you walk in
    if (EMBED) { addEventListener('message', e => { if (e.source === parent && e.data && e.data.wall === 'enter') setTimeout(dropIn, 650); }); }
    else setTimeout(dropIn, 650);
    addEventListener('resize', () => { wake(); clearTimeout(layout._t); layout._t = setTimeout(() => { layout(); wake(); }, 100); });
    new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  }
  // phones: the rope is hidden there (as on the home page), so the room's header gets a sun / moon button
  function initRoomSwitch() {
    const bar = $('#rn .rn__in'); if (!bar || $('.tn-rmode', bar)) return;
    const MOON = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
    const SUN = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const b = D.createElement('button');
    b.type = 'button'; b.className = 'tn-rmode';
    const paint = () => { const dark = root.dataset.mode === 'dark'; b.innerHTML = dark ? SUN : MOON; b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); };
    paint(); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    b.addEventListener('click', roomToggle);
    const menu = $('#rnMenu', bar);
    if (menu) bar.insertBefore(b, menu); else bar.appendChild(b);
  }
  /* ================================================================== the phone menu closes the way it opened
     React removes the menu the instant it closes, so it used to vanish. Now a close is held for a moment while the
     circle that opened it shrinks back into the menu button and the lines lift away, then React closes it. Links to
     another page don't wait: the page changes anyway. */
  if (!EMBED) safe('menu close', () => {
    let closing = false;
    const AT = 'calc(100% - 42px) 36px';                            // the menu button, where the opening circle grows from
    function out(m, then) {
      if (closing) return; closing = true;
      let done = false;
      const fin = () => {
        if (done) return; done = true; closing = false; then();
        // React has removed it by now; if it is still here (the menu tn.js draws without React), let it open normally next time
        setTimeout(() => { if (m.isConnected) [m, ...m.querySelectorAll('*')].forEach(el => el.getAnimations().forEach(a => { if (!(W.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); })); }, 60);
      };
      if (reduced() || !m.animate) return fin();
      $$('.navm__top, .navm__item, .navm__bot', m).forEach((el, i) =>
        el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 200, delay: Math.min(i, 9) * 14, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
      const a = m.animate([{ clipPath: `circle(160vmax at ${AT})` }, { clipPath: `circle(0px at ${AT})` }], { duration: 440, delay: 90, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      a.onfinish = fin; setTimeout(fin, 900);
    }
    const isOpen = () => { const m = D.getElementById('navm'); return m && m.classList.contains('open') && !m.hidden ? m : null; };
    addEventListener('click', e => {
      const m = isOpen(); if (!m || !m.contains(e.target) || e.defaultPrevented) return;
      const t = e.target.closest('#navClose, #navStart, button.navm__item, a.navm__item'); if (!t) return;
      if (t.__tnPass) { t.__tnPass = false; return; }                // the replayed click: let React have it
      if (t.tagName === 'A') {                                       // only a link on this same page waits for the animation
        let u; try { u = new URL(t.getAttribute('href'), location.href); } catch (x) { return; }
        if (u.pathname !== location.pathname) return;
      }
      e.preventDefault(); e.stopPropagation();
      out(m, () => { t.__tnPass = true; t.click(); });
    }, true);
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const m = isOpen(), x = D.getElementById('navClose'); if (!m || !x) return;
      e.preventDefault(); e.stopPropagation();
      out(m, () => { x.__tnPass = true; x.click(); });
    }, true);
  });

  if (IS_ROOM) {
    const both = () => { safe('rope', initRope); safe('room switch', initRoomSwitch); };
    // the Web Development page is React's: add to it only once it has hydrated, so the two never disagree
    if (W.__next_f) { let n = 0; const wait = () => { if (hasFiber($('#rn')) || hasFiber($('#stack .card')) || ++n > 60) both(); else setTimeout(wait, 150); }; wait(); }
    else both();
  }

  /* ================================================================== recordings: one at a time, and never stuck
     - Only the screen you're looking at plays. Phones decode one or two videos at a time at best; two playing at
       once is what made them stutter or freeze. The static rooms already pick like this (their own script sets
       window.__pickVideo); the Web Development page's React code now hands its play/pause calls here too.
     - Every 1.5s it checks again, so a recording the browser paused by itself (a background tab, a reveal that
       finished after the last scroll) starts again without anyone having to scroll.
     - If the phone refuses to autoplay (iPhone Low Power Mode, data saver), the screen shows a play sign; a tap
       opens it full size and plays from the tap, which is always allowed. */
  if (IS_ROOM) safe('videos', () => {
    // the page ships the light copy (640px, a 30 s preview of the long ones: about 1 MB each); a big screen on a
    // good connection swaps in the sharper one before anything plays. Nothing is downloaded whole in advance.
    if (!LIGHT()) $$('video').forEach(v => {
      const src = v.getAttribute('src') || ''; if (!/-m\.mp4$/.test(src)) return;
      const t = v.currentTime, playing = !v.paused;
      v.src = src.replace(/-m\.mp4$/, '-sd.mp4');
      if (t) v.currentTime = t; if (playing) v.play().catch(() => {});
    });
    const playSafe = v => {
      const scr = v.parentElement, p = v.play();
      if (p && p.then) p.then(() => { if (scr) delete scr.dataset.tnBlocked; })
        .catch(e => { if (scr && e && e.name === 'NotAllowedError') scr.dataset.tnBlocked = ''; });
    };
    W.__tnPlaySafe = playSafe;
    if (!W.__pickVideo) {
      W.__pickVideo = () => {
        if (W.__tnLb) return;
        const cards = $$('#stack .card'), vids = $$('#stack .card video');
        let best = null;
        // a room waiting in its frame behind a door stays still until you walk in
        if (!D.hidden && (!EMBED || root.classList.contains('in'))) {
          const seen = [];
          for (const v of vids) {
            const c = v.closest('.card'), scr = v.parentElement;
            if (!c || !scr || v.error) continue;
            const r = scr.getBoundingClientRect(); if (r.height < 1) continue;
            // a screen on view counts even before React has marked its card, so the first recording starts at once
            if (!c.classList.contains('on') && !(r.bottom > 0 && r.top < innerHeight)) continue;
            const top = Math.max(r.top, 0); let bot = Math.min(r.bottom, innerHeight);
            for (let k = cards.indexOf(c) + 1; k < cards.length; k++) { const n = cards[k].getBoundingClientRect(); if (n.top < bot) bot = n.top; }
            const area = Math.max(0, bot - top); if (area < 40) continue;
            seen.push({ v, area, frac: area / r.height, mid: Math.abs((top + bot) / 2 - innerHeight / 2) });
          }
          const solid = seen.filter(x => x.frac >= .4);
          const pick = solid.length ? solid.sort((a, b) => a.mid - b.mid)[0] : seen.sort((a, b) => b.area - a.area)[0];
          best = pick ? pick.v : null;
        }
        vids.forEach(v => { if (v !== best && !v.paused) v.pause(); });
        if (best && best.paused) playSafe(best);
      };
      addEventListener('scroll', () => requestAnimationFrame(() => W.__pickVideo()), { passive: true });
    }
    D.addEventListener('visibilitychange', () => W.__pickVideo && W.__pickVideo());
    // start the first recording now, not after the page has finished hydrating
    W.__pickVideo && W.__pickVideo(); requestAnimationFrame(() => W.__pickVideo && W.__pickVideo());
    addEventListener('load', () => W.__pickVideo && W.__pickVideo(), { once: true });
    setInterval(() => { if (!D.hidden && !W.__tnLb && W.__pickVideo) W.__pickVideo(); }, 1500);
  });
  // the floating "Back to the doors" steps aside once the footer's last line is on screen, so it never sits on the copyright
  safe('back aside', () => {
    let raf = 0;
    const upd = () => {
      raf = 0;
      const bot = $('.sf__bot'), away = !!bot && bot.getBoundingClientRect().top < innerHeight - 8;
      $$('.backd, .totop').forEach(b => { if (away) b.dataset.tnAway = ''; else delete b.dataset.tnAway; });
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); setTimeout(upd, 400);
  });

  /* ================================================================== phones: the light switch lives in the header
     On a narrow screen the hanging cord would sit over every heading, so CSS hides it below 769px and this puts a
     sun / moon button beside GitHub, LinkedIn and WhatsApp. It flips the theme through the cord's own control, so
     both stay in step. */
  if (!EMBED) safe('mobile switch', () => {
    const MOON = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
    const SUN = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const mount = () => {
      const act = $('.mob-hdr__actions'); if (!act || $('.tn-mswitch', act)) return;
      const b = D.createElement('button');
      b.type = 'button'; b.className = 'mob-hdr__btn tn-mswitch';
      const paint = () => {
        const dark = root.dataset.mode === 'dark';
        b.innerHTML = dark ? SUN : MOON;
        b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      };
      paint();
      new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
      b.addEventListener('click', () => {
        const hit = D.getElementById('cordHit');
        if (hit && reactAlive()) hit.click(); else setMode(root.dataset.mode !== 'dark');
      });
      act.insertBefore(b, act.firstChild);
    };
    // the React header gets it only once it has hydrated, so the two never disagree
    if (W.__next_f) { let n = 0; const wait = () => { if (hasFiber($('.mob-hdr')) || ++n > 60) mount(); else setTimeout(wait, 150); }; wait(); }
    else mount();
  });

  /* ================================================================== the phone's status bar matches the page
     iOS and Android tint their bar from theme-color; one fixed value gave a dark bar over a light page (or the
     reverse). Follow the page's actual background, including when the theme flips. */
  if (!EMBED) safe('theme color', () => {
    const tint = () => {
      let m = $$('meta[name="theme-color"]');
      if (!m.length) { const t = D.createElement('meta'); t.name = 'theme-color'; D.head.appendChild(t); m = [t]; }
      const bg = getComputedStyle(D.body).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') m.forEach(x => { x.removeAttribute('media'); x.content = bg; });
    };
    tint(); setTimeout(tint, 600);
    new MutationObserver(() => requestAnimationFrame(tint)).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  });

  /* ================================================================== for recruiters (the About page)
     The short version for someone hiring, in the About page's own language (its title, its intro, its row of
     rounded cards): what Tanishq is looking for, what he's doing now, his skills (from his résumé), the résumé
     itself and one tap to talk. The home page stays as it is; its "Open to full-time roles" line links here. */
  const RESUME = '/resume/Tanishq-Narula-Resume.pdf';
  if (/^\/photographer\/?$/.test(path) && !EMBED) safe('recruiters', () => {
    const GH = 'https://github.com/tanishqnarula12', LI = 'https://www.linkedin.com/in/tanishq-narula-0295a7328/';
    const OUT = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
    const DOWN = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>';
    const SKILLS = [['Languages', ['C', 'C++', 'Java', 'JavaScript', 'TypeScript', 'Python', 'SQL']],
      ['Frameworks', ['React', 'Next.js', 'Node.js', 'Express.js', 'FastAPI', 'Tailwind CSS']],
      ['Data & cloud', ['PostgreSQL', 'Supabase', 'Object storage', 'AWS', 'Docker', 'Vercel']],
      ['APIs & tools', ['REST APIs', 'Razorpay', 'Google Apps Script', 'Periskope API', 'Git & GitHub']]];
    const mount = () => {
      if (D.getElementById('hire')) return;
      const main = D.getElementById('main'); if (!main) return;
      const s = D.createElement('section');
      s.className = 'tnr'; s.id = 'hire'; s.setAttribute('aria-labelledby', 'tnrT');
      let k = 0; const r = () => `data-r style="--i:${k++}"`;
      s.innerHTML = `
        <p class="eyebrow tnr__eye" ${r()}>For recruiters</p>
        <h2 class="tnr__t" id="tnrT" ${r()}>Skills, and what I'm looking for</h2>
        <div class="tnr__lead" ${r()}>
          <p>I'm open to full-time software engineering, full-stack and AI roles, and to internships. I'm studying for a B.Tech in Information Technology at SKIT Jaipur, graduating in 2028.</p>
          <p>At Fintness Finserv I built the company website, fintness.in, and I'm building its CRM. Lately I've been exploring language models and transformers.</p>
        </div>
        <div class="tnr__grid">${SKILLS.map(([h, items]) => `<div class="tnr__card" ${r()}><span class="tnr__lbl">${esc(h)}</span><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
        <div class="tnr__cta" ${r()}>
          <a class="tnr__btn" href="${RESUME}" target="_blank" rel="noopener">Download résumé <b>${DOWN}</b></a>
          <button type="button" class="tnr__ghost" data-tn-hire>Hiring? Let's talk</button>
          <a class="tnr__link" href="${LI}" target="_blank" rel="noopener noreferrer">LinkedIn ${OUT}</a>
          <a class="tnr__link" href="${GH}" target="_blank" rel="noopener noreferrer">GitHub ${OUT}</a>
        </div>`;
      main.appendChild(s);
      try { W.__lenis?.resize?.(); } catch (x) {}
      const show = () => s.classList.add('in');
      if (reduced() || !('IntersectionObserver' in W)) show();
      else { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); show(); } }, { rootMargin: '0px 0px -10% 0px' }); io.observe(s); }
      if (location.hash === '#hire') setTimeout(() => { show(); const top = s.getBoundingClientRect().top + scrollY - 90; if (W.__lenis) W.__lenis.scrollTo(top, { immediate: true }); scrollTo({ top, behavior: 'auto' }); }, 120);
    };
    // React draws this page; the section goes in once it has hydrated, so the two never disagree
    let n = 0; const wait = () => { if (hasFiber(D.getElementById('main')) || ++n > 60) mount(); else setTimeout(wait, 150); }; wait();
  });
  // the home page's "Open to full-time roles & freelance" line opens that section
  if (IS_HOME && !EMBED) safe('hire link', () => {
    let n = 0;
    const link = () => {
      const bar = $('.hero__bar > span:first-child');
      if (!bar || !(hasFiber($('.hero')) || n > 60)) { if (++n <= 61) setTimeout(link, 150); return; }
      if (bar.dataset.tnHireLink) return;
      bar.dataset.tnHireLink = '1'; bar.setAttribute('role', 'link'); bar.tabIndex = 0; bar.classList.add('tn-hirelink');
      const go = () => { location.href = '/photographer/#hire'; };
      bar.addEventListener('click', go);
      bar.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    };
    link();
  });

  function initScreens() {
    const SEL = '#stack .mon__screen, #stack .phone__screen';
    const card = s => s.closest('.card');
    const titleOf = s => (card(s)?.querySelector('h2')?.textContent || '').trim();
    const subOf = s => (card(s)?.querySelector('.sub')?.textContent || '').trim();
    const prep = () => $$(SEL).forEach(s => {
      if (s.dataset.tnx || !s.querySelector('video, img.page, img.fit')) return;
      const play = !!s.querySelector('video');
      s.dataset.tnx = play ? 'play' : 'view';
      s.tabIndex = 0; s.setAttribute('role', 'button');
      s.setAttribute('aria-label', `${play ? 'Watch' : 'View'} ${titleOf(s)} full size`);
      s.closest('.stage')?.removeAttribute('aria-hidden');
    });
    // the React page gets its attributes only once it has hydrated, so the two never disagree
    if (W.__next_f) { let n = 0; const wait = () => { if (hasFiber($('#stack .card')) || ++n > 60) prep(); else setTimeout(wait, 150); }; wait(); }
    else prep();

    let lb, box, cap, xbtn, cur = null;
    function build() {
      lb = D.createElement('div'); lb.className = 'tnv'; lb.hidden = true;
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
      lb.innerHTML = '<div class="tnv__bg"></div><div class="tnv__box"></div><p class="tnv__cap"><b></b><span></span></p>'
        + '<button type="button" class="tnv__x" aria-label="Close"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>';
      D.body.appendChild(lb);
      box = $('.tnv__box', lb); cap = $('.tnv__cap', lb); xbtn = $('.tnv__x', lb);
      // a click anywhere but on the recording's controls or the scrolling design closes it
      lb.addEventListener('click', e => { if (!e.target.closest('.tnv__box video, .tnv__phone')) close(); });
      addEventListener('keydown', e => {
        if (!cur) return;
        // Esc in the video's own full screen only leaves full screen; the viewer stays open underneath
        if (e.key === 'Escape') { if (D.fullscreenElement || D.webkitFullscreenElement) return; e.preventDefault(); close(); return; }
        if (e.key !== 'Tab') return;
        const f = $$('button, video, [tabindex="0"]', lb), i = f.indexOf(D.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      });
      addEventListener('resize', () => { if (cur) place(cur); });
    }
    // where the full-size screen sits: as large as the window allows, in its own shape, a caption beneath
    function place(c) {
      const capH = 64, pad = innerWidth < 600 ? 12 : 40;
      let w, h;
      if (c.kind === 'phone') { w = Math.min(400, innerWidth - 24); h = Math.min(innerHeight - capH - 40, w * 2.165); }
      else { w = Math.min(innerWidth - pad * 2, 1680); h = w / c.ar; const mh = innerHeight - pad * 2 - capH; if (h > mh) { h = mh; w = h * c.ar; } }
      const L = (innerWidth - w) / 2, T = Math.max(12, (innerHeight - h - capH) / 2);
      box.style.left = L + 'px'; box.style.top = T + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
      cap.style.top = (T + h + 14) + 'px';
      return { L, T, w, h };
    }
    const fly = (r, b) => `translate(${(r.left + r.width / 2) - (b.L + b.w / 2)}px,${(r.top + r.height / 2) - (b.T + b.h / 2)}px) scale(${r.width / b.w},${r.height / b.h})`;
    // the screen's own video back into its screen, as it was
    function goHome(v) {
      const h = v.__home; if (!h) return;
      v.controls = false;
      if (h.style === null) v.removeAttribute('style'); else v.setAttribute('style', h.style);
      if (h.next && h.next.parentNode === h.parent) h.parent.insertBefore(v, h.next); else h.parent.appendChild(v);
    }
    function viewerVideo(src, poster) {
      const v = D.createElement('video');
      // attributes as well as properties: iOS reads the attributes when deciding whether a video may play inline
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      if (poster) v.poster = poster;
      v.src = src;
      return v;
    }
    // the full-quality recording loads under the one on show and takes over at the same frame: it seeks a little
    // ahead, waits until the one on show reaches that moment, then starts and the one on top steps aside
    function sharpen(el, full) {
      const mine = cur; if (!mine) return;
      const hd = viewerVideo(full, '');
      hd.className = 'tnv__hd';
      box.insertBefore(hd, el);
      try { const p = hd.play(); if (p && p.catch) p.catch(() => {}); hd.pause(); } catch (x) {}   // unlocked inside the tap, held until needed
      const t0 = performance.now();
      let lead = .8, ready = false, swapped = false, raf = 0;
      const alive = () => cur === mine && hd.isConnected && el.isConnected;
      // seek a little ahead of the one on show; each time it gets there first (a slow connection), aim further ahead
      const aim = () => { if (!hd.duration) return; ready = false; try { hd.currentTime = Math.min(el.currentTime + lead, Math.max(0, hd.duration - .1)); } catch (x) {} };
      const reaim = () => { lead = Math.min(lead * 2, 6); aim(); };
      hd.addEventListener('loadedmetadata', aim, { once: true });
      hd.addEventListener('seeked', () => { ready = true; });
      const swap = () => {
        if (swapped || !alive()) return; swapped = true;
        hd.controls = true; mine.live = hd;
        el.style.transition = 'opacity .18s ease'; el.style.opacity = '0'; el.style.pointerEvents = 'none';
        setTimeout(() => { if (cur === mine && el.isConnected && el.parentNode === box) { el.pause(); goHome(el); } }, 220);
      };
      const watch = () => {
        raf = 0;
        if (!alive() || swapped) return;
        if (performance.now() - t0 > 20000) return;                  // a very slow connection: the one on show simply stays
        if (ready && hd.readyState >= 2) {
          const a = el.currentTime, b = hd.currentTime;
          if (el.paused) {                                            // paused (or scrubbed) by hand: match it exactly, then swap
            if (Math.abs(a - b) > .05) { ready = false; try { hd.currentTime = a; } catch (x) {} } else swap();
          } else if (a >= b - .04 && a < b + .3) {                    // the one on show has reached the frame waiting below
            const p = hd.play(); if (p && p.then) p.then(swap, () => {}); else swap();
            return;
          } else if (a > b + .3) reaim();                             // it got there first: aim further ahead
          else if (a < b - lead - 1) aim();                           // it went back (a seek, or the preview looped): aim again
        }
        raf = requestAnimationFrame(watch);
      };
      raf = requestAnimationFrame(watch);
    }
    function open(s) {
      if (cur) return;
      if (!lb) build();
      const v0 = s.querySelector('video'), r0 = s.getBoundingClientRect();
      const kind = v0 ? 'video' : s.querySelector('.phone__vp') ? 'phone' : 'image';
      let el, ar = r0.width / r0.height;
      if (kind === 'video') {
        // Instant, then sharp: full size starts with the very file the screen was playing (already downloaded, so it
        // carries on at once from the same moment), while the whole recording at full quality loads underneath and
        // takes over at the same frame once it can play. Waiting for the big file first is what made it slow.
        const inline = v0.currentSrc || v0.getAttribute('src') || v0.src;
        const full = inline.replace(/-(?:sd|m)\.mp4(?=$|\?)/, LIGHT() ? '-sd.mp4' : '.mp4');
        // the screen's own video moves into full size, still playing: a moved video keeps what it has downloaded,
        // so there is nothing to load and it carries on from the very frame. It goes back into its screen on close.
        el = v0; el.__home = { parent: v0.parentNode, next: v0.nextSibling, style: v0.getAttribute('style') };
        el.controls = true;
        // play inside the tap itself: a play() that comes from the tap is allowed even when the phone blocks
        // autoplay (iPhone Low Power Mode, data saver)
        const go = () => { const p = el.play(); if (p && p.catch) p.catch(() => {}); };
        el.__go = () => { go(); if (full !== inline) sharpen(el, full); };   // called as soon as it is in the page, still inside the tap
        if (v0.videoWidth) ar = v0.videoWidth / v0.videoHeight;
      } else if (kind === 'image') {
        const i0 = s.querySelector('img');
        el = D.createElement('img'); el.src = i0.currentSrc || i0.src; el.alt = `${titleOf(s)} design`;
        if (i0.naturalWidth) ar = i0.naturalWidth / i0.naturalHeight;
      } else {
        const body = s.querySelector('.phone__vp img'), tab = s.querySelector('.phone__tab img');
        el = D.createElement('div'); el.className = 'tnv__phone'; el.tabIndex = 0;
        el.setAttribute('aria-label', `${titleOf(s)} design, scroll to see all of it`);
        el.innerHTML = `<img src="${esc(body.currentSrc || body.src)}" alt="${esc(titleOf(s))} design">`
          + (tab ? `<img class="tnv__tab" src="${esc(tab.currentSrc || tab.src)}" alt="">` : '');
      }
      cur = { s, kind, ar, v0, live: kind === 'video' ? el : null, wasPlaying: !!v0 && !v0.paused, focus: D.activeElement };
      box.className = 'tnv__box tnv__box--' + kind;
      box.style.setProperty('--sb', getComputedStyle(s).getPropertyValue('--sb').trim() || '#fff');
      box.replaceChildren(el);
      if (el.__go) el.__go();
      $('b', cap).textContent = titleOf(s); $('span', cap).textContent = subOf(s);
      lb.setAttribute('aria-label', titleOf(s));
      if (v0 && v0 !== el) v0.pause();
      W.__tnLb = true;
      const b = place(cur);
      lb.hidden = false; root.classList.add('tnv-open'); holdScroll(true);
      s.style.opacity = '0';                                   // the screen lifts out of its device
      void lb.offsetWidth; lb.classList.add('on');
      if (!reduced()) box.animate([{ transform: fly(r0, b), borderRadius: '10px' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.32,.72,0,1)' });
      requestAnimationFrame(() => xbtn.focus({ preventScroll: true }));
    }
    function close() {
      if (!cur) return;
      const c = cur; cur = null;
      const lv = c.live && c.live.isConnected ? c.live : null;
      // the screen carries on from where full size left off (its light copy may be a shorter preview)
      if (lv && c.v0 && lv !== c.v0) { try { const d = c.v0.duration; if (!d || lv.currentTime < d - .2) c.v0.currentTime = lv.currentTime; } catch (x) {} }
      $$('.tnv__hd', box).forEach(v => { if (v !== lv) { v.pause(); v.removeAttribute('src'); try { v.load(); } catch (x) {} } });   // stop loading what was never shown
      lb.classList.remove('on');
      let closed = false;
      const done = () => {
        if (closed) return; closed = true;
        box.getAnimations().forEach(a => a.cancel());
        if (c.v0) { delete c.v0.__go; if (c.v0.parentNode === box) goHome(c.v0); }   // the screen's own video, back in its screen
        $$('video', box).forEach(v => { v.pause(); v.removeAttribute('src'); try { v.load(); } catch (x) {} });   // only the full-quality copy is left here
        lb.hidden = true; box.replaceChildren(); c.s.style.opacity = '';
        root.classList.remove('tnv-open'); holdScroll(false); W.__tnLb = false;
        if (W.__pickVideo) W.__pickVideo(); else if (c.wasPlaying) c.v0.play().catch(() => {});
        (c.focus && c.focus !== D.body && c.focus.focus ? c.focus : c.s).focus({ preventScroll: true });
      };
      setTimeout(done, 700);                                   // never left open if the animation can't run (a background tab)
      const r0 = c.s.getBoundingClientRect(), r = box.getBoundingClientRect();
      if (reduced() || r0.bottom < 0 || r0.top > innerHeight) { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).onfinish = done; return; }
      box.animate([{ transform: 'none' }, { transform: fly(r0, { L: r.left, T: r.top, w: r.width, h: r.height }), borderRadius: '10px' }],
        { duration: 440, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }).onfinish = done;
    }
    D.addEventListener('click', e => { const s = !cur && !e.button && e.target.closest?.('[data-tnx]'); if (s) { e.preventDefault(); open(s); } });
    D.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-tnx]')) { e.preventDefault(); open(e.target); } });

    // the cursor: over a screen it becomes a small disc that says Watch or View, trailing the pointer on a spring
    if (!canHover()) return;
    const bub = D.createElement('div'); bub.className = 'tnc'; bub.setAttribute('aria-hidden', 'true'); bub.innerHTML = '<span></span>';
    D.body.appendChild(bub); root.classList.add('tnc-on');
    const lbl = bub.firstChild;
    let x = -99, y = -99, tx = -99, ty = -99, raf = 0, over = null;
    const loop = () => {
      x += (tx - x) * .24; y += (ty - y) * .24;
      bub.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      raf = (over || Math.abs(tx - x) + Math.abs(ty - y) > .3) ? requestAnimationFrame(loop) : 0;
    };
    const set = s => {
      if (s === over) return;
      if (s && !over) { x = tx; y = ty; }
      over = s;
      if (s) lbl.textContent = s.dataset.tnx === 'play' ? 'Watch' : 'View';
      bub.classList.toggle('on', !!s);
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      set(cur ? null : e.target.closest?.('[data-tnx]') || null);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    addEventListener('scroll', () => { if (over && !over.matches(':hover')) set(null); }, { passive: true });
    D.documentElement.addEventListener('pointerleave', () => set(null));
  }
})();
