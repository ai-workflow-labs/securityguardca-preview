/* Scroll-story motion shared by all designs. GSAP + SplitText + Lenis.
   Everything is visible without this file; motion is only added on top.
   data-split  headline rises line by line      data-rise   children rise one after another
   data-clip   picture opens from the bottom    data-scene  picture grows to full as it arrives
   data-drift  picture moves slower than page   data-ink    sentence darkens as you reach it
   data-draw   line draws with the scroll       data-slide  big words move sideways with the scroll
   data-story  pinned picture + scrolling steps data-stack  cards that settle behind each other */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  const head = $('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* pinned story: works with plain observers, no library needed */
  $$('[data-story]').forEach(story => {
    const steps = $$('.story-step', story), shots = $$('.story-shot', story), bar = $('.story-bar', story), label = $('.story-label', story);
    const go = i => {
      steps.forEach((s, n) => s.classList.toggle('on', n === i));
      shots.forEach((s, n) => s.classList.toggle('on', n === i));
      if (bar) bar.style.setProperty('--p', (i + 1) / steps.length);
      if (label) label.textContent = steps[i].dataset.label || '';
      story.dispatchEvent(new CustomEvent('story', { detail: i }));
    };
    story.classList.add('ready');
    go(0);
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) go(steps.indexOf(x.target)); }), { rootMargin: '-48% 0px -48% 0px' });
    steps.forEach(s => io.observe(s));
  });

  if (calm || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);
  root.classList.add('moving');

  /* soft wheel scrolling on mouse devices; touch, keys and scrollbar stay native */
  let lenis;
  if (Lenis && fine) {
    lenis = new Lenis({ lerp: .11, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    root.style.scrollBehavior = 'auto';
    const nav = $('#mainnav'); if (nav) nav.setAttribute('data-lenis-prevent', '');
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const to = $(a.getAttribute('href'));
      if (!to) return;
      e.preventDefault();
      lenis.scrollTo(to, { offset: -(head ? head.offsetHeight : 0), duration: 1.2 });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  }

  const once = (trigger, start = 'top 86%') => ({ trigger, start, once: true });

  if (SplitText) $$('[data-split]').forEach(el => SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
    onSplit: s => gsap.from(s.lines, { yPercent: 112, duration: 1, ease: 'power4.out', stagger: .09, scrollTrigger: once(el) }),
  }));

  $$('[data-rise]').forEach(el => gsap.from(el.children, { y: 44, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .08, clearProps: 'all', scrollTrigger: once(el) }));

  $$('[data-clip]').forEach(el => {
    const img = $('img', el);
    const tl = gsap.timeline({ scrollTrigger: once(el, 'top 84%') });
    tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'power4.inOut', clearProps: 'clipPath' });
    if (img) tl.from(img, { scale: 1.28, duration: 1.5, ease: 'power3.out', clearProps: 'transform' }, 0);
  });

  $$('[data-scene]').forEach(el => {
    const img = $('img, video', el);
    const inset = innerWidth < 760 ? '5% 4% 5% 4%' : '10% 9% 10% 9%';
    gsap.fromTo(el, { clipPath: `inset(${inset} round 28px)` }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 18%', scrub: .7 } });
    if (img) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 40%', scrub: .7 } });
  });

  $$('[data-drift]').forEach(el => {
    const d = parseFloat(el.dataset.drift) || 8;
    gsap.fromTo(el, { yPercent: -d }, { yPercent: d, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: .8 } });
  });

  if (SplitText) $$('[data-ink]').forEach(el => SplitText.create(el, {
    type: 'words', autoSplit: true,
    onSplit: s => gsap.fromTo(s.words, { opacity: .16 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: el, start: 'top 88%', end: 'bottom 58%', scrub: .5 } }),
  }));

  $$('[data-draw]').forEach(el => {
    const axis = el.dataset.draw === 'y' ? 'scaleY' : 'scaleX';
    gsap.fromTo(el, { [axis]: 0 }, { [axis]: 1, ease: 'none', transformOrigin: 'left top', scrollTrigger: { trigger: el.parentElement, start: 'top 80%', end: 'bottom 55%', scrub: .6 } });
  });

  $$('[data-slide]').forEach(el => {
    const d = parseFloat(el.dataset.slide) || 10;
    gsap.fromTo(el, { xPercent: d > 0 ? 0 : d }, { xPercent: d > 0 ? -d : 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: .8 } });
  });

  $$('[data-stack]').forEach(stack => {
    const cards = [...stack.children];
    cards.slice(0, -1).forEach((card, i) => gsap.fromTo(card.firstElementChild, { scale: 1, filter: 'brightness(1)' }, {
      scale: .9 + i * .008, filter: 'brightness(.5)', ease: 'none', transformOrigin: '50% 0%',
      scrollTrigger: { trigger: cards[i + 1], start: 'top 80%', end: 'top 20%', scrub: .5 },
    }));
  });

  /* footer slides out from under the page */
  const under = $('.foot-in');
  if (under) gsap.from(under, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  const thread = $('.thread');
  if (thread) gsap.to(thread, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  if (fine) $$('.btn').forEach(b => {
    const x = gsap.quickTo(b, 'x', { duration: .4, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .4, ease: 'power3' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .16); y((e.clientY - r.top - r.height / 2) * .28); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });

  // lazy pictures change the page height after triggers are measured
  let timer;
  const refresh = () => { clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 150); };
  $$('img[loading=lazy]').forEach(i => { if (!i.complete) i.addEventListener('load', refresh, { once: true }); });
  if (document.fonts) document.fonts.ready.then(refresh);
})();
