// Photo credits page: every photo on the site, its author, licence and source,
// listed from src/data/credits.js (the single source; the club captions on the
// home page carry their own short credit).
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import { initSmooth } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { initSlams } from './lib/slam.js';
import { ampArrive, initExitTransitions } from './lib/transition.js';
import { initNavBackdrop } from './lib/nav.js';
import { credits } from './data/credits.js';

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter((k) => k != null && k !== ''));
  return e;
};

const list = document.querySelector('[data-credits]');
for (const c of credits) {
  const row = (label, ...value) => [el('dt', {}, label), el('dd', {}, ...value)];
  list.append(el('li', { className: 'credit' },
    el('h2', { className: 'credit__title' }, el('a', { href: c.source, rel: 'noopener', target: '_blank' }, c.title, el('span', { className: 'visually-hidden' }, ' (Wikimedia Commons, opens in a new tab)'))),
    el('dl', { className: 'credit__meta' },
      ...row('Author', c.author),
      ...row('Licence', el('a', { href: c.licenceUrl, rel: 'license noopener', target: '_blank' }, c.licence)),
      ...row('Used in', c.used),
      ...(c.note ? row('Note', c.note) : []),
      ...(c.shareAlike ? row('Our edit', 'Shared under the same licence.') : []),
      ...row('Source', el('a', { href: c.source, rel: 'noopener', target: '_blank' }, 'Wikimedia Commons ↗')),
    ),
  ));
}

initSmooth();
initSplitFlap();
initSlams();
ampArrive();
initExitTransitions();
initNavBackdrop();
