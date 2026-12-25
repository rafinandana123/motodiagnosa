const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const http = require('http');
const root = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
let server, BASE;
test.before(async () => {
  server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); res.end(b); } });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + server.address().port + '/';
});
test.after(() => server.close());

function muat(file, { query = '', store = {}, tunggu = 50 } = {}) {
  const errs = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (/fonts\.googleapis|fonts\.gstatic/.test(e.message)) return; if (!/Not implemented: navigation/.test(e.message)) errs.push(e.message + (e.detail ? ' ' + e.detail : '')); });
  vc.on('error', m => errs.push(String(m)));
  const url = BASE + file + query;
  return JSDOM.fromURL(url, { runScripts: 'dangerously', resources: 'usable', virtualConsole: vc, pretendToBeVisual: true,
    beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: require('crypto').webcrypto, configurable: true });
      w.structuredClone = structuredClone;
      if (!w.HTMLDialogElement.prototype.showModal) { w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); }; }
      w.matchMedia = w.matchMedia || (() => ({ matches: false }));
      for (const [k, v] of Object.entries(store)) w.localStorage.setItem(k, JSON.stringify(v));
    }
  }).then(dom => new Promise(r => { const fin = () => setTimeout(() => r({ dom, w: dom.window, d: dom.window.document, errs }), tunggu); dom.window.document.readyState === 'complete' ? fin() : dom.window.addEventListener('load', fin); }));
}
const sesi = u => ({ motodiagnosa_session: { username: u, exp: Date.now() + 3600e3 } });
const halaman = fs.readdirSync(root).filter(f => f.endsWith('.html')).concat(fs.readdirSync(path.join(root, 'admin')).map(f => 'admin/' + f));

test('semua halaman termuat tanpa galat dan header/footer terender', async () => {
  for (const f of halaman) {
    const access = /data-access="(\w+)"/.exec(fs.readFileSync(path.join(root, f), 'utf8'))[1];
    const q = f === 'detail.html' ? '?merk=Honda&seri=BeAT' : f === 'diagnosis.html' ? '?merk=Honda&seri=BeAT' : '';
    if (f === 'hasil.html') continue;
    const { w, d, errs } = await muat(f, { query: q, store: sesi(access === 'admin' ? 'admin' : 'mekanik') });
    assert.deepEqual(errs, [], f + ': ' + errs.join(' | '));
    assert.ok(d.querySelector('header.navbar'), f + ' tanpa header');
    assert.ok(d.querySelector('footer.footer'), f + ' tanpa footer');
    w.close();
  }
});

test('diagnosis end-to-end Honda BeAT: G22 G23 G24 -> dinamo starter, lalu halaman hasil', async () => {
  const a = await muat('diagnosis.html', { query: '?merk=Honda&seri=BeAT', store: sesi('mekanik') });
  const f = a.d.querySelector('#dataForm');
  for (const [k, v] of Object.entries({ nama: 'Budi', plat: 'AE 1234 XX', tahun: String(new Date().getFullYear() - 2), km: '5.000 - 20.000 km' })) f.elements[k].value = v;
  f.elements.merk.value = 'Honda'; f.elements.seri.value = 'BeAT';
  f.dispatchEvent(new a.w.Event('submit', { cancelable: true }));
  assert.ok(a.d.querySelectorAll('.choice').length > 60, 'gejala Honda harus lengkap');
  ['G22', 'G23', 'G24'].forEach(g => { const c = a.d.querySelector(`.choice input[value="${g}"]`); c.checked = true; c.dispatchEvent(new a.w.Event('change')); });
  a.d.querySelector('#run').click();
  await new Promise(r => setTimeout(r, 2000));
  const h = JSON.parse(a.w.localStorage.getItem('motodiagnosa_history_v4'));
  assert.equal(h.length, 1);
  assert.equal(h[0].dugaan[0].id, 'P11');
  assert.ok(h[0].sistem.some(s => s.id === 'I1'));
  assert.deepEqual(a.errs, []);
  const r = await muat('hasil.html', { query: '?id=' + h[0].id, store: { ...sesi('mekanik'), motodiagnosa_history_v4: h } });
  assert.deepEqual(r.errs, []);
  assert.match(r.d.querySelector('#view').textContent, /Dinamo starter/);
  assert.match(r.d.querySelector('#view').textContent, /Sistem terdampak/);
  assert.ok(r.d.querySelector('svg.sirkuit'));
});

