/* Basis pengetahuan MotoDiagnosa (v5) — gabungan 8 sumber jurnal. Lihat CATATAN_BASIS_PENGETAHUAN.md. */
(function (root, factory) {
  const d = factory();
  if (typeof module === 'object' && module.exports) module.exports = d; else root.MotoData = d;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const KATEGORI = ['Starter & mesin', 'Performa & bahan bakar', 'Kelistrikan', 'Rem & kaki-kaki', 'Suara & transmisi', 'Indikator & sensor'];
  const [K1, K2, K3, K4, K5, K6] = KATEGORI;

  const SUMBER = {
    S: 'Selan dkk. (2023)', R: 'Rusdiansyah & Rantau (2018)', M: 'Muflih dkk. (2022)', Si: 'Simamora (2021)',
    Su: 'Supriyadi dkk. (2024)', Pr: 'Prastowo dkk. (2019)', N: 'Nugraha dkk. (2024)', A: 'Abid & Septiawan (2026)'
  };
  const REFERENSI = [
    'Selan, R. D., Nababan, D., Kelen, Y. P. K., & Ullu, H. H. (2023). Sistem Pakar Diagnosa Kerusakan Motor Matic Injection Menggunakan Metode Forward Chaining Berbasis Web. SisInfo, 5(1), 16–22.',
    'Rusdiansyah & Rantau, F. (2018). Sistem Pakar untuk Mendiagnosa Kerusakan Mesin Sepeda Motor Matic dengan Metode Forward Chaining. Jurnal PILAR Nusa Mandiri, 14(1), 35–42 (termasuk Bab III laporan penelitian, 3 pakar CV. Motorclinic Sejahtera Utama).',
    'Muflih, A., Evianty, A., & Taurusta, C. (2022). Sistem Pakar Diagnosa Kerusakan CVT Sepeda Motor Vario 125/150 LED Menggunakan Metode Forward Chaining Berbasis Website. Procedia of Engineering and Life Science, 3.',
    'Simamora, J. A. W. (2021). Sistem Pakar Mendeteksi Kerusakan Sepeda Motor N-Max Menggunakan Metode Forward Chaining Berbasis Android. Jurnal TeIKa, 11(2), 143–151.',
    'Supriyadi, Mulyanto, A., & Watini, S. (2024). Sistem Pakar untuk Mendiagnosis Kerusakan Kendaraan Motor Matic dengan Metode Forward Chaining dan Backward Chaining pada Bengkel Praktek Otomotif di SMK Ristek Karawang. Jurnal Informatika SIMANTIK, 9(2), 16–21.',
    'Prastowo, W. D., Kusrini, & Wibowo, F. W. (2019). Perancangan Sistem Pakar Final Check Motor Matic Menggunakan Metode Forward Chaining Studi Kasus AHASS 9677. Informasi Interaktif, 4(2), 114–121.',
    'Nugraha, I. S., Agustin, Y. H., & Rahayu, R. E. G. (2024). Pengembangan Sistem Pakar Diagnosa Kerusakan Motor Injeksi Matic Menggunakan Forward Chaining dan Expert System Development. Jurnal Algoritma, 21(1), 107–118.',
    'Abid, M. N. R., & Septiawan, T. (2026). Sistem Pakar Diagnosis Kerusakan Sepeda Motor Matic Berbasis Android Menggunakan Forward Chaining. Jurnal Ilmiah KOMPUTASI, 25(2), 263–272.'
  ];

  /* [id, teks, kategori, eksklusif-dengan] */
  const GEJALA = [
    ['G1', 'Saat motor distarter listrik atau starter tangan mesin tidak hidup', K1, 'G22'],
    ['G2', 'Mesin motor tidak hidup padahal bensin masih penuh', K1],
    ['G3', 'Saat berkendara tarikan gas terasa berat', K2],
    ['G4', 'Saat berkendara laju motor tersendat-sendat', K2],
    ['G5', 'Bahan bakar terasa boros', K2],
    ['G6', 'Saat diklakson atau bel tidak berbunyi', K3],
    ['G7', 'Lampu tidak menyala', K3],
    ['G8', 'Kelistrikan mati', K3],
    ['G9', 'Pengereman terasa keras', K4],
    ['G10', 'Pada saat rem berbunyi', K4],
    ['G11', 'Ban motor susah berputar', K4],
    ['G12', 'Pengereman terasa longgar', K4],
    ['G13', 'Distarter kaki mesin motor tidak hidup', K1],
    ['G14', 'Suara knalpot sering meletus-meletus', K2],
    ['G15', 'Keluar asap kehitaman pada knalpot', K2],
    ['G16', 'Bunyi ngelitik pada mesin', K5],
    ['G17', 'Suara mesin terdengar kasar', K5],
    ['G18', 'Terdengar suara kasar saat motor berjalan pelan-pelan', K5],
    ['G19', 'Mesin mudah panas', K5],
    ['G20', 'Kampas kopling lambat', K5],
    ['G21', 'Motor mati (tidak bisa hidup sama sekali)', K1, 'G78'],
    ['G22', 'Starter listrik tidak hidup, tetapi saat diengkol (kick starter) mesin bisa hidup', K1, 'G1'],
    ['G23', 'Saat tombol starter ditekan tidak terdengar suara dinamo, atau terdengar tetapi mesin tidak hidup', K1],
    ['G24', 'Aki sudah dicek bagus (tegangan normal), tetapi saat tombol starter ditekan mesin tetap tidak mau hidup', K1],
    ['G25', 'Saat diengkol atau distarter terasa ringan atau ngelos (tidak ada kompresi)', K1],
    ['G26', 'Kabel koil tidak mengeluarkan arus listrik / tidak ada percikan api dari koil', K3],
    ['G27', 'Timbul suara berisik pada cylinder head (kepala mesin bagian depan)', K5],
    ['G28', 'Noken as sudah dicek masih bagus, tetapi cylinder head masih berisik', K5],
    ['G29', 'Pelatuk klep sudah dicek masih bagus, tetapi suara berisik masih terdengar', K5],
    ['G30', 'Terdengar suara bergemerecak / gemericik dari dalam mesin', K5],
    ['G31', 'Tensioner otomatis sudah dicek normal, tetapi suara gemericik tetap ada', K5],
    ['G32', 'Saat ganti oli, oli terlihat kotor dan terdapat serpihan karet', K5],
    ['G33', 'Mesin motor terasa bergetar', K5],
    ['G34', 'Keluar asap putih dari knalpot saat start awal', K2],
    ['G35', 'Keluar asap putih tebal dari knalpot', K2],
    ['G36', 'Terasa getaran saat start awal / tarikan awal', K5],
    ['G37', 'Terdengar suara di sekitar CVT', K5],
    ['G38', 'Sering berdecit saat akselerasi', K5],
    ['G39', 'Tenaga mesin atau akselerasi berkurang (kurang bertenaga)', K2],
    ['G40', 'Lampu MIL (Malfunction Indicator Lamp) berkedip 1 kali', K6],
    ['G41', 'Lampu MIL berkedip 7 kali', K6],
    ['G42', 'Lampu MIL berkedip 12 kali', K6],
    ['G43', 'Indikator suhu menunjukkan garis panas', K6],
    ['G44', 'Terdapat suara benturan pada mesin', K5],
    ['G45', 'Kecepatan tidak optimal', K2],
    ['G46', 'Roda belakang tidak mau berputar', K5],
    ['G47', 'Putaran CVT terdengar gemericik', K5],
    ['G48', 'Akselerasi atau kecepatan tidak stabil', K2],
    ['G49', 'Puli depan baru dan puli belakang normal, tetapi tenaga tetap kurang', K5],
    ['G50', 'Terdengar suara benturan logam di area CVT', K5],
    ['G51', 'Putaran tengah sampai atas lemah', K2],
    ['G52', 'Putaran tengah bergetar dan menggerung', K5],
    ['G53', 'Mesin sehat dan gir reduksi halus, tetapi putaran mesin tidak normal', K5],
    ['G54', 'Kick starter macet', K1],
    ['G55', 'Kick starter berat dan tidak kembali ke posisi semula', K1],
    ['G56', 'Gir reduksi hancur', K5],
    ['G57', 'Bearing gir reduksi oblak (longgar)', K5],
    ['G58', 'Saat akselerasi terasa getaran pada bagian belakang motor', K4],
    ['G59', 'Saat roda belakang diputar di standar dua, roda terlihat tidak rata atau bergelombang', K4],
    ['G60', 'Saat tepi roda belakang digoyangkan, terasa goyangan pada swing arm (lengan ayun)', K4],
    ['G61', 'Saat berkendara terasa getaran pada bagian depan motor', K4],
    ['G62', 'Saat berbelok roda depan terasa bergeser dan bergetar di jalan tidak rata', K4],
    ['G63', 'Saat rem depan dipakai ketika berjalan, terasa getaran dan suara pada leher motor', K4],
    ['G64', 'Shockbreaker depan selalu kotor dan berminyak', K4],
    ['G65', 'Terasa oleng atau tidak stabil saat berbelok di tikungan', K4],
    ['G66', 'Tarikan kendaraan terasa molor', K2],
    ['G67', 'Semua lampu redup', K3],
    ['G68', 'Lampu cepat putus', K3],
    ['G69', 'Lampu sein tidak dapat berkedip', K3],
    ['G70', 'Akselerasi mesin menjadi lambat dan kecepatan menurun', K2],
    ['G71', 'Getaran tidak normal pada kecepatan rendah, dan mesin tersendat pada kecepatan tinggi', K5],
    ['G72', 'Terjadi getaran tidak normal pada bagian CVT', K5],
    ['G73', 'Pada kecepatan sedang terasa tenaga tertahan lalu kembali normal', K2],
    ['G74', 'Berjalan mbrebet-mbrebet (terasa tersendat dan bergetar kasar)', K2],
    ['G75', 'Tarikan motor menghentak-hentak', K2],
    ['G76', 'Saat berjalan kemudi terasa berat dikendalikan', K4],
    ['G77', 'Kemudi condong ke kanan atau kiri saat berjalan', K4],
    ['G78', 'Mesin masih dapat dihidupkan (tetapi tidak normal)', K1, 'G21']
  ].map(([id, teks, kategori, x]) => ({ id, teks, kategori, x: x || '' }));

  /* [id, nama, urutan pemeriksaan]. P1–P8 dari Selan dkk.; P9+ dari sumber lain. Urutan pemeriksaan
     disusun penulis dari praktik umum bengkel (jurnal hanya memuat solusi sangat singkat) dan WAJIB divalidasi mekanik. */
  const KERUSAKAN = [
    ['P1', 'Injeksi', ['Baca kode kedipan lampu MIL atau scan dengan alat diagnosa PGM-FI', 'Periksa tegangan aki dan kabel massa', 'Cek suplai bensin: dengarkan pompa saat kunci ON dan ukur tekanan sesuai manual', 'Periksa konektor injektor dan ukur resistansi injektor sesuai manual', 'Cek semprotan injektor; bersihkan atau ganti bila buntu/bocor']],
    ['P2', 'Busi', ['Lepas busi, lihat warna elektroda (cokelat muda = normal, hitam basah = campuran kaya, putih = campuran miskin)', 'Periksa isolator retak, elektroda aus, dan celah busi sesuai manual', 'Bersihkan atau ganti busi bila kotor/aus', 'Uji percikan api: tempelkan busi ke massa mesin lalu starter', 'Periksa tutup busi dan kabel dari koil']],
    ['P3', 'Aki', ['Ukur tegangan aki dengan voltmeter (±12,6 V penuh; di bawah 12 V = lemah)', 'Periksa terminal: kendur, kotor, atau korosi', 'Isi ulang (charge) aki; ganti bila cepat drop lagi', 'Cek pengisian saat mesin hidup (±13,5–15 V); bila tidak, periksa kiprok', 'Periksa sekering utama']],
    ['P4', 'Rem', ['Periksa ketebalan kampas rem dan batas aus', 'Periksa minyak rem (level, warna) untuk rem cakram; setel kabel untuk rem tromol', 'Periksa piringan/tromol: baret, bengkok, atau licin', 'Periksa kaliper dan seal; bersihkan serta lumasi pin kaliper', 'Putar roda dengan tangan, pastikan kampas tidak menyangkut']],
    ['P5', 'Roller', ['Buka cover CVT dan lepas puli primer', 'Periksa roller: bentuk (tidak peyang/rata), berat, dan permukaan', 'Ukur diameter roller dengan jangka sorong; ganti satu set bila aus', 'Periksa dinding puli dan bushing; bersihkan dari debu kampas/oli', 'Pasang kembali dan uji tarikan awal']],
    ['P6', 'Celah klep', ['Dinginkan mesin, buka tutup klep, posisikan piston di TMA kompresi', 'Ukur celah klep isap dan buang dengan feeler gauge', 'Bandingkan dengan spesifikasi manual', 'Setel bila di luar batas dan kencangkan locknut', 'Periksa pelatuk dan noken as']],
    ['P7', 'CVT', ['Periksa cover dan saringan udara CVT (kotor/basah)', 'Periksa V-belt: retak, aus, lebar minimum', 'Periksa kampas kopling dan mangkuk kopling', 'Periksa roller, slider, serta puli depan dan belakang', 'Bersihkan, ganti komponen aus, pasang kembali, uji jalan']],
    ['P8', 'ECM', ['Pastikan aki, sekering, dan konektor ECM tidak bermasalah', 'Periksa soket dan kabel ECM (kotor, basah, longgar)', 'Baca kode MIL/scan untuk menyingkirkan sensor dan injektor', 'Bandingkan dengan ECM unit lain yang normal bila tersedia', 'Ganti ECM hanya setelah komponen lain dipastikan normal']],
    ['P9', 'Ignition coil', ['Pastikan aki normal', 'Periksa tutup busi dan kabel dari koil ke busi', 'Uji percikan api dari koil', 'Ukur resistansi kumparan primer dan sekunder sesuai manual', 'Ganti koil bila tidak ada percikan; bila percikan lemah periksa daya aki, lalu ECM']],
    ['P10', 'Sekering aki', ['Buka kotak sekering, periksa sekering utama (putus/meleleh)', 'Cek kontinuitas sekering dengan multimeter', 'Cari penyebab putus (korsleting) sebelum mengganti', 'Ganti dengan sekering ampere yang sama, jangan diganti kawat', 'Tes starter listrik kembali']],
    ['P11', 'Dinamo starter', ['Pastikan aki normal dan terminal kencang', 'Periksa relay/magnetic switch starter (terdengar "klik"?)', 'Periksa kabel positif menuju dinamo starter', 'Lepas dinamo starter: periksa arang (brush) dan komutator', 'Servis atau ganti dinamo bila arang habis/komutator rusak']],
    ['P12', 'Klep', ['Lakukan uji kompresi mesin', 'Bila kompresi rendah, periksa celah klep dan penyetelannya', 'Buka kepala silinder: periksa dudukan dan klep (bengkok, bocor, gosong)', 'Skir klep atau ganti klep dan seal sesuai kondisi', 'Periksa ring piston sebagai pembanding']],
    ['P13', 'Noken as', ['Buka tutup klep', 'Periksa lobe noken as (aus/baret) dan ukur tinggi lobe', 'Periksa bantalan (laker) noken as dan celah oli', 'Ganti noken as bila melewati batas aus', 'Periksa saluran dan tekanan oli pelumas']],
    ['P14', 'Pelatuk klep', ['Buka tutup klep', 'Periksa pelatuk dan poros: aus, baret, longgar', 'Ukur celah poros pelatuk', 'Ganti pelatuk/poros yang aus, setel ulang celah klep', 'Periksa level dan kondisi oli mesin']],
    ['P15', 'Bos klep', ['Lepas kepala silinder', 'Ukur celah bos klep (valve guide) terhadap batang klep', 'Goyangkan klep; bila oblak berlebih, bos klep aus', 'Ganti bos klep dan seal klep', 'Skir klep setelah bos klep diganti']],
    ['P16', 'Tensioner otomatis', ['Dengarkan suara pada langsam dan saat putaran naik', 'Buka dan periksa tensioner otomatis (pegas, pengunci)', 'Periksa gerak batang tensioner (tidak macet, tidak mundur)', 'Setel ulang atau ganti tensioner', 'Periksa rantai keteng dan rel sekalian']],
    ['P17', 'Rantai keteng', ['Buka tutup untuk melihat rantai keteng', 'Periksa kekencangan dan kerenggangan mata rantai', 'Bandingkan panjang rantai dengan standar', 'Ganti rantai keteng (satu set dengan tensioner/rel bila perlu)', 'Pastikan tanda timing (pas) sesuai saat pemasangan']],
    ['P18', 'Rel tensioner', ['Kuras oli, periksa serpihan karet pada oli dan magnet', 'Buka tutup dan periksa rel (guide) keteng: karet terkelupas/aus', 'Periksa rantai keteng dan tensioner', 'Ganti rel tensioner (dan rantai bila aus)', 'Ganti oli dan saringan oli setelah pekerjaan']],
    ['P19', 'Bearing kruk as', ['Dengarkan suara dan getaran mesin hidup (kasar dari bawah)', 'Setelah blok dibelah, periksa oblak kruk as dengan dial gauge', 'Ukur celah oli bearing', 'Ganti set bearing atau kruk as sesuai kondisi', 'Periksa tekanan oli dan saringan oli']],
    ['P20', 'Stang piston', ['Dengarkan suara "tok-tok" pada putaran rendah', 'Buka blok mesin: periksa celah big end dan small end', 'Periksa pen piston dan bushing', 'Ganti stang piston dan bearing big end', 'Periksa kruk as untuk kerusakan sekunder']],
    ['P21', 'Seal bos klep', ['Perhatikan asap putih saat start awal (terutama pagi hari)', 'Buka tutup klep dan kepala silinder', 'Periksa seal klep (keras, retak, sobek)', 'Ganti seal bos klep seluruhnya', 'Pantau konsumsi oli setelah perbaikan']],
    ['P22', 'Ring piston', ['Lakukan uji kompresi (basah dan kering)', 'Periksa konsumsi oli dan asap putih tebal yang terus-menerus', 'Buka silinder: ukur celah ujung ring dan alur ring', 'Ganti ring piston (hone atau boring silinder bila perlu)', 'Periksa dinding silinder dan piston']],
    ['P23', 'Pemasangan mur kopling secondary', ['Buka cover CVT', 'Periksa kekencangan mur kopling sekunder (puli belakang)', 'Periksa ulir mur dan poros: rusak atau slop', 'Kencangkan sesuai torsi manual; ganti mur/ulir yang rusak', 'Periksa mangkuk kopling dan pengunci']],
    ['P24', 'V-belt', ['Buka cover CVT', 'Periksa V-belt: retak, gripis, mengkilap', 'Ukur lebar V-belt dengan jangka sorong; ganti bila di bawah batas', 'Periksa puli depan dan belakang yang aus (penyebab V-belt cepat rusak)', 'Ganti V-belt, sebaiknya bersama roller bila sudah waktunya']],
    ['P25', 'Kampas kopling sentrifugal', ['Buka cover CVT dan lepas rumah kopling', 'Ukur ketebalan kampas kopling', 'Periksa pegas kopling dan mangkuk kopling (baret, glazing)', 'Ganti kampas satu set dan pegas bila aus', 'Bersihkan dari oli yang mengotori kampas']],
    ['P26', 'Sensor MAP', ['Catat jumlah kedipan MIL (1 kali) dan konfirmasi dengan manual servis modelnya', 'Periksa selang/saluran sensor MAP: bocor atau tersumbat', 'Periksa konektor dan kabel sensor', 'Ukur tegangan sensor sesuai manual', 'Ganti sensor MAP bila di luar spesifikasi']],
    ['P27', 'Sensor EOT (suhu oli)', ['Catat jumlah kedipan MIL (7 kali) dan konfirmasi dengan manual servis modelnya', 'Periksa konektor dan kabel sensor suhu oli', 'Ukur resistansi sensor dingin dan panas sesuai manual', 'Pastikan level dan kondisi oli mesin', 'Ganti sensor EOT bila tidak sesuai spesifikasi']],
    ['P28', 'Mesin overheat (gangguan sistem pendingin)', ['Periksa level dan kondisi cairan pendingin (bila berpendingin cairan) atau kipas pendingin', 'Periksa kebocoran radiator, selang, dan water pump', 'Periksa kipas serta sensor suhu/termostat', 'Periksa level dan kualitas oli mesin', 'Periksa kebersihan sirip pendingin dan celah klep']],
    ['P29', 'Komstir (race ball kit)', ['Angkat roda depan, putar stang kiri-kanan: rasakan kasar, macet, atau "klik"', 'Goyangkan fork maju-mundur: periksa oblak pada leher stang', 'Periksa dan kencangkan mur komstir sesuai torsi', 'Bersihkan, beri gemuk, atau ganti race ball (bearing komstir)', 'Uji jalan: kestabilan saat berbelok']],
    ['P30', 'Velg roda belakang', ['Putar roda belakang di standar dua, periksa oleng samping dan atas-bawah', 'Periksa velg: benjol atau bengkok', 'Periksa ban: tidak rata atau ada tonjolan', 'Luruskan atau ganti velg', 'Periksa baut as dan bearing roda']],
    ['P31', 'Lengan ayun (swing arm)', ['Goyangkan roda belakang ke samping, periksa oblak pada swing arm', 'Periksa bushing/bearing lengan ayun dan baut as', 'Kencangkan sesuai torsi', 'Ganti bushing/bearing yang aus', 'Periksa shockbreaker belakang']],
    ['P32', 'Bantalan (laher) roda depan', ['Angkat roda depan, putar dan rasakan kasar atau bunyi', 'Goyangkan roda ke samping: periksa oblak', 'Lepas roda dan periksa laher roda depan', 'Ganti laher dan seal bila aus', 'Periksa as roda, cakram, dan kaliper']],
    ['P33', 'Shockbreaker depan', ['Periksa rembesan oli pada tabung shock depan', 'Tekan ke bawah beberapa kali: periksa gerak dan suara', 'Periksa seal dan seal debu', 'Ganti seal dan oli shock; ganti shock bila bengkok/aus', 'Periksa kelurusan fork']],
    ['P34', 'Kiprok (regulator)', ['Ukur tegangan aki saat mesin hidup di 3.000–5.000 rpm (normal ±13,5–15 V)', 'Bila tidak normal, periksa konektor dan kabel kiprok', 'Periksa output spul (alternator) sesuai manual', 'Ganti kiprok bila tegangan pengisian tidak normal', 'Periksa aki setelah penggantian (bisa rusak akibat pengisian berlebih)']],
    ['P35', 'Flasher (relay sein)', ['Periksa bohlam sein dan soketnya', 'Periksa sekering dan kabel sein', 'Uji relay flasher dengan unit yang bagus', 'Ganti flasher bila sein tidak berkedip normal', 'Periksa saklar sein di stang']],
    ['P36', 'Puli depan CVT', ['Buka cover CVT, lepas puli depan (primer)', 'Periksa dinding puli: aus, bergelombang, baret', 'Periksa bushing dan as puli', 'Ganti puli depan, sekaligus V-belt/roller bila perlu', 'Bersihkan, pasang ulang, uji akselerasi']],
    ['P37', 'Puli belakang (secondary) CVT', ['Lepas puli belakang (sekunder)', 'Periksa pegas torsi, slider, dan dinding puli', 'Periksa gerak geser puli (macet atau seret)', 'Ganti komponen yang aus (pegas, slider, puli)', 'Periksa pasangan V-belt dan kampas kopling']],
    ['P38', 'Gir reduksi', ['Kuras oli gigi dan periksa serbuk logam', 'Buka cover gir dan periksa gigi (rusak/aus)', 'Periksa bearing gir reduksi (oblak, bunyi)', 'Ganti gir dan bearing yang rusak', 'Isi oli gigi baru sesuai takaran']],
    ['P39', 'Kick starter', ['Tekan kick starter dan rasakan hambatannya', 'Buka cover kick starter: periksa gigi, pegas balik, dan pengunci', 'Periksa kondisi oli dan kotoran di rumah kick starter', 'Ganti pegas/gigi/komponen yang aus', 'Periksa mekanisme pengait ke kruk as']],
    ['P40', 'Pompa bensin (fuel pump)', ['Nyalakan kunci ON dan dengarkan dengung pompa bensin', 'Periksa sekering, relay, dan konektor pompa', 'Ukur tegangan di konektor pompa saat kunci ON', 'Ukur tekanan/debit bensin sesuai manual; periksa saringan bensin', 'Ganti pompa bila tekanan/debit rendah']]
  ].map(([id, nama, urutan]) => ({ id, nama: (/^(Mesin|Kerusakan)/.test(nama) ? '' : 'Kerusakan pada ') + nama, urutan }));

  const NMAX = ['Yamaha NMAX'], HONDA = ['Honda'];
  /* [jika, maka, sumber, motor] — R1–R8 persis Tabel 3 Selan dkk. (2023) */
  const RULE = [
    ['G1 G2 G3 G4 G5', 'P1', 'S'], ['G1 G3 G14 G15', 'P2', 'S'], ['G1 G6 G7 G8', 'P3', 'S,A,Pr'], ['G4 G9 G10 G11 G12', 'P4', 'S'],
    ['G3 G13 G16 G17 G18', 'P5', 'S'], ['G3 G19', 'P6', 'S,A'], ['G3 G18 G20', 'P7', 'S,A'], ['G4 G21', 'P8', 'S'],
    ['G1 G2', 'P2', 'R'], ['G1 G2 G26', 'P9', 'R,N'], ['G22', 'P10', 'R,N'], ['G22 G23', 'P3', 'R,N'], ['G22 G23 G24', 'P11', 'R,N'],
    ['G1 G25', 'P12', 'R,N'], ['G16 G27', 'P13', 'R'], ['G16 G27 G28', 'P14', 'R'], ['G16 G27 G28 G29', 'P15', 'R'],
    ['G30', 'P16', 'R'], ['G3 G17', 'P16', 'Si,A'], ['G30 G31', 'P17', 'R'], ['G30 G31 G32', 'P18', 'R'],
    ['G33', 'P19', 'R'], ['G33 G17', 'P20', 'R'], ['G34', 'P21', 'R,N'], ['G34 G35', 'P22', 'R'],
    ['G36', 'P23', 'R'], ['G36 G37 G38', 'P24', 'R'], ['G36 G37', 'P5', 'R,N'], ['G36 G37 G39', 'P25', 'R,N'],
    ['G40', 'P26', 'R,Su', HONDA], ['G41', 'P27', 'R,Su', HONDA], ['G42', 'P1', 'R', HONDA], ['G19 G43', 'P28', 'Su'],
    ['G3 G13 G14 G15', 'P2', 'A,Pr'], ['G13 G14 G15', 'P2', 'Si', NMAX], ['G1 G3 G5 G13', 'P1', 'A,Pr'],
    ['G1 G5 G48', 'P1', 'Si', NMAX], ['G1 G21 G48', 'P8', 'Si', NMAX], ['G65 G66', 'P29', 'Si', NMAX],
    ['G61 G62 G63', 'P29', 'A'], ['G76 G77', 'P29', 'Pr'], ['G58 G59', 'P30', 'A'], ['G58 G60', 'P31', 'A'],
    ['G61 G62', 'P32', 'A'], ['G61 G64', 'P33', 'A'], ['G1 G67 G68', 'P34', 'A'], ['G69', 'P35', 'A'],
    ['G3 G13 G17 G44 G45', 'P5', 'A'], ['G39 G70 G71 G72', 'P5', 'A'], ['G39 G73', 'P37', 'A'],
    ['G36 G39 G47 G48 G51 G53', 'P36', 'M', HONDA], ['G46 G49', 'P24', 'M', HONDA], ['G36 G39 G47 G48 G50 G51 G52', 'P37', 'M', HONDA],
    ['G56 G57', 'P38', 'M'], ['G54 G55', 'P39', 'M'],
    ['G3 G17', 'P6', 'Pr'], ['G3 G17 G20', 'P7', 'Pr'], ['G3 G39 G45', 'P5', 'Pr'], ['G21 G74', 'P8', 'Pr'],
    ['G5 G13 G75', 'P40', 'Pr'], ['G13 G74 G78', 'P9', 'Pr']
  ];
  /* Pengelompokan kerusakan -> sistem (fakta antara). Ini pengelompokan penulis, bukan dari jurnal. */
  const SISTEM = [
    ['I1', 'Sistem kelistrikan & pengisian', 'P3 P10 P11 P34 P35'],
    ['I2', 'Sistem pengapian & bahan bakar (injeksi)', 'P1 P2 P8 P9 P26 P27 P40'],
    ['I3', 'Mesin bagian atas, bawah & pelumasan', 'P6 P12 P13 P14 P15 P16 P17 P18 P19 P20 P21 P22 P28'],
    ['I4', 'Sistem CVT & transmisi', 'P5 P7 P23 P24 P25 P36 P37 P38 P39'],
    ['I5', 'Sistem rem & kaki-kaki', 'P4 P29 P30 P31 P32 P33']
  ];

  const rules = RULE.map(([jika, maka, s, motor], i) => ({
    id: 'R' + (i + 1), jika: jika.split(' '), maka, sumber: s.split(',').map(k => SUMBER[k]).join('; '), motor: motor ? [...motor] : []
  }));
  for (const [id, , ks] of SISTEM) for (const p of ks.split(' ')) {
    rules.push({ id: 'R' + (rules.length + 1), jika: [p], maka: id, sumber: 'Pengelompokan sistem (penulis)', motor: [] });
  }

  const SEED = {
    versi: 5,
    gejala: GEJALA,
    antara: SISTEM.map(([id, nama]) => ({ id, nama })),
    kerusakan: KERUSAKAN,
    rules,
    motor: [
      { merk: 'Honda', seri: ['BeAT', 'Genio', 'Scoopy', 'Vario 125', 'Vario 160', 'PCX 160'] },
      { merk: 'Yamaha', seri: ['Mio M3', 'FreeGo', 'Fazzio', 'Aerox 155', 'NMAX'] },
      { merk: 'Suzuki', seri: ['Nex II', 'Address'] }
    ]
  };
  const SEED_USERS = [
    { nama: 'Admin Bengkel', username: 'admin', password: 'admin123', role: 'admin', ganti: true },
    { nama: 'Mekanik Demo', username: 'mekanik', password: 'mekanik123', role: 'mekanik', ganti: true }
  ];
  return { KATEGORI, SUMBER, REFERENSI, SEED, SEED_USERS };
});
