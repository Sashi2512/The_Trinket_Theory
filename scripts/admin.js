/* ---- Admin Panel (tap shop name 5 times within 3s) ---- */
const HASH = 'bd34da86dbe586ca8e9a46136ef7319c59ebeb7fb8fca5fac030c4da463aecd5';
let tp = [], bad = 0, lock = 0;

$('#shop').addEventListener('click', e => {
  e.stopPropagation();
  const n = Date.now();
  tp = tp.filter(t => n - t < 3000);
  tp.push(n);
  if (tp.length >= 5) {
    tp = [];
    gate();
  }
});

async function sha(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function gate() {
  if ($('#adm')) return;
  const g = document.createElement('div');
  g.id = 'adm';
  g.className = 'adm gate';
  g.innerHTML = '<div class="box"><h3>Admin</h3><input id="pw" type="password" placeholder="Password" autocomplete="off"><p id="pm" class="hint"></p><div class="acts"><button class="clr" data-adm="close">Cancel</button><button class="keep" data-adm="unlock">Unlock</button></div></div>';
  $('#app').appendChild(g);
  $('#pw').focus();
}

async function unlock() {
  const m = $('#pm');
  if (Date.now() < lock) {
    m.textContent = 'Too many tries. Wait a little and try again.';
    return;
  }
  if (await sha($('#pw').value) === HASH) {
    bad = 0;
    $('#adm').remove();
    const a = document.createElement('div');
    a.id = 'adm';
    a.className = 'adm';
    $('#app').appendChild(a);
    admR();
  } else {
    if (++bad >= 5) {
      lock = Date.now() + 30000;
      bad = 0;
    }
    m.textContent = 'Wrong password.';
  }
}

function admR() {
  const a = $('#adm'), st = a.scrollTop;
  a.innerHTML = `<div class="wrap"><div class="ah"><h3>Admin</h3><div><button class="clr" data-adm="exit">Discard &amp; exit</button> <button class="clr" data-adm="export">Export HTML</button> <button class="keep" data-adm="save">Save &amp; publish</button></div></div>
<p class="hint" id="am">Update settings below and tap Save &amp; publish.</p>
<h4>Shop</h4>
<label>Shop name<input data-s="name" value="${esc(SHOP.name)}"></label>
<label>WhatsApp number (with country code, e.g. 919876543210)<input data-s="whatsapp" type="tel" inputmode="numeric" placeholder="919876543210" value="${esc(SHOP.whatsapp || '')}"></label>
<label>Welcome badge (top of the first page)<input data-s="badge" value="${esc(SHOP.badge)}"></label>
<label>Welcome line<input data-s="tag" value="${esc(SHOP.tag)}"></label>
<label>Welcome headline<input data-s="headline" value="${esc(SHOP.headline)}"></label>
<label>Currency symbol<input data-s="cur" maxlength="3" value="${esc(SHOP.cur)}"></label>
<label>Welcome page featured item<select data-s="hero">${P.map(p => `<option value="${p.id}"${p.id == SHOP.hero ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>
<h4>Categories</h4>
<p class="hint">Create, rename or delete categories, and tick the products that belong in each.</p>
${S.cats.map((c, j) => `<div class="cat"><div class="ch"><input data-cn="${j}" value="${esc(c)}" aria-label="Category name"><button class="del" data-adm="delcat" data-j="${j}">Delete</button></div><div class="pcs">${P.map((p, i) => `<label class="pc${p.t === c ? ' on' : ''}"><input type="checkbox" data-pc="${i}" data-j="${j}"${p.t === c ? ' checked' : ''}>${esc(p.n)}</label>`).join('')}</div></div>`).join('')}
<div class="ch"><input id="newcat" placeholder="New category name"><button class="keep" data-adm="addcat">Add</button></div>
<h4>Combos</h4>
<p class="hint">A combo bundles two products under one name. When a customer adds either product, a bottom notice offers the combo.</p>
${S.combos.map((c, j) => `<div class="cat"><div class="ch"><input data-cb="n" data-j="${j}" value="${esc(c.n)}" placeholder="Combo name" aria-label="Combo name"><button class="del" data-adm="delcombo" data-j="${j}">Delete</button></div>
<div class="two2"><select data-cb="a" data-j="${j}" aria-label="First product">${prodOpts(c.a)}</select><select data-cb="b" data-j="${j}" aria-label="Second product">${prodOpts(c.b)}</select></div>
<div class="two"><input data-cb="p" data-j="${j}" type="number" min="0" inputmode="decimal" value="${c.p || ''}" placeholder="Price" aria-label="Combo price"><input data-cb="d" data-j="${j}" value="${esc(c.d || '')}" placeholder="Short description" aria-label="Description"></div>
<div class="tg"><label><input type="checkbox" data-cb="hide" data-j="${j}"${c.hide ? ' checked' : ''}> Hide</label><span class="hn2">Bought separately: ${cur(csum(c))}</span></div></div>`).join('')}
<button class="keep add2" data-adm="newcombo">+ Add combo</button>
<h4>Products</h4>
${P.map((p, i) => `<div class="pr"><div class="pt">${p.img ? `<img src="${esc(p.img)}" alt="">` : art(p.k || p.t, PAL[p.c || 0][1])}</div><div class="pf">
<input data-p="n" data-i="${i}" value="${esc(p.n)}" placeholder="Name">
<div class="two"><input data-p="p" data-i="${i}" type="number" min="0" inputmode="decimal" value="${p.p}" placeholder="Price"><select data-p="t" data-i="${i}"><option value=""${p.t ? '' : ' selected'}>No category</option>${S.cats.map(c => `<option${c === p.t ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
<textarea data-p="d" data-i="${i}" rows="2" placeholder="Description">${esc(p.d)}</textarea>
<div class="tg"><label><input type="checkbox" data-p="out" data-i="${i}"${p.out ? ' checked' : ''}> Sold out</label><label><input type="checkbox" data-p="hide" data-i="${i}"${p.hide ? ' checked' : ''}> Hide</label></div>
<div class="tg"><label class="btn">Photo<input type="file" accept="image/*" data-up="${i}" hidden></label>${p.img ? `<button data-adm="rmimg" data-i="${i}">Remove photo</button>` : ''}<button class="del" data-adm="del" data-i="${i}">Delete</button></div>
</div></div>`).join('')}
<button class="keep add2" data-adm="new">+ Add product</button></div>`;
  a.scrollTop = st;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-adm]');
  if (!t) return;
  const a = t.dataset.adm, i = +t.dataset.i;
  if (a === 'close') $('#adm').remove();
  else if (a === 'unlock') unlock();
  else if (a === 'exit') location.reload();
  else if (a === 'save') save();
  else if (a === 'export') exportHtml();
  else if (a === 'new') {
    P.push({ id: Math.max(0, ...P.map(x => x.id)) + 1, n: 'New item', t: S.cats[0] || '', k: 'Balls', p: 0, c: 0, d: '' });
    admR();
    $('#adm').scrollTop = 1e6;
  } else if (a === 'rmimg') {
    delete P[i].img;
    admR();
  } else if (a === 'newcombo') {
    S.combos.push({ id: Math.max(0, ...S.combos.map(x => x.id)) + 1, n: 'New combo', a: P[0] && P[0].id, b: P[1] && P[1].id, p: 0, d: '' });
    admR();
    $('#adm').scrollTop = 1e6;
  } else if (a === 'delcombo') {
    const j = +t.dataset.j;
    if (t.dataset.sure) { S.combos.splice(j, 1); admR(); }
    else { t.dataset.sure = 1; t.textContent = 'Tap again to delete'; }
  } else if (a === 'addcat') {
    const v = $('#newcat').value.trim();
    if (v && !S.cats.includes(v)) S.cats.push(v);
    admR();
  } else if (a === 'delcat') {
    const j = +t.dataset.j;
    if (t.dataset.sure) {
      const c = S.cats[j];
      P.forEach(p => { if (p.t === c) p.t = ''; });
      S.cats.splice(j, 1);
      admR();
    } else { t.dataset.sure = 1; t.textContent = 'Tap again to delete'; }
  } else if (a === 'del') {
    if (t.dataset.sure) {
      const pid = P[i].id;
      P.splice(i, 1);
      S.combos = S.combos.filter(c => c.a !== pid && c.b !== pid);
      admR();
    } else { t.dataset.sure = 1; t.textContent = 'Tap again to delete'; }
  }
});

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.s) SHOP[d.s] = d.s === 'hero' ? +t.value : t.value;
  else if (d.cb) {
    const c = S.combos[d.j];
    c[d.cb] = (d.cb === 'a' || d.cb === 'b') ? +t.value : d.cb === 'p' ? (+t.value || 0) : d.cb === 'hide' ? t.checked : t.value;
  } else if (d.p) {
    const p = P[d.i];
    p[d.p] = d.p === 'p' ? (+t.value || 0) : (d.p === 'out' || d.p === 'hide') ? t.checked : t.value;
  }
});

