// ---------- Preloader ----------
(function () {
  const pre = document.getElementById('preloader');
  if (!pre || matchMedia('(prefers-reduced-motion: reduce)').matches) { document.documentElement.classList.add('is-loaded'); window.__atecLoaded = true; if (pre) pre.remove(); return; }
  document.documentElement.classList.add('is-loading');
  const W = innerWidth || document.documentElement.clientWidth || 1440, H = innerHeight || document.documentElement.clientHeight || 900;
  const svg = document.getElementById('preloaderLines');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  // Build a path through points with rounded corners of radius r
  function rounded(pts, r) {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
      const d1 = Math.hypot(cx - px, cy - py) || 1, d2 = Math.hypot(nx - cx, ny - cy) || 1;
      const rr = Math.min(r, d1 / 2, d2 / 2);
      const a = [cx - (cx - px) / d1 * rr, cy - (cy - py) / d1 * rr];
      const b = [cx + (nx - cx) / d2 * rr, cy + (ny - cy) / d2 * rr];
      d += ` L ${a[0]} ${a[1]} Q ${cx} ${cy} ${b[0]} ${b[1]}`;
    }
    const l = pts[pts.length - 1];
    return d + ` L ${l[0]} ${l[1]}`;
  }
  const R = Math.min(W, H) * 0.09;
  const lines = [
    [[0, H * 0.44], [W * 0.10, H * 0.44], [W * 0.10, H * 0.14], [W * 0.38, H * 0.14], [W * 0.38, -10]],
    [[W * 0.60, -10], [W * 0.60, H * 0.19], [W * 0.90, H * 0.19], [W * 0.90, H * 0.47], [W + 10, H * 0.47]],
    [[-10, H * 0.82], [W * 0.20, H * 0.82], [W * 0.20, H + 10]],
    [[W + 10, H * 0.78], [W * 0.72, H * 0.78], [W * 0.72, H + 10]],
    [[W * 0.30, H + 10], [W * 0.30, H * 0.92], [W * 0.56, H * 0.92], [W * 0.56, H + 10]],
  ];
  lines.forEach((pts, i) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', rounded(pts, R));
    svg.appendChild(p);
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1500, delay: 120 + i * 140, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' });
  });

  // Wordmark decode
  const spans = [...document.querySelectorAll('#preloaderWord span')];
  const glyphs = 'ABCDEFGHKLMNPRSTUVXYZ0123456789/|\\_-=+*';
  const final = ['A', 'T', 'E', 'C'];
  const t0 = performance.now();
  function decode(now) {
    const t = now - t0;
    let done = true;
    spans.forEach((s, i) => {
      const start = 380 + i * 140, settle = start + 520;
      if (t < start) { s.style.opacity = 0; done = false; }
      else if (t < settle) { s.style.opacity = 1; s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)]; done = false; }
      else { s.style.opacity = 1; s.textContent = final[i]; }
    });
    if (!done) requestAnimationFrame(decode);
  }
  requestAnimationFrame(decode);

  // Opening: a pill-shaped slit grows from the centre line to reveal the page
  function openUp() {
    pre.classList.add('is-opening');
    const dur = 1400, start = performance.now();
    const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const e = easeInOut(p);
      const h = e * (H * 1.3);                 // hole height
      const m = Math.max(-R * 2, 18 - e * 220); // side margin shrinks past the edges
      const w = W - m * 2;
      const r = Math.min(h / 2, Math.max(40, (1 - e) * 220 + 40));
      const x = m, y = H / 2 - h / 2;
      const rr = Math.min(r, w / 2);
      const hole = `M ${x + rr} ${y} H ${x + w - rr} A ${rr} ${rr} 0 0 1 ${x + w} ${y + rr} V ${y + h - rr} A ${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h} H ${x + rr} A ${rr} ${rr} 0 0 1 ${x} ${y + h - rr} V ${y + rr} A ${rr} ${rr} 0 0 1 ${x + rr} ${y} Z`;
      pre.style.clipPath = `path(evenodd, "M 0 0 H ${W} V ${H} H 0 Z ${hole}")`;
      if (p < 1) requestAnimationFrame(frame);
      else { pre.classList.add('is-done'); document.documentElement.classList.remove('is-loading'); }
    }
    document.documentElement.classList.add('is-loaded');
    document.documentElement.classList.remove('is-loading');
    window.__atecLoaded = true;
    document.dispatchEvent(new Event('atec:loaded'));
    requestAnimationFrame(frame);
  }
  const minTime = new Promise(r => setTimeout(r, 2300));
  const loaded = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  Promise.all([minTime, loaded]).then(openUp);
})();

