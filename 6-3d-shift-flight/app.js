(() => {
  /* scroll flies the camera forward: what is read is in front, what comes next waits in depth */
  let w = 0;
  const section = document.querySelector('.flight');
  const measure = () => { const f = section.querySelector('figure'); w = f ? f.offsetWidth : 0; };
  addEventListener('resize', measure);
  Scene3D(section, {
    render(p, slides) {
      if (!w) measure();
      slides.forEach((slide, i) => {
        const card = slide.firstElementChild, shade = card.lastElementChild, d = i - p, side = i % 2 ? 1 : -1;
        const gone = d > 2.3 || d < -.56;
        card.style.visibility = gone ? 'hidden' : 'visible';
        if (gone) return;
        if (d >= 0) {
          card.style.transform = `translate3d(${(side * d * w * .7).toFixed(1)}px,${(-d * 30).toFixed(1)}px,${(-d * 900).toFixed(1)}px)`;
          card.style.opacity = (d < 1 ? 1 - d * d * .44 : Math.max(0, 1 - d * .44)).toFixed(3);
          shade.style.opacity = Math.min(d * .3, .6).toFixed(3);
        } else {
          const t = -d;
          card.style.transform = `translate3d(${(-side * t * w * 1.5).toFixed(1)}px,0,${(t * 260).toFixed(1)}px)`;
          card.style.opacity = Math.max(0, 1 - t * 1.85).toFixed(3);
          shade.style.opacity = 0;
        }
        slide.style.zIndex = Math.round(100 - d * 10);
      });
    },
  });
})();
