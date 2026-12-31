import {
  createIcons,
  CarFront,
  Heart,
  ArrowRight,
  Search,
  Moon,
  Sun,
  UserRound,
  MapPin,
  CalendarDays,
  ChevronRight,
  Flower2,
  Menu,
  Printer,
  Plus,
  KeyRound,
  Users,
  Settings2,
  ArrowUpRight,
} from 'lucide';
export function icons() {
  createIcons({
    icons: {
      CarFront,
      Heart,
      ArrowRight,
      Search,
      Moon,
      Sun,
      UserRound,
      MapPin,
      CalendarDays,
      ChevronRight,
      Flower2,
      Menu,
      Printer,
      Plus,
      KeyRound,
      Users,
      Settings2,
      ArrowUpRight,
    },
  });
}
export const $ = (s) => document.querySelector(s),
  esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
export const ic = (n) => `<i data-lucide="${n}"></i>`;
export const btn = (title, act, cls = '') =>
  `<button type="button" class="${cls}" data-act="${esc(act)}">${title}</button>`;
export const link = (t, r, cls = '') =>
  `<a href="#${r}" class="${cls}">${t}</a>`;
export const date = (d = 0) =>
  new Date(Date.now() + 18000000 + d * 86400000).toISOString().slice(0, 16);
export const fmt = (x) => x?.slice(0, 16).replace('T', ' ') || '—',
  rs = (x) => 'Rs ' + Number(x).toLocaleString('en-US');
export const field = (n, t, v = '', type = 'text', more = '') =>
  `<label>${t}<input name="${n}" type="${type}" value="${esc(v)}" ${type === 'number' ? 'min=0' : ''} maxlength="240" ${more.includes('optional') ? '' : 'required'} ${more}></label>`;
export const select = (n, t, opts, v = '', more = '') =>
  `<label>${t}<select name="${n}" ${more}>${opts
    .map((x) => {
      let [k, l] = Array.isArray(x) ? x : [x, x];
      return `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`;
    })
    .join('')}</select></label>`;
export const form = (op, body, submit = 'Save', id = '', cls = '') =>
  `<form data-op="${op}" data-id="${id}" class="${cls}">${body}<output></output><button>${submit} ${ic('arrow-right')}</button></form>`;
export const table = (cols, rows) =>
  rows.length
    ? `<div class="scroll"><table><thead><tr>${cols
        .split('|')
        .map((h) => `<th>${h}</th>`)
        .join(
          '',
        )}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((c) => `<td>${c ?? '—'}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`
    : '<p class="empty">No matching records.</p>';
export const badge = (t) => `<span class="tag">${esc(t)}</span>`;
export const bar = (title, action = '') =>
  `<div class="bar"><h2>${title}</h2>${action}</div>`;
export const printBtn = btn(ic('printer') + ' Print', 'print', 'soft');
export const kinds = [
  'Hatchback',
  'Sedan',
  'SUV',
  'Convertible',
  'Van',
  'Pickup',
];
export { outline as art } from './art/cars';
