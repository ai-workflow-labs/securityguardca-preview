(() => {
  /* ten properties on a ring; the one being read faces you */
  const section = document.querySelector('.ring-sec'), count = section.querySelector('.ring-count b');
  let r = 0;
  const measure = () => {
    const f = section.querySelector('figure');
    r = f ? (f.offsetWidth + 44) / 2 / Math.tan(Math.PI / section.querySelectorAll('.s3d-slide').length) : 0;
  };
  addEventListener('resize', measure);
  Scene3D(section, {
    rail: false,
    step: i => { count.textContent = String(i + 1).padStart(2, '0'); },
    render(p, slides) {
      if (!r) measure();
      const turn = 360 / slides.length;
      slides.forEach((slide, i) => {
        // the ring is a full circle, so both sides stay filled at the first and last card
        const card = slide.firstElementChild, a = ((((i - p) * turn) % 360) + 540) % 360 - 180, far = Math.abs(a);
        card.style.transform = `translateZ(${(-r).toFixed(1)}px) rotateY(${a.toFixed(2)}deg) translateZ(${r.toFixed(1)}px)`;
        slide.style.zIndex = Math.round(200 - far);
        card.style.opacity = far < 74 ? 1 : Math.max(0, (100 - far) / 26).toFixed(3);
        card.lastElementChild.style.opacity = Math.min(far / 90, .62).toFixed(3);
      });
    },
  });
})();
