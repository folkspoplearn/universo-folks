"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTO_ICONS = void 0;
exports.protoShade = protoShade;
exports.planetSvg = planetSvg;
/**
 * Peças do protótipo do cliente (design/universo-folks-layout, prototipo/app.js) usadas pela web e pelo app:
 * ícones (IC), o desenho 2D do planeta (planetSVG) e o "shade" de cor do protótipo.
 * Copiados sem alterar o desenho. Tudo é SVG em texto: a web usa como HTML e o app no SvgXml.
 */
const icons_1 = require("./icons");
/** Ícones do protótipo (objeto IC): topo, setas, abas, alto-falante... */
exports.PROTO_ICONS = {
    fire: '<svg viewBox="0 0 24 24"><g transform="rotate(40 12 12)"><path d="M9.6 17h4.8l-1 3.6c-.4 1.6-2.4 1.6-2.8 0z" fill="#ff9a3d"/><path d="M10.6 17h2.8l-.6 2.2c-.2.8-1.4.8-1.6 0z" fill="#ffd23d"/><path d="M7.2 12.5L4.5 15.5l.8 3 3-2zM16.8 12.5l2.7 3-.8 3-3-2z" fill="#ff5c6c"/><path d="M12 1.8c3.2 2.2 5 5.8 5 10.2l-1.8 5H8.8L7 12c0-4.4 1.8-8 5-10.2z" fill="#eef1ff"/><path d="M12 1.8c1.6 1.1 2.8 2.6 3.6 4.3H8.4C9.2 4.4 10.4 2.9 12 1.8z" fill="#ff5c6c"/><circle cx="12" cy="10" r="2.3" fill="#3d8bff" stroke="#c9d3ff" stroke-width="1"/></g></svg>',
    xp: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#ffc83d"/></svg>',
    gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#ffb020"/><path d="M2 9h20L12 21z" fill="#e08a00"/></svg>',
    r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    speaker: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="#fff"/><path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tabHome: '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="8" fill="#9b7bff"/><ellipse cx="14" cy="14" rx="13" ry="4.5" transform="rotate(-20 14 14)" fill="none" stroke="#ffb020" stroke-width="2.4"/><circle cx="11" cy="11" r="2" fill="#fff" opacity=".6"/></svg>',
    tabCourses: '<svg viewBox="0 0 28 28"><rect x="4" y="5" width="9" height="18" rx="2.5" fill="#3d8bff"/><rect x="15" y="5" width="9" height="18" rx="2.5" fill="#ff5fa2"/><path d="M7 10h3M18 10h3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    tabHangar: '<svg viewBox="0 0 28 28"><circle cx="14" cy="11" r="8" fill="#fff"/><rect x="8.5" y="7.5" width="11" height="7.5" rx="3.7" fill="#2c3570"/><path d="M10 9.5q2-1.3 4-1.2" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none"/><rect x="8" y="19" width="12" height="7" rx="3.5" fill="#ff9600"/></svg>',
    tabOrg: '<svg viewBox="0 0 28 28"><rect x="4" y="9" width="9" height="15" rx="2" fill="#2ec4b6"/><rect x="13" y="4" width="11" height="20" rx="2" fill="#3d7bff"/><path d="M16 8h5M16 12h5M16 16h5M7 13h3M7 17h3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    tabPeople: '<svg viewBox="0 0 28 28"><circle cx="10" cy="10" r="4.5" fill="#9aa6c8"/><path d="M2.5 23c0-4.5 3.4-7.5 7.5-7.5s7.5 3 7.5 7.5z" fill="#9aa6c8"/><circle cx="19.5" cy="9" r="4" fill="#2ec4b6"/><path d="M15 15.4c1.3-.7 2.8-1 4.5-1 4 0 6.5 3 6.5 7.6h-6.6" fill="#2ec4b6"/></svg>',
    tabTracks: '<svg viewBox="0 0 28 28"><rect x="4" y="4" width="20" height="20" rx="4" fill="#3d7bff"/><path d="M9 10l2 2 4-4M9 18l2 2 4-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 11h3M17 19h3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    tabCfg: '<svg viewBox="0 0 28 28"><path d="M14 3.5l2 2.6 3.2-.6.9 3.1 3 1.3-.9 3.1 1.9 2.6-2.6 1.9.3 3.2-3.2.4-1.4 2.9-3.2-1.1-3.2 1.1-1.4-2.9-3.2-.4.3-3.2-2.6-1.9 1.9-2.6-.9-3.1 3-1.3.9-3.1 3.2.6z" fill="#9aa6c8"/><circle cx="14" cy="14" r="4.2" fill="#1b1d3a"/></svg>',
    tabPrem: '<svg viewBox="0 0 28 28"><path d="M5 10l5 4 4-8 4 8 5-4-2 13H7z" fill="#ffc83d"/><rect x="7" y="21" width="14" height="3.5" rx="1.5" fill="#e0a800"/></svg>'
};
function hex(c) {
    const h = c.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** shade() do protótipo: p > 0 clareia, p < 0 escurece. */
function protoShade(c, p) {
    const f = (v) => Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p)));
    return '#' + hex(c).map(f).map((v) => v.toString(16).padStart(2, '0')).join('');
}
let UID = 0;
/**
 * Planeta 2D do protótipo (planetSVG): esfera com gradiente na cor do tema, anel opcional e a
 * figurinha do tema no centro. `cols` são as 4 cores do tema (visual.colors); `soon` deixa cinza.
 */
function planetSvg(t) {
    const id = 'p' + UID++;
    const c = t.soon ? '#8a8fa0' : t.cols[0];
    const lt = protoShade(c, 0.4), dk = protoShade(c, -0.45);
    const c2 = t.cols[2] ?? '#ffffff';
    const orb = t.orb?.[0];
    const icon = orb ? (0, icons_1.orbSvg)(orb, c2).replace('<svg ', '<svg x="38" y="38" width="24" height="24" ') : '';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${lt}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></radialGradient></defs>${t.ring ? `<ellipse cx="50" cy="50" rx="46" ry="12" transform="rotate(-14 50 50)" fill="none" stroke="${c2}" stroke-width="4" opacity=".8"/>` : ''}<circle cx="50" cy="50" r="30" fill="url(#${id})"/>${icon}</svg>`;
}
