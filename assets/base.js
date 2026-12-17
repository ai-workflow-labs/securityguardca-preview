/* Menu, quote form checks, small entrances. No libraries. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const burger = $('.burger'), nav = $('#mainnav');
  const closeNav = () => { if (!burger) return; burger.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); document.documentElement.style.overflow = ''; };
  if (burger) burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', open); nav.classList.toggle('open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
  });
  $$('.has-sub>button').forEach(b => b.addEventListener('click', () => {
    const li = b.parentElement, open = !li.classList.contains('open');
    $$('.has-sub').forEach(x => { x.classList.remove('open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
    li.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeNav(); $$('.has-sub.open').forEach(x => x.classList.remove('open')); document.activeElement.blur(); } });
  document.addEventListener('click', e => { if (e.target.closest('.nav a')) closeNav(); if (!e.target.closest('.has-sub')) $$('.has-sub.open').forEach(x => x.classList.remove('open')); });

  const messages = { name: 'Please enter your name.', phone: 'Enter a phone number with at least 10 digits.', email: 'Enter an email like name@company.com.', area: 'Choose where the site is.', service: 'Choose a service.' };
  const check = el => {
    const v = el.value.trim();
    let ok = !!v;
    if (ok && el.name === 'phone') ok = v.replace(/\D/g, '').length >= 10;
    if (ok && el.name === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const field = el.closest('.field');
    field.classList.toggle('bad', !ok);
    el.setAttribute('aria-invalid', !ok);
    const err = $('.err', field);
    err.textContent = ok ? '' : messages[el.name];
    if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', err.id);
    return ok;
  };
  $$('.qform').forEach(form => {
    const inputs = $$('input,select', form);
    inputs.forEach(i => {
      i.addEventListener('blur', () => { if (i.value) check(i); });
      i.addEventListener('input', () => { if (i.closest('.field').classList.contains('bad')) check(i); });
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = inputs.filter(i => !check(i));
      if (bad.length) { bad[0].focus(); return; }
      $('.done', form).hidden = false;
      $('.submit', form).disabled = true;
      $('.submit', form).textContent = 'Sent';
    });
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(el => io.observe(el));
  } else $$('.rv').forEach(el => el.classList.add('in'));

  // the phone action bar steps aside while a quote form is on screen
  const bar = $('.mobilebar');
  if (bar && 'IntersectionObserver' in window) {
    const seen = new Set();
    const o = new IntersectionObserver(es => { es.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target)); bar.classList.toggle('away', seen.size > 0); }, { threshold: .15 });
    $$('.qform').forEach(f => o.observe(f));
  }

  // the hero film: the live site's own video, muted; pauses off screen and on request
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.film').forEach(box => {
    const video = $('video', box), btn = $('.vpause', box);
    if (!video || calm || (navigator.connection && navigator.connection.saveData)) return;
    let stopped = false;
    video.src = innerWidth < 761 ? video.dataset.srcSmall : video.dataset.src;
    video.addEventListener('playing', () => { video.classList.add('playing'); btn.hidden = false; });
    video.addEventListener('timeupdate', () => box.classList.toggle('intro', video.currentTime < 5));
    video.play().catch(() => {});
    btn.addEventListener('click', () => {
      stopped = !stopped;
      stopped ? video.pause() : video.play().catch(() => {});
      btn.setAttribute('aria-pressed', stopped);
      btn.textContent = stopped ? 'Play video' : 'Pause video';
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => { if (!stopped) x.isIntersecting ? video.play().catch(() => {}) : video.pause(); })).observe(video);
  });
})();