// ---------- Helpers ----------
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const onLoaded = fn => (window.__atecLoaded ? fn() : document.addEventListener('atec:loaded', fn, { once: true }));

// ---------- Smooth scroll (Lenis) ----------
let lenis = null;
if (window.Lenis && !reduced) {
  lenis = new Lenis({ duration: 1.25, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  if (!window.__atecLoaded) { lenis.stop(); onLoaded(() => lenis.start()); }
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const target = document.querySelector(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4 });
  else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}));

// ---------- Nav ----------
const nav = document.getElementById('nav');
const toggle = document.getElementById('navToggle');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('.nav__links a').forEach(a => a.addEventListener('click', () => nav.classList.remove('is-open')));

const links = [...nav.querySelectorAll('.nav__links a')].filter(a => a.getAttribute('href').startsWith('#'));
const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(s => spy.observe(s));

// ---------- Marquee ----------
// duplicate each carousel's content so it loops seamlessly
document.querySelectorAll('.marquee__track').forEach(t => { t.innerHTML += t.innerHTML; });

// ---------- Split text into masked words, staggered per line ----------
function splitText(el) {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  assignLines(el);
}
function assignLines(el) {
  let line = -1, top = null;
  el.querySelectorAll('.w').forEach(w => {
    const t = w.offsetTop;
    if (top === null || Math.abs(t - top) > 4) { line++; top = t; }
    w.firstElementChild.style.setProperty('--l', line);
  });
}
const splits = [...document.querySelectorAll('[data-split]')];
if (!reduced) {
  splits.forEach(splitText);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => splits.forEach(el => { if (!el.classList.contains('is-in')) assignLines(el); }));
}

// ---------- Scroll-triggered reveals ----------
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  });
}, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal, .wipe, .collage, .contact-end, .frame--solo, [data-split]:not([data-hero])').forEach(el => io.observe(el));

// cards are fully clipped until revealed, so watch their grid instead of the cards themselves
const gridIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll('.unfold').forEach(c => c.classList.add('is-in'));
    gridIO.unobserve(e.target);
  });
}, { threshold: 0.18 });
document.querySelectorAll('.photo-cards').forEach(g => gridIO.observe(g));

// hero headline waits for the preloader to open
const heroTitle = document.querySelector('[data-hero]');
// order after the preloader: background fades in, then the headline, sub-heading, buttons and badges (CSS delays)
if (heroTitle) onLoaded(() => setTimeout(() => heroTitle.classList.add('is-in'), heroTitle.closest('.build') ? 650 : 250));

// once a card has unfolded, drop the clip so its hover shadow shows
document.querySelectorAll('.unfold').forEach(card => {
  card.addEventListener('transitionend', e => { if (e.propertyName === 'clip-path' && e.target === card) card.classList.add('is-done'); });
});

// ---------- Counters ----------
const counters = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    counters.unobserve(e.target);
    const el = e.target, end = +el.dataset.count;
    if (reduced) { el.textContent = end.toLocaleString('en-US'); return; }
    const dur = 2200, t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.4 });
document.querySelectorAll('[data-count]').forEach(el => counters.observe(el));

// ---------- Parallax ----------
const heroBg = document.querySelector('.hero__bg');
const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
if (!reduced) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY, vh = innerHeight;
    if (heroBg && y < vh * 1.2) heroBg.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    parallaxEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const offset = (r.top + r.height / 2 - vh / 2) / vh;   // -0.5 .. 0.5 around centre
      el.style.transform = `translate3d(0, ${offset * -46}px, 0)`;
    });
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

