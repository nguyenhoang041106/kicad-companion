// Building the page without a framework.

/** el('p', { class: 'x', onclick: f }, 'text', node, …) */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/** Our own drawings only. Never used with anything a reader typed. */
export function drawing(svg, className = 'picture') {
  const box = el('div', { class: className });
  box.innerHTML = svg;
  if (Number(svg.match(/viewBox="0 0 (\d+)/)?.[1]) > 500) box.classList.add('wide'); // scrolls sideways on a phone
  return box;
}

let mac = false;
/** On a Mac, KiCad uses Cmd where the manual says Ctrl, and Option for Alt. */
export const useMac = (on) => { mac = on; };
const MAC = { Ctrl: 'Cmd', Alt: 'Option' };
export const keycaps = (combo) => el('span', { class: 'keys' }, ...combo.split(/(?<=.)\+(?=.)/).map((k) => el('kbd', {}, mac ? MAC[k] ?? k : k)));

export const menu = (path) => el('span', { class: 'menu' }, ...path.split(/ ?> ?/).flatMap((part, i) => (i ? [el('span', { class: 'then', 'aria-label': 'then' }, ' › '), part] : [part])));

const MARK = /\*\*(.+?)\*\*|\[\[(.+?)\]\]|`(.+?)`|\{((?:File|Edit|View|Place|Route|Inspect|Tools|Preferences|Help|Board Setup) > [^}]+)\}/g;

/** Turns **bold**, [[key]], `code` and {Menu > Item} into nodes. */
export function rich(text) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    if (m[1]) out.push(el('strong', {}, ...rich(m[1])));
    else if (m[2]) out.push(keycaps(m[2]));
    else if (m[3]) out.push(el('code', {}, m[3]));
    else out.push(menu(m[4]));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
