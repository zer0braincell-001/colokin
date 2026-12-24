# Colokin, panduan untuk Claude

Simulator elektronika 3D di browser. JavaScript biasa, tanpa build. `PROMPT.md` berisi alur kerja, file ini berisi cara mengerjakannya.

## Patokan
Pemilik memakai ini untuk belajar, lalu membeli part yang sama dan merakitnya. **Kecocokan dengan barang asli mengalahkan segalanya**, termasuk kerapian kode. Angka tanpa bukti ditandai `umum` di `data.js`.

## Peta file
| File | Isi |
|---|---|
| `index.html` | Tata letak, CSS, urutan script |
| `bahasa.js` | Penerjemah sketch. `OTAK` = papan yang dikenal, `BAWAAN` = fungsi, `METODE` = method library |
| `rangkaian.js` | `KAT` = katalog part. `selesaikan()` = analisis simpul DC. `periksa*()` = peringatan. `waktu()` = gerak. `i2c*()` = bus |
| `pelajaran.js` | `L` = pelajaran, `catat()` dan `catatSeri()` = pencatat kemajuan |
| `panggung.js` | Model 3D: `buatPart`, `buatModul`, `buatEsp`, `buatMpu`. `segar()` = perubahan tiap bingkai |
| `data.js` | Fakta beserta sumbernya, dan daftar penyederhanaan |
| `app.js` | Antarmuka: `RAK` ikon, `KEL` kelompok rak, `ATUR` slider, `TAHAN` tombol tahan, `GANTI` sakelar, `PIL` pilihan, `nilai()` angka terukur |
| `alat/prompt.js` | Menyamakan `PROMPT.md` dan `prompt.js` dengan kode |

## Satuan dan titik
- 1 satuan = 2,54 mm, x ke kanan, z ke arah pengguna.
- Breadboard: baris `j`–`f` di atas celah, `e`–`a` di bawah. Rel `T-` `T+` (atas) dan `B+` `B-` (bawah), misalnya `T-3`.
- Uno: `D0`–`D13`, `A0`–`A5`, `5V`, `3V3`, `GND1`–`GND3`, `VIN`. Modul lepas: `<id>.<KODE>`.
- SuperMini adalah part yang ditancapkan di breadboard dan menggantikan Uno (`S.otak === 'c3'`). Kakinya disatukan dengan titik dalam `D0`–`D10`, `D20`, `D21`, `3V3`, `5V`, `GND1` lewat `KAKI_C3`.
- Di `bahasa.js`, tipe dalam `int` selalu 16 bit dan `long` selalu 32 bit. Papan 32 bit memetakan `int` milik sketch ke `long`.

## Menambah part
1. **Fakta.** Datasheet atau halaman penjual: urutan kaki, sisi mana yang terlihat, jarak kaki, ukuran, tegangan, arus, batas rusak. Pastikan sisi depan lewat foto.
2. **`KAT`** di `rangkaian.js`: `kaki` berurutan, lalu satu bentuk pasang: `bebas:[min,maks]` (dua kaki lentur), `jajar:[0,1,..]` (satu baris), `dip:n` (melintasi celah, `baris` untuk IC lebar), atau `lepas:{w,d,t}` + `kode` + `s` (modul di meja). `v` = keadaan awal, `beli` = nama di daftar belanja.
3. **Listrik** di `selesaikan()`: `R` hambatan, `D` dioda, `S` sumber ke GND, `E` sumber antar dua titik, `J` arus, `K` kontak, `M` keluaran yang butuh daya, `Q` transistor, `Z` keadaan yang bergantung tegangan. Semuanya memakai nomor simpul `n[i]`.
4. **Peringatan** di `periksa()`: kutub terbalik, tegangan lewat batas, arus lewat batas, GND belum disatukan. `lv` 2 = bisa rusak, 1 = perlu dicek. Tulis penyebab dan perbaikannya.
5. **Gerak atau protokol** di `waktu()`, `i2cTulis()`, `i2cBaca()`, `lcd()`, dan seterusnya bila perlu.
6. **3D** di `panggung.js` dengan ukuran asli dibagi 2,54. Tulisan kaki harus sama dengan sablonnya.
7. **`app.js`**: ikon di `RAK`, masuk satu `KEL`, pengatur di `ATUR`/`TAHAN`/`GANTI`/`PIL`, angka di `nilai()`, dan `BERPIN` bila modulnya berkaki pin.
8. **`data.js`**: fakta dan sumber (`datasheet`, `penjual`, atau `umum`).
9. **Pelajaran** di `pelajaran.js` sebelum `bebas`. `pasang` = contoh pemasangan, `cek` = pemeriksaan listrik yang tidak bergantung nomor lubang. `nyata` = hal yang berbeda di barang asli.
   Pelajaran berseri memakai `grup:'Proyek: Nama'` supaya berkumpul di daftar. `layar:true` menampilkan Layar uji, yang titiknya digerakkan oleh paket `{t,q,ts}` dari program (`layarUji()` di `pelajaran.js`, meniru mode relative Tilt Ninja).
10. **Uji**: tambahkan ke `uji/c3.js` atau `uji/inti.js`, dan rangsangan pelajaran baru di `stim`. Nilai pembanding berasal dari hitungan tangan atau datasheet.
11. `node alat/prompt.js`.

Papan otak baru: tambahkan ke `OTAK`, lalu cari semua pemakaian `this.esp` dan `b32` di `rangkaian.js` dan `bahasa.js`.

## Uji, wajib sebelum push
```
node uji/inti.js            # SEMUA LOLOS
node uji/c3.js              # C3 LOLOS
node alat/prompt.js --cek   # PROMPT SINKRON
python3 uji/browser.py uji/gambar   # BROWSER LOLOS, lalu lihat gambarnya
```

## Aturan
- Repo public: tidak ada password, token, atau data pribadi.
- Karya asli: tidak ada logo Arduino, gambar, teks, atau pelajaran dari situs lain.
- Pertahankan gaya: garis tepi tebal, warna rata, kuning dan ungu tua, font Fredoka dan Atkinson Hyperlegible, mode gelap, bisa dipakai di layar 390 px.
- Kunci penyimpanan `colokin1` jangan diganti, supaya kemajuan pengguna tidak hilang.
- Satu commit untuk satu part atau satu perbaikan, pesan dalam bahasa Indonesia.
