(() => {
  const $ = (s, el = document) => el.querySelector(s);

  /* services: the next card rises into place, the earlier ones step back */
  let h = 0;
  const measure = () => { const s = $('.deck-sec .s3d-stage'); h = s.offsetHeight; };
  addEventListener('resize', measure);
  Scene3D($('.deck-sec'), {
    render(p, slides) {
      if (!h) measure();
      slides.forEach((slide, i) => {
        const card = slide.firstElementChild, shade = card.lastElementChild, t = p - i;
        card.style.visibility = t <= -1 || t >= 3.6 ? 'hidden' : 'visible';
        if (t <= -1 || t >= 3.6) return;
        if (t < 0) {
          const k = -t;
          card.style.transform = `translate3d(0,${(k * h * .86).toFixed(1)}px,${(k * 40).toFixed(1)}px) rotateX(${(k * 26).toFixed(2)}deg)`;
          shade.style.opacity = 0;
          card.style.opacity = 1;
        } else {
          card.style.transform = `translate3d(0,${(-t * 26).toFixed(1)}px,${(-t * 200).toFixed(1)}px)`;
          shade.style.opacity = Math.min(t * .36, .8).toFixed(3);
          card.style.opacity = t > 2.6 ? Math.max(0, 3.6 - t).toFixed(3) : 1;
        }
      });
    },
  });
})();