test('filter motor: Suzuki tidak menampilkan gejala kedipan MIL Honda', async () => {
  const a = await muat('diagnosis.html', { query: '?merk=Suzuki&seri=Address', store: sesi('mekanik') });
  const f = a.d.querySelector('#dataForm');
  for (const [k, v] of Object.entries({ nama: 'A', plat: 'B 1 A', tahun: '2020', km: '< 5.000 km' })) f.elements[k].value = v;
  f.elements.merk.value = 'Suzuki'; f.elements.seri.value = 'Address';
  f.dispatchEvent(new a.w.Event('submit', { cancelable: true }));
  assert.equal(a.d.querySelector('.choice input[value="G40"]'), null);
  assert.ok(a.d.querySelector('.choice input[value="G1"]'));
});

test('login: hash bergaram, password salah ditolak, migrasi plaintext, sesi kedaluwarsa', async () => {
  const lama = [{ nama: 'Lama', username: 'lama', password: 'rahasia1', role: 'mekanik' }];
  const a = await muat('login.html', { store: { motodiagnosa_users: lama } });
  const u = JSON.parse(a.w.localStorage.getItem('motodiagnosa_users'));
  assert.ok(u[0].hash && u[0].salt && u[0].password === undefined);
  const isi = (usr, pw) => { a.d.querySelector('#username').value = usr; a.d.querySelector('#password').value = pw; a.d.querySelector('#loginForm').dispatchEvent(new a.w.Event('submit', { cancelable: true })); };
  isi('lama', 'salah');
  assert.match(a.d.querySelector('#formError').textContent, /salah/);
  isi('lama', 'rahasia1');
  assert.ok(JSON.parse(a.w.localStorage.getItem('motodiagnosa_session')).exp > Date.now());
  const b = await muat('dashboard.html', { store: { motodiagnosa_session: { username: 'mekanik', exp: Date.now() - 1000 } } });
  assert.equal(b.w.localStorage.getItem('motodiagnosa_session'), null);
});

test('migrasi db v4 -> v5 mempertahankan data buatan admin dan motor', async () => {
  const lama = { gejala: [{ id: 'G99', teks: 'Gejala kustom', kategori: 'Kelistrikan', x: '' }], kerusakan: [], rules: [], antara: [], motor: [{ merk: 'Kawasaki', seri: ['Ninja'] }] };
  const a = await muat('basis.html', { store: { ...sesi('mekanik'), motodiagnosa_db_v4: lama } });
  const db = JSON.parse(a.w.localStorage.getItem('motodiagnosa_db_v5'));
  assert.equal(db.versi, 5);
  assert.ok(db.gejala.some(g => g.id === 'G99') && db.gejala.some(g => g.id === 'G78'));
  assert.equal(db.motor[0].merk, 'Kawasaki');
  assert.ok(a.d.querySelector('#view').textContent.includes('Referensi'));
});

test('plat: isian asal ditolak, format dirapikan, form tetap terisi saat Kembali', async () => {
  const a = await muat('diagnosis.html', { query: '?merk=Honda&seri=BeAT', store: sesi('mekanik') });
  const isi = plat => { const f = a.d.querySelector('#dataForm');
    for (const [k, v] of Object.entries({ nama: 'Budi', plat, tahun: String(new Date().getFullYear()), km: '< 5.000 km' })) f.elements[k].value = v;
    f.dispatchEvent(new a.w.Event('submit', { cancelable: true })); };
  for (const p of ['B', 'asal', '1234', 'AE 0123 X', 'ABC 1 D', 'AE 12345']) { isi(p); assert.equal(a.d.querySelector('.choice'), null, p); }
  isi('ae1234xx');
  assert.ok(a.d.querySelector('.choice'));
  a.d.querySelector('#back').click();
  assert.equal(a.d.querySelector('#plat').value, 'AE 1234 XX');
  assert.equal(a.d.querySelector('#nama').value, 'Budi');
});