document.getElementById('year').textContent = new Date().getFullYear();

// ---------- About timeline ----------
const tl = document.querySelector('[data-timeline]');
if (tl) {
  const fill = tl.querySelector('.timeline__fill');
  const items = [...tl.querySelectorAll('.tl-item')];
  const frames = [...tl.querySelectorAll('.frame')];

  // fit each frame outline to its box; the navy run is a short dash on that outline
  const sizeFrame = f => {
    const w = f.offsetWidth, h = f.offsetHeight;
    if (!w || !h) return;
    f.querySelector('.frame__svg').setAttribute('viewBox', `0 0 ${w} ${h}`);
    f.querySelectorAll('rect').forEach(r => {
      r.setAttribute('x', 0.5); r.setAttribute('y', 0.5);
      r.setAttribute('width', w - 1); r.setAttribute('height', h - 1);
    });
    const per = 2 * (w + h - 2);
    const len = Math.min(150, per * 0.12);
    f.querySelector('.frame__run').style.strokeDasharray = `${len} ${per - len}`;
    f._per = per;
  };
  frames.forEach(sizeFrame);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(entries => entries.forEach(e => sizeFrame(e.target)));
    frames.forEach(f => ro.observe(f));
  }

  const update = () => {
    const vh = innerHeight, r = tl.getBoundingClientRect();
    // the line's head sits 60% down the screen
    const p = reduced ? 1 : Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
    fill.style.transform = `scaleY(${p})`;
    const headY = r.top + p * r.height;
    items.forEach(it => {
      const d = it.querySelector('.tl-item__dot').getBoundingClientRect();
      it.classList.toggle('is-active', reduced || headY >= d.top + d.height / 2);
    });
  };
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }, { passive: true });
  addEventListener('resize', update);
  update();
}

// ---------- Scroll-to-build hero ----------
const build = document.querySelector('[data-build]');
if (build) {
  const scrub = build.querySelector('.build__scrub');
  const loopStart = build.querySelector('.build__loop--start');
  const loopEnd = build.querySelector('.build__loop--end');
  const poster = build.querySelector('.build__poster');
  const steps = [...build.querySelectorAll('.build-step')];

  if (reduced) {
    build.classList.add('is-static');
    poster.src = 'assets/build-end.jpg';
    steps.forEach((s, i) => s.classList.toggle('is-active', i === 0));
  } else {
    let current = 0, running = false, state = '';
    const play = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    // big high-resolution screens get the 4K masters, everything else the lighter 1080p cut
    const conn = navigator.connection || {};
    const want4k = innerWidth * (window.devicePixelRatio || 1) > 2300 && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || '');
    // hold the clips in memory so every frame can be reached instantly, whatever the host supports
    [scrub, loopStart, loopEnd].forEach(v => {
      let url = v.getAttribute('src');
      if (want4k) url = url.replace(/\.mp4$/, '-4k.mp4');
      fetch(url).then(r => r.blob()).then(b => {
        const wasPlaying = !v.paused;
        v.src = URL.createObjectURL(b);
        v.load();
        if (wasPlaying) play(v);
      }).catch(() => {});
    });
    const progress = () => {
      const r = build.getBoundingClientRect();
      const total = r.height - innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };
    const apply = p => {
      const step = p < 0.3 ? 0 : p < 0.72 ? 1 : 2;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === step));
      // idle loops at both ends keep the scene moving
      const next = p < 0.006 ? 'start' : p > 0.992 ? 'end' : 'mid';
      if (next !== state) {
        state = next;
        build.classList.toggle('is-start', next === 'start');
        build.classList.toggle('is-end', next === 'end');
        if (next === 'start') play(loopStart); else loopStart.pause();
        if (next === 'end') play(loopEnd); else loopEnd.pause();
      }
    };
    const tick = () => {
      if (!running) return;
      const target = progress();
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.0005) current = target;
      apply(current);
      const d = scrub.duration;
      if (d && isFinite(d) && !scrub.seeking) {
        // the build plays between 4% and 97% of the scroll
        const t = Math.min(d - 0.05, Math.max(0, (current - 0.04) / 0.93) * d);
        if (Math.abs(scrub.currentTime - t) > 0.03) scrub.currentTime = t;
      }
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(entries => {
      const on = entries[0].isIntersecting;
      if (on && !running) { running = true; requestAnimationFrame(tick); }
      else if (!on) { running = false; loopStart.pause(); loopEnd.pause(); state = ''; }
    }).observe(build);
    apply(progress());
  }
}

