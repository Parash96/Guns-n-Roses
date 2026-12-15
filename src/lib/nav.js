// Fixed nav: a near-black blurred backdrop fades in once the page has scrolled,
// so the nav stays readable over whatever passes underneath it.
export function initNavBackdrop() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  const update = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });
}
