/* =========================================================
   Scroll-story invitation — scroll.html
   No dependencies. Sections:
   1. helpers  2. event data (maps + calendar)  3. screen 1 (sticky envelope)
   4. screen 2 (scratch)  5. screen 4 (ribbon)  6. rail + reveal-on-scroll  7. replay
   ========================================================= */
(() => {
  'use strict';

  /* ---------------- 1. helpers ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SCRATCH_THRESHOLD = 0.5; // fraction of the card that must be scratched

  // Smooth, cancellable scroll with a chosen duration (native smooth scroll is too quick
  // to let the envelope animation play when the guest taps the button).
  let glideRAF = 0;
  function glideTo(target, ms = 1200) {
    cancelAnimationFrame(glideRAF);
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY;
    if (reduced) { scrollTo(0, y); return; }
    const start = scrollY, dist = y - start, t0 = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => {
      const t = clamp((now - t0) / ms);
      scrollTo(0, start + dist * ease(t));
      if (t < 1) glideRAF = requestAnimationFrame(step);
    };
    glideRAF = requestAnimationFrame(step);
  }
  const stopGlide = () => cancelAnimationFrame(glideRAF);
  addEventListener('wheel', stopGlide, { passive: true });
  addEventListener('touchstart', stopGlide, { passive: true });

  /* ---------------- 2. event data ----------------
     No end time is invented: calendar entries start at the given time with no duration.
     Confirm the exact Google Maps pins with the family before sharing. */
  const MAPS = {
    church: 'Jewett Memorial Baptist Church, Ongole',
    lunch: 'Sri Bachala Balayya Function Hall, Near Railway Station, Ongole',
    reception: "King's Crown Convention, Pillar No. 68, Rethi Bowli, Gudimalkapur Road, Attapur, Hyderabad",
  };
  const EVENTS = {
    wedding: {
      title: 'The Holy Matrimony · Priya & Naveen',
      local: '20261210T103000', utc: '20261210T050000Z',
      location: 'Jewett Memorial Baptist Church, Ongole',
      details: 'The Holy Matrimony of Priya & Naveen, 10:30 AM. Followed by Reception & Lunch at Sri Bachala Balayya Function Hall, Near Railway Station, Ongole.',
      file: 'holy-matrimony-10-dec-2026.ics',
    },
    reception: {
      title: 'Wedding Reception · Priya & Naveen',
      local: '20261212T190000', utc: '20261212T133000Z',
      location: "King's Crown Convention, Pillar No. 68, Rethi Bowli, Gudimalkapur Road, Attapur, Hyderabad",
      details: 'Wedding Reception of Priya & Naveen, 7:00 PM onwards.',
      file: 'wedding-reception-12-dec-2026.ics',
    },
  };
  const mapUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  const gcalUrl = (ev) => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE', text: ev.title, dates: `${ev.local}/${ev.local}`, ctz: 'Asia/Kolkata',
    location: ev.location, details: ev.details,
  });
  const icsEsc = (t) => t.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
  const icsUrl = (ev) => URL.createObjectURL(new Blob([[
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'BEGIN:VEVENT',
    `UID:${ev.utc}-invitation@wedding`, `DTSTAMP:${ev.utc}`, `DTSTART:${ev.utc}`,
    `SUMMARY:${icsEsc(ev.title)}`, `LOCATION:${icsEsc(ev.location)}`, `DESCRIPTION:${icsEsc(ev.details)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')], { type: 'text/calendar' }));

  $$('[data-map]').forEach((a) => { a.href = mapUrl(MAPS[a.dataset.map]); });
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  $$('[data-cal]').forEach((a) => {
    const ev = EVENTS[a.dataset.cal];
    if (apple) { a.href = icsUrl(ev); a.download = ev.file; }
    else { a.href = gcalUrl(ev); a.target = '_blank'; a.rel = 'noopener'; }
  });

  /* ---------------- 3. screen 1 — sticky envelope ---------------- */
  const track = $('.s1-track');
  const envelope = $('.envelope');
  const steps = $$('[data-step]');
  let stepTimers = [];

  function playBubbles() {
    stepTimers.forEach(clearTimeout);
    steps.forEach((el) => el.classList.remove('on'));
    stepTimers = steps.map((el, i) => setTimeout(() => el.classList.add('on'), reduced ? 0 : 500 + i * 1100));
  }
  function showAllBubbles() { stepTimers.forEach(clearTimeout); steps.forEach((el) => el.classList.add('on')); }

  function onScroll() {
    if (reduced) return;
    const r = track.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    if (p > 0.04) showAllBubbles();
    const flap = range(p, 0.12, 0.42);
    const lift = range(p, 0.4, 0.72);
    envelope.style.setProperty('--flap', flap.toFixed(3));
    envelope.style.setProperty('--lift', lift.toFixed(3));
    envelope.classList.toggle('flap-back', flap > 0.5);
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); });
  }, { passive: true });
  if (reduced) { envelope.style.setProperty('--flap', 1); envelope.style.setProperty('--lift', .6); envelope.classList.add('flap-back'); }

  $('#cta-surprise').addEventListener('click', () => { showAllBubbles(); glideTo($('#s2'), 2200); });

  /* ---------------- 4. screen 2 — scratch card ---------------- */
  const scratch = $('#scratch');
  const canvas = $('#scratch-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const content = $('#scratch-content');
  const fallbackBtn = $('#scratch-fallback');
  const ctaCelebrations = $('#cta-celebrations');
  const after = $('#after-reveal');
  let revealed = false, drawing = false, last = null, moves = 0, cw = 0;
  const HEART_D = 'M50 90 C20 68 2 50 2 28 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 28 C98 50 80 68 50 90 Z';
  let samples = []; // canvas pixel indices that lie inside the heart (used to measure progress)
  function heartPath(w, h, k = 1) {
    const p = new Path2D();
    const m = new DOMMatrix().translate(w * (1 - k) / 2, h * (1 - k) * .46).scale(w / 100 * k, h / 92 * k);
    p.addPath(new Path2D(HEART_D), m);
    return p;
  }

  function paintFoil() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = scratch.clientWidth, h = scratch.clientHeight;
    cw = w;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // gold foil base
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e9d293'); g.addColorStop(.3, '#c69c48'); g.addColorStop(.55, '#f3e2ad');
    g.addColorStop(.8, '#b98a37'); g.addColorStop(1, '#dcbd73');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // brushed texture
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${Math.random() < .5 ? '255,250,230' : '120,85,25'},${Math.random() * .16})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 18 + 2, 1);
    }
    // floral rosettes
    ctx.strokeStyle = 'rgba(255,248,225,.35)'; ctx.lineWidth = 1;
    for (let y = 18; y < h; y += 46) {
      for (let x = (y / 46) % 2 ? 40 : 17; x < w; x += 46) {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 5, 2.4, a, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    // inner heart outline
    ctx.strokeStyle = 'rgba(255,250,232,.85)'; ctx.lineWidth = 1.5;
    ctx.stroke(heartPath(w, h, .9));
    // instruction: small text straight on the foil (no panel), with a soft light glow for legibility
    const cx = w / 2, cy = h * .4;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 249, 228, .95)'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#8E2238';
    ctx.font = '16px serif'; ctx.fillText('♥', cx, cy - 26);
    ctx.fillStyle = '#4a3212';
    ctx.font = `700 ${w < 340 ? 13 : 14}px Lato, system-ui, sans-serif`;
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '3px';
    ctx.fillText('SCRATCH HERE', cx, cy);
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    ctx.fillStyle = '#3f2a0e';
    ctx.font = `italic 600 ${w < 340 ? 15 : 16}px 'Cormorant Garamond', Georgia, serif`;
    ctx.fillText('to discover the happy couple', cx, cy + 22);
    // little swipe hint
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 250, 232, .9)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) ctx[i ? 'lineTo' : 'moveTo'](cx - 30 + i * 10, cy + 46 + (i % 2 ? -5 : 5));
    ctx.stroke();

    // pre-compute sample points inside the heart, so progress ignores the clipped corners
    const shape = heartPath(w, h), step = Math.max(4, Math.round(6 * dpr));
    samples = [];
    for (let y = 0; y < canvas.height; y += step)
      for (let x = 0; x < canvas.width; x += step)
        if (ctx.isPointInPath(shape, x, y)) samples.push((y * canvas.width + x) * 4 + 3);
    scratch.classList.add('ready');
  }

  function pointAt(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function scratchLine(a, b) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(34, cw * .1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function scratchedFraction() {
    if (!samples.length) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    for (const i of samples) if (data[i] < 40) clear++;
    return clear / samples.length;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (revealed) return;
    drawing = true; last = pointAt(e);
    canvas.setPointerCapture(e.pointerId);
    scratchLine(last, { x: last.x + .1, y: last.y + .1 });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || revealed) return;
    const p = pointAt(e); scratchLine(last, p); last = p;
    if (++moves % 12 === 0 && scratchedFraction() > SCRATCH_THRESHOLD) reveal();
  });
  const endDraw = () => {
    if (!drawing) return;
    drawing = false;
    if (!revealed && scratchedFraction() > SCRATCH_THRESHOLD) reveal();
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  function burst() {
    const box = $('#burst');
    box.innerHTML = '';
    if (reduced) return;
    const glyphs = ['♥', '♥', '✦', '✧', '•'];
    const colors = ['#8E2238', '#C66B78', '#B8893B', '#D8B970', '#e7a3ad'];
    for (let i = 0; i < 34; i++) {
      const s = document.createElement('i');
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 170;
      s.textContent = glyphs[i % glyphs.length];
      s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 40}px;--r:${(Math.random() - .5) * 120}deg;` +
        `color:${colors[i % colors.length]};font-size:${10 + Math.random() * 16}px;animation-delay:${Math.random() * .25}s`;
      box.appendChild(s);
    }
    setTimeout(() => { box.innerHTML = ''; }, 2200);
  }

  function reveal() {
    if (revealed) return;
    revealed = true; drawing = false;
    scratch.classList.add('done');
    content.setAttribute('aria-hidden', 'false');
    $('#scratch-status').textContent = 'Revealed: Priya and Naveen. Two hearts. One beautiful beginning. Forever starts here.';
    burst();
    fallbackBtn.classList.add('is-hidden');
    ctaCelebrations.classList.remove('is-hidden');
    after.hidden = false;
    $$('[data-rail="s3"], [data-rail="s4"]').forEach((a) => a.classList.remove('is-off'));
  }
  fallbackBtn.addEventListener('click', reveal);
  ctaCelebrations.addEventListener('click', () => glideTo($('#s3'), 1300));
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => glideTo($('#' + b.dataset.goto), 1300)));

  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(paintFoil);
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!revealed && Math.abs(scratch.clientWidth - cw) > 2) paintFoil(); }, 200);
  });

  /* ---------------- 5. screen 4 — untie the ribbon ---------------- */
  const gift = $('#gift');
  const ribbonBtn = $('#ribbon-btn');
  const details = $('#reception-details');
  let untied = false, dragStart = null;

  function untie() {
    if (untied) return;
    untied = true;
    gift.classList.add('untied');
    ribbonBtn.setAttribute('aria-expanded', 'true');
    ribbonBtn.setAttribute('tabindex', '-1');
    setTimeout(() => {
      details.hidden = false;
      requestAnimationFrame(() => details.classList.add('open'));
      // wait for the card's text + heart animation (~3.2s after untying) before gliding on
      setTimeout(() => glideTo(details.getBoundingClientRect().top + scrollY - 90, 1300), reduced ? 0 : 2600);
    }, reduced ? 0 : 750);
  }
  ribbonBtn.addEventListener('click', untie);
  // swipe/pull the ribbon also unties it
  ribbonBtn.addEventListener('pointerdown', (e) => { dragStart = { x: e.clientX, y: e.clientY }; });
  ribbonBtn.addEventListener('pointermove', (e) => {
    if (!dragStart || untied) return;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 36) untie();
  });
  addEventListener('pointerup', () => { dragStart = null; });

  /* ---------------- 6. rail + reveal-on-scroll ---------------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  const observeReveals = () => $$('.reveal:not(.in)').forEach((el) => io.observe(el));
  observeReveals();

  const railLinks = $$('[data-rail]');
  const railIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      railLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.rail === en.target.id));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  ['s1', 's2', 's3', 's4'].forEach((id) => railIO.observe($('#' + id)));
  railLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); glideTo($('#' + a.dataset.rail), 1000); }));

  /* ---------------- 7. replay ---------------- */
  $('#replay').addEventListener('click', () => {
    document.body.classList.add('resetting');
    setTimeout(() => {
      // hide everything after the scratch card again
      revealed = false; untied = false; moves = 0;
      after.hidden = true;
      scratch.classList.remove('done');
      content.setAttribute('aria-hidden', 'true');
      $('#scratch-status').textContent = '';
      fallbackBtn.classList.remove('is-hidden');
      ctaCelebrations.classList.add('is-hidden');
      $$('[data-rail="s3"], [data-rail="s4"]').forEach((a) => a.classList.add('is-off'));
      gift.classList.remove('untied');
      ribbonBtn.setAttribute('aria-expanded', 'false');
      ribbonBtn.removeAttribute('tabindex');
      details.classList.remove('open');
      details.hidden = true;
      $$('.reveal.in').forEach((el) => el.classList.remove('in'));
      paintFoil();
      scrollTo(0, 0);
      onScroll();
      observeReveals();
      playBubbles();
      document.body.classList.remove('resetting');
    }, reduced ? 0 : 450);
  });

  /* ---------------- start ---------------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  playBubbles();
  onScroll();
})();
