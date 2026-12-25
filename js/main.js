(() => {
  'use strict';

  /* ================= Helper ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ROOT = document.body.dataset.root || '';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const tgl = iso => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  const find = (list, id) => list.find(x => x.id === id);

  const KEYS = {
    users: 'motodiagnosa_users',
    session: 'motodiagnosa_session',
    db: 'motodiagnosa_db_v5',
    dbLama: 'motodiagnosa_db_v4',
    history: 'motodiagnosa_history_v4'
  };
  const SESI_JAM = 8;

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };

  /* Notifikasi singkat (pengganti alert) */
  function toast(pesan, tipe = 'info') {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = pesan; t.className = 'toast ' + tipe;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = 'toast'; }, 6000);
  }
  const persist = (k, v) => {
    const ok = store.set(k, v);
    if (!ok) toast('Data gagal disimpan: penyimpanan browser penuh atau diblokir. Hapus riwayat lama lalu coba lagi.', 'err');
    return ok;
  };

  /* Dialog konfirmasi (pengganti confirm/alert) */
  function tanya(judul, isi, { ya = 'Ya', bahaya = false, batal = true } = {}) {
    const dlg = $('#dlg');
    return new Promise(res => {
      dlg.innerHTML = `<form method="dialog"><h2>${esc(judul)}</h2><p class="muted" style="margin:.5rem 0 1.2rem">${esc(isi)}</p>
        <div class="toolbar" style="justify-content:flex-end">${batal ? '<button type="button" class="btn" id="dBatal">Batal</button>' : ''}<button class="btn ${bahaya ? 'btn-danger' : 'btn-primary'}">${esc(ya)}</button></div></form>`;
      let hasil = false;
      dlg.addEventListener('close', () => res(hasil), { once: true });
      dlg.querySelector('form').onsubmit = e => { e.preventDefault(); hasil = true; dlg.close(); };
      const b = $('#dBatal'); if (b) b.onclick = () => dlg.close();
      dlg.showModal();
    });
  }

  /* ================= Data awal =================
     Basis pengetahuan gabungan 8 jurnal: lihat js/data.js dan CATATAN_BASIS_PENGETAHUAN.md */
  const { KATEGORI, REFERENSI, SEED, SEED_USERS } = window.MotoData;
  const { berlaku, forwardChaining, susun, hampir, hashPw } = window.MotoEngine;

  /* Migrasi v4 -> v5: data bawaan memakai versi terbaru, data buatan admin (id baru) dan daftar motor dipertahankan. */
  function muatDb() {
    const tersimpan = store.get(KEYS.db, null);
    if (tersimpan && tersimpan.versi === SEED.versi) return tersimpan;
    const baru = structuredClone(SEED), lama = tersimpan || store.get(KEYS.dbLama, null);
    if (lama) {
      for (const k of ['gejala', 'kerusakan', 'rules', 'antara']) {
        const ada = new Set(baru[k].map(x => x.id));
        (lama[k] || []).forEach(x => { if (!ada.has(x.id)) baru[k].push({ motor: [], sumber: '', ...x }); });
      }
      if (lama.motor && lama.motor.length) baru.motor = lama.motor;
    }
    return baru;
  }
  const db = muatDb();
  const saveDb = () => persist(KEYS.db, db);
  saveDb();

  const acak = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const buatUser = (nama, username, password, role, ganti = false) => {
    const salt = acak();
    return { nama, username, role, salt, hash: hashPw(password, salt), ...(ganti ? { ganti: true } : {}) };
  };
  const users = store.get(KEYS.users, null) || structuredClone(SEED_USERS);
  /* Password lama (teks biasa) diubah menjadi hash bergaram saat pertama dimuat. */
  users.forEach(u => {
    if (u.password != null) { u.salt = acak(); u.hash = hashPw(u.password, u.salt); delete u.password; }
  });
  const saveUsers = () => persist(KEYS.users, users);
  const history = store.get(KEYS.history, []);
  const saveHistory = () => persist(KEYS.history, history);
  saveUsers();

  const factName = id =>
    (find(db.gejala, id) || find(db.antara, id) || find(db.kerusakan, id) || {}).teks ||
    (find(db.antara, id) || find(db.kerusakan, id) || {}).nama || id;
  const chip = id => `<span class="chip ${/^I/.test(id) ? 'mid' : ''}" title="${esc(factName(id))}">${esc(id)}</span>`;

  /* ================= Tema & visual bengkel =================
     Semua gambar dibuat dari kode (SVG). Logika diagnosis tidak diubah. */
  const THEME_KEY = 'motodiagnosa_theme';
  const setTheme = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem(THEME_KEY, t); } catch {} };
  try { setTheme(localStorage.getItem(THEME_KEY) || 'light'); } catch { setTheme('light'); }
  const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

  const IKON = {
    aki: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V4h3v3M14 7V4h3v3M6 13h4M14 13h4M16 11v4"/>',
    busi: '<path d="M10 2h4v4h-4zM8 6h8v6H8zM9 12v4h6v-4M12 16v3M12 19h3v-2M8 9h8"/>',
    belt: '<circle cx="7" cy="12" r="5"/><circle cx="18" cy="12" r="3"/><path d="M7 7l11 2M7 17l11-2"/>',
    injektor: '<path d="M9 2h6v4H9zM8 6h8v8l-2 2h-4l-2-2zM12 16v2M8 22l2-3M12 22v-2M16 22l-2-3"/>',
    fi: '<path d="M4 9h3V7h7l3 3h3v7h-3l-2 2H8l-4-4zM9 4h6M12 4v3"/>',
    pompa: '<path d="M5 21V4h9v17M3 21h13M7 7h5v4H7zM14 9h3l2 2v6a1.5 1.5 0 003 0V8l-3-3"/>',
    klep: '<path d="M12 2v14M6 21c0-3 3-5 6-5s6 2 6 5zM8 5l8 2-8 2 8 2"/>',
    rem: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>',
    motor: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M8 17h7l3-8h-3M18 9l-1-4h-3M5 14c1-4 6-4 8 0"/>'
  };
  const ikon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IKON[n] || IKON.motor}</svg>`;
  const BAGIAN = {
    rem: { x: 96, y: 178, t: 'Rem & kaki' }, aki: { x: 310, y: 300, t: 'Aki' }, pompa: { x: 400, y: 215, t: 'Pompa' },
    fi: { x: 330, y: 172, t: 'ECM' }, injektor: { x: 470, y: 250, t: 'Injektor' }, busi: { x: 530, y: 205, t: 'Busi' },
    klep: { x: 575, y: 160, t: 'Klep' }, belt: { x: 545, y: 292, t: 'CVT' }
  };
  /* Kerusakan -> bagian motor yang menyala; kategori gejala -> bagian yang disorot */
  const PETA = {
    P1: 'injektor', P2: 'busi', P3: 'aki', P4: 'rem', P5: 'belt', P6: 'klep', P7: 'belt', P8: 'fi', P9: 'busi', P10: 'aki',
    P11: 'aki', P12: 'klep', P13: 'klep', P14: 'klep', P15: 'klep', P16: 'klep', P17: 'klep', P18: 'klep', P19: 'klep', P20: 'klep',
    P21: 'klep', P22: 'klep', P23: 'belt', P24: 'belt', P25: 'belt', P26: 'fi', P27: 'fi', P28: 'klep', P29: 'rem', P30: 'rem',
    P31: 'rem', P32: 'rem', P33: 'rem', P34: 'aki', P35: 'aki', P36: 'belt', P37: 'belt', P38: 'belt', P39: 'belt', P40: 'pompa'
  };
  const FOKUS = [['busi', 'aki'], ['injektor', 'pompa'], ['aki', 'fi'], ['rem'], ['belt', 'klep'], ['fi', 'injektor']];
  const SILUET = `<path class="tanah" d="M20 352 H730"/><g class="badan" aria-hidden="true">
    <circle class="ban" cx="150" cy="294" r="56"/><circle cx="150" cy="294" r="34"/><circle cx="150" cy="294" r="6"/>
    <circle class="ban" cx="640" cy="294" r="56"/><circle cx="640" cy="294" r="34"/><circle cx="640" cy="294" r="6"/>
    <path d="M150 294 L208 112"/><path d="M190 98 L248 84"/><path d="M98 262 Q150 210 204 258"/>
    <path d="M208 112 C236 150 256 205 268 272 L430 272"/><path d="M290 170 L630 148 Q696 146 698 204 L690 244 Q664 262 640 238"/>
    <path d="M430 272 L432 236 Q434 204 470 196"/><circle cx="186" cy="128" r="9"/></g>`;

  /* o.lit = bagian menyala, o.fokus = bagian disorot, o.nomor = {bagian: angka}, o.pindai = animasi memindai */
  function diagramMotor(o = {}) {
    const lit = o.lit || [], fokus = o.fokus || [], nomor = o.nomor || {};
    const bagian = Object.entries(BAGIAN).map(([k, b], i) => {
      const st = lit.includes(k) ? 'lit' : fokus.includes(k) ? 'fokus' : '';
      const lencana = nomor[k] != null ? `<g class="lencana" transform="translate(${b.x + 21} ${b.y - 21})"><circle r="12"/><text y="4.5" text-anchor="middle">${esc(nomor[k])}</text></g>` : '';
      return `<g class="bagian ${st}" style="--i:${i};--d:${(i * .12).toFixed(2)}s"><circle class="lingkar" cx="${b.x}" cy="${b.y}" r="27"/>
        <g class="ikon" transform="translate(${b.x - 14} ${b.y - 14}) scale(1.1667)">${IKON[k]}</g>
        <text class="nama" x="${b.x}" y="${b.y + 46}" text-anchor="middle">${b.t}</text>${lencana}</g>`;
    }).join('');
    const sebut = lit.length ? 'Bagian yang diduga bermasalah menyala: ' + lit.map(k => BAGIAN[k].t).join(', ') : 'Diagram motor matic injeksi';
    return `<svg class="motor ${o.pindai ? 'pindai' : ''}" id="${o.id || ''}" viewBox="0 60 740 310" role="img" aria-label="${esc(sebut)}">${SILUET}${bagian}</svg>`;
  }

  const potong = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* Papan sirkuit: jejak inferensi sebagai aliran listrik (gejala -> rule -> kerusakan) */
  function sirkuit(h) {
    const wm = h.trace[h.trace.length - 1].wm;
    const rules = (h.aturan || h.trace[0].rows).map(b => {
      const it = h.trace.find(t => t.rows.some(x => x.rule === b.rule && x.full));
      const ada = b.jika.filter(f => wm.includes(f)).length;
      return { id: b.rule, jika: b.jika.filter(f => wm.includes(f)), total: b.jika.length, maka: b.maka, iter: it ? it.n : 0, status: it ? 'penuh' : ada ? 'sebagian' : 'tidak' };
    }).filter(r => r.status !== 'tidak');
    if (!rules.length) return '<p class="muted">Belum ada rule yang premisnya terpenuhi sebagian pun, jadi tidak ada jalur yang menyala.</p>';
    const kol = {}, rk = {};
    rules.forEach(r => { r.jika.forEach(f => { kol[f] = 0; }); kol[r.maka] = 0; });
    for (let t = 0; t < rules.length + 2; t++) rules.forEach(r => {
      rk[r.id] = Math.max(...r.jika.map(f => kol[f])) + 1;
      kol[r.maka] = Math.max(kol[r.maka], rk[r.id] + 1);
    });
    const nKol = Math.max(...Object.values(kol), ...Object.values(rk)) + 1;
    const kolW = 190, W = nKol * kolW, gap = 44;
    const kolom = Array.from({ length: nKol }, () => []);
    const tambah = (c, node) => { if (!kolom[c].some(n => n.key === node.key)) kolom[c].push(node); };
    rules.forEach(r => r.jika.forEach(f => { if (kol[f] === 0) tambah(0, { key: f, tipe: 'fakta', id: f }); }));
    rules.forEach(r => tambah(rk[r.id], { key: r.id, tipe: 'rule', id: r.id, r }));
    rules.forEach(r => { if (kol[r.maka] > 0) tambah(kol[r.maka], { key: r.maka, tipe: 'fakta', id: r.maka }); });
    const H = Math.max(...kolom.map(c => c.length)) * gap + 16;
    const pos = {};
    kolom.forEach((c, ci) => c.forEach((n, i) => { pos[n.key] = { x: ci * kolW + kolW / 2, y: (H - c.length * gap) / 2 + i * gap + gap / 2, rule: n.tipe === 'rule' }; }));
    const wFakta = 150, wRule = 110, tinggi = 30;
    const tunda = r => ((r.iter || 1) - 1) + 0.15;
    const kabel = (a, b, kelas, d) => {
      const x1 = pos[a].x + (pos[a].rule ? wRule / 2 : wFakta / 2), y1 = pos[a].y;
      const x2 = pos[b].x - (pos[b].rule ? wRule / 2 : wFakta / 2), y2 = pos[b].y, dx = Math.max(30, (x2 - x1) / 2);
      const p = `M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`;
      return kelas === 'hidup'
        ? `<path class="kabel dasar" d="${p}"/><path class="kabel alir" d="${p}" style="--d:${d.toFixed(2)}s"/>`
        : `<path class="kabel ${kelas}" d="${p}"/>`;
    };
    let garis = '', simpul = '';
    rules.forEach(r => {
      const d = tunda(r);
      r.jika.forEach(f => { garis += kabel(f, r.id, wm.includes(f) ? (r.status === 'penuh' ? 'hidup' : 'setengah') : 'mati', d); });
      garis += kabel(r.id, r.maka, r.status === 'penuh' ? 'hidup' : 'mati', d + 0.45);
    });
    kolom.forEach(c => c.forEach(n => {
      const p = pos[n.key];
      if (n.tipe === 'rule') {
        const r = n.r;
        simpul += `<g class="nd rule ${r.status}" style="--d:${(tunda(r) + 0.25).toFixed(2)}s"><title>${esc(r.id)}: ${r.status === 'penuh' ? 'terpenuhi' : 'sebagian'}</title>
          <rect x="${p.x - wRule / 2}" y="${p.y - tinggi / 2}" width="${wRule}" height="${tinggi}" rx="8"/>
          <text x="${p.x}" y="${p.y + 4.5}" text-anchor="middle">${esc(r.id)} ${r.status === 'penuh' ? '✓' : '◐ ' + r.jika.length + '/' + r.total}</text></g>`;
      } else {
        const ada = wm.includes(n.id), pr = rules.find(r => r.maka === n.id && r.status === 'penuh');
        simpul += `<g class="nd fakta ${ada ? 'hidup' : 'kosong'}" style="--d:${(pr ? tunda(pr) + 0.9 : 0).toFixed(2)}s"><title>${esc(n.id)} ${esc(factName(n.id))}${ada ? '' : ' (tidak dipilih)'}</title>
          <rect x="${p.x - wFakta / 2}" y="${p.y - tinggi / 2}" width="${wFakta}" height="${tinggi}" rx="8"/>
          <text x="${p.x}" y="${p.y + 4.5}" text-anchor="middle">${esc(potong(n.id + ' ' + factName(n.id), 19))}</text></g>`;
      }
    }));
    const judul = ['Gejala', ...Array.from({ length: nKol - 1 }, (_, i) => i % 2 === 0 ? 'Rule' : (kolom[i + 1].some(n => /^I/.test(n.id)) ? 'Sistem' : 'Kerusakan'))]
      .map((t, i) => `<text class="judul-kol" x="${i * kolW + kolW / 2}" y="-6" text-anchor="middle">${t}</text>`).join('');
    return `<svg class="sirkuit" style="max-width:${Math.round(W * 1.25)}px" viewBox="0 -4 ${W} ${H + 22}" role="img" aria-label="Papan sirkuit: jalur dari gejala melalui rule ke kerusakan"><g transform="translate(0 18)">${judul}${garis}${simpul}</g></svg>
      <ul class="legenda"><li><i class="sw hidup"></i>Menyala: rule terpenuhi</li><li><i class="sw setengah"></i>Kuning: premis baru sebagian</li><li>Angka pada rule (mis. 2/4) = premis terpenuhi dari seluruh premis</li></ul>`;
  }

  function dial(persen, label, sub) {
    const r = 54, c = 2 * Math.PI * r, len = c * 0.75, isi = len * Math.max(0, Math.min(1, persen / 100));
    return `<figure class="dial"><svg viewBox="0 0 140 130" role="img" aria-label="${esc(label)}: ${Math.round(persen)} persen">
      <circle class="jalur" cx="70" cy="70" r="${r}" stroke-dasharray="${len.toFixed(1)} ${c.toFixed(1)}" transform="rotate(135 70 70)"/>
      <circle class="isi" cx="70" cy="70" r="${r}" stroke-dasharray="${isi.toFixed(1)} ${c.toFixed(1)}" transform="rotate(135 70 70)"/>
      <text class="angka" x="70" y="78" text-anchor="middle">${Math.round(persen)}%</text></svg>
      <figcaption><b>${esc(label)}</b><small>${esc(sub)}</small></figcaption></figure>`;
  }
  const odometer = (n, label) => `<div class="odo"><span class="digit-baris" aria-label="${n}">${String(n).padStart(3, '0').split('').map(d => `<span class="digit" aria-hidden="true">${d}</span>`).join('')}</span><small>${esc(label)}</small></div>`;
  const lampu = (nyala, teks) => `<span class="lampu ${nyala ? 'menyala' : ''}" role="img" aria-label="Lampu FI: ${teks}">${ikon('fi')}<span>FI · ${teks}</span></span>`;

  /* ================= Sesi & navigasi ================= */
  const MENU = {
    public: [['index.html', 'Beranda'], ['index.html#cara-kerja', 'Cara Kerja']],
    mekanik: [['dashboard.html', 'Dashboard'], ['katalog.html', 'Katalog Motor'], ['riwayat.html', 'Riwayat'], ['basis.html', 'Basis Pengetahuan']],
    admin: [['admin/index.html', 'Dashboard'], ['admin/gejala.html', 'Gejala'], ['admin/kerusakan.html', 'Kerusakan'], ['admin/rule.html', 'Rule'], ['admin/motor.html', 'Motor'], ['riwayat.html', 'Riwayat']]
  };
  const sesi = store.get(KEYS.session, null);
  const me = sesi && sesi.exp > Date.now() ? users.find(u => u.username === sesi.username) : null;
  if (sesi && !me) localStorage.removeItem(KEYS.session);
  const isAdmin = me && me.role === 'admin';
  const go = url => { location.href = ROOT + url; };
  const mulaiSesi = username => persist(KEYS.session, { username, exp: Date.now() + SESI_JAM * 3600 * 1000 });

  function guard() {
    const need = document.body.dataset.access;
    if (need === 'public') return true;
    if (!me) { go('login.html'); return false; }
    if (need === 'admin' && !isAdmin) { go('dashboard.html'); return false; }
    return true;
  }

  /* Header & footer dirender sekali di sini agar tidak diduplikasi di 16 file HTML. */
  function layout() {
    const r = ROOT;
    document.body.insertAdjacentHTML('afterbegin', '<a class="skip-link" href="#main">Lewati ke konten</a>');
    const h = $('#siteHeader'), f = $('#siteFooter');
    if (h) h.outerHTML = `<header class="navbar"><div class="container navbar-inner">
      <a href="${r}index.html" class="logo" aria-label="MotoDiagnosa, beranda">Moto<span>Diagnosa</span></a>
      <button type="button" class="nav-toggle btn btn-sm" id="navToggle" aria-expanded="false" aria-controls="siteNav">Menu</button>
      <nav class="nav-menu" id="siteNav" aria-label="Navigasi utama"></nav><div class="nav-action" id="navAction"></div></div></header>`;
    if (f) f.outerHTML = `<footer class="footer"><div class="container footer-main">
      <div><a href="${r}index.html" class="logo" aria-label="MotoDiagnosa, beranda">Moto<span>Diagnosa</span></a>
        <p>Sistem pakar untuk membantu mekanik mendiagnosis kerusakan motor matic injeksi dengan metode Forward Chaining.</p></div>
      <div><h4>Navigasi</h4><div class="footer-links"><a href="${r}index.html">Beranda</a><a href="${r}katalog.html">Katalog Motor</a><a href="${r}basis.html">Basis Pengetahuan</a></div></div>
      <div><h4>Studi kasus</h4><address class="footer-contact"><div><span>Bengkel</span>EgazR Motor</div>
        <div><span>Alamat</span>Jl. Setia Budi No.85, Kanigoro, Kec. Kartoharjo, Kota Madiun, Jawa Timur 63118</div></address></div></div>
      <div class="footer-bottom"><div class="container"><p>© ${new Date().getFullYear()} MotoDiagnosa. Proyek tugas kuliah.</p></div></div></footer>`;
  }

  function renderNav() {
    const items = MENU[me ? (isAdmin ? 'admin' : 'mekanik') : 'public'];
    const here = location.pathname.split('/').pop() || 'index.html';
    $('#siteNav').innerHTML = items
      .map(([href, label]) => `<a href="${ROOT}${href}" class="${href.split('/').pop() === here ? 'active' : ''}">${label}</a>`)
      .join('');
    $('#navAction').innerHTML = me
      ? `<a class="who" href="${ROOT}profil.html">${esc(me.nama)}</a><button class="btn btn-sm" id="logout" type="button">Keluar</button>`
      : `<a class="btn btn-sm" href="${ROOT}login.html">Masuk</a><a class="btn btn-sm btn-primary" href="${ROOT}register.html">Daftar</a>`;
    const toggle = $('#navToggle');
    toggle.addEventListener('click', () => {
      const open = $('.navbar-inner').classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
    const tb = document.createElement('button');
    tb.type = 'button'; tb.className = 'btn btn-sm'; tb.id = 'themeBtn';
    const lbl = () => { const d = document.documentElement.dataset.theme === 'dark'; tb.textContent = d ? 'Mode terang' : 'Mode gelap'; tb.setAttribute('aria-pressed', d); };
    tb.onclick = () => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); lbl(); };
    lbl(); $('#navAction').prepend(tb);
    const out = $('#logout');
    if (out) out.addEventListener('click', () => { localStorage.removeItem(KEYS.session); go('index.html'); });
  }

  /* ================= Tampilan bersama ================= */
  const bars = entries => entries.length
    ? entries.map(([label, n], i) => `<div class="bar-row"><span>${esc(label)}</span><b>${n}</b><i style="width:${n / entries[0][1] * 100}%;animation-delay:${i * .08}s"></i></div>`).join('')
    : '<p class="muted">Belum ada data.</p>';

  const emptyState = (title, text, href, label) =>
    `<div class="empty"><h3>${title}</h3><p>${text}</p><a class="btn btn-primary" href="${ROOT}${href}">${label}</a></div>`;

  const countBy = (list, fn) => {
    const m = {};
    list.forEach(x => [].concat(fn(x)).forEach(k => { m[k] = (m[k] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };

  const myHistory = () => history.filter(h => isAdmin || h.oleh === me.username);

  function traceTable(h) {
    let sembunyi = 0;
    const body = h.trace.map(it => {
      const baris = it.rows.filter(r => r.full || r.part);
      sembunyi += it.rows.length - baris.length;
      return `<tr class="iter"><td colspan="3">Iterasi ${it.n} · Working Memory: ${it.wm.map(chip).join(' ')}</td></tr>` +
        (baris.map(r => `<tr class="${r.full ? 'hit' : ''}">
          <td><b>${esc(r.rule)}</b> IF ${r.jika.map(chip).join(' AND ')} THEN ${chip(r.maka)}</td>
          <td>${r.full ? '<span class="tag">Terpenuhi</span>' : 'Sebagian'}</td>
          <td>${r.fresh ? '+ ' + chip(r.fresh) + ' ' + esc(factName(r.fresh)) : '–'}</td></tr>`).join('') ||
          '<tr><td colspan="3" class="muted">Tidak ada rule yang cocok pada iterasi ini.</td></tr>');
    }).join('');
    return `<div class="table-wrap"><table><thead><tr><th>Rule dicek</th><th>Status</th><th>Fakta baru</th></tr></thead><tbody>${body}</tbody></table></div>
      ${sembunyi ? `<p class="muted" style="margin-top:.6rem">${sembunyi} pemeriksaan rule tanpa gejala yang cocok tidak ditampilkan.</p>` : ''}`;
  }

  /* ================= Halaman ================= */
  const pages = {
    index() {
      const cta = $('#ctaStart');
      if (me) cta.href = ROOT + (isAdmin ? 'admin/index.html' : 'dashboard.html');
      $('#heroMotor').innerHTML = diagramMotor({ fokus: ['injektor', 'busi', 'fi', 'belt', 'aki', 'rem', 'klep', 'pompa'] });
    },

    login() {
      let gagal = 0, kunci = 0;
      $('#loginForm').addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target, err = $('#formError');
        if (Date.now() < kunci) { err.textContent = `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((kunci - Date.now()) / 1000)} detik.`; return; }
        const u = users.find(x => x.username === f.elements.username.value.trim().toLowerCase());
        if (!u || hashPw(f.elements.password.value, u.salt) !== u.hash) {
          if (++gagal >= 5) { kunci = Date.now() + 30000; gagal = 0; }
          err.textContent = 'Username atau password salah.'; return;
        }
        if (!mulaiSesi(u.username)) return;
        go(u.role === 'admin' ? 'admin/index.html' : 'dashboard.html');
      });
    },

    register() {
      $('#registerForm').addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target, err = $('#formError');
        const nama = f.elements.nama.value.trim(), username = f.elements.username.value.trim().toLowerCase();
        if (!nama) { err.textContent = 'Nama lengkap wajib diisi.'; return; }
        if (!/^[a-z0-9_.-]{3,20}$/.test(username)) { err.textContent = 'Username 3–20 karakter: huruf kecil, angka, titik, strip, atau garis bawah.'; return; }
        if (f.elements.password.value.length < 6) { err.textContent = 'Password minimal 6 karakter.'; return; }
        if (users.some(u => u.username === username)) { err.textContent = 'Username sudah dipakai.'; return; }
        users.push(buatUser(nama, username, f.elements.password.value, 'mekanik'));
        if (!saveUsers()) { users.pop(); err.textContent = 'Akun gagal disimpan.'; return; }
        mulaiSesi(username);
        go('dashboard.html');
      });
    },

    dashboard() {
      const mine = myHistory();
      const recent = mine.slice(0, 5).map(h => `<tr><td>${tgl(h.waktu)}</td><td>${esc(h.pelanggan.merk + ' ' + h.pelanggan.seri)} · ${esc(h.pelanggan.plat)}</td><td>${h.dugaan.length ? h.dugaan.map(d => esc(d.nama)).join(', ') : 'Belum terdiagnosis'}</td><td><a href="hasil.html?id=${h.id}">Lihat</a></td></tr>`).join('');
      const ok = mine.filter(h => h.dugaan.length).length;
      $('#view').innerHTML = `
        <div class="klaster">
          <div class="odo-baris">${odometer(mine.length, 'Diagnosis saya')}${odometer(ok, 'Terdiagnosis')}</div>
          ${dial(mine.length ? ok / mine.length * 100 : 0, 'Tingkat terdiagnosis', ok + ' dari ' + mine.length)}
          ${lampu(mine.length && mine[0].dugaan.length, mine.length ? (mine[0].dugaan.length ? 'diagnosis terakhir ada dugaan' : 'diagnosis terakhir belum terdiagnosis') : 'siaga')}
        </div>
        <div class="grid grid-3 stats">
          <a class="card reveal" href="katalog.html"><h3>Mulai diagnosis</h3><p class="muted">Pilih motor dari katalog, lalu jawab gejalanya.</p></a>
        </div>
        <h2 style="margin-top:2rem">Diagnosis terakhir</h2>
        ${mine.length
          ? `<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Motor</th><th>Dugaan</th><th></th></tr></thead><tbody>${recent}</tbody></table></div>`
          : emptyState('Belum ada diagnosis', 'Diagnosis yang Anda buat akan tampil di sini.', 'katalog.html', 'Mulai diagnosis pertama')}`;
    },

    katalog() {
      const all = db.motor.flatMap(m => m.seri.map(s => ({ merk: m.merk, seri: s })));
      $('#merkFilter').innerHTML = '<option value="">Semua merk</option>' + db.motor.map(m => `<option>${esc(m.merk)}</option>`).join('');
      const draw = () => {
        const q = $('#cari').value.toLowerCase(), merk = $('#merkFilter').value;
        const list = all.filter(m => (!merk || m.merk === merk) && (m.merk + ' ' + m.seri).toLowerCase().includes(q));
        $('#list').innerHTML = list.length
          ? list.map(m => `<a class="card reveal" href="detail.html?merk=${encodeURIComponent(m.merk)}&seri=${encodeURIComponent(m.seri)}"><span class="muted">${esc(m.merk)}</span><h3>${esc(m.seri)}</h3></a>`).join('')
          : '<p class="muted">Motor tidak ditemukan.</p>';
      };
      $('#cari').addEventListener('input', draw);
      $('#merkFilter').addEventListener('change', draw);
      draw();
    },

    detail() {
      const q = new URLSearchParams(location.search);
      const merk = q.get('merk'), seri = q.get('seri');
      if (!merk || !seri) { go('katalog.html'); return; }
      $('#judul').textContent = `${merk} ${seri}`;
      const aturan = db.rules.filter(r => berlaku(r, merk, seri));
      const aktif = db.kerusakan.filter(k => aturan.some(r => r.maka === k.id));
      const kelompok = db.antara.map(a => ({ a, ks: aktif.filter(k => aturan.some(r => r.maka === a.id && r.jika.includes(k.id))) }));
      const lain = aktif.filter(k => !kelompok.some(g => g.ks.includes(k)));
      if (lain.length) kelompok.push({ a: { nama: 'Lainnya' }, ks: lain });
      const khusus = aturan.filter(r => r.motor && r.motor.length).length;
      $('#view').innerHTML = `
        <div class="grid grid-2">
          <div class="card"><h2>${aktif.length} dugaan yang dapat dideteksi</h2>
            <p class="muted" style="margin:.3rem 0 1rem">${khusus ? `Termasuk ${khusus} rule khusus untuk ${esc(merk)}${''}. ` : ''}Dugaan dikelompokkan per sistem.</p>
            ${kelompok.filter(g => g.ks.length).map(g => `<h3 style="margin-top:.8rem">${esc(g.a.nama)}</h3><ul class="stack">${g.ks.map(k => `<li>${chip(k.id)} ${esc(k.nama)}</li>`).join('')}</ul>`).join('')}</div>
          <div class="card"><h2>Mulai diagnosis</h2><p class="muted" style="margin-bottom:1.2rem">Isi data pelanggan, pilih gejala yang dialami, dan sistem akan menyusun dugaan beserta urutan pemeriksaannya.</p>
            <a class="btn btn-primary" href="diagnosis.html?merk=${encodeURIComponent(merk)}&seri=${encodeURIComponent(seri)}">Diagnosis motor ini</a></div>
        </div>`;
    },

    diagnosis() {
      const q = new URLSearchParams(location.search);
      const data = {};
      const opt = (arr, sel, ph) => `<option value="">${ph}</option>` + arr.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
      const years = Array.from({ length: 17 }, (_, i) => String(new Date().getFullYear() - i));
      const kms = ['< 5.000 km', '5.000 - 20.000 km', '20.000 - 50.000 km', '> 50.000 km'];
      const view = $('#view');

      const stepBar = n => `<ol class="steps" aria-label="Langkah diagnosis"><li class="${n === 1 ? 'on' : 'done'}"><span class="no">${n > 1 ? '✓' : 1}</span>Data motor</li><li class="${n === 2 ? 'on' : ''}"><span class="no">2</span>Gejala</li><li><span class="no">3</span>Hasil</li></ol>`;

      function stepData() {
        const isi = k => data[k] ?? q.get(k) ?? '';
        const seri = (db.motor.find(m => m.merk === isi('merk')) || { seri: [] }).seri;
        view.innerHTML = `${stepBar(1)}<form class="card" id="dataForm" novalidate>
          <div class="form-row">
            <div class="field"><label for="nama">Nama pelanggan</label><input id="nama" name="nama" value="${esc(isi('nama'))}"></div>
            <div class="field"><label for="plat">Nomor plat</label><input id="plat" name="plat" placeholder="AE 1234 XX" maxlength="14" autocapitalize="characters" value="${esc(isi('plat'))}"></div>
            <div class="field"><label for="merk">Merk</label><select id="merk" name="merk">${opt(db.motor.map(m => m.merk), isi('merk'), 'Pilih merk')}</select></div>
            <div class="field"><label for="seri">Seri</label><select id="seri" name="seri">${opt(seri, isi('seri'), 'Pilih seri')}</select></div>
            <div class="field"><label for="tahun">Tahun motor</label><select id="tahun" name="tahun">${opt(years, isi('tahun'), 'Pilih tahun')}</select></div>
            <div class="field"><label for="km">Jarak tempuh</label><select id="km" name="km">${opt(kms, isi('km'), 'Pilih jarak tempuh')}</select></div>
          </div>
          <p class="error" id="formError" role="alert"></p>
          <button class="btn btn-primary">Lanjut ke gejala</button></form>`;
        $('#merk').addEventListener('change', e => {
          const m = db.motor.find(x => x.merk === e.target.value);
          $('#seri').innerHTML = opt(m ? m.seri : [], '', 'Pilih seri');
        });
        $('#dataForm').addEventListener('submit', e => {
          e.preventDefault();
          const f = e.target;
          const keys = ['nama', 'plat', 'merk', 'seri', 'tahun', 'km'];
          if (keys.some(k => !f.elements[k].value.trim())) { $('#formError').textContent = 'Semua data wajib diisi.'; return; }
          const plat = f.elements.plat.value.toUpperCase().replace(/\s+/g, '').match(/^([A-Z]{1,2})([1-9]\d{0,3})([A-Z]{0,3})$/);
          if (!plat) { $('#formError').textContent = 'Format plat belum benar. Contoh: AE 1234 XX.'; f.elements.plat.focus(); return; }
          keys.forEach(k => { data[k] = f.elements[k].value.trim(); });
          data.plat = plat.slice(1).join(' ').trim();
          stepGejala();
        });
      }

      function stepGejala() {
        const aturan = db.rules.filter(r => berlaku(r, data.merk, data.seri));
        const dipakai = new Set(aturan.flatMap(r => r.jika));
        const daftar = db.gejala.filter(g => dipakai.has(g.id));
        const groups = KATEGORI.map(k => {
          const items = daftar.filter(g => g.kategori === k);
          return items.length ? `<section class="group" data-k="${KATEGORI.indexOf(k)}"><h3>${esc(k)}</h3><div class="choices">${items.map(g =>
            `<label class="choice"><input type="checkbox" value="${g.id}" data-x="${g.x}"> <span>${esc(g.teks)}</span></label>`).join('')}</div></section>` : '';
        }).join('');
        view.innerHTML = `${stepBar(2)}<p class="muted" style="margin-bottom:.8rem">Centang semua gejala yang dialami <b>${esc(data.merk + ' ' + data.seri)}</b> (${esc(data.plat)}). Menampilkan ${daftar.length} gejala yang relevan untuk motor ini.</p>
          <div class="toolbar cari-gejala"><input id="cariGejala" type="search" placeholder="Cari gejala, mis. starter, asap, getar" aria-label="Cari gejala"><button class="btn btn-sm" id="reset" type="button">Hapus pilihan</button></div>
          <div class="dua-kolom"><div id="daftarGejala">${groups}<p class="muted" id="kosongCari" hidden>Tidak ada gejala yang cocok dengan pencarian.</p></div><aside class="card sticky" aria-label="Diagram motor"><h3>Sistem yang disorot</h3><p class="muted" style="margin:.2rem 0 .6rem">Bagian motor menyala sesuai kelompok gejala yang Anda centang.</p><div id="diagram">${diagramMotor()}</div></aside></div>
          <div class="sticky-bar"><span id="count"></span><div><button class="btn" id="back" type="button">Kembali</button> <button class="btn btn-primary" id="run" disabled>Jalankan diagnosis</button></div></div>`;
        const boxes = $$('.choice input');
        const update = () => {
          const n = boxes.filter(b => b.checked).length;
          $('#count').textContent = `${n} gejala dipilih`;
          $('#run').disabled = !n;
          const aktif = new Set(boxes.filter(b => b.checked).map(b => KATEGORI.indexOf(db.gejala.find(g => g.id === b.value).kategori)));
          $$('.group').forEach(g => g.classList.toggle('fokus', aktif.has(+g.dataset.k)));
          $('#diagram').innerHTML = diagramMotor({ fokus: [...aktif].flatMap(i => FOKUS[i] || []) });
        };
        boxes.forEach(b => b.addEventListener('change', () => {
          if (b.checked && b.dataset.x) boxes.filter(o => o.value === b.dataset.x).forEach(o => { o.checked = false; });
          update();
        }));
        $('#cariGejala').addEventListener('input', e => {
          const kata = e.target.value.trim().toLowerCase();
          let tampil = 0;
          $$('.choice').forEach(c => { const cocok = !kata || c.textContent.toLowerCase().includes(kata); c.hidden = !cocok; if (cocok) tampil++; });
          $$('.group').forEach(g => { g.hidden = !$$('.choice', g).some(c => !c.hidden); });
          $('#kosongCari').hidden = tampil > 0;
        });
        $('#reset').addEventListener('click', () => { boxes.forEach(b => { b.checked = false; }); update(); });
        $('#back').addEventListener('click', stepData);
        $('#run').addEventListener('click', () => run(boxes.filter(b => b.checked).map(b => b.value)));
        update();
      }

      function run(facts) {
        const steps = ['Mengisi Working Memory…', 'Mencocokkan rule…', 'Menyusun urutan pemeriksaan…'];
        const ov = document.createElement('div');
        ov.className = 'scan';
        ov.innerHTML = `<div class="scan-panel">${diagramMotor({ pindai: true })}<div class="scan-bar"><i></i></div><p id="st">${steps[0]}</p></div>`;
        document.body.append(ov);
        steps.forEach((t, i) => setTimeout(() => { const st = $('#st'); if (st) st.textContent = t; }, i * 550));
        setTimeout(() => {
          const aturan = db.rules.filter(r => berlaku(r, data.merk, data.seri));
          const { wm, trace, fired } = forwardChaining(facts, aturan);
          const dugaan = susun(db.kerusakan, wm, fired);
          const id = Date.now();
          history.unshift({
            id, waktu: new Date().toISOString(), oleh: me.username, pelanggan: data, gejala: facts, dugaan,
            trace: trace.map(t => ({ ...t, rows: t.rows.filter(r => r.full || r.part) })),
            aturan: aturan.filter(r => r.jika.some(f => wm.includes(f))).map(r => ({ rule: r.id, jika: r.jika, maka: r.maka })),
            sistem: db.antara.filter(a => wm.includes(a.id)).map(a => ({ id: a.id, nama: a.nama })),
            hampir: hampir(facts, aturan, db.kerusakan, 0.5, 5, dugaan.map(d => d.id))
          });
          if (!saveHistory()) { history.shift(); ov.remove(); return; }
          go('hasil.html?id=' + id);
        }, 1700);
      }

      stepData();
    },

    hasil() {
      const h = history.find(x => String(x.id) === new URLSearchParams(location.search).get('id'));
      if (!h || (!isAdmin && h.oleh !== me.username)) { go('riwayat.html'); return; }
      const p = h.pelanggan, ada = h.dugaan.length > 0;
      const lit = [], nomor = {};
      h.dugaan.forEach((k, i) => { const b = PETA[k.id]; if (b) { if (!lit.includes(b)) lit.push(b); if (nomor[b] == null) nomor[b] = i + 1; } });
      const cards = h.dugaan.map((k, i) => `<article class="card result">
        <h3><span class="nomor">${i + 1}</span>${esc(k.nama)}</h3>
        <p class="muted" style="margin-top:.4rem">${chip(k.id)} dipicu oleh ${k.rules.map(r => `<b>${esc(r.id)}</b> (${r.jika.map(chip).join(' AND ')})`).join(', ')}${k.skor ? ` · kecocokan ${k.skor} gejala` : ''}</p>
        ${k.umum && k.umum.length ? `<p style="margin-top:.4rem"><span class="tag tag-umum">Dugaan tahap awal</span> <span class="muted">Ada dugaan yang lebih spesifik: ${k.umum.map(id => chip(id) + ' ' + esc(factName(id))).join(', ')}</span></p>` : ''}
        ${[...new Set(k.rules.map(r => r.sumber).filter(Boolean))].length ? `<p class="muted sumber">Sumber: ${esc([...new Set(k.rules.map(r => r.sumber).filter(Boolean))].join('; '))}</p>` : ''}
        <p style="margin-top:.8rem"><b>Urutan pemeriksaan</b></p>
        <ol class="cek">${k.urutan.map(u => `<li><label><input type="checkbox"><span>${esc(u)}</span></label></li>`).join('')}</ol></article>`).join('');
      const hampirHtml = (h.hampir || []).length ? `<div class="card hampir" style="margin-top:1.5rem"><h3>Dugaan yang hampir terpenuhi</h3>
        <p class="muted" style="margin:.3rem 0 .8rem">Premis rule berikut baru terpenuhi sebagian. Tanyakan atau periksa gejala yang belum dipilih; bila ternyata ada, ulangi diagnosis.</p>
        <ul class="stack">${h.hampir.map(x => `<li>${chip(x.maka)} <b>${esc(factName(x.maka))}</b> · ${x.ada.length} dari ${x.ada.length + x.kurang.length} gejala (${esc(x.rule)})<br><span class="muted">Belum dipilih: ${x.kurang.map(g => chip(g) + ' ' + esc(factName(g))).join('; ')}</span></li>`).join('')}</ul></div>` : '';
      $('#view').innerHTML = `
        <div class="spk reveal">
          <div class="spk-kepala"><div><small>SURAT PERINTAH KERJA</small><b>SPK-${esc(String(h.id).slice(-6))}</b></div><span class="stempel">${ada ? 'DUGAAN AWAL' : 'BELUM TERDIAGNOSIS'}</span></div>
          <div class="spk-isi">
            <dl class="data">
              <div><dt>Pelanggan</dt><dd>${esc(p.nama)}</dd></div>
              <div><dt>Motor</dt><dd>${esc(p.merk + ' ' + p.seri)}</dd></div>
              <div><dt>Plat</dt><dd>${esc(p.plat)}</dd></div>
              <div><dt>Tahun / jarak tempuh</dt><dd>${esc(p.tahun)} · ${esc(p.km)}</dd></div>
              <div><dt>Waktu</dt><dd>${tgl(h.waktu)}</dd></div>
              <div><dt>Diperiksa oleh</dt><dd>${esc(h.oleh)}</dd></div>
            </dl>
            <h4 class="muted" style="font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:.3rem">Keluhan (${h.gejala.length} gejala)</h4>
            <ul class="gejala-list">${h.gejala.map(id => `<li>${chip(id)} <span>${esc(factName(id))}</span></li>`).join('')}</ul>
          </div>
        </div>
        <div id="hasilWrap" class="aktif">
          <div style="margin-bottom:1rem">${lampu(ada, ada ? 'ada dugaan' : 'siaga')}</div>
          <div class="dua-kolom">
            <div>
              <h2>${ada ? h.dugaan.length + ' dugaan kerusakan' : 'Belum terdiagnosis'}</h2>
              ${(h.sistem || []).length ? `<p class="muted" style="margin:.3rem 0 1rem">Sistem terdampak: ${h.sistem.map(a => `<span class="chip mid">${esc(a.id)}</span> ${esc(a.nama)}`).join(' · ')}</p>` : ''}
              ${ada
                ? `<div class="stack">${cards}</div><p class="muted" style="margin-top:1rem">Ini dugaan awal dari rule, bukan kepastian. Dugaan diurutkan dari rule yang paling spesifik. Konfirmasi lewat pemeriksaan di atas.</p>`
                : '<div class="empty"><p>Gejala yang dipilih belum memenuhi seluruh premis rule mana pun. Lakukan pemeriksaan manual atau tambahkan gejala yang terlewat.</p></div>'}
              ${hampirHtml}
            </div>
            <aside class="card sticky" aria-label="Diagram motor"><h3>Bagian yang diduga bermasalah</h3>${diagramMotor({ lit, nomor })}<p class="muted" style="font-size:.9rem">Angka sesuai nomor dugaan di samping.</p></aside>
          </div>
          <details class="card" style="margin-top:1.5rem" open><summary>Jejak inferensi (Forward Chaining)</summary><div style="margin-top:1rem"><div class="sirkuit-wrap">${sirkuit(h)}</div>${traceTable(h)}</div></details>
          <div class="toolbar noprint" style="margin-top:1.5rem"><a class="btn" href="katalog.html">Diagnosis baru</a><a class="btn" href="riwayat.html">Riwayat</a><button class="btn btn-primary" onclick="window.print()">Cetak / Simpan PDF</button></div>
        </div>`;
    },

    riwayat() {
      const kosong = () => emptyState('Belum ada riwayat', 'Diagnosis yang Anda buat akan tersimpan di sini.', 'katalog.html', 'Mulai diagnosis');
      if (!myHistory().length) { $('#view').innerHTML = kosong(); return; }
      $('#view').innerHTML = `<div class="toolbar">
        <input id="cari" placeholder="Cari nama, plat, atau motor" aria-label="Cari">
        <select id="fk" aria-label="Filter kerusakan"><option value="">Semua kerusakan</option>${db.kerusakan.map(k => `<option value="${k.id}">${esc(k.nama)}</option>`).join('')}</select>
        <select id="fm" aria-label="Filter merk"><option value="">Semua merk</option>${db.motor.map(m => `<option>${esc(m.merk)}</option>`).join('')}</select></div>
        <div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Pelanggan</th><th>Motor</th><th>Dugaan</th>${isAdmin ? '<th>Mekanik</th>' : ''}<th></th></tr></thead><tbody id="rows"></tbody></table></div>`;
      const draw = () => {
        const q = $('#cari').value.toLowerCase(), k = $('#fk').value, m = $('#fm').value;
        const rows = myHistory().filter(h => {
          const p = h.pelanggan;
          return [p.nama, p.plat, p.merk, p.seri].join(' ').toLowerCase().includes(q)
            && (!k || h.dugaan.some(d => d.id === k)) && (!m || p.merk === m);
        });
        $('#rows').innerHTML = rows.length ? rows.map(h => `<tr><td>${tgl(h.waktu)}</td><td>${esc(h.pelanggan.nama)}<br><span class="muted">${esc(h.pelanggan.plat)}</span></td><td>${esc(h.pelanggan.merk + ' ' + h.pelanggan.seri)}</td><td>${h.dugaan.length ? h.dugaan.map(d => esc(d.nama)).join('<br>') : 'Belum terdiagnosis'}</td>${isAdmin ? `<td>${esc(h.oleh)}</td>` : ''}<td style="white-space:nowrap"><a class="btn btn-sm" href="${ROOT}hasil.html?id=${h.id}">Lihat</a> <button type="button" class="btn btn-sm btn-danger" data-del="${h.id}" aria-label="Hapus riwayat ${esc(h.pelanggan.nama)}, ${esc(h.pelanggan.plat)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted">Tidak ada yang cocok.</td></tr>';
      };

      /* Hapus riwayat: konfirmasi dulu, hanya riwayat milik sendiri (admin: semua) */
      const dlg = $('#dlg');
      const hapus = id => {
        const h = history.find(x => String(x.id) === id);
        if (!h || (!isAdmin && h.oleh !== me.username)) return;
        const p = h.pelanggan;
        dlg.innerHTML = `<form method="dialog"><h2>Hapus riwayat ini?</h2>
          <p class="muted" style="margin:.5rem 0 1.2rem">${esc(p.merk + ' ' + p.seri)} · ${esc(p.plat)} atas nama ${esc(p.nama)} (${tgl(h.waktu)}) akan dihapus dan tidak dapat dikembalikan.</p>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn" id="batal">Batal</button><button class="btn btn-danger" id="ya">Ya, hapus</button></div></form>`;
        $('#batal').onclick = () => dlg.close();
        dlg.querySelector('form').onsubmit = e => {
          e.preventDefault();
          const i = history.findIndex(x => String(x.id) === id);
          if (i >= 0) history.splice(i, 1);
          saveHistory();
          dlg.close();
          if (myHistory().length) draw(); else $('#view').innerHTML = kosong();
        };
        dlg.showModal();
      };
      $('#rows').addEventListener('click', e => {
        const b = e.target.closest('[data-del]');
        if (b) hapus(b.dataset.del);
      });
      $$('.toolbar > *').forEach(el => el.addEventListener('input', draw));
      draw();
    },

    basis() {
      const motor = r => (r.motor && r.motor.length ? esc(r.motor.join(', ')) : 'Semua');
      const rKer = db.rules.filter(r => r.maka.startsWith('P')), rSis = db.rules.filter(r => r.maka.startsWith('I'));
      $('#view').innerHTML = `
        <div class="banner">Basis pengetahuan gabungan dari ${REFERENSI.length} jurnal: ${db.gejala.length} gejala, ${db.kerusakan.length} dugaan kerusakan, ${rKer.length} rule diagnosis dan ${rSis.length} rule pengelompokan sistem. Urutan pemeriksaan disusun dari praktik umum bengkel dan perlu divalidasi mekanik.</div>
        <h2 style="margin-top:1.5rem">Aturan diagnosis (Rule Base)</h2>
        <div class="table-wrap"><table><thead><tr><th>Rule</th><th>IF (semua premis)</th><th>THEN</th><th>Berlaku untuk</th><th>Sumber</th></tr></thead><tbody>${rKer.map(r => `<tr><td><b>${esc(r.id)}</b></td><td>${r.jika.map(chip).join(' AND ')}</td><td>${chip(r.maka)} ${esc(factName(r.maka))}</td><td>${motor(r)}</td><td>${esc(r.sumber || '–')}</td></tr>`).join('')}</tbody></table></div>
        <h2 style="margin-top:2rem">Pengelompokan sistem (iterasi ke-2)</h2>
        <div class="table-wrap"><table><thead><tr><th>Rule</th><th>IF</th><th>THEN</th></tr></thead><tbody>${rSis.map(r => `<tr><td><b>${esc(r.id)}</b></td><td>${r.jika.map(chip).join(' AND ')}</td><td>${chip(r.maka)} ${esc(factName(r.maka))}</td></tr>`).join('')}</tbody></table></div>
        <h2 style="margin-top:2rem">Gejala</h2>
        <div class="table-wrap"><table><thead><tr><th>Kode</th><th>Gejala</th><th>Kategori</th></tr></thead><tbody>${db.gejala.map(g => `<tr><td>${chip(g.id)}</td><td>${esc(g.teks)}</td><td>${esc(g.kategori)}</td></tr>`).join('')}</tbody></table></div>
        <h2 style="margin-top:2rem">Kerusakan dan urutan pemeriksaan</h2>
        <div class="table-wrap"><table><thead><tr><th>Kode</th><th>Dugaan</th><th>Urutan pemeriksaan</th></tr></thead><tbody>${db.kerusakan.map(k => `<tr><td>${chip(k.id)}</td><td>${esc(k.nama)}</td><td>${k.urutan.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div>
        <h2 style="margin-top:2rem">Referensi</h2>
        <ol class="cek">${REFERENSI.map(r => `<li style="margin-bottom:.5rem">${esc(r)}</li>`).join('')}</ol>`;
    },

    profil() {
      $('#profilForm').elements.nama.value = me.nama;
      $('#profilForm').addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target, msg = $('#formError');
        if (!f.elements.nama.value.trim()) { msg.textContent = 'Nama wajib diisi.'; return; }
        if (f.elements.password.value && f.elements.password.value.length < 6) { msg.textContent = 'Password baru minimal 6 karakter.'; return; }
        me.nama = f.elements.nama.value.trim();
        if (f.elements.password.value) { me.salt = acak(); me.hash = hashPw(f.elements.password.value, me.salt); delete me.ganti; }
        if (!saveUsers()) return;
        f.elements.password.value = '';
        const who = $('.who'); if (who) who.textContent = me.nama;
        msg.style.color = 'var(--ok)';
        msg.textContent = 'Perubahan tersimpan.';
      });
    },

    'admin-index'() {
      const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
      const per = days.map(d => history.filter(h => new Date(h.waktu).toDateString() === d.toDateString()).length);
      const mx = Math.max(1, ...per);
      const unsolved = history.filter(h => !h.dugaan.length).length;
      const solved = history.length - unsolved;
      const demo = users.filter(u => u.ganti).map(u => u.username);
      $('#view').innerHTML = `
        ${demo.length ? `<div class="banner" role="alert">Akun bawaan <b>${esc(demo.join(', '))}</b> masih memakai password demo. Ganti lewat <a href="${ROOT}profil.html">Profil</a> sebelum dipakai di bengkel. Catatan: login ini hanya di sisi browser, bukan pengamanan sungguhan.</div>` : ''}
        <div class="klaster">
          <div class="odo-baris">${odometer(history.length, 'Diagnosis')}${odometer(unsolved, 'Belum terdiagnosis')}${odometer(db.rules.length, 'Rule')}${odometer(users.filter(u => u.role === 'mekanik').length, 'Mekanik')}</div>
          ${dial(history.length ? solved / history.length * 100 : 0, 'Tingkat terdiagnosis', solved + ' dari ' + history.length)}
          ${lampu(unsolved === 0, unsolved ? unsolved + ' perlu perhatian' : 'semua terdiagnosis')}
        </div>
        ${history.length ? `<div class="grid grid-2" style="margin-top:1rem">
          <div class="card"><h3>Diagnosis 7 hari terakhir</h3><div class="cols" style="margin-top:1rem">${per.map((n, i) => `<div><span>${n}</span><i style="height:${Math.max(3, n / mx * 90)}px"></i>${days[i].toLocaleDateString('id-ID', { weekday: 'short' })}</div>`).join('')}</div></div>
          <div class="card"><h3>Dugaan terbanyak</h3><div style="margin-top:1rem">${bars(countBy(history, h => h.dugaan.map(d => d.nama)).slice(0, 5))}</div></div>
          <div class="card"><h3>Motor terbanyak</h3><div style="margin-top:1rem">${bars(countBy(history, h => h.pelanggan.merk + ' ' + h.pelanggan.seri).slice(0, 5))}</div></div>
          <div class="card"><h3>Perlu perhatian</h3><p class="muted" style="margin-top:.6rem">${unsolved ? `${unsolved} diagnosis belum terdiagnosis. Periksa gejalanya di Riwayat, lalu pertimbangkan menambah rule.` : 'Semua diagnosis menghasilkan dugaan.'}</p></div></div>`
          : '<div style="margin-top:1rem">' + emptyState('Belum ada diagnosis', 'Statistik akan muncul setelah mekanik membuat diagnosis.', 'katalog.html', 'Coba diagnosis') + '</div>'}`;
    }
  };

  /* ================= CRUD admin ================= */
  const motorOpts = () => db.motor.map(m => [m.merk, m.merk]);
  const CRUD = {
    gejala: {
      title: 'Data Gejala', list: 'gejala', prefix: 'G',
      cols: [['Kode', r => chip(r.id)], ['Gejala', r => esc(r.teks)], ['Kategori', r => esc(r.kategori)], ['Eksklusif', r => r.x ? chip(r.x) : '–']],
      fields: [
        ['teks', 'Teks gejala', 'text'],
        ['kategori', 'Kategori', 'select', () => KATEGORI.map(k => [k, k])],
        ['x', 'Eksklusif dengan', 'select', () => [['', 'Tidak ada'], ...db.gejala.map(g => [g.id, g.id + ' ' + g.teks])]]
      ]
    },
    kerusakan: {
      title: 'Data Kerusakan', list: 'kerusakan', prefix: 'P',
      cols: [['Kode', r => chip(r.id)], ['Dugaan', r => esc(r.nama)], ['Urutan pemeriksaan', r => r.urutan.map(esc).join('<br>')]],
      fields: [['nama', 'Nama dugaan kerusakan', 'text'], ['urutan', 'Urutan pemeriksaan (satu langkah per baris)', 'lines']]
    },
    rule: {
      title: 'Data Rule', list: 'rules', prefix: 'R',
      cols: [['Rule', r => `<b>${esc(r.id)}</b>`], ['IF', r => r.jika.map(chip).join(' AND ')], ['THEN', r => chip(r.maka) + ' ' + esc(factName(r.maka))],
        ['Berlaku', r => r.motor && r.motor.length ? esc(r.motor.join(', ')) : 'Semua'], ['Sumber', r => esc(r.sumber || '–')]],
      fields: [
        ['jika', 'IF: pilih premis lalu tekan "+ AND"', 'premis'],
        ['maka', 'THEN: kesimpulan', 'select', () => [['', 'Pilih kesimpulan'], ...[...db.antara, ...db.kerusakan].map(f => [f.id, f.id + ' ' + f.nama])]],
        ['motor', 'Berlaku untuk motor (satu per baris, mis. "Honda" atau "Yamaha NMAX"; kosongkan = semua motor)', 'lines', null, true],
        ['sumber', 'Sumber / referensi (opsional)', 'text', null, true]
      ]
    },
    motor: {
      title: 'Data Motor', list: 'motor', key: 'merk',
      cols: [['Merk', r => esc(r.merk)], ['Seri', r => esc(r.seri.join(', '))]],
      fields: [['merk', 'Merk', 'text'], ['seri', 'Seri (satu per baris)', 'lines']]
    }
  };

  function crudPage(name) {
    const cfg = CRUD[name], key = cfg.key || 'id', dlg = $('#dlg');
    const list = () => db[cfg.list];
    let premis = [];

    let cari = '';
    const draw = () => {
      const q = cari.toLowerCase();
      const baris = list().filter(r => !q || JSON.stringify(r).toLowerCase().includes(q));
      $('#view').innerHTML = `<div class="toolbar"><button class="btn btn-primary" id="add">+ Tambah</button><input id="cariCrud" type="search" placeholder="Cari di tabel ini" aria-label="Cari data" value="${esc(cari)}"><span class="muted">${baris.length} dari ${list().length} data</span></div>
        <div class="table-wrap"><table><thead><tr>${cfg.cols.map(c => `<th>${c[0]}</th>`).join('')}<th></th></tr></thead><tbody>${baris.map(r =>
          `<tr>${cfg.cols.map(c => `<td>${c[1](r)}</td>`).join('')}<td><button class="btn btn-sm" data-edit="${esc(r[key])}">Ubah</button> <button class="btn btn-sm btn-danger" data-del="${esc(r[key])}">Hapus</button></td></tr>`).join('')}</tbody></table></div>`;
      $('#add').onclick = () => open('');
      $$('[data-edit]').forEach(b => { b.onclick = () => open(b.dataset.edit); });
      $$('[data-del]').forEach(b => { b.onclick = () => remove(b.dataset.del); });
      const c = $('#cariCrud');
      c.addEventListener('input', () => { cari = c.value; draw(); const n = $('#cariCrud'); n.focus(); n.setSelectionRange(cari.length, cari.length); });
    };

    const premisChips = () => {
      $('#chips').innerHTML = premis.map(p => `<span class="chip">${esc(p)}<button type="button" data-rm="${p}" aria-label="Hapus ${p}">×</button></span>`).join(' AND ') || '<span class="muted">Belum ada premis</span>';
      $$('[data-rm]').forEach(b => { b.onclick = () => { premis = premis.filter(p => p !== b.dataset.rm); premisChips(); }; });
    };

    function open(id) {
      const row = list().find(r => r[key] === id) || {};
      premis = [...(row.jika || [])];
      const inputs = cfg.fields.map(([n, label, type, opts]) => {
        let el;
        if (type === 'select') el = `<select name="${n}" id="f-${n}">${opts().map(([v, t]) => `<option value="${esc(v)}" ${v === (row[n] || '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
        else if (type === 'lines') el = `<textarea name="${n}" id="f-${n}">${esc((row[n] || []).join('\n'))}</textarea>`;
        else if (type === 'premis') el = `<div class="toolbar"><select id="pick">${[...db.gejala, ...db.kerusakan, ...db.antara].map(f => `<option value="${f.id}">${f.id} ${esc(f.teks || f.nama)}</option>`).join('')}</select><button type="button" class="btn" id="addp">+ AND</button></div><div id="chips"></div>`;
        else el = `<input name="${n}" id="f-${n}" value="${esc(row[n] || '')}">`;
        return `<div class="field"><label for="f-${n}">${label}</label>${el}</div>`;
      }).join('');
      dlg.innerHTML = `<form method="dialog" id="crudForm"><h2>${id ? 'Ubah' : 'Tambah'} data</h2>${inputs}<p class="error" id="formError" role="alert"></p><div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn" id="cancel">Batal</button><button class="btn btn-primary">Simpan</button></div></form>`;
      if ($('#chips')) { premisChips(); $('#addp').onclick = () => { const v = $('#pick').value; if (!premis.includes(v)) premis.push(v); premisChips(); }; }
      $('#cancel').onclick = () => dlg.close();
      $('#crudForm').onsubmit = e => { e.preventDefault(); save(id, e.target); };
      dlg.showModal();
    }

    function save(id, form) {
      const err = m => { $('#formError').textContent = m; };
      const get = n => form.elements[n].value.trim();
      const lines = n => get(n).split('\n').map(s => s.trim()).filter(Boolean);
      const obj = {};
      for (const [n, , type] of cfg.fields) {
        if (type === 'lines') obj[n] = lines(n);
        else if (type === 'premis') obj[n] = [...premis];
        else obj[n] = get(n);
      }
      if (name === 'gejala' ? !obj.teks : name === 'rule' ? !obj.jika.length || !obj.maka : name === 'kerusakan' ? !obj.nama || !obj.urutan.length : !obj.merk || !obj.seri.length) return err('Lengkapi semua isian wajib.');
      if (name === 'rule') {
        if (obj.jika.includes(obj.maka)) return err('Kesimpulan tidak boleh sama dengan premis.');
        if (obj.jika.some(a => obj.jika.includes((find(db.gejala, a) || {}).x))) return err('Premis berisi gejala yang saling eksklusif.');
      }
      if (name === 'motor' && db.motor.some(m => m.merk !== id && m.merk.toLowerCase() === obj.merk.toLowerCase())) return err('Merk sudah ada.');
      if (!id && cfg.prefix) {
        const n = Math.max(0, ...list().map(r => +r.id.slice(1) || 0)) + 1;
        obj.id = cfg.prefix + String(n).padStart(name === 'rule' ? 1 : 2, '0');
      } else if (id && cfg.prefix) obj.id = id;
      if (name === 'gejala') {
        db.gejala.forEach(g => { if (g.x === obj.id) g.x = ''; });
        if (obj.x) find(db.gejala, obj.x).x = obj.id;
      }
      const i = list().findIndex(r => r[key] === id);
      if (i < 0) list().push(obj); else list()[i] = obj;
      if (!saveDb()) return;
      dlg.close(); draw();
    }

    async function remove(id) {
      const used = db.rules.filter(r => r.jika.includes(id) || r.maka === id).map(r => r.id);
      if (used.length) {
        await tanya('Tidak bisa dihapus', `${id} masih dipakai oleh ${used.slice(0, 8).join(', ')}${used.length > 8 ? ` dan ${used.length - 8} rule lain` : ''}. Ubah atau hapus rule tersebut terlebih dahulu.`, { ya: 'Mengerti', batal: false });
        return;
      }
      if (!(await tanya('Hapus data?', `${id} akan dihapus dan tidak dapat dikembalikan.`, { ya: 'Ya, hapus', bahaya: true }))) return;
      db[cfg.list] = list().filter(r => r[key] !== id);
      if (name === 'gejala') db.gejala.forEach(g => { if (g.x === id) g.x = ''; });
      saveDb(); draw();
    }

    draw();
  }

  /* ================= Mulai ================= */
  if (!guard()) return;
  layout();
  renderNav();
  const page = document.body.dataset.page;
  if (page.startsWith('crud-')) crudPage(page.slice(5));
  else if (pages[page]) pages[page]();
})();
