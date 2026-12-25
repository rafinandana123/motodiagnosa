const test = require('node:test'), assert = require('node:assert');
const { SEED } = require('../js/data.js');
const E = require('../js/engine.js');
const { gejala, kerusakan, antara, rules } = SEED;
const ids = a => a.map(x => x.id);
const semua = new Set([...ids(gejala), ...ids(kerusakan), ...ids(antara)]);
const motorUntuk = r => { const m = (r.motor[0] || 'Suzuki Nex II').split(' '); return [m[0], m.slice(1).join(' ')]; };
const jalan = (facts, merk = 'Suzuki', seri = 'Nex II') => {
  const a = rules.filter(r => E.berlaku(r, merk, seri)), fc = E.forwardChaining(facts, a);
  return { ...fc, dugaan: E.susun(kerusakan, fc.wm, fc.fired), aturan: a };
};

test('integritas data: id unik, referensi valid, tiap kerusakan punya rule & urutan', () => {
  for (const l of [gejala, kerusakan, antara, rules]) assert.equal(new Set(ids(l)).size, l.length);
  for (const r of rules) { r.jika.forEach(f => assert.ok(semua.has(f), `${r.id}: ${f}`)); assert.ok(semua.has(r.maka)); assert.ok(r.sumber); }
  for (const k of kerusakan) {
    assert.ok(rules.some(r => r.maka === k.id), k.id + ' tanpa rule');
    assert.ok(k.urutan.length >= 3, k.id + ' urutan kurang');
    assert.ok(rules.some(r => r.jika.length === 1 && r.jika[0] === k.id), k.id + ' belum masuk sistem');
  }
  for (const g of gejala) { assert.ok(rules.some(r => r.jika.includes(g.id)), g.id + ' tidak dipakai'); if (g.x) assert.equal(gejala.find(o => o.id === g.x).x, g.id); }
  const kunci = rules.map(r => r.jika.join() + '>' + r.maka + '>' + r.motor.join());
  assert.equal(new Set(kunci).size, rules.length, 'ada rule duplikat');
});

test('R1–R8 identik dengan Tabel 3 Selan dkk. (2023)', () => {
  const t = [['G1 G2 G3 G4 G5', 'P1'], ['G1 G3 G14 G15', 'P2'], ['G1 G6 G7 G8', 'P3'], ['G4 G9 G10 G11 G12', 'P4'], ['G3 G13 G16 G17 G18', 'P5'], ['G3 G19', 'P6'], ['G3 G18 G20', 'P7'], ['G4 G21', 'P8']];
  t.forEach(([j, m], i) => { assert.deepEqual(rules[i].jika, j.split(' ')); assert.equal(rules[i].maka, m); });
});

test('setiap rule terpicu oleh premisnya sendiri', () => {
  for (const r of rules.filter(r => r.maka.startsWith('P'))) {
    const [m, s] = motorUntuk(r);
    assert.ok(jalan(r.jika, m, s).wm.includes(r.maka), r.id);
  }
});

test('forward chaining berantai: kerusakan -> sistem pada iterasi ke-2', () => {
  const h = jalan(['G22']);
  assert.ok(h.wm.includes('P10') && h.wm.includes('I1'));
  assert.ok(h.trace.length >= 2);
});

test('urutan: rule paling spesifik di atas, yang umum ditandai', () => {
  const h = jalan(['G22', 'G23', 'G24']);
  assert.equal(h.dugaan[0].id, 'P11');
  const sekering = h.dugaan.find(d => d.id === 'P10');
  assert.ok(sekering.umum.includes('P11'));
});

test('contoh Rusdiansyah/Nugraha: G1 G2 G26 -> koil unggul atas busi', () => {
  const h = jalan(['G1', 'G2', 'G26']);
  assert.equal(h.dugaan[0].id, 'P9');
  assert.ok(h.dugaan.some(d => d.id === 'P2'));
});

test('filter motor: kode kedipan MIL hanya untuk Honda; rule NMAX hanya NMAX', () => {
  assert.ok(!jalan(['G40'], 'Suzuki', 'Nex II').wm.includes('P26'));
  assert.ok(jalan(['G40'], 'Honda', 'BeAT').wm.includes('P26'));
  assert.ok(!jalan(['G13', 'G14', 'G15'], 'Honda', 'BeAT').dugaan.some(d => d.rules.some(r => r.sumber === 'Simamora (2021)')));
  assert.ok(jalan(['G65', 'G66'], 'Yamaha', 'NMAX').wm.includes('P29'));
  assert.ok(!jalan(['G65', 'G66'], 'Yamaha', 'Fazzio').wm.includes('P29'));
});

test('hampir: 4 dari 5 gejala R1 muncul sebagai dugaan mendekati', () => {
  const h = jalan(['G1', 'G2', 'G3', 'G4']);
  const x = E.hampir(['G1', 'G2', 'G3', 'G4'], h.aturan, kerusakan, 0.5, 5, h.dugaan.map(d => d.id)).find(o => o.maka === 'P1');
  assert.deepEqual(x.kurang, ['G5']);
});

test('tanpa gejala cocok: tidak ada dugaan', () => assert.equal(jalan(['G9']).dugaan.length, 0));

test('SHA-256 & hashPw', () => {
  const c = require('crypto');
  for (const s of ['', 'abc', 'x'.repeat(300), 'halo ✓']) assert.equal(E.sha256(s), c.createHash('sha256').update(s).digest('hex'));
  assert.notEqual(E.hashPw('a', 's1'), E.hashPw('a', 's2'));
  assert.equal(E.hashPw('a', 's1'), E.hashPw('a', 's1'));
});
