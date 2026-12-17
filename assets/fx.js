/* Depth effects shared by the designs. Everything is visible and still without this file.
   data-lift  a picture stands up from a tilt as it arrives      data-turn  cards swing in once
   data-fan   cards spread like a hand once                      data-path  a line draws with the scroll
   data-tilt / .tilt  follows the pointer                        .u-book .u-drum .u-flow  pinned 3D stages */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  $$('.mq-pause').forEach(b => b.addEventListener('click', () => {
    const on = !b.closest('section').classList.toggle('paused');
    b.setAttribute('aria-pressed', !on);
    b.textContent = on ? 'Pause motion' : 'Play motion';
  }));

  /* ---- pinned 3D stages (large screens only; scene3d.js decides) ---- */
  if (window.Scene3D) {
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // pages of a book: the page you have read turns away to the left
    $$('.s3d.u-book').forEach(sec => window.Scene3D(sec, {
      render(p, slides) {
        slides.forEach((slide, i) => {
          const card = slide.firstElementChild, t = clamp(p - i, -3, 1);
          slide.style.zIndex = slides.length - i;
          if (t <= 0) {
            const k = Math.min(-t, 3);
            card.style.transform = `translate3d(${(k * 14).toFixed(1)}px,0,${(-k * 40).toFixed(1)}px)`;
            card.style.opacity = k > 2.4 ? 0 : 1;
          } else {
            card.style.transform = `rotateY(${(-t * 112).toFixed(2)}deg)`;
            card.style.opacity = t > .72 ? Math.max(0, 1 - (t - .72) / .2).toFixed(3) : 1;
          }
        });
      },
    }));

    // a drum: the cards sit round a horizontal cylinder and roll upwards
    $$('.s3d.u-drum').forEach(sec => window.Scene3D(sec, {
      render(p, slides, stage) {
        const h = slides[0].offsetHeight || stage.offsetHeight * .7;
        const step = 52, r = h / 2 / Math.tan(step * Math.PI / 360) + 30;
        slides.forEach((slide, i) => {
          const card = slide.firstElementChild, a = (p - i) * step, d = Math.abs(p - i);
          slide.style.zIndex = 100 - Math.round(d * 10);
          card.style.transform = `translateZ(${-r}px) rotateX(${clamp(a, -150, 150).toFixed(2)}deg) translateZ(${r}px)`;
          card.style.opacity = d > 1.6 ? 0 : Math.max(0, 1 - d * .62).toFixed(3);
        });
      },
    }));

    // coverflow of properties
    $$('.s3d.u-flow').forEach(sec => window.Scene3D(sec, {
      render(p, slides) {
        const w = slides[0].firstElementChild.offsetWidth || 360;
        slides.forEach((slide, i) => {
          const card = slide.firstElementChild, d = i - p, a = Math.abs(d), s = Math.sign(d);
          const x = s * (Math.min(a, 1) * w * .82 + Math.max(0, a - 1) * w * .44);
          slide.style.zIndex = 100 - Math.round(a * 10);
          card.style.transform = `translate3d(${x.toFixed(1)}px,0,${(-Math.min(a, 1) * 190 - Math.max(0, a - 1) * 60).toFixed(1)}px) rotateY(${(-clamp(d, -1, 1) * 40).toFixed(2)}deg)`;
          card.style.opacity = a > 3.4 ? 0 : Math.max(.16, 1 - Math.max(0, a - .2) * .26).toFixed(3);
        });
      },
    }));
  }

  if (fine && !calm) $$('[data-tilt], .tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transition = 'transform .12s ease-out';
      el.style.transform = `perspective(1100px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .5s ease-out'; el.style.transform = ''; });
  });

  /* ---- five steps: scrolling draws the line, and each step lights as the line reaches it ---- */
  if (!calm) $$('.u-path').forEach(box => {
    const sec = box.closest('section'), wrap = box.closest('.wrap');
    const clip = box.querySelector('clipPath rect'), line = box.querySelector('.ink'), walker = box.querySelector('.u-walker'), steps = $$('li', box);
    const wide = matchMedia('(min-width: 901px)'), tall = matchMedia('(min-width: 901px) and (min-height: 560px)');
    const long = line.getTotalLength(), points = Array.from({ length: 241 }, (_, i) => line.getPointAtLength(long * i / 240));
    const heightAt = x => {
      const j = Math.max(1, points.findIndex(p => p.x >= x)), a = points[j - 1], b = points[j] || a;
      return a.y + (b.y - a.y) * Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x || 1)));
    };
    const limit = v => Math.min(1, Math.max(0, v));
    let target = 0, shown = 0, frame = 0;
    box.classList.add('run');

    function paint() {
      shown += (target - shown) * .14;
      if (Math.abs(target - shown) < .001) shown = target;
      if (wide.matches) {
        const x = shown * 1000;
        clip.setAttribute('width', x.toFixed(1));
        walker.style.transform = `translate(${(shown * box.clientWidth).toFixed(1)}px, ${heightAt(x).toFixed(1)}px)`;
        walker.style.opacity = shown > .004 && shown < .996 ? 1 : 0;
        steps.forEach((li, i) => li.classList.toggle('on', x >= 88 + 200 * i));
      }
      frame = shown !== target ? requestAnimationFrame(paint) : 0;
    }
    function read() {
      const vh = innerHeight;
      if (!wide.matches) {                       // phone: a step lights when it is well inside the screen
        steps.forEach((li, i) => {
          const on = li.getBoundingClientRect().top < vh * .74;
          li.classList.toggle('on', on);
          if (i) steps[i - 1].classList.toggle('done', on);
        });
        return;
      }
      if (sec.classList.contains('pin')) {
        const head = parseFloat(getComputedStyle(wrap).top) || 0, lead = vh * .35, top = sec.getBoundingClientRect().top;
        target = limit((lead - top) / (lead - head + (sec.offsetHeight - wrap.offsetHeight) * .86));
      } else target = limit((vh * .85 - box.getBoundingClientRect().top) / (vh * .5));
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function fit() {
      sec.classList.toggle('pin', tall.matches);
      read();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }
    tall.addEventListener('change', fit);
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', read);
    fit();
    shown = target; paint();
  });

  if (calm || !window.gsap || !window.ScrollTrigger) return;
  const { gsap } = window;

  $$('[data-lift]').forEach(el => gsap.fromTo(el,
    { rotateX: 26, scale: .9, y: 50, transformPerspective: 1300, transformOrigin: '50% 100%' },
    { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 34%', scrub: .6 } }));

  $$('[data-turn]').forEach(el => gsap.from(el.children, {
    rotateY: -42, y: 40, opacity: 0, transformOrigin: '0% 50%', duration: .9, ease: 'power3.out', stagger: .07,
    clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 84%', once: true },
  }));

  $$('[data-fan]').forEach(el => {
    const cards = [...el.children], mid = (cards.length - 1) / 2;
    gsap.from(cards, {
      x: i => (innerWidth > 900 ? (mid - i) * cards[0].offsetWidth * .82 : 0), rotate: i => (innerWidth > 900 ? (i - mid) * 7 : 0), y: 60, opacity: 0,
      duration: 1.1, ease: 'power3.out', stagger: .05, clearProps: 'transform,opacity',
      scrollTrigger: { trigger: el, start: 'top 82%', once: true },
    });
  });

  /* client tiles arrive one after another */
  $$('.u-logos').forEach(el => gsap.from(el.children, {
    y: 36, opacity: 0, scale: .92, duration: .7, ease: 'back.out(1.5)', stagger: .07, clearProps: 'transform,opacity',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
  }));

  $$('[data-rise-words]').forEach(el => gsap.from($$('.pill-img', el), {
    clipPath: 'inset(0% 50% 0% 50% round 99px)', duration: .9, ease: 'power3.inOut', stagger: .14, clearProps: 'clipPath',
    scrollTrigger: { trigger: el, start: 'top 82%', once: true },
  }));
})();
