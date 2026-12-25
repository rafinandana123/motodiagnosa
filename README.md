# 🏍️ MotoDiagnosa

Sistem pakar berbasis web untuk membantu mekanik mendiagnosis kerusakan sepeda motor matic injeksi berdasarkan gejala, menggunakan metode **Forward Chaining**.

Studi kasus: bengkel **EgazR Motor, Madiun**.

## ✨ Fitur

### Diagnosis
- Diagnosis berdasarkan gejala, disaring sesuai merek dan seri motor
- Dugaan kerusakan beserta urutan pemeriksaannya
- Jejak inferensi Forward Chaining
- Diagram bagian motor yang diduga bermasalah
- Validasi dan perapian format nomor polisi
- Data pelanggan tetap terisi saat kembali ke langkah sebelumnya

### Riwayat
- Menyimpan, melihat, dan menghapus hasil diagnosis
- Mencetak hasil atau menyimpannya sebagai PDF lewat browser

### Admin
- Mengelola gejala, jenis kerusakan, dan rule diagnosis
- Mengelola merek dan seri motor
- Melihat statistik dan seluruh riwayat diagnosis

### Antarmuka
- Tema oranye hangat
- Mode terang (bawaan) dan mode gelap
- Tampilan responsif untuk komputer dan HP

## 🧠 Alur Diagnosis

1. Pengguna login, lalu memilih merek dan seri motor.
2. Pengguna mengisi data pelanggan dan nomor polisi.
3. Pengguna memilih gejala yang dialami kendaraan.
4. Mesin inferensi mencocokkan gejala dengan rule secara berulang sampai tidak ada fakta baru.
5. Sistem menampilkan dugaan kerusakan dan urutan pemeriksaan.

Dugaan diurutkan dari rule dengan premis terbanyak (paling spesifik).

## 🔢 Format Nomor Polisi

| Bagian | Ketentuan |
|---|---|
| Kode wilayah | 1–2 huruf |
| Nomor | 1–4 angka, tidak diawali 0 |
| Huruf belakang | 0–3 huruf |

Contoh: `ae1234xx` otomatis dirapikan menjadi `AE 1234 XX`.

## 📚 Basis Pengetahuan

| Komponen | Jumlah |
|---|---:|
| Gejala | 78 |
| Jenis kerusakan | 40 |
| Rule diagnosis | 61 |
| Rule pengelompokan sistem | 40 |
| Referensi jurnal | 8 |

Daftar referensi dapat dilihat di halaman **Basis Pengetahuan** setelah login.

## 🛠️ Teknologi

HTML5, CSS3, dan JavaScript tanpa framework. Data disimpan di LocalStorage, dan pengujian memakai Node.js.

## 🚀 Cara Menjalankan

Persyaratan: Python 3 (atau server HTTP lokal lain) dan browser modern.

```bash
git clone https://github.com/rafinandana123/motodiagnosa.git
cd motodiagnosa
python -m http.server 8000
```

Buka `http://localhost:8000`. Di Windows, bila `python` tidak dikenali, gunakan `py -m http.server 8000`.

## 🔐 Akun Demo

| Peran | Username | Password |
|---|---|---|
| Administrator | `admin` | `admin123` |
| Mekanik | `mekanik` | `mekanik123` |

Akun ini hanya untuk demonstrasi.

## 🧪 Pengujian

Membutuhkan Node.js (versi LTS terbaru).

```bash
npm install
npm test
```

## 📁 Struktur Folder

```text
motodiagnosa/
├── admin/         # Halaman administrator
├── css/           # Stylesheet
├── js/            # Data, mesin inferensi, dan antarmuka
├── tests/         # Pengujian otomatis
├── *.html         # Halaman pengguna
├── package.json
└── README.md
```

## ⚠️ Keterbatasan

- Login berjalan di sisi browser, belum memakai autentikasi server.
- Data tersimpan di LocalStorage, sehingga tidak tersinkron antarperangkat.
- Hasil diagnosis adalah dugaan awal, bukan pengganti pemeriksaan mekanik.
- Rule diagnosis disusun dari studi literatur, sedangkan urutan pemeriksaan dan pengelompokan sistem disusun penulis. Semuanya perlu divalidasi mekanik berpengalaman.
- Validasi nomor polisi hanya memeriksa format, bukan keabsahan data kendaraan.

## 🎓 Informasi Proyek

Proyek tugas UAS di bidang sistem pakar.
