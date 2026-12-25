/* Mesin inferensi murni (tanpa DOM) agar bisa diuji di Node. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MotoEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const norm = s => String(s ?? '').trim().toLowerCase();

  /* Rule/kerusakan dengan field `motor` (mis. ['Honda'] atau ['Yamaha NMAX']) hanya berlaku untuk motor tsb. */
  function berlaku(item, merk, seri) {
    const m = item && item.motor;
    if (!m || !m.length) return true;
    const a = norm(merk), b = norm((merk || '') + ' ' + (seri || ''));
    return m.some(x => { const t = norm(x); return t && (t === a || t === b); });
  }

  /* Setiap iterasi memeriksa semua rule yang belum terpicu terhadap Working Memory di awal iterasi. */
  function forwardChaining(facts, rules) {
    const wm = [...facts];
    const fired = new Set();
    const trace = [];
    for (let n = 1; ; n++) {
      const start = [...wm];
      const rows = [];
      let added = false;
      for (const r of rules) {
        if (fired.has(r.id)) continue;
        const have = r.jika.filter(f => start.includes(f));
        const full = have.length === r.jika.length;
        let fresh = '';
        if (full) {
          fired.add(r.id);
          if (!wm.includes(r.maka)) { wm.push(r.maka); fresh = r.maka; added = true; }
        }
        rows.push({ rule: r.id, jika: r.jika, maka: r.maka, full, part: !full && have.length > 0, fresh });
      }
      trace.push({ n, wm: start, rows });
      if (!added) break;
    }
    return { wm, trace, fired: rules.filter(r => fired.has(r.id)) };
  }

  const urutId = (a, b) => a.localeCompare(b, undefined, { numeric: true });

  /* Urutkan dugaan: rule dengan premis terbanyak (paling spesifik) lebih dulu.
     `umum` berisi dugaan lain yang rule-nya strict-superset, tanda bahwa dugaan ini baru tahap awal. */
  function susun(kerusakan, wm, fired) {
    const hasil = kerusakan.filter(k => wm.includes(k.id)).map(k => {
      const rules = fired.filter(r => r.maka === k.id);
      return { ...k, rules, skor: Math.max(0, ...rules.map(r => r.jika.length)), umum: [] };
    });
    for (const a of hasil) for (const b of hasil) {
      if (a === b) continue;
      const lebihKhusus = b.rules.some(rb => a.rules.every(ra =>
        rb.jika.length > ra.jika.length && ra.jika.every(f => rb.jika.includes(f))));
      if (lebihKhusus) a.umum.push(b.id);
    }
    return hasil.sort((x, y) => y.skor - x.skor || y.rules.length - x.rules.length || urutId(x.id, y.id));
  }

  /* Rule yang premisnya terpenuhi sebagian (>= batas) dan belum menghasilkan dugaan itu. */
  function hampir(facts, rules, kerusakan, batas = 0.5, maks = 5, sudah = []) {
    const ids = new Set(kerusakan.map(k => k.id));
    const wm = new Set(facts), skip = new Set(sudah), per = new Map();
    for (const r of rules) {
      if (!ids.has(r.maka) || skip.has(r.maka)) continue;
      const ada = r.jika.filter(f => wm.has(f));
      if (!ada.length || ada.length === r.jika.length) continue;
      const persen = ada.length / r.jika.length;
      if (persen < batas) continue;
      const cur = per.get(r.maka);
      if (!cur || persen > cur.persen) per.set(r.maka, { rule: r.id, maka: r.maka, ada, kurang: r.jika.filter(f => !wm.has(f)), persen });
    }
    return [...per.values()].sort((a, b) => b.persen - a.persen || b.ada.length - a.ada.length || urutId(a.maka, b.maka)).slice(0, maks);
  }

  /* SHA-256 murni JS (tidak bergantung pada crypto.subtle yang butuh https). */
  const K = [], H0 = [];
  for (let c = 2; K.length < 64; c++) {
    let prima = true;
    for (let d = 2; d * d <= c; d++) if (c % d === 0) { prima = false; break; }
    if (!prima) continue;
    if (H0.length < 8) H0.push(((Math.sqrt(c) % 1) * 4294967296) | 0);
    K.push(((Math.cbrt(c) % 1) * 4294967296) | 0);
  }
  function sha256(str) {
    const bytes = [...new TextEncoder().encode(str)];
    const rr = (v, n) => (v >>> n) | (v << (32 - n));
    const len = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (len >>> (i * 8)) & 255);
    const H = [...H0], w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = (bytes[i + 4 * t] << 24) | (bytes[i + 4 * t + 1] << 16) | (bytes[i + 4 * t + 2] << 8) | bytes[i + 4 * t + 3];
      for (let t = 16; t < 64; t++) {
        const s0 = rr(w[t - 15], 7) ^ rr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rr(w[t - 2], 17) ^ rr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, j) => { H[j] = (H[j] + v) | 0; });
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* Hash password bergaram: SHA-256 berulang. Cukup untuk prototipe; produksi harus bcrypt/argon2 di server. */
  function hashPw(pw, salt, putaran = 3000) {
    let h = sha256(salt + pw);
    for (let i = 0; i < putaran; i++) h = sha256(h + salt + pw);
    return 'f1$' + h;
  }

  return { berlaku, forwardChaining, susun, hampir, sha256, hashPw };
});
