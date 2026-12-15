// Fills the footer's photo-credit list from src/data/credits.js.
import { credits } from '../data/credits.js';

export function renderCredits(list) {
  if (!list) return;
  const el = (tag, props = {}, text) => Object.assign(document.createElement(tag), props, text != null ? { textContent: text } : {});
  for (const c of credits) {
    const li = el('li');
    li.append(
      el('a', { href: c.source, rel: 'noopener', target: '_blank' }, c.title),
      document.createTextNode(` · ${c.author} · `),
      el('a', { href: c.licenceUrl, rel: 'license noopener', target: '_blank' }, c.licence),
      document.createTextNode(`. ${c.note ? `${c.note} ` : ''}Used in: ${c.used}.${c.shareAlike ? ' Our edited version is shared under the same licence.' : ''}`),
    );
    list.appendChild(li);
  }
}
