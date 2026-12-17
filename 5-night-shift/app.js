/* follows the reader's own scrolling; nothing is locked or slowed */
(() => {
  const night = document.querySelector('.night');
  const chapters = [...document.querySelectorAll('.chapter')];
  const shots = [...document.querySelectorAll('.shots img')];
  const logs = [...document.querySelectorAll('.log li')];
  const time = document.querySelector('.clock span'), fill = document.querySelector('.clock i');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minutes = t => { const [h, m] = t.split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + m; };
  const label = v => `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  let shown = minutes('18:00'), current = -1, raf = 0;

  const tick = to => {
    cancelAnimationFrame(raf);
    if (calm || document.hidden) { shown = to; time.textContent = label(to); return; }
    const from = shown, start = performance.now();
    const step = now => {
      const k = Math.min(1, (now - start) / 500);
      shown = from + (to - from) * (1 - Math.pow(1 - k, 3));
      time.textContent = label(Math.round(shown));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const go = i => {
    if (i === current) return;
    current = i;
    chapters.forEach((c, n) => c.classList.toggle('on', n === i));
    shots.forEach((s, n) => s.classList.toggle('on', n === i));
    // newest entry on top, the last four stay visible
    logs.forEach((l, n) => { l.classList.toggle('on', n <= i && n > i - 4); l.style.order = i - n; });
    fill.style.setProperty('--p', i / (chapters.length - 1));
    night.dataset.tone = i >= 6 ? 'dawn' : i >= 4 ? 'late' : 'night';
    tick(minutes(chapters[i].dataset.time));
  };

  let queued = false;
  const read = () => {
    queued = false;
    const mid = innerHeight * .52;
    let best = 0, dist = Infinity;
    chapters.forEach((c, i) => {
      const r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    go(best);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(read); } }, { passive: true });
  addEventListener('resize', read);
  read();
})();