// ---------- Frame lines: a navy dash runs around every photo frame, all the time ----------
const allFrames = [...document.querySelectorAll('.frame')];
if (allFrames.length) {
  const fitFrame = f => {
    const svg = f.querySelector('.frame__svg');
    const box = svg.getBoundingClientRect();
    const w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    f.querySelectorAll('rect').forEach(r => { r.setAttribute('x', 0.5); r.setAttribute('y', 0.5); r.setAttribute('width', w - 1); r.setAttribute('height', h - 1); });
    const per = 2 * (w + h - 2), len = Math.min(170, per * 0.12);
    f.querySelector('.frame__run').style.strokeDasharray = `${len} ${per - len}`;
    f._per = per;
  };
  allFrames.forEach(fitFrame);
  addEventListener('load', () => allFrames.forEach(fitFrame));
  if (window.ResizeObserver) { const ro = new ResizeObserver(es => es.forEach(e => fitFrame(e.target))); allFrames.forEach(f => ro.observe(f)); }
  if (reduced) {
    allFrames.forEach(f => { f.querySelector('.frame__run').style.strokeDashoffset = 0; });
  } else {
    const SPEED = 190; // px per second along the frame
    const loop = now => {
      const vh = innerHeight;
      allFrames.forEach((f, i) => {
        if (!f._per) return;
        const r = f.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) return;
        f.querySelector('.frame__run').style.strokeDashoffset = -(((now / 1000) * SPEED + i * 420) % f._per);
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// ---------- Rotating reviews: the active bar fills, then the next review comes in ----------
document.querySelectorAll('[data-reviews]').forEach(box => {
  const slides = [...box.querySelectorAll('.review')];
  const dots = [...box.querySelectorAll('.reviews__dot')];
  let current = 0;
  const show = n => {
    current = (n + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === current));
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === current); d.setAttribute('aria-current', k === current ? 'true' : 'false'); });
  };
  dots.forEach((d, k) => {
    d.addEventListener('click', () => show(k));
    d.querySelector('span').addEventListener('animationend', () => { if (d.classList.contains('is-active')) show(current + 1); });
  });
  show(0);
});

// ---------- Enquiry forms: open an email to the new inbox, with the old inbox copied in ----------
const ENQUIRY_TO = 'enquiry@atecengrg.com';
const ENQUIRY_CC = 'atec.engrg@hotmail.com';
document.querySelectorAll('form[data-enquiry]').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const lines = [];
    form.querySelectorAll('input, select, textarea').forEach(el => {
      const value = (el.value || '').trim();
      if (!value) return;
      const label = el.id && form.querySelector(`label[for="${el.id}"]`);
      lines.push(`${label ? label.textContent.trim() : (el.name || el.id || 'Field')}: ${value}`);
    });
    const nameField = form.querySelector('#c-name, #f-name');
    const name = nameField ? nameField.value.trim() : '';
    const subject = `Manpower enquiry${name ? ' from ' + name : ''}`;
    const body = lines.join('\n') + '\n\nSent from the ATEC website';
    window.location.href = `mailto:${ENQUIRY_TO}?cc=${encodeURIComponent(ENQUIRY_CC)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const btn = form.querySelector('button[type="submit"]');
    if (btn && btn.firstChild && btn.firstChild.nodeType === 3) btn.firstChild.textContent = 'Opening your email app… ';
  });
});
