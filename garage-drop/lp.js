// Scroll-in animations for the Garage Drop page.
// Elements with data-a fade/slide/flip/drop in when they enter the viewport.
(() => {
  const root = document.documentElement;
  clearTimeout(window.lpSafety);
  const motion = root.classList.contains('motion');

  // Headlines: pop in one by one. Japanese and Chinese go by character; other
  // languages go by word, so that a line never breaks inside a word.
  const lang = root.lang || 'ja', byChar = /^(ja|zh)/.test(lang);
  const seg = 'Segmenter' in Intl ? new Intl.Segmenter(lang, { granularity: byChar ? 'grapheme' : 'word' }) : null;
  const split = text => !byChar && !/^th/.test(lang) ? text.split(/(\s+)/).filter(Boolean)
    : seg ? [...seg.segment(text)].map(s => s.segment) : byChar ? [...text] : [text];
  document.querySelectorAll('.split').forEach(el => {
    el.setAttribute('aria-label', el.innerText.trim().replace(/\s+/g, byChar ? '' : ' '));
    let i = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      const chars = split(node.data);
      chars.forEach(c => {
        if (!c.trim()) { frag.append(c); return; }
        const span = document.createElement('span');
        span.className = 'ch'; span.setAttribute('aria-hidden', 'true');
        span.style.setProperty('--i', i++); span.textContent = c;
        frag.append(span);
      });
      node.replaceWith(frag);
    });
  });

  // Groups: give children increasing delays.
  document.querySelectorAll('[data-stagger]').forEach(group => {
    [...group.querySelectorAll('[data-a]')].forEach((el, i) => {
      if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${i * 120}ms`);
    });
  });

  const counters = el => {
    const end = Number(el.dataset.count);
    if (!motion) return;
    const start = performance.now(), dur = 1100;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  const targets = document.querySelectorAll('[data-a], [data-count]');
  if (!motion || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in'));
  } else {
    // Some elements can't be observed directly: a fully clipped "wipe" label
    // never intersects, and gallery shots sit off-screen to the side.
    // Those are watched through their parent instead.
    const watchFor = el => (el.dataset.a === 'wipe' || el.closest('.strip')) ? el.parentElement : el;
    const waiting = new Map();
    targets.forEach(el => {
      const w = watchFor(el);
      if (!waiting.has(w)) waiting.set(w, []);
      waiting.get(w).push(el);
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        (waiting.get(entry.target) || []).forEach(el => {
          el.classList.add('in');
          if (el.dataset.count) counters(el);
        });
        io.unobserve(entry.target);
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -10% 0px' });
    waiting.forEach((_, w) => io.observe(w));
  }

  // Scroll progress bar and gentle parallax on the title art and phones.
  if (!motion) return;
  const bar = document.querySelector('.progress');
  const floaters = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--progress', max > 0 ? scrollY / max : 0);
    const narrow = innerWidth <= 870;
    floaters.forEach(el => {
      if (narrow) { el.style.translate = ''; return; }
      const r = el.getBoundingClientRect();
      const raw = (r.top + r.height / 2 - innerHeight / 2) * Number(el.dataset.parallax);
      const offset = Math.max(-30, Math.min(30, raw));
      el.style.translate = `0 ${offset.toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();
