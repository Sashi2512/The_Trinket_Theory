const SKEL = document.getElementById('app').outerHTML;
const stateEl = document.getElementById('state');
const BASE_STATE = stateEl ? JSON.parse(stateEl.textContent) : window.STALL_BASE_STATE;
const LOCAL_STATE_KEY = 'stallstate_v2';
const THEME_KEY = 'stalltheme_v2';

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return BASE_STATE;
    const parsed = JSON.parse(raw);
    if (BASE_STATE._updatedAt && (!parsed._updatedAt || BASE_STATE._updatedAt > parsed._updatedAt)) {
      return BASE_STATE;
    }
    if (parsed && parsed.shop && Array.isArray(parsed.cats) && Array.isArray(parsed.products)) {
      return {
        ...BASE_STATE,
        ...parsed,
        shop: { ...BASE_STATE.shop, ...parsed.shop },
        combos: Array.isArray(parsed.combos) ? parsed.combos : BASE_STATE.combos || []
      };
    }
  } catch (e) {}
  return BASE_STATE;
}

const S = loadPersistedState();
const SHOP = S.shop;
if (SHOP.whatsapp === undefined) SHOP.whatsapp = '919876543210';
if (SHOP.heroImg === undefined) SHOP.heroImg = '';
if (SHOP.logoImg === undefined) SHOP.logoImg = '';
const P = S.products;
if (!S.combos) S.combos = [];

const PAL = window.STALL_PAL || [
  ['Coral', '#e8668a'],
  ['Mint', '#7fcf95'],
  ['Sky', '#8dbfe8'],
  ['Navy', '#243b6e']
];

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = s => document.querySelector(s);
const cart = {};
let cat = 'All', openId = null, ci = 0, popId = 0, openCombo = null;

/* Light / Dark Theme Toggle */
function isDarkTheme() {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyTheme(t) {
  if (t === 'dark' || t === 'light') {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  const btn = $('#theme-btn');
  if (btn) {
    const dark = isDarkTheme();
    btn.innerHTML = dark ? SUN_SVG : MOON_SVG;
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = dark ? 'Light mode' : 'Dark mode';
  }
}

try {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
} catch (e) {}
applyTheme();

const cur = n => SHOP.cur + Number(n || 0).toLocaleString('en-IN');
const find = id => P.find(x => x.id == id);
const cmb = id => S.combos.find(x => x.id == id);
const csum = c => ((find(c.a) || {}).p || 0) + ((find(c.b) || {}).p || 0);
const cprice = c => c.p > 0 ? c.p : csum(c);
const cok = c => !!c && !c.hide && [c.a, c.b].every(i => {
  const p = find(i);
  return p && !p.hide && !p.out;
});
const prodOpts = sel => P.map(p => `<option value="${p.id}"${p.id == sel ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

const qtyOf = id => Object.keys(cart).filter(k => k.split('-')[0] == id).reduce((s, k) => s + cart[k], 0);
const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
const unit = k => k[0] === 'c' ? cprice(cmb(k.slice(1))) : find(k.split('-')[0]).p;
const total = () => Object.keys(cart).reduce((s, k) => s + cart[k] * unit(k), 0);
