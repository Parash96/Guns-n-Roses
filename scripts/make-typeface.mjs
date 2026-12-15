// Converts the OFL Anton font (from @fontsource/anton) into a Three.js
// typeface JSON for TextGeometry. Only the glyphs the 3D title needs are kept.
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';

const src = 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff';
const buf = readFileSync(src);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'’&-. ";
const scale = (1000 * 100) / ((font.unitsPerEm || 2048) * 72);
const glyphs = {};
for (const ch of chars) {
  const g = font.charToGlyph(ch);
  if (!g) continue;
  const out = { ha: Math.round(g.advanceWidth * scale), x_min: 0, x_max: 0, o: '' };
  const bb = g.getBoundingBox();
  out.x_min = Math.round(bb.x1 * scale);
  out.x_max = Math.round(bb.x2 * scale);
  for (const c of g.path.commands) {
    const t = c.type.toLowerCase() === 'c' ? 'b' : c.type.toLowerCase();
    out.o += t + ' ';
    if (c.x !== undefined && c.y !== undefined) out.o += Math.round(c.x * scale) + ' ' + Math.round(c.y * scale) + ' ';
    if (c.x1 !== undefined) out.o += Math.round(c.x1 * scale) + ' ' + Math.round(c.y1 * scale) + ' ';
    if (c.x2 !== undefined) out.o += Math.round(c.x2 * scale) + ' ' + Math.round(c.y2 * scale) + ' ';
  }
  glyphs[ch] = out;
}
const json = {
  glyphs,
  familyName: 'Anton',
  ascender: Math.round(font.ascender * scale),
  descender: Math.round(font.descender * scale),
  underlinePosition: 0,
  underlineThickness: 0,
  boundingBox: {
    yMin: Math.round(font.tables.head.yMin * scale), xMin: Math.round(font.tables.head.xMin * scale),
    yMax: Math.round(font.tables.head.yMax * scale), xMax: Math.round(font.tables.head.xMax * scale),
  },
  resolution: 1000,
  original_font_information: { license: 'SIL Open Font License 1.1 — Anton Project Authors' },
};
writeFileSync('public/fonts/anton.typeface.json', JSON.stringify(json));
console.log('wrote public/fonts/anton.typeface.json', Object.keys(glyphs).length, 'glyphs');
