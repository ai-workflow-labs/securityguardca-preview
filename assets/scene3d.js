/* Calm scroll-driven 3D, shared by the designs.
   The page scrolls normally; a sticky stage only reads how far you are.
   Without this file (or on a phone, or with reduced motion) every section is a plain list with its pictures. */
(() => {
  const roomy = matchMedia('(min-width: 901px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  /* rests on each step while it is read, moves between steps */
  const settle = v => { const i = Math.floor(v); return i + smooth(clamp((v - i - .16) / .68, 0, 1)); };

  window.Scene3D = (section, opts) => {
    const stage = section.querySelector('.s3d-stage');
    const slides = [...section.querySelectorAll('.s3d-slide')];
    const n = slides.length;
    let on = false, start = 0, span = 1, target = 0, cur = 0, raf = 0, last = 0, seen = true, step = -1, rail;

    section.style.setProperty('--steps', n);

    const mark = i => {
      if (i === step) return;
      step = i;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      if (rail) [...rail.children].forEach((r, k) => r.classList.toggle('on', k === i));
      if (opts.step) opts.step(i, slides);
    };
    const draw = () => { opts.render(cur, slides, stage); mark(clamp(Math.round(cur), 0, n - 1)); };
    const head = () => { const h = document.querySelector('.site-head'); return h ? h.offsetHeight : 0; };
    const read = () => { target = settle(clamp((scrollY - start) / span, 0, 1) * (n - 1)); };
    const measure = () => {
      if (!on) return;
      start = section.getBoundingClientRect().top + scrollY - head() + (stage.offsetTop || 0) * 0;
      span = Math.max(1, section.offsetHeight - stage.offsetHeight);
      read();
    };

    const frame = now => {
      const dt = Math.min(64, now - last || 16);
      last = now;
      if (Math.abs(target - cur) > 1.5) cur = target - Math.sign(target - cur) * 1.5; // a jump does not drag behind
      cur += (target - cur) * (1 - Math.exp(-dt / 110));
      if (Math.abs(target - cur) < .0008) cur = target;
      draw();
      raf = cur !== target && seen ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (on && !raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const onScroll = () => { if (!on) return; read(); kick(); };

    const enable = () => {
      on = roomy.matches;
      section.classList.toggle('is3d', on);
      if (on) {
        if (!rail && opts.rail !== false) {
          rail = document.createElement('ul');
          rail.className = 's3d-rail';
          rail.setAttribute('aria-hidden', 'true');
          slides.forEach(s => {
            const li = document.createElement('li');
            li.textContent = s.dataset.label || s.querySelector('h3').textContent;
            rail.appendChild(li);
          });
          (stage.querySelector('[data-rail]') || stage).appendChild(rail);
        }
        slides.forEach(s => s.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decode && i.decode().catch(() => {}); }));
        measure(); cur = target; step = -1; draw();
      } else {
        cancelAnimationFrame(raf); raf = 0;
        slides.forEach(s => { s.classList.remove('on'); s.removeAttribute('style'); s.querySelectorAll('[style]').forEach(el => { if (el.tagName !== 'IMG') el.removeAttribute('style'); }); });
        if (opts.reset) opts.reset(slides, stage);
      }
    };

    /* pictures start loading a screen early, so nothing pops in */
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      slides.forEach(s => s.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decode && i.decode().catch(() => {}); }));
      io.disconnect();
    }, { rootMargin: '150% 0px' }).observe(section);

    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) { measure(); kick(); } }, { rootMargin: '20% 0px' }).observe(section);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { measure(); if (on) { cur = target; draw(); } });
    roomy.addEventListener('change', enable);
    new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
    /* keyboard: focusing something in a hidden step brings that step into view */
    slides.forEach((s, k) => s.addEventListener('focusin', () => { if (on && k !== step) scrollTo({ top: start + span * k / (n - 1), behavior: 'auto' }); }));
    enable();
    return { refresh: () => { measure(); kick(); } };
  };
})();