document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.cn !== undefined) renameCat(+d.cn, t.value);
  else if (d.pc !== undefined) { P[+d.pc].t = t.checked ? S.cats[+d.j] : ''; admR(); }
  else if (d.p === 't' || d.cb === 'a' || d.cb === 'b' || d.cb === 'p') admR();
  else if (d.up !== undefined && t.files[0]) upl(+d.up, t.files[0]);
});

function renameCat(j, v) {
  v = v.trim();
  const old = S.cats[j];
  if (!v || S.cats.some((c, k) => k !== j && c === v)) { admR(); return; }
  P.forEach(p => { if (p.t === old) p.t = v; });
  S.cats[j] = v;
  admR();
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'pw') unlock();
  else if (e.target.id === 'newcat') document.querySelector('[data-adm=addcat]').click();
});

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error('read_failed'));
    r.readAsDataURL(blob);
  });
}

async function upl(i, f) {
  const m = $('#am');
  try {
    m.textContent = 'Processing photo…';
    const b = await createImageBitmap(f), W = 600, H = 465, r = Math.min(W / b.width, H / b.height), c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#f3c2b3';
    x.fillRect(0, 0, W, H);
    x.drawImage(b, (W - b.width * r) / 2, (H - b.height * r) / 2, b.width * r, b.height * r);
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', .82));
    P[i].img = await blobToDataUrl(blob);
    admR();
    $('#am').textContent = 'Photo added. Tap Save & publish to save.';
  } catch (err) {
    m.textContent = 'Photo upload failed.';
  }
}

