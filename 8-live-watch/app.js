(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* one site in four layers: each new layer settles on the stack, the report then turns to face you */
  const section = $('.layers');
  let gap = 90;
  const measure = () => { const f = section.querySelector('figure'); gap = f ? f.offsetWidth * .15 : 90; };
  addEventListener('resize', measure);
  measure();
  Scene3D(section, {
    render(p, slides) {
      const last = slides.length - 1, face = clamp(p - (last - 1)), middle = Math.min(p, last) / 2;
      slides.forEach((slide, i) => {
        const card = slide.firstElementChild, shade = card.lastElementChild, t = p - i;
        card.style.visibility = t <= -1 ? 'hidden' : 'visible';
        if (t <= -1) return;
        const coming = clamp(-t), flat = i === last ? face : 0, z = (i - middle) * gap + coming * gap * 2.4;
        card.style.transform = `rotateX(${(54 * (1 - flat)).toFixed(2)}deg) rotateZ(${(-34 * (1 - flat)).toFixed(2)}deg) translateZ(${(z * (1 - flat)).toFixed(1)}px) scale(${(1 + flat * .08).toFixed(3)})`;
        card.style.opacity = (1 - coming).toFixed(3);
        shade.style.opacity = (i === last ? 0 : Math.max(clamp(t, 0, 1.6) * .28, face * .7)).toFixed(3);
      });
    },
  });
})();
