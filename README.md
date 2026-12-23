# Colokin

Meja kerja elektronika 3D di browser. Pasang part di breadboard, tulis sketch, jalankan, periksa arusnya, lalu rakit yang asli.

**Buka:** https://zer0braincell-001.github.io/colokin/

- Dua papan: Uno R3 dan ESP32-C3 SuperMini
- Pelajaran bertahap dari LED berkedip sampai tongkat sensor gerak bertenaga LiPo
- Arus dan tegangan dihitung, dan kesalahan yang bisa merusak barang diberi peringatan
- Tab Rakit asli berisi daftar belanja, tabel sambungan, dan hal yang berbeda di dunia nyata
- Tab Data menyebutkan asal setiap angka, termasuk yang belum terbukti

## Jalankan sendiri
Tidak ada proses build. Jalankan `python3 -m http.server` di folder ini, lalu buka alamat yang muncul.

## Tambah part dengan Claude
Salin prompt dari [PROMPT.md](PROMPT.md) ke chat baru, atau tekan **Salin prompt** di tab Data, lalu ceritakan proyekmu.

## Batasan
Ini alat belajar, bukan pengganti datasheet. WiFi dan sebagian library tidak disimulasikan. Selalu cek kutub dan tegangan dengan multimeter sebelum menyalakan rangkaian asli.

Colokin bukan produk Arduino, Espressif, atau pembuat part yang disebut di dalamnya.
