// The five faces in the hero photo as links: invisible hotspots over each head,
// with a small name tag on hover or focus. They follow wherever the photo sits:
// the WebGL plane (setRect, fractions of the hero from heroPhoto.js) or, without
// WebGL, the <picture> fallback (measured here). Boxes that run off screen are
// clipped to it, and the tag hugs the screen edge for the outer two.

// Head boxes in photo fractions (left, top, right, bottom); order in the photo:
// Izzy, Steven, Axl, Duff, Slash. Checked against the 1987 photo.
const BOXES = {
  izzy: [100 / 960, 45 / 720, 238 / 960, 250 / 720],
  steven: [242 / 960, 70 / 720, 418 / 960, 272 / 720],
  axl: [445 / 960, 80 / 720, 588 / 960, 268 / 720],
  duff: [592 / 960, 20 / 720, 728 / 960, 248 / 720],
  slash: [732 / 960, 60 / 720, 900 / 960, 268 / 720],
};

export function initFaces(hero) {
  const layer = hero?.querySelector('[data-faces]');
  if (!layer) return { setRect() {}, setScroll() {} };
  const faces = [...layer.querySelectorAll('[data-face]')];
  let glRect = null; // fractions of the hero, from the WebGL photo plane

  function fallbackRect() {
    // the <picture> is a 4:3 box (object-fit: cover), clipped by max-width on some screens
    const pic = hero.querySelector('.hero__photo');
    const hb = hero.getBoundingClientRect();
    const b = pic.getBoundingClientRect();
    const scale = Math.max(b.width / 1920, b.height / 1440);
    const w = 1920 * scale, h = 1440 * scale;
    const left = b.left - hb.left + (b.width - w) / 2, top = b.top - hb.top + (b.height - h) / 2;
    return { left: left / hb.width, top: top / hb.height, width: w / hb.width, height: h / hb.height };
  }

  function place() {
    const W = hero.clientWidth, H = hero.clientHeight;
    if (!W || !H) return;
    const r = glRect || fallbackRect();
    const px = { left: r.left * W, top: r.top * H, width: r.width * W, height: r.height * H };
    faces.forEach((a) => {
      const [x0, y0, x1, y1] = BOXES[a.dataset.face];
      let l = px.left + x0 * px.width, t = px.top + y0 * px.height;
      let rr = px.left + x1 * px.width, b = px.top + y1 * px.height;
      l = Math.max(l, 0); rr = Math.min(rr, W); t = Math.max(t, 0); b = Math.min(b, H);
      const ok = rr - l > 16 && b - t > 16;
      a.hidden = !ok;
      if (!ok) return;
      Object.assign(a.style, { left: `${l}px`, top: `${t}px`, width: `${rr - l}px`, height: `${b - t}px` });
      // keep the tag on screen: align it to the box's outer edge near the sides
      const mid = (l + rr) / 2;
      if (mid < 90) a.dataset.align = 'start';
      else if (mid > W - 90) a.dataset.align = 'end';
      else delete a.dataset.align;
    });
    layer.classList.add('is-placed');
  }

  window.addEventListener('resize', place);
  if (document.readyState === 'complete') place(); else window.addEventListener('load', place);
  place();

  return {
    /** The WebGL photo's screen rect (fractions of the hero). */
    setRect(r) { glRect = { ...r }; place(); },
    /** Follow the photo's slow push-in as the hero scrolls away (see heroPhoto.js). */
    setScroll(p) {
      if (!glRect) return; // the <picture> fallback does not push in
      layer.style.transformOrigin = `${(glRect.left + 0.53 * glRect.width) * 100}% ${(glRect.top + 0.38 * glRect.height) * 100}%`;
      layer.style.transform = p > 0 ? `scale(${1 + p * 0.1})` : '';
    },
  };
}