async function buildDoc() {
  const j = JSON.stringify(S).replace(/</g, '\\u003c');
  const head = [...document.head.querySelectorAll('[data-keep]')].map(e => e.outerHTML).join('\n');
  const styleLinks = [...document.head.querySelectorAll('link[data-bundle]')];
  const scriptTags = [...document.querySelectorAll('script[data-bundle]')];

  let stylesHtml = '';
  if (styleLinks.length) {
    const cssParts = await Promise.all(styleLinks.map(l => fetch(l.href).then(r => r.text())));
    stylesHtml = '<style data-keep="">\n' + cssParts.join('\n\n') + '\n</style>\n';
  }

  let appJsHtml = '';
  const inlineJs = document.getElementById('appjs');
  if (inlineJs) {
    appJsHtml = inlineJs.outerHTML;
  } else if (scriptTags.length) {
    const jsParts = await Promise.all(scriptTags.map(s => fetch(s.src).then(r => r.text())));
    appJsHtml = '<script id="appjs">\n' + jsParts.join('\n\n') + '\n<\/script>';
  }

  return '<!DOCTYPE html>\n<html lang="en"><head>\n' + head + '\n' + stylesHtml +
    '<script id="state" type="application/json">' + j + '<\/script>\n</head><body>\n' +
    SKEL + '\n' + appJsHtml + '\n</body></html>';
}

async function exportHtml() {
  try {
    const doc = await buildDoc();
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'My-Stall-Menu.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    $('#am').textContent = 'Standalone HTML file downloaded.';
  } catch (err) {
    $('#am').textContent = 'Export failed when opened locally without a server.';
  }
}

async function save() {
  const m = $('#am');
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(S));
    heroInit();
    refresh();
    m.textContent = 'Saved! Changes are live now (use Export HTML to download a backup file).';
  } catch (err) {
    m.textContent = 'Could not save to browser storage. Try Export HTML.';
  }
}
