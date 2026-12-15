// Member page template: member.html?id=<id>. Data from src/data/members.js.
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import { initSmooth, gsap, ScrollTrigger } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { ampArrive, initExitTransitions } from './lib/transition.js';
import { initNavBackdrop } from './lib/nav.js';
import { reducedMotion, webglAvailable } from './lib/env.js';
import { byId } from './data/members.js';

const id = new URLSearchParams(location.search).get('id') || 'slash';
const m = byId[id] || byId.slash;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

document.title = `${m.name}: an unofficial Guns N' Roses fan tribute`;
document.querySelector('[data-m-name]').textContent = m.name;
document.querySelector('[data-m-role]').textContent = m.role;
document.querySelector('[data-m-years]').textContent = m.years;
document.querySelector('[data-figure]').setAttribute('aria-label',
  `A stylised 3D collectible figure of ${m.name}: ${m.look.join('; ').toLowerCase()}.`);

const story = document.querySelector('[data-story]');
if (m.chapters?.length) {
  story.insertAdjacentHTML('beforeend', `
    ${m.status === 'draft-for-review' ? '<p class="story__status">Draft · awaiting review</p>' : ''}
    ${m.chapters.map((c, i) => `
      <section class="story__ch" aria-labelledby="ch-${i}">
        <p class="chapter__num">${String(i + 1).padStart(2, '0')} / ${esc(c.kicker)}</p>
        <h3 id="ch-${i}">${esc(c.title)}</h3>
        ${c.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      </section>`).join('')}
    <section class="story__sources" aria-labelledby="src-title">
      <h3 id="src-title">Sources</h3>
      <p>Written in our own words from public sources. Facts only; corrections welcome.</p>
      <ol>${m.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}</ol>
      <a class="back flap" href="/#band">← Back to the band</a>
    </section>`);
} else {
  story.insertAdjacentHTML('beforeend', `
    <section class="story__soon">
      <p class="chapter__num">${esc(m.years)}</p>
      <h3>Story coming soon</h3>
      <p>We're still writing ${esc(m.name)}'s chapter, from public sources and in our own words.</p>
      ${m.note ? `<p>${esc(m.note)}</p>` : ''}
      <ul class="story__look" aria-label="Signature look">${m.look.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <a class="back flap" href="/#band">← Back to the band</a>
    </section>`);
}

initSmooth();
initSplitFlap();
ampArrive();
initExitTransitions();
initNavBackdrop();

if (!reducedMotion) {
  story.querySelectorAll('.story__ch').forEach((ch) => {
    gsap.from(ch.children, { y: 50, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: ch, start: 'top 75%' } });
  });
  gsap.from('.member__id > *', { y: 30, opacity: 0, stagger: 0.08, duration: 0.8, delay: 0.6, ease: 'power3.out' });
}

if (webglAvailable()) {
  import('./three/figureScene.js').then(async ({ createFigureScene }) => {
    const fig = await createFigureScene(document.querySelector('[data-figure]'), m.id);
    ScrollTrigger.create({ trigger: story, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fig.setProgress(s.progress) });
    story.querySelectorAll('.story__ch').forEach((ch) => ScrollTrigger.create({ trigger: ch, start: 'top 50%', onEnter: () => fig.playMove() }));
  }).catch((err) => console.warn('Figure unavailable:', err));
}
