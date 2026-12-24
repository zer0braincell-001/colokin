// Komponen nyata, titik sambung, dan penghitung rangkaian DC (analisis simpul).
(function (root) {
'use strict';
// 1 satuan = 2,54 mm (0,1 inci), jarak lubang breadboard dan header.
const UNO = { x0:-28, z0:10.5 }; // sudut kiri bawah PCB
const BB = { x:18, w:83.5 / 2.54, d:54.5 / 2.54, h:8.5 / 2.54 };
const ATAS = ['SCL', 'SDA', 'AREF', 'GND3', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'];
const BAWAH = ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND1', 'GND2', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
const T = new Map(); // titik -> {x, z, jenis, jalur}
ATAS.forEach((n, i) => T.set(n, { x:UNO.x0 + 7.4 + i + (i > 9 ? 0.6 : 0), z:UNO.z0 - 20, j:'uno' }));
BAWAH.forEach((n, i) => T.set(n, { x:UNO.x0 + 11 + i + (i > 7 ? 1 : 0), z:UNO.z0 - 1, j:'uno' }));
const BARIS = 'jihgfedcba';
// ukuran breadboard yang dijual: jumlah kolom, lubang per rel, lebar dan kedalaman dalam mm
const PAPAN = { 170:{ n:'Mini 170 titik', kol:17, rel:0, w:47, d:35 }, 400:{ n:'Setengah 400 titik', kol:30, rel:25, w:83.5, d:54.5 }, 830:{ n:'Penuh 830 titik', kol:63, rel:50, w:165.1, d:54.3 } };
const KIRI = 18 - 83.5 / 2.54 / 2; // tepi kiri breadboard tetap
function aturPapan(jenis, putus) {
  const P = PAPAN[jenis] || PAPAN[400]; for (const [t, q] of T) if (q.j === 'bb' || q.j === 'rel') T.delete(t);
  Object.assign(BB, { jenis:String(PAPAN[jenis] ? jenis : 400), putus:!!putus && P.rel > 25, kol:P.kol, rel:P.rel, w:P.w / 2.54, d:P.d / 2.54 }); BB.x = KIRI + BB.w / 2;
  for (let c = 1; c <= P.kol; c++) [...BARIS].forEach((r, i) => T.set(r + c, { x:BB.x + c - (P.kol + 1) / 2, z:-5.5 + i + (i > 4 ? 2 : 0), j:'bb', jalur:(i < 5 ? 'f-j ' : 'a-e ') + c }));
  const pj = P.rel - 1 + Math.floor((P.rel - 1) / 5);
  for (const [s, z] of [['T-', -9.5], ['T+', -8.5], ['B+', 8.5], ['B-', 9.5]]) for (let i = 0; i < P.rel; i++) T.set(s + (i + 1), { x:BB.x - pj / 2 + i + Math.floor(i / 5), z, j:'rel', jalur:BB.putus && i >= P.rel / 2 ? s + ' kanan' : s });
}
aturPapan(400);
const PWM = new Set([3, 5, 6, 9, 10, 11]);
const INFO = { SCL:'SCL, tersambung ke A5', SDA:'SDA, tersambung ke A4', AREF:'Referensi ADC. Biarkan kosong', GND1:'Ground', GND2:'Ground', GND3:'Ground', NC:'Tidak tersambung', IOREF:'Mengikuti tegangan logika (5 V)', RESET:'Reset, aktif saat LOW', '3V3':'Keluaran 3,3 V, maksimal sekitar 50 mA', '5V':'Keluaran 5 V dari USB', VIN:'Masukan 7–12 V. Bukan keluaran saat memakai USB', D0:'Serial RX. Hindari saat mengunggah', D1:'Serial TX. Hindari saat mengunggah', D13:'Tersambung ke LED L di papan' };
const label = t => {
  if (/^GND/.test(t)) return 'GND'; if (/^D\d/.test(t)) return 'pin ' + t.slice(1) + (PWM.has(+t.slice(1)) ? '~' : '');
  const m = /^([TB])([+-])(\d+)$/.exec(t); if (m) return `rel ${m[1] === 'T' ? 'atas' : 'bawah'} ${m[2] === '+' ? '+' : '−'}`;
  if (t.includes('.')) { const [p, k] = t.split('.'), q = KAT[p.replace(/\d+$/, '')]; return q ? `${q.s} ${q.kaki[q.kode.indexOf(k)]}` : t; }
  return t;
};
const jalurDasar = t => /^GND/.test(t) ? 'GND' : t === 'SDA' ? 'A4' : t === 'SCL' ? 'A5' : t === 'IOREF' ? '5V' : T.get(t)?.j === 'bb' || T.get(t)?.j === 'rel' ? T.get(t).jalur : t;

const WARNA_LED = { merah:[2.0, '#ff3b30'], kuning:[2.1, '#ffc400'], hijau:[2.2, '#2fd05a'], biru:[3.2, '#3a7bff'], putih:[3.2, '#eef3ff'] }; // Vf khas pada 20 mA
const RD = 15; // ohm, kemiringan kurva LED (perkiraan)
const KAT = {
  led:{ n:'LED 5 mm', kaki:['anoda (panjang)', 'katoda (pendek)'], bebas:[1, 3], v:{ warna:'merah' } },
  res:{ n:'Resistor ¼ W', kaki:['kaki 1', 'kaki 2'], bebas:[3, 12], v:{ ohm:220 } },
  btn:{ n:'Tombol 6×6 mm', kaki:['kiri atas', 'kanan atas', 'kiri bawah', 'kanan bawah'], v:{ tekan:false } },
  pot:{ n:'Potensiometer 10 kΩ', kaki:['ujung 1', 'tengah (wiper)', 'ujung 3'], jajar:[0, 1, 2], v:{ putar:0.5 } },
  ldr:{ n:'LDR GL5528', kaki:['kaki 1', 'kaki 2'], bebas:[1, 6], v:{ lux:200 } },
  buz:{ n:'Buzzer pasif', kaki:['+', '−'], jajar:[0, 3], v:{} },
  tmp:{ n:'TMP36', kaki:['+V', 'OUT', 'GND'], jajar:[0, 1, 2], v:{ suhu:27 } },
  rgb:{ n:'LED RGB katoda bersama', kaki:['merah', 'katoda (terpanjang)', 'hijau', 'biru'], jajar:[0, 1, 2, 3], v:{} },
  us:{ n:'HC-SR04', kaki:['VCC', 'Trig', 'Echo', 'GND'], jajar:[0, 1, 2, 3], v:{ cm:60 } },
  skl:{ n:'Saklar geser', kaki:['kiri', 'tengah', 'kanan'], jajar:[0, 1, 2], v:{ kanan:false }, beli:'Saklar geser SPDT 3 kaki, jarak 2,54 mm' },
  dio:{ n:'Dioda 1N4007', kaki:['anoda', 'katoda (bergaris)'], bebas:[4, 12], v:{}, beli:'Dioda 1N4007' },
  trn:{ n:'Transistor PN2222A', kaki:['emitor', 'basis', 'kolektor'], jajar:[0, 1, 2], v:{}, beli:'Transistor NPN PN2222A' },
  srv:{ n:'Servo SG90', s:'servo', kode:['G', 'V', 'S'], kaki:['cokelat (GND)', 'merah (5V)', 'oranye (sinyal)'], lepas:{ w:17, d:9, t:[[1, 1.5], [2, 1.5], [3, 1.5]] }, v:{} },
  din:{ n:'Dinamo DC tipe 130', s:'dinamo', kode:['A', 'B'], kaki:['kabel merah', 'kabel hitam'], lepas:{ w:20, d:10, t:[[1.5, 2], [3, 2]] }, v:{ beban:0 }, beli:'Dinamo DC tipe 130, 3–6 V' },
  ttm:{ n:'Motor gearbox TT 1:48 + roda 65 mm', s:'motor', kode:['A', 'B'], kaki:['kabel merah', 'kabel hitam'], lepas:{ w:36, d:22, t:[[1.5, 1.5], [3, 1.5]] }, v:{ beban:0 }, beli:'Motor gearbox TT 1:48 dengan roda 65 mm' },
  drv:{ n:'Driver motor L298N', s:'L298N', kode:['VM', 'GND', 'V5', 'ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'O1', 'O2', 'O3', 'O4'], kaki:['12V (daya motor)', 'GND', '5V', 'ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'OUT1', 'OUT2', 'OUT3', 'OUT4'], multi:['VM', 'GND', 'V5'], lepas:{ w:18, d:18, t:[[2, 16], [4, 16], [6, 16], [8.5, 16.3], [9.5, 16.3], [10.5, 16.3], [11.5, 16.3], [12.5, 16.3], [13.5, 16.3], [1, 7], [1, 9], [16, 9], [16, 7]], y:4 }, v:{}, beli:'Modul driver motor L298N' },
  bat:{ n:'Baterai + dudukan', s:'baterai', kode:['P', 'N'], kaki:['merah (+)', 'hitam (−)'], lepas:{ w:25, d:26, t:[[2, 1], [4, 1]] }, v:{ jenis:'4 x AA' } },
  rly:{ n:'Modul relay 5 V', s:'relay', kode:['VCC', 'GND', 'IN', 'NO', 'COM', 'NC'], kaki:['VCC', 'GND', 'IN', 'NO', 'COM', 'NC'], multi:['COM'], lepas:{ w:15, d:12, t:[[3, 10.5], [4, 10.5], [5, 10.5], [4.700, 1.5], [6.700, 1.5], [8.700, 1.5]], y:3 }, v:{ aktif:'HIGH' }, beli:'Modul relay 5 V 1 kanal' },
  pir:{ n:'Sensor gerak HC-SR501', s:'PIR', kode:['VCC', 'OUT', 'GND'], kaki:['VCC', 'OUT', 'GND'], lepas:{ w:14, d:12, t:[[6, 10], [7, 10], [8, 10]], y:2.6 }, v:{ gerak:false }, beli:'Sensor gerak PIR HC-SR501' },
  tcr:{ n:'Sensor garis TCRT5000', s:'sensor garis', kode:['VCC', 'GND', 'DO', 'AO'], kaki:['VCC', 'GND', 'DO', 'AO'], lepas:{ w:19, d:9, t:[[1.5, 3], [1.5, 4], [1.5, 5], [1.5, 6]], y:3 }, v:{ gelap:0.1 }, beli:'Modul sensor garis TCRT5000' },
  joy:{ n:'Joystick KY-023', s:'joystick', kode:['GND', 'V5', 'X', 'Y', 'SW'], kaki:['GND', '+5V', 'VRx', 'VRy', 'SW'], lepas:{ w:15, d:12, t:[[1.5, 4], [1.5, 5], [1.5, 6], [1.5, 7], [1.5, 8]], y:2.6 }, v:{ x:0.5, y:0.5, tekan:false }, beli:'Modul joystick KY-023' },
  kap:{ n:'Kapasitor elektrolit (elko) 100 µF', kaki:['+ (kaki panjang)', '− (sisi bergaris)'], bebas:[1, 3], v:{}, beli:'Kapasitor elektrolit 100 µF, 16 V atau lebih' },
  mir:{ n:'Sensor kemiringan (bola)', kaki:['kaki 1', 'kaki 2'], bebas:[1, 3], v:{ miring:false }, beli:'Sensor kemiringan bola (tilt switch)' },
  mos:{ n:'MOSFET IRF520', kaki:['gate', 'drain', 'source'], jajar:[0, 1, 2], v:{}, beli:'MOSFET IRF520 (TO-220)' },
  opt:{ n:'Optocoupler 4N35', kaki:['1 anoda', '2 katoda', '3 kosong', '4 emitor', '5 kolektor', '6 basis'], dip:3, v:{}, beli:'Optocoupler 4N35 (DIP-6)' },
  hbr:{ n:'Driver motor L293D', kaki:['1 EN 1,2', '2 IN 1A', '3 OUT 1Y', '4 GND', '5 GND', '6 OUT 2Y', '7 IN 2A', '8 VCC2 (motor)', '9 EN 3,4', '10 IN 3A', '11 OUT 3Y', '12 GND', '13 GND', '14 OUT 4Y', '15 IN 4A', '16 VCC1 (5V)'], dip:8, v:{}, beli:'IC driver motor L293D (DIP-16)' },
  lcp:{ n:'LCD 16x2 paralel', kaki:['VSS', 'VDD', 'V0', 'RS', 'RW', 'E', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'A', 'K'], jajar:[...Array(16).keys()], v:{}, beli:'LCD 16x2 (HD44780) + pin header 16 kaki' },
  lcd:{ n:'LCD 16x2 I2C', s:'LCD', kode:['GND', 'VCC', 'SDA', 'SCL'], kaki:['GND', 'VCC', 'SDA', 'SCL'], lepas:{ w:35, d:16, t:[[1, 5], [1, 6], [1, 7], [1, 8]], y:3.2 }, v:{ alamat:'0x27' }, beli:'LCD 16x2 dengan modul I2C' }
};
KAT.esp = { n:'ESP32-C3 SuperMini', kaki:['5', '6', '7', '8 (LED biru)', '9 (BOOT)', '10', '20 (RX)', '21 (TX)', '0', '1', '2', '3', '4', '3.3', 'G', '5V'], dip:8, baris:['c', 'g'], v:{ usb:true, wifi:false }, beli:'ESP32-C3 SuperMini + 2 pin header 8 kaki' };
KAT.mpu = { n:'MPU6050 GY-521', kaki:['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'], jajar:[0, 1, 2, 3, 4, 5, 6, 7], v:{ dongak:0, guling:0, arah:0 }, beli:'Modul MPU6050 GY-521 + pin header 8 kaki' };
KAT.lip = { n:'Baterai LiPo 3,7 V', s:'LiPo', kode:['P', 'N'], kaki:['merah (+)', 'hitam (−)'], lepas:{ w:15, d:16, t:[[2, 1], [4, 1]] }, v:{ mah:'500', isi:0.6 } };
KAT.tpc = { n:'Pengisi TP4056 + DW01A', s:'TP4056', kode:['OP', 'BP', 'BN', 'ON', 'IP', 'IN'], kaki:['OUT+', 'B+', 'B−', 'OUT−', 'IN+', 'IN−'], multi:['OP', 'ON'], lepas:{ w:11, d:14, t:[[2.2, 1.6], [4.1, 1.6], [6.1, 1.6], [8, 1.6], [2.2, 11.2], [8, 11.2]], y:1.2 }, v:{ rprog:'1.2', usb:false }, beli:'Modul TP4056 USB-C dengan proteksi DW01A (6 pad)' };
KAT.btn.v.tinggi = '5';
// urutan kaki SuperMini ke titik di dalam papan
const KAKI_C3 = ['D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D20', 'D21', 'D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND1', '5V'];
// tegangan LiPo tanpa beban menurut isi (perkiraan umum), dan arus cas TP4056 menurut Rprog
const OCV = [3.0, 3.55, 3.68, 3.74, 3.79, 3.84, 3.88, 3.95, 4.03, 4.11, 4.2], ocv = q => { const x = Math.max(0, Math.min(1, q)) * 10, i = Math.min(9, Math.floor(x)); return OCV[i] + (OCV[i + 1] - OCV[i]) * (x - i); };
const arusCas = k => 1200 / +k; // mA, k dalam kilo-ohm
// baterai: tegangan nominal dan hambatan dalam (perkiraan umum)
const BAT = { '4 x AA':[6, 0.8], '6 x AA':[9, 1.2], '2 x 18650':[7.4, 0.15], 'Kotak 9 V':[9, 2] };
// motor pada 6 V: hambatan = V / arus macet, Ke = (V − I0·R) / putaran tanpa beban
const MOTOR = { ttm:{ R:4, I0:0.16, Ke:0.02144, k:1243 }, din:{ R:7.5, I0:0.07, Ke:0.000476, k:157000 } };
// hitung lubang untuk komponen berkaki tetap
function lubang(tipe, awal, balik) {
  const m = /^([a-j])(\d+)$/.exec(awal || ''); if (!m) return null;
  const c = +m[2];
  const q = KAT[tipe].dip; // IC melintasi celah: kaki 1 di kiri bawah, urut berlawanan jarum jam
  let h = q ? [...Array(q * 2).keys()].map(i => i < q ? (KAT[tipe].baris?.[0] || 'e') + (c + i) : (KAT[tipe].baris?.[1] || 'f') + (c + 2 * q - 1 - i)) : tipe === 'btn' ? ['f' + c, 'f' + (c + 2), 'e' + c, 'e' + (c + 2)] : KAT[tipe].jajar.map(d => m[1] + (c + d));
  if (h.some(t => !T.has(t))) return null;
  if (balik && !q) h = tipe === 'btn' ? [h[1], h[0], h[3], h[2]] : h.reverse();
  return h;
}

class Rangkaian {
  constructor() { this.parts = []; this.wires = []; this.no = 0; this.pin = Array.from({ length:22 }, () => ({ mode:0, v:0, duty:-1, nada:0, servo:0 })); this.sudut = {}; this.rpm = {}; this.putaran = {}; this.pirAkhir = {}; this.pirAktif = {}; this.layar = {}; this.vcap = {}; this.dtCap = 0.0167; this.gerak = {}; this.gema = {}; this.pantul = {}; this.imu = {}; this.bus = null; this.kotor = true; this.versi = 0; this.papan = '400'; this.putus = false; }
  // ganti ukuran breadboard; ditolak bila ada yang terpasang di lubang yang akan hilang
  gantiPapan(jenis, putus) {
    const P = PAPAN[jenis], ada = [...this.parts.filter(p => !KAT[p.t].lepas).flatMap(p => p.h), ...this.wires.flatMap(w => [w.a, w.b])];
    const muat = t => { const m = /^([a-j]|[TB][+-])(\d+)$/.exec(t); return !m || +m[2] <= (m[1].length > 1 ? P.rel : P.kol); }, luar = ada.find(t => !muat(t));
    if (luar) return `Masih ada yang terpasang di ${/^[TB]/.test(luar) ? label(luar) : 'lubang ' + luar}. Pindahkan dulu, atau kosongkan meja`;
    this.papan = String(jenis); this.putus = !!putus && P.rel > 25; aturPapan(this.papan, this.putus); this.tata(); this.ubah(); return true;
  }
  ubah() { this.kotor = true; this.versi++; this._uf = null; this._otak = undefined; }
  // papan yang menjalankan program: SuperMini bila terpasang di breadboard, selain itu Uno
  get esp() { if (this._otak === undefined) this._otak = this.parts.find(p => p.t === 'esp') || null; return this._otak; }
  get otak() { return this.esp ? 'c3' : 'uno'; }
  get namaOtak() { return this.esp ? 'SuperMini' : 'Uno'; }
  // nama kaki SuperMini yang sejalur dengan lubang ini
  kakiOtak(t) { if (!this.esp) return null; const i = this.esp.h.findIndex(h => this.sama(h, t)); return i < 0 ? null : KAT.esp.kaki[i]; }
  terisi(t, kecuali) { return this.parts.some(p => p !== kecuali && !KAT[p.t].lepas && p.h.includes(t)) || this.wires.filter(w => w !== kecuali && (w.a === t || w.b === t)).length >= this.muatan(t); }
  muatan(t) { if (!t.includes('.')) return 1; const [p, k] = t.split('.'); return KAT[p.replace(/\d+$/, '')]?.multi?.includes(k) ? 3 : 1; } // terminal sekrup muat beberapa kabel
  tambah(tipe, h, v) {
    if (tipe === 'esp') { if (this.esp) return 'Satu meja cukup satu papan otak'; if (this.wires.some(w => T.get(w.a)?.j === 'uno' || T.get(w.b)?.j === 'uno')) return 'Lepas dulu kabel yang menuju Uno. SuperMini menggantikan Uno di meja ini'; }
    const id = tipe + (++this.no), p = { id, t:tipe, h, v:{ ...KAT[tipe].v, ...v } };
    if (KAT[tipe].lepas) { p.h = KAT[tipe].kode.map(k => id + '.' + k); this.parts.push(p); this.tata(); this.ubah(); return p; }
    for (const t of h) { if (!T.has(t)) return `Lubang ${t} tidak ada di breadboard ukuran ini`; if (T.get(t)?.j === 'uno' ) return 'Komponen dipasang di breadboard, bukan langsung di header Uno'; if (this.terisi(t)) return `Lubang ${label(t)} sudah terisi`; }
    if (new Set(h).size < h.length) return 'Kedua kaki tidak boleh di lubang yang sama';
    const bb = KAT[tipe].bebas;
    if (bb) { const [a, b] = h.map(t => T.get(t)), d = Math.hypot(a.x - b.x, a.z - b.z); if (d > bb[1] + 0.01 || d < bb[0] - 0.01) return `Jarak kaki ${(d * 2.54).toFixed(0)} mm. ${KAT[tipe].n} asli muat di ${(bb[0] * 2.54).toFixed(0)}–${(bb[1] * 2.54).toFixed(0)} mm`; }
    this.parts.push(p); if (tipe === 'esp') this.tata(); this.ubah(); return p;
  }
  // letakkan modul di depan breadboard, berjajar lalu turun ke baris berikutnya
  tata() {
    const x0 = this.parts.some(p => p.t === 'esp') ? 2 : -36; let x = x0, z = 14, d = 0; this.dalam = 12; // tanpa Uno, modul diletakkan tepat di depan breadboard
    for (const p of this.parts) { const L = KAT[p.t].lepas; if (!L) continue; if (x + L.w > Math.max(38, BB.x + BB.w / 2) && x > x0) { x = x0; z += d + 2; d = 0; } p.o = { x, z }; L.t.forEach(([a, b], i) => T.set(p.h[i], { x:x + a, z:z + b, y:L.y || 1.05, j:'lepas' })); x += L.w + 1.5; d = Math.max(d, L.d); this.dalam = z + d; }
  }
  kabel(a, b, w) {
    if (a === b) return 'Pilih dua titik yang berbeda';
    for (const t of [a, b]) { if (this.esp && T.get(t)?.j === 'uno') return 'Uno sedang tidak dipakai. Colok kabel ke lubang yang sekolom dengan kaki SuperMini'; if (!T.has(t)) return /^[a-jTB]/.test(t) ? `${/^[TB][+-]/.test(t) ? 'Rel daya' : 'Lubang ' + t} tidak ada di breadboard ukuran ini` : `Titik ${t} tidak ada`; if (this.terisi(t)) return `Lubang ${label(t)} sudah terisi`; }
    const k = { id:'w' + (++this.no), a, b, w }; this.wires.push(k); this.ubah(); return k;
  }
  hapus(id) { const s = this.parts.find(p => p.id === id); if (s && KAT[s.t].lepas) this.wires = this.wires.filter(w => !s.h.includes(w.a) && !s.h.includes(w.b)); this.parts = this.parts.filter(p => p.id !== id); this.wires = this.wires.filter(w => w.id !== id); this.tata(); this.ubah(); }
  simpan() { return JSON.stringify({ p:this.parts.map(({ id, t, h, v }) => ({ id, t, h, v:{ ...v, tekan:undefined, gerak:undefined, miring:undefined } })), w:this.wires, n:this.no, b:this.papan, r:this.putus }); }
  muat(s) { const d = JSON.parse(s); this.papan = PAPAN[d.b] ? String(d.b) : '400'; this.putus = !!d.r; aturPapan(this.papan, this.putus); this.parts = d.p.filter(p => KAT[p.t]); this.no = d.n; for (const p of this.parts) p.v = { ...KAT[p.t].v, ...p.v }; this.tata(); this.wires = d.w.filter(w => T.has(w.a) && T.has(w.b)); this.ubah(); }
  // ---- jalur tersambung ----
  uf() {
    if (this._uf) return this._uf;
    const P = new Map(), f = a => { while (P.has(a) && P.get(a) !== a) a = P.get(a); return a; };
    for (const w of this.wires) { const a = f(jalurDasar(w.a)), b = f(jalurDasar(w.b)); if (a !== b) P.set(a, b); }
    for (const p of this.parts) if (p.t === 'btn') for (const [i, j] of [[0, 2], [1, 3]]) { const a = f(jalurDasar(p.h[i])), b = f(jalurDasar(p.h[j])); if (a !== b) P.set(a, b); }
    for (const p of this.parts) if (p.t === 'hbr') for (const i of [4, 11, 12]) { const a = f(jalurDasar(p.h[3])), b = f(jalurDasar(p.h[i])); if (a !== b) P.set(a, b); } // keempat GND L293D tersambung di dalam
    if (this.esp) KAKI_C3.forEach((k, i) => { const a = f(jalurDasar(this.esp.h[i])), b = f(jalurDasar(k)); if (a !== b) P.set(a, b); });
    return (this._uf = t => f(jalurDasar(t)));
  }
  sama(a, b) { const f = this.uf(); return f(a) === f(b); }
  sejalur(t) { const j = jalurDasar(t), o = []; for (const k of T.keys()) if (jalurDasar(k) === j) o.push(k); return o; }
  // ---- satu penyelesaian DC. st: keadaan 20 pin; vals: pengganti nilai komponen ----
  selesaikan(st, vals) {
    const daya = {}, tarik = {}, lampuLcd = {}, kunciTp = {}, f = this.uf(), idx = new Map(), N = t => { const r = f(t); if (r === f('GND1')) return -1; if (!idx.has(r)) idx.set(r, idx.size); return idx.get(r); };
    const R = [], S = [], D = [], M = [], E = [], Q = [], K = [], Z = [], J = [], tinggi = [], esp = this.esp;
    let ldo = null;
    if (!esp) { S.push({ n:N('5V'), v:5, r:0.2, id:'5V' }); S.push({ n:N('3V3'), v:3.3, r:0.4, id:'3V3' });
      st.forEach((s, i) => { if (i > 19) return; const n = N(this.namaPin(i)); if (s.mode === 1) S.push({ n, v:s.v ? 5 : 0, r:25, id:i }); else if (s.mode === 2) R.push([N('5V'), n, 35000]); }); }
    else { // SuperMini: USB atau baterai masuk ke 5V, regulator menurunkannya ke 3,3 V, logika mengikuti 3,3 V
      const n5 = N('5V'), n3 = N('3V3'), ev = vals && vals[esp.id] ? { ...esp.v, ...vals[esp.id] } : esp.v; if (ev.usb) S.push({ n:n5, v:5, r:0.2, id:'5V' });
      R.push([n3, -1, 3300 / (ev.wifi ? 335 : 28)]); ldo = { a:n5, b:-1, i:0, s:{ n:n3, v:0, r:0.1, on:false } }; J.push(ldo);
      M.push({ p:esp, a:n5, b:-1, min:2.2, f:vs => Math.min(3.3, vs - 0.05 - ldo.i * 0.6), s:ldo.s }); Z.push(U => { const i = ldo.s.on ? Math.max(0, Math.min(1.2, (ldo.s.v - U(n3)) / ldo.s.r)) : 0, g = Math.abs(i - ldo.i) > 1e-4; ldo.i = i; return g; });
      st.forEach((s, i) => { if (!T.has(this.namaPin(i)) && i !== 20 && i !== 21) return; if (i > 10 && i < 20) return; const n = N(this.namaPin(i)); if (s.mode === 1) { if (s.v) { R.push([n3, n, 20]); tinggi.push([i, n3, n]); } else S.push({ n, v:0, r:20, id:i }); } else if (s.mode === 2) R.push([n3, n, 45000]); else if (s.mode === 3) R.push([n, -1, 45000]); }); }
    const jembatan = ({ vm, gn, v5, en, topi, masuk, o, atas, bawah, reg }) => {
      for (const q of [...en, ...masuk]) R.push([q, gn, 1e5]); R.push([v5, gn, 140]);
      const pin = o.map(q => { const h = { a:vm, k:q, vf:atas[0], r:atas[1], x:1, mati:true }, l = { a:q, k:gn, vf:bawah[0], r:bawah[1], x:1, mati:true }; D.push(h, l, { a:gn, k:q, vf:0.7, r:0.3, x:1 }, { a:q, k:vm, vf:0.7, r:0.3, x:1 }); return [h, l]; });
      Z.push(U => { const V = q => U(q) - U(gn), m = V(vm); let g = false; if (reg) { const rv = Math.min(5, m - 1.7), ron = rv > 1 && rv > V(v5) - 0.3; if (ron !== reg.on || Math.abs(rv - reg.v) > 0.01) { reg.on = ron; reg.v = rv; g = true; } }
        const ok = V(v5) > (reg ? 4 : 4.4) && m > (reg ? 3 : 4.4), e2 = en.map((q, i) => ok && (topi[i] || V(q) > 2.3));
        masuk.forEach((q, k) => { const e = e2[k >> 1], hi = V(q) > 2.3, [a, b] = pin[k]; if (a.mati !== !(e && hi) || b.mati !== !(e && !hi)) { a.mati = !(e && hi); b.mati = !(e && !hi); if (a.mati) a.on = false; if (b.mati) b.on = false; g = true; } }); return g; });
    };
    for (const p of this.parts) {
      const v = vals && vals[p.id] ? { ...p.v, ...vals[p.id] } : p.v, n = p.h.map(N);
      if (p.t === 'res') R.push([n[0], n[1], v.ohm, p.id]);
      else if (p.t === 'led') D.push({ a:n[0], k:n[1], vf:WARNA_LED[v.warna][0] - RD * 0.02, id:p.id });
      else if (p.t === 'rgb') [[0, 2.0], [2, 3.2], [3, 3.2]].forEach(([i, vf]) => D.push({ a:n[i], k:n[1], vf:vf - RD * 0.02, id:p.id + '.' + i }));
      else if (p.t === 'btn') { if (v.tekan) R.push([n[0], n[1], 0.05]); }
      else if (p.t === 'pot') { R.push([n[0], n[1], Math.max(1, v.putar * 1e4)], [n[1], n[2], Math.max(1, (1 - v.putar) * 1e4)]); }
      else if (p.t === 'ldr') R.push([n[0], n[1], ldrOhm(v.lux)]);
      else if (p.t === 'buz') R.push([n[0], n[1], 1e5]);
      else if (p.t === 'tmp') { R.push([n[0], n[2], 1e5]); M.push({ p, a:n[0], b:n[2], min:2.7, f:vs => Math.min(0.5 + v.suhu * 0.01, vs), s:{ n:n[1], v:0, r:100, on:false } }); }
      else if (p.t === 'us') { R.push([n[0], n[3], 333]); M.push({ p, a:n[0], b:n[3], min:4.5, f:vs => this.gema[p.id]?.tinggi ? vs : 0, s:{ n:n[2], v:0, r:1000, on:false } }); }
      else if (p.t === 'pir') { R.push([n[0], n[2], 1e5]); M.push({ p, a:n[0], b:n[2], min:4.5, f:() => v.gerak || this.pirAktif[p.id] ? 3.3 : 0, s:{ n:n[1], v:0, r:1000, on:false } }); }
      else if (p.t === 'tcr') { R.push([n[0], n[1], 250]); M.push({ p, a:n[0], b:n[1], min:3, f:vs => v.gelap > 0.5 ? vs : 0, s:{ n:n[2], v:0, r:1000, on:false } }, { p, a:n[0], b:n[1], min:3, f:vs => vs * (0.06 + 0.88 * v.gelap), s:{ n:n[3], v:0, r:4700, on:false } }); }
      else if (p.t === 'joy') { const u = q => Math.max(1, q * 1e4); R.push([n[1], n[2], u(1 - v.x)], [n[2], n[0], u(v.x)], [n[1], n[3], u(1 - v.y)], [n[3], n[0], u(v.y)]); if (v.tekan) R.push([n[4], n[0], 1]); }
      else if (p.t === 'lcd') R.push([n[1], n[0], 200]);
      else if (p.t === 'skl') R.push([n[1], v.kanan ? n[2] : n[0], 0.05]);
      else if (p.t === 'dio') D.push({ a:n[0], k:n[1], vf:0.75, r:0.3, id:p.id, x:1 });
      else if (p.t === 'bat') E.push({ a:n[0], b:n[1], v:BAT[v.jenis][0], r:BAT[v.jenis][1], id:p.id, on:true });
      else if (MOTOR[p.t]) E.push({ a:n[0], b:n[1], v:this._diam ? 0 : MOTOR[p.t].Ke * (this.rpm[p.id] || 0), r:MOTOR[p.t].R, id:p.id, on:true, m:1 });
      else if (p.t === 'trn') { const be = { a:n[1], k:n[0], vf:0.65, r:8, id:p.id + '.be', x:1 }; D.push(be); Q.push({ c:n[2], e:n[0], be, st:0, i:0, id:p.id, g:100, ron:1.2 }); }
      else if (p.t === 'opt') { const be = { a:n[0], k:n[1], vf:1.1, r:12, id:p.id + '.led', x:1 }; D.push(be); Q.push({ c:n[4], e:n[3], be, st:0, i:0, id:p.id, g:1, ron:8 }); }
      else if (p.t === 'mos') { R.push([n[0], n[2], 1e9]); D.push({ a:n[2], k:n[1], vf:0.8, r:0.1, x:1 }); Q.push({ c:n[1], e:n[2], gate:n[0], st:0, i:0, id:p.id, ron:0.5 }); }
      else if (p.t === 'mir') { if (!v.miring) R.push([n[0], n[1], 0.1]); }
      else if (p.t === 'kap') { if (!this._diam) E.push({ a:n[0], b:n[1], v:this.vcap[p.id] || 0, r:0.5 + this.dtCap / 1e-4, id:p.id, on:true, c:1 }); }
      else if (p.t === 'hbr') { jembatan({ vm:n[7], gn:n[3], v5:n[15], en:[n[0], n[8]], topi:[false, false], masuk:[n[1], n[6], n[9], n[14]], o:[n[2], n[5], n[10], n[13]], atas:[1.1, 0.5], bawah:[0.9, 0.5] }); daya[p.id] = [n[15], n[3]]; }
      else if (p.t === 'lcp') { R.push([n[1], n[0], 3300]); const la = { a:n[14], k:n[15], vf:3.0, r:15, x:1 }; D.push(la); lampuLcd[p.id] = la; daya[p.id] = [n[1], n[0]]; }
      else if (p.t === 'rly') { const c1 = { a:n[4], b:n[3], r:0.05, on:false }, c2 = { a:n[4], b:n[5], r:0.05, on:true }, kum = { a:n[0], b:n[1], r:70, on:false }; K.push(c1, c2, kum); R.push([n[0], n[1], 2500], [n[2], v.aktif === 'HIGH' ? n[1] : n[0], 2000]); Z.push(U => { const vs = U(n[0]) - U(n[1]), in_ = U(n[2]) - U(n[1]), on = vs > 3.75 && (v.aktif === 'HIGH' ? in_ > 2.5 : vs - in_ > 2.2); const g = kum.on !== on; kum.on = c1.on = on; c2.on = !on; return g; }); daya[p.id] = [n[0], n[1]]; tarik[p.id] = kum; }
      else if (p.t === 'drv') {
        const [vm, gn, v5, ena, i1, i2, i3, i4, enb, ...o] = n, kosong = k => !this.wires.some(w => w.a === p.h[k] || w.b === p.h[k]);
        const reg = { a:v5, b:gn, v:5, r:0.5, on:false }; E.push(reg); // topi jumper ENA/ENB terpasang bila tidak dikabeli
        jembatan({ vm, gn, v5, en:[ena, enb], topi:[kosong(3), kosong(8)], masuk:[i1, i2, i3, i4], o, atas:[1.2, 0.4], bawah:[0.8, 0.4], reg });
        daya[p.id] = [vm, gn];
      }
      else if (p.t === 'srv') R.push([n[1], n[0], this.gerak[p.id] ? 33 : 500]);
      else if (p.t === 'mpu') { const pu = vs => Math.min(3.3, vs - 0.05); R.push([n[0], n[1], 660], [n[6], n[1], 4700]); for (const k of [2, 3]) M.push({ p, a:n[0], b:n[1], min:2.9, f:pu, s:{ n:n[k], v:0, r:2200, on:false } }); M.push({ p, a:n[0], b:n[1], min:2.9, f:() => 0, s:{ n:n[7], v:0, r:100, on:false } }); }
      else if (p.t === 'lip') E.push({ a:n[0], b:n[1], v:ocv(v.isi), r:0.15, id:p.id, on:true });
      else if (p.t === 'tpc') { // B− ke OUT− lewat MOSFET proteksi; IN− menyatu dengan OUT−
        const fet = { a:n[2], b:n[3], r:0.05, on:true }, cc = { a:n[3], b:n[1], i:v.usb ? arusCas(v.rprog) / 1000 : 0 }, cv = { a:n[1], b:n[3], v:4.2, r:0.05, on:false }, ip = cc.i; K.push({ a:n[0], b:n[1], r:0.02, on:true }, { a:n[5], b:n[3], r:0.02, on:true }, fet); J.push(cc); E.push(cv); let putus = false; kunciTp[p.id] = { fet, cc, cv };
        Z.push(U => { let g = false; const vb = U(n[1]) - U(n[2]), i = Math.abs(U(n[2]) - U(n[3])) / fet.r; if (fet.on && !putus && (vb < 2.4 || i > 3)) { fet.on = false; putus = true; g = true; }
          if (v.usb) { const vo = U(n[1]) - U(n[3]); if (!cv.on && vo > 4.2) { cv.on = true; cc.i = 0; g = true; } else if (cv.on && (4.2 - vo) / cv.r > ip * 1.001) { cv.on = false; cc.i = ip; g = true; } } return g; }); }
    }
    const n = idx.size; let V = new Float64Array(n);
    const U = i => i < 0 ? 0 : V[i];
    for (const d of D) d.on = false;
    for (let it = 0; it < 60; it++) {
      const A = Array.from({ length:n }, (_, i) => { const r = new Float64Array(n + 1); r[i] = 1e-9; return r; });
      const g = (a, b, G) => { if (a >= 0) A[a][a] += G; if (b >= 0) A[b][b] += G; if (a >= 0 && b >= 0) { A[a][b] -= G; A[b][a] -= G; } };
      const I = (a, i) => { if (a >= 0) A[a][n] += i; };
      for (const r of R) g(r[0], r[1], 1 / r[2]);
      for (const s of S) { g(s.n, -1, 1 / s.r); I(s.n, s.v / s.r); }
      for (const j of J) if (j.i) { I(j.a, -j.i); I(j.b, j.i); }
      for (const m of M) if (m.s.on) { g(m.s.n, -1, 1 / m.s.r); I(m.s.n, m.s.v / m.s.r); }
      for (const d of D) if (d.on) { const r = d.r || RD; g(d.a, d.k, 1 / r); I(d.a, d.vf / r); I(d.k, -d.vf / r); }
      for (const k of K) if (k.on) g(k.a, k.b, 1 / k.r);
      for (const e of E) if (e.on) { g(e.a, e.b, 1 / e.r); I(e.a, e.v / e.r); I(e.b, -e.v / e.r); }
      for (const q of Q) if (q.st === 1) { g(q.c, q.e, 1 / q.ron); I(q.c, (q.gate == null ? 0.05 : 0) / q.ron); I(q.e, -(q.gate == null ? 0.05 : 0) / q.ron); } else if (q.st === 2) { I(q.c, -q.i); I(q.e, q.i); }
      for (let c = 0; c < n; c++) {
        let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
        [A[c], A[p]] = [A[p], A[c]];
        for (let r = c + 1; r < n; r++) { const q = A[r][c] / A[c][c]; if (q) for (let k = c; k <= n; k++) A[r][k] -= q * A[c][k]; }
      }
      const W = new Float64Array(n);
      for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * W[k]; W[r] = s / A[r][r]; }
      V = W; let ganti = false;
      for (const d of D) { if (d.mati) continue; const on = U(d.a) - U(d.k) > d.vf + (d.on ? 0 : 1e-6); if (on !== d.on) { d.on = on; ganti = true; if (it > 10) break; } }
      for (const z of Z) if (z(U)) ganti = true;
      for (const q of Q) { let ib, maks; const ce = U(q.c) - U(q.e); if (q.gate != null) { const ov = U(q.gate) - U(q.e) - 3; ib = Math.max(0, ov); maks = 0.75 * ib * ib; const ro = 0.1 + 1 / (1.5 * Math.max(0.05, ib)); if (Math.abs(ro - q.ron) > 0.01) { q.ron = ro; ganti = true; } } else { ib = q.be.on ? Math.max(0, (U(q.be.a) - U(q.be.k) - q.be.vf) / q.be.r) : 0; maks = ib * q.g; }
        let st = q.st; if (ib < 1e-6 || ce < -0.1) st = 0; else if (st === 0) st = 1; else if (st === 1 && (ce - (q.gate == null ? 0.05 : 0)) / q.ron > maks) st = 2; else if (st === 2 && ce < 0.05) st = 1; if (st !== q.st || (st === 2 && Math.abs(maks - q.i) > 0.01 * maks + 1e-6)) ganti = true; q.st = st; q.i = maks; }
      for (const m of M) {
        const vs = U(m.a) - U(m.b), on = vs >= m.min, vo = U(m.b) + m.f(vs);
        m.vs = vs; if (on !== m.s.on || Math.abs(vo - m.s.v) > 1e-3) { m.s.on = on; m.s.v = vo; ganti = true; }
      }
      if (!ganti) break;
    }
    // simpul yang benar-benar digerakkan sesuatu
    const kuat = new Set([-1]); for (const s of S) kuat.add(s.n); for (const m of M) if (m.s.on) kuat.add(m.s.n);
    for (let ub = true; ub;) { ub = false; for (const r of R) if (kuat.has(r[0]) !== kuat.has(r[1])) { kuat.add(r[0]); kuat.add(r[1]); ub = true; } for (const d of D) if (d.on && kuat.has(d.a) !== kuat.has(d.k)) { kuat.add(d.a); kuat.add(d.k); ub = true; } for (const k of [...K, ...E]) if (k.on && kuat.has(k.a) !== kuat.has(k.b)) { kuat.add(k.a); kuat.add(k.b); ub = true; } for (const q of Q) if (q.st && kuat.has(q.c) !== kuat.has(q.e)) { kuat.add(q.c); kuat.add(q.e); ub = true; } }
    const out = { V:t => { const r = f(t); return r === f('GND1') ? 0 : idx.has(r) ? V[idx.get(r)] : 0; }, apung:t => { const r = f(t); return r !== f('GND1') && !(idx.has(r) && kuat.has(idx.get(r))); }, led:{}, mundur:{}, pin:{}, watt:{}, daya:{}, motor:{}, bat:{}, kol:{}, tarik:{}, kap:{}, lampu:{} };
    for (const d of D) { if (d.x) continue; out.led[d.id] = d.on ? Math.max(0, (U(d.a) - U(d.k) - d.vf) / RD * 1000) : 0; out.mundur[d.id] = U(d.k) - U(d.a); }
    for (const s of S) out.pin[s.id] = (s.v - U(s.n)) / s.r * 1000; for (const [i, a, b] of tinggi) out.pin[i] = (U(a) - U(b)) / 20 * 1000; if (ldo) out.pin['3V3'] = ldo.i * 1000;
    out.tp = {}; for (const k in kunciTp) { const q = kunciTp[k]; out.tp[k] = { putus:!q.fet.on, cas:Math.max(0, q.cv.on ? (4.2 - (U(q.cv.a) - U(q.cv.b))) / q.cv.r : q.cc.i) * 1000 }; }
    for (const r of R) if (r[3]) out.watt[r[3]] = (U(r[0]) - U(r[1])) ** 2 / r[2];
    for (const m of M) out.daya[m.p.id] = m.vs;
    for (const e of E) if (e.id) { const i = (U(e.a) - U(e.b) - e.v) / e.r; if (e.m) out.motor[e.id] = i; else if (e.c) out.kap[e.id] = i; else out.bat[e.id] = -i * 1000; }
    for (const q of Q) out.kol[q.id] = (q.st === 1 ? Math.max(0, (U(q.c) - U(q.e) - (q.gate == null ? 0.05 : 0)) / q.ron) : q.st === 2 ? q.i : 0) * 1000;
    for (const k in daya) out.daya[k] = U(daya[k][0]) - U(daya[k][1]); for (const k in lampuLcd) { const d = lampuLcd[k]; out.lampu[k] = d.on ? Math.max(0, (U(d.a) - U(d.k) - d.vf) / d.r * 1000) : 0; } for (const k in tarik) out.tarik[k] = tarik[k].on;
    for (const p of this.parts) if (p.t === 'srv' || p.t === 'lcd' || p.t === 'joy') out.daya[p.id] = out.V(p.h[1]) - out.V(p.h[0]);
    return out;
  }
  // uji pasif: pin tertentu dibuat OUTPUT dengan nilai tertentu
  uji(pins = {}, vals) { const st = Array.from({ length:22 }, (_, i) => i in pins ? (pins[i] === 'pull' ? { mode:2 } : { mode:1, v:pins[i] }) : { mode:0 }); this._diam = true; try { return this.selesaikan(st, vals); } finally { this._diam = false; } }
  // rata-rata satu periode PWM (tepi naik dianggap serempak)
  hasil() {
    if (!this.kotor && this._h) return this._h;
    const du = [...new Set(this.pin.map(p => this.dutyPin(p)).filter(d => d > 0 && d < 1))].sort((a, b) => a - b), batas = [...du, 1];
    let t0 = 0; const H = { led:{}, puncak:{}, pinMaks:{}, motor:{}, bat:{}, kol:{}, kap:{}, bagian:[] };
    for (const t1 of batas) {
      const st = this.pin.map(p => { const d = this.dutyPin(p); return p.mode === 1 ? { mode:1, v:d >= 0 ? (d > t0 ? 1 : 0) : p.v } : p; });
      const r = this.selesaikan(st), w = t1 - t0; H.bagian.push([w, r]);
      for (const k in r.led) { H.led[k] = (H.led[k] || 0) + r.led[k] * w; H.puncak[k] = Math.max(H.puncak[k] || 0, r.led[k]); }
      for (const k in r.motor) H.motor[k] = (H.motor[k] || 0) + r.motor[k] * w;
      for (const k in r.kap) H.kap[k] = (H.kap[k] || 0) + r.kap[k] * w;
      for (const s of ['bat', 'kol']) for (const k in r[s]) if (Math.abs(r[s][k]) >= Math.abs(H[s][k] || 0)) H[s][k] = r[s][k];
      for (const k in r.pin) if (Math.abs(r.pin[k]) > Math.abs(H.pinMaks[k] || 0)) H.pinMaks[k] = r.pin[k];
      t0 = t1;
    }
    H.V = t => H.bagian.reduce((s, [w, r]) => s + w * r.V(t), 0); H.apung = t => H.bagian[0][1].apung(t); H.daya = H.bagian[0][1].daya; H.watt = H.bagian[H.bagian.length - 1][1].watt; H.mundur = H.bagian[0][1].mundur; H.tarik = H.bagian[0][1].tarik; H.lampu = H.bagian[0][1].lampu; H.tp = H.bagian[0][1].tp;
    this.kotor = false; return (this._h = H);
  }
  dutyPin(p) { return p.mode !== 1 ? -1 : p.nada ? 0.5 : p.servo ? p.servo / 20000 : p.duty; }
  // ---- peringatan ----
  periksa(H) {
    const o = [], tambah = (lv, k, s, id) => o.push({ lv, k, s, id });
    const r = H || this.uji(), pm = H ? H.pinMaks : r.pin;
    if (Math.abs(pm['5V']) > 500 && Math.abs(pm['5V']) <= 2500 && !this.usbKeLipo()) tambah(1, 'Beban pin 5V di atas 500 mA', `Terhitung ${Math.abs(pm['5V']).toFixed(0)} mA. Lonjakan sesaat saat motor mulai berputar masih wajar, tetapi bila lebih dari satu detik sekering USB akan memutus. Pakai baterai terpisah.`);
    if (Math.abs(pm['5V']) > 2500 && !this.usbKeLipo()) tambah(2, 'Korsleting 5V ke GND', `Arus melampaui 500 mA. ${this.esp ? 'SuperMini tidak punya sekering seperti Uno, jadi papan atau port USB bisa rusak.' : 'Sekering di Uno akan memutus USB.'} Cabut kabel yang menghubungkan 5V langsung ke GND.`);
    if (this.esp) this.periksaC3(r, H, pm, tambah);
    else if (Math.abs(pm['3V3']) > 50) tambah(2, 'Pin 3,3 V kelebihan beban', this.sama('5V', '3V3') ? '5V dan 3,3V tersambung langsung. Pisahkan keduanya.' : `Terpakai ${Math.abs(pm['3V3']).toFixed(0)} mA dari batas sekitar 50 mA.`);
    let tot = 0;
    for (let i = 0; i < 22; i++) if (i in pm) { const m = Math.abs(pm[i]); tot += m; const nm = this.esp ? 'GPIO' + i : i < 14 ? 'Pin ' + i : 'Pin A' + (i - 14);
      if (m > 40) tambah(2, `${nm} melewati batas 40 mA`, `Terhitung ${m.toFixed(0)} mA. ${this.esp ? 'Pin ESP32-C3' : 'Pin ATmega328P'} bisa rusak permanen. Tambahkan resistor atau hilangkan sambungan langsungnya.`);
      else if (m > 20.5) tambah(1, `${nm} di atas 20 mA`, `Terhitung ${m.toFixed(0)} mA. Masih di bawah batas mutlak 40 mA, tetapi jangan dipakai terus-menerus.`); }
    if (!this.esp && tot > 200) tambah(2, 'Total arus pin di atas 200 mA', `Terhitung ${tot.toFixed(0)} mA. Ini batas mutlak seluruh chip.`);
    for (const p of this.parts) {
      const n = KAT[p.t].n;
      if (['led', 'res', 'ldr', 'buz'].includes(p.t) && this.sama(p.h[0], p.h[1])) tambah(1, `${n}: kedua kaki di jalur yang sama`, `${label(p.h[0])} dan ${label(p.h[1])} sudah tersambung, jadi komponen ini tidak berpengaruh. Pindahkan satu kakinya.`, p.id);
      const pn = p.t === 'led' ? [p.id] : p.t === 'rgb' ? [0, 2, 3].map(i => p.id + '.' + i) : [];
      for (const k of pn) { const i = H ? H.puncak[k] : r.led[k];
        if (i > 30) tambah(2, `${n} kelebihan arus`, `Terhitung ${i.toFixed(0)} mA, sedangkan banyak LED 5 mm dibatasi 20 mA. Pasang resistor 220 Ω secara seri.`, p.id);
        else if (i > 20.5) tambah(1, `${n} di atas 20 mA`, `Terhitung ${i.toFixed(0)} mA. Pakai resistor yang lebih besar.`, p.id); }
      if (p.t === 'led' && (H ? H.mundur[p.id] : r.mundur[p.id]) > 1) tambah(1, 'LED terbalik', 'Kaki panjang (anoda) harus ke arah tegangan positif, kaki pendek ke GND.', p.id);
      const vs = (H || r).daya[p.id];
      if (p.t === 'tmp' && vs < -1) tambah(2, 'TMP36 terbalik', 'Sensor ini akan cepat panas dan bisa rusak. Cabut USB, lalu balik posisinya: sisi datar menghadap kamu, +V di kiri.', p.id);
      if (p.t === 'us' && vs < -1) tambah(2, 'HC-SR04 terbalik', 'VCC dan GND tertukar. Cabut USB sebelum memperbaiki.', p.id);
      if (p.t === 'srv' && vs < -1) tambah(2, 'Kabel servo terbalik', 'Merah ke 5V dan cokelat ke GND.', p.id);
      if (p.t === 'res' && (H || r).watt[p.id] > 0.25) tambah(2, 'Resistor kelebihan daya', `Terhitung ${(H || r).watt[p.id].toFixed(2)} W, batasnya 0,25 W.`, p.id);
    }
    const cari = t => this.parts.filter(p => p.t === t), r_apung = t => (H || r).apung(t) && !this.pin.some((q, i) => this.sama(t, this.namaPin(i)));
    for (const p of this.parts) {
      const n = KAT[p.t].n, vs = (H || r).daya[p.id];
      if (p.t === 'bat') {
        if (this.sama(p.h[0], p.h[1])) tambah(2, 'Baterai korsleting', 'Kutub + dan − tersambung langsung. Baterai bisa panas dan terbakar. Lepas sekarang.', p.id);
        if (this.esp && this.sama(p.h[0], '5V')) tambah(2, 'Baterai ini terlalu tinggi untuk SuperMini', 'Pin 5V SuperMini menerima 3,3–6 V. Pakai LiPo satu sel lewat TP4056.', p.id); else if (this.sama(p.h[0], '5V')) tambah(2, 'Baterai masuk ke pin 5V', 'Pin 5V tidak punya pengaman untuk tegangan di atas 5,5 V. Pakai VIN (7–12 V) atau beri daya motor lewat driver.', p.id);
        if (this.parts.some(q => q.t === 'drv' && this.sama(p.h[0], q.h[0])) && p.v.jenis === '4 x AA') tambah(1, 'Baterai 6 V kurang untuk L298N', 'Modul ini dianjurkan 7–12 V, dan sekitar 2 V hilang di dalam driver. Pakai 2 x 18650 atau 6 x AA.', p.id);
        if (p.v.jenis === 'Kotak 9 V' && this.parts.some(q => MOTOR[q.t])) tambah(1, 'Baterai kotak 9 V lemah untuk motor', 'Hambatan dalamnya besar, jadi tegangan jatuh saat motor mulai berputar.', p.id);
      }
      if (p.t === 'drv') {
        if (vs < -1) tambah(2, 'Daya L298N terbalik', 'Terminal 12V dan GND tertukar.', p.id);
        if (this.wires.some(w => [w.a, w.b].some(t => p.h.slice(3, 9).includes(t))) && !this.sama(p.h[1], 'GND1')) tambah(2, 'GND L298N belum disatukan', 'Sambungkan GND driver ke GND papan. Tanpa itu sinyal IN tidak punya acuan dan motor tidak menurut.', p.id);
        if (this.sama(p.h[0], '5V')) tambah(1, 'Daya motor diambil dari pin 5V', 'L298N membuang sekitar 2 V, jadi motor hanya mendapat 3 V dan membebani USB. Pakai baterai.', p.id);
      }
      if (MOTOR[p.t]) {
        for (const [q, kt] of [...cari('trn').map(q => [q, 2]), ...cari('mos').map(q => [q, 1])]) for (const [a, b] of [[0, 1], [1, 0]]) if (this.sama(p.h[a], q.h[kt]) && !cari('dio').some(d => this.sama(d.h[0], p.h[a]) && this.sama(d.h[1], p.h[b]))) tambah(2, 'Dioda pengaman motor belum ada', 'Saat transistor mati, motor memunculkan lonjakan tegangan yang bisa merusaknya. Pasang 1N4007 sejajar motor: sisi bergaris ke arah plus, anoda ke kolektor atau drain.', p.id);
        if (H && Math.abs(H.motor[p.id]) > 0.6 && Math.abs(this.rpm[p.id] || 0) < 5 && p.v.beban > 0.3 && cari('hbr').some(q => [2, 5, 10, 13].some(i => this.sama(p.h[0], q.h[i])))) tambah(2, 'L293D kelebihan arus', `Motor menarik ${(Math.abs(H.motor[p.id]) * 1000).toFixed(0)} mA, batas L293D 600 mA per kanal.`, p.id);
        if (H && Math.abs(H.motor[p.id]) > MOTOR[p.t].I0 + 0.45 && Math.abs(this.rpm[p.id] || 0) < 5 && p.v.beban > 0.3) tambah(1, `${KAT[p.t].s[0].toUpperCase() + KAT[p.t].s.slice(1)} macet`, `Menarik ${(Math.abs(H.motor[p.id]) * 1000).toFixed(0)} mA tanpa berputar. Motor dan driver cepat panas.`, p.id);
      }
      if (p.t === 'kap' && (H || r).V(p.h[0]) - (H || r).V(p.h[1]) < -1) tambah(2, 'Kapasitor terbalik', 'Kapasitor elektrolit yang terbalik bisa panas dan meletus. Sisi bergaris harus ke arah GND.', p.id);
      if (p.t === 'mos' && r_apung(p.h[0])) tambah(1, 'Gate MOSFET mengambang', 'Tanpa acuan, MOSFET bisa menyala sendiri. Pasang resistor 10 kΩ dari gate ke GND.', p.id);
      if (p.t === 'hbr') { if (vs < -1) tambah(2, 'L293D terbalik', 'Cek lekukan di badan IC. Kaki 1 ada di kiri bawah saat lekukan di kiri.', p.id); if ([1, 6, 9, 14].some(i => this.parts.length && [...Array(22).keys()].some(k => this.sama(p.h[i], this.namaPin(k)))) && !this.sama(p.h[3], 'GND1')) tambah(2, 'GND L293D belum disatukan', 'Sambungkan kaki 4 atau 5 ke GND papan.', p.id); }
      if (p.t === 'opt' && this.sama(p.h[1], p.h[3]) && this.wires.length) tambah(1, 'Isolasi optocoupler hilang', 'Kaki 2 dan 4 berada di jalur yang sama, jadi kedua sisi tidak lagi terpisah. Ini boleh saja, tetapi manfaat isolasinya hilang.', p.id);
      if (p.t === 'trn' && (H || r).kol[p.id] > 600) tambah(2, 'Transistor kelebihan arus', `Kolektor ${(H || r).kol[p.id].toFixed(0)} mA, batas PN2222A 600 mA.`, p.id);
      if (['pir', 'tcr', 'joy', 'lcd', 'rly'].includes(p.t) && vs < -1) tambah(2, `${n} terbalik`, 'VCC dan GND tertukar. Cabut USB sebelum memperbaiki.', p.id);
    }
    this.periksaLipo(H, tambah);
    const sv = this.parts.filter(p => p.t === 'srv').length; if (sv > 1) tambah(1, 'Lebih dari satu servo di pin 5V', 'Satu SG90 bisa menarik sekitar 360 mA saat macet. Pakai catu 5 V terpisah dan satukan GND-nya.');
    return o;
  }
  // aturan khusus SuperMini, LiPo, dan TP4056
  periksaC3(r, H, pm, tambah) {
    const q = H || r, V = t => q.V(t), i3 = pm['3V3'] || 0, id = this.esp.id;
    if (this.sama('5V', '3V3')) tambah(2, '5V dan 3,3V SuperMini tersambung', 'Chip hanya tahan sampai 3,6 V. Pisahkan keduanya sekarang.', id);
    else if (this.sama('3V3', 'GND1')) tambah(2, 'Korsleting 3,3V ke GND', 'Regulator SuperMini akan panas atau rusak.', id);
    else if (i3 > 500) tambah(2, 'Regulator 3,3 V kelebihan beban', `Terhitung ${i3.toFixed(0)} mA, sedangkan regulator kelas ini paling tinggi 500 mA, dan sebagian SuperMini murah hanya sekitar 200 mA.`, id);
    if (!this.sama('5V', '3V3') && V('3V3') > 3.6) tambah(2, 'Tegangan di pin 3,3V terlalu tinggi', `Terhitung ${V('3V3').toFixed(2)} V, batas chip 3,6 V. Sumber daya selain 3,3 V harus masuk lewat pin 5V.`, id);
    if (V('5V') > 6) tambah(2, 'Tegangan di pin 5V SuperMini terlalu tinggi', `Terhitung ${V('5V').toFixed(1)} V, batasnya 6 V.`, id);
    if (H && V('3V3') < 3.0) tambah(V('3V3') < 2.8 ? 2 : 1, V('3V3') < 2.8 ? 'SuperMini tidak mendapat daya cukup' : 'Tegangan 3,3 V turun', `Terhitung ${V('3V3').toFixed(2)} V, chip butuh 3,0–3,6 V. ${this.esp.v.usb ? 'Kurangi beban di pin 3,3V.' : 'Colok USB, isi baterainya, atau cek jalur OUT+ ke 5V dan OUT− ke GND.'}`, id);
    for (let i = 0; i < 22; i++) { if (i > 10 && i < 20) continue; const t = 'D' + i, v = V(t); if (this.pin[i].mode !== 1 && v > 3.65 && !q.apung(t)) tambah(2, `GPIO${i} kemasukan ${v.toFixed(1)} V`, 'Pin ESP32-C3 tidak tahan 5 V. Turunkan dengan pembagi tegangan atau pakai modul 3,3 V.', id); }
    for (const [i, s] of [[2, 'harus HIGH saat menyala'], [8, 'tersambung ke LED biru dan harus HIGH saat mode unggah'], [9, 'adalah tombol BOOT. Bila LOW saat menyala, papan masuk mode unggah dan programmu tidak jalan']]) if (this.wires.some(w => this.sama(w.a, 'D' + i)) || this.parts.some(p => p.t !== 'esp' && !KAT[p.t].lepas && p.h.some(h => this.sama(h, 'D' + i)))) tambah(1, `GPIO${i} pin khusus saat menyala`, `GPIO${i} ${s}. Pilih pin lain bila masih ada, misalnya 0, 1, 3, 4, 5, 6, 7, atau 10.`, id);
    if (this.usbKeLipo()) { const b = this.parts.find(p => p.t === 'lip'), a = H ? Math.max(0, -(H.bat[b.id] || 0)) : 0; tambah(2, 'USB 5 V masuk langsung ke LiPo', `Pin 5V, OUT+, dan B+ satu jalur, jadi 5 V dari USB SuperMini mendorong arus ke sel tanpa pengatur cas${a > 50 ? ` (terhitung ${(a / 1000).toFixed(1).replace('.', ',')} A)` : ''}. Sel bisa panas dan terbakar. Cabut salah satu, atau putus jalur OUT+ dengan saklar sebelum mencolok USB.`, id); }
  }
  // USB SuperMini tercolok sementara LiPo sejalur dengan pin 5V, langsung atau lewat TP4056
  usbKeLipo() { return !!this.esp && this.esp.v.usb && this.parts.some(b => b.t === 'lip' && (this.tembus(b.h[0], '5V') || this.parts.some(t => t.t === 'tpc' && this.tembus(t.h[0], '5V') && this.sama(t.h[1], b.h[0]) && this.sama(t.h[2], b.h[1])))); }
  // sama jalur, termasuk lewat saklar geser yang sedang menutup
  tembus(a, b) { const uf = this.uf(), tuju = uf(b), lihat = new Set([uf(a)]); for (let ubah = true; ubah;) { ubah = false; for (const p of this.parts) if (p.t === 'skl') { const x = uf(p.h[1]), y = uf(p.v.kanan ? p.h[2] : p.h[0]); if (lihat.has(x) !== lihat.has(y)) { lihat.add(x).add(y); ubah = true; } } } return lihat.has(tuju); }
  periksaLipo(H, tambah) {
    for (const p of this.parts) {
      if (p.t === 'lip') {
        if (this.sama(p.h[0], p.h[1])) tambah(2, 'LiPo korsleting', 'Kutub + dan − tersambung langsung. LiPo bisa menggembung dan terbakar. Lepas sekarang.', p.id);
        if (this.sama(p.h[0], '3V3')) tambah(2, 'LiPo masuk ke pin 3,3V', 'LiPo penuh bertegangan 4,2 V. Masukkan lewat pin 5V supaya melewati regulator.', p.id);
        if (this.sama(p.h[0], '5V')) tambah(1, 'LiPo tanpa jalur proteksi', 'Lewatkan ke TP4056 yang punya DW01A supaya baterai tidak terkuras sampai rusak, kecuali selnya sudah punya papan proteksi.', p.id);
      }
      if (p.t === 'tpc') {
        const isi = this.parts.find(b => b.t === 'lip' && this.sama(b.h[0], p.h[1]) && this.sama(b.h[1], p.h[2])), balik = this.parts.find(b => b.t === 'lip' && (this.sama(b.h[0], p.h[2]) || this.sama(b.h[1], p.h[1])));
        if (balik) tambah(2, 'Kutub LiPo di TP4056 terbalik', 'Merah ke B+ dan hitam ke B−. Modul ini tidak punya pengaman kutub terbalik, jadi bisa langsung terbakar.', p.id);
        if (isi) { const i = arusCas(p.v.rprog), c = +isi.v.mah, saran = ['1.2', '2.4', '4.7', '10'].find(k => arusCas(k) <= c / 2 * 1.05); if (i > c * 1.05) tambah(p.v.usb ? 2 : 1, 'Arus cas terlalu besar untuk LiPo ini', `Rprog ${p.v.rprog.replace('.', ',')} kΩ mengisi ${i.toFixed(0)} mA, yaitu ${(i / c).toFixed(1).replace('.', ',')}C untuk sel ${c} mAh. Batas umum sel kecil 0,5C sampai 1C. ${saran ? `Ganti Rprog ke ${saran.replace('.', ',')} kΩ` : 'Pakai Rprog lebih besar dari 10 kΩ'} atau pakai sel yang lebih besar.`, p.id); else if (i > c * 0.55) tambah(1, 'Arus cas di atas 0,5C', `${i.toFixed(0)} mA untuk sel ${c} mAh. Sebagian sel membatasi 0,5C, jadi cek datasheet barangmu.`, p.id); }
        if (this.esp && this.sama(p.h[0], '3V3')) tambah(2, 'OUT+ TP4056 masuk ke pin 3,3V', 'Tegangannya bisa 4,2 V atau lebih. Pindahkan ke pin 5V.', p.id);
        if (H && H.tp[p.id]?.putus && isi) tambah(2, 'Proteksi TP4056 memutus baterai', isi.v.isi < 0.02 ? 'Baterai terlalu kosong. Isi dulu.' : 'Arusnya melewati 3 A. Cari korsleting di jalur OUT.', p.id);
      }
      if (p.t === 'mpu') { const vs = (H || this.uji()).daya[p.id]; if (vs < -1) tambah(2, 'MPU6050 terbalik', 'VCC dan GND tertukar. Cabut daya sebelum memperbaiki.', p.id); if (this.esp && this.sama(p.h[0], '5V')) tambah(1, 'MPU6050 diberi daya dari pin 5V', 'Modul GY-521 punya regulator sehingga tetap jalan, tetapi saat memakai baterai tegangannya ikut turun. Pin 3,3V lebih aman untuk SuperMini.', p.id); }
    }
  }
  // ---- bus I2C ----
  i2c(sda, scl) { this.bus = [sda, scl]; }
  diBus(p, kSda, kScl) { const [a, b] = this.bus || (this.esp ? [8, 9] : [18, 19]); return this.sama(p.h[kSda], this.namaPin(a)) && this.sama(p.h[kScl], this.namaPin(b)); }
  cariI2c(al) {
    const H = this.hasil(); for (const p of this.parts) {
      if (p.t === 'mpu' && H.daya[p.id] > 2.9 && this.sama(p.h[1], 'GND1') && (H.V(p.h[6]) - H.V(p.h[1]) > 1.5 ? 0x69 : 0x68) === al) { if (this.diBus(p, 3, 2)) return p; if (this.diBus(p, 2, 3)) this.catatan?.('SDA dan SCL MPU6050 tertukar'); }
      if (p.t === 'lcd' && parseInt(p.v.alamat, 16) === al && this.lcdHidup(p)) return p; }
    return null;
  }
  regMpu(p) { const q = this.dataImu(p); if (!q.reg) { q.reg = new Uint8Array(128); q.reg[0x6B] = 0x40; q.reg[0x75] = 0x68; q.ptr = 0; } return q; }
  i2cTulis(al, b) { const p = this.cariI2c(al); if (!p) return false; if (p.t === 'mpu' && b.length) { const q = this.regMpu(p); q.ptr = b[0] & 127; for (const x of b.slice(1)) { if (q.ptr === 0x6B && x & 0x80) { q.reg.fill(0); q.reg[0x6B] = 0x40; q.reg[0x75] = 0x68; } else if (q.ptr !== 0x75 && !(q.ptr >= 0x3A && q.ptr <= 0x48)) q.reg[q.ptr] = x; q.ptr = (q.ptr + 1) & 127; } } return true; }
  i2cBaca(al, n) { const p = this.cariI2c(al); if (!p) return null; if (p.t !== 'mpu') return Array(n).fill(0); const q = this.regMpu(p); this.isiMpu(p, q); const o = []; for (let i = 0; i < n; i++) { o.push(q.reg[q.ptr]); q.ptr = (q.ptr + 1) & 127; } return o; }
  // sikap modul: dongak (ujung X naik), guling (mengitari X), arah (mengitari Z), dalam derajat
  dataImu(p) { return (this.imu[p.id] ||= { s:[p.v.dongak, p.v.guling, p.v.arah], w:[0, 0, 0] }); }
  gerakan(p) { // percepatan (g) dan putaran (derajat/detik) di sumbu X, Y, Z modul
    const q = this.dataImu(p), D = Math.PI / 180, th = -q.s[0] * D, ph = q.s[1] * D, dt = -q.w[0], dp = q.w[1], ds = q.w[2], c = Math.cos, s = Math.sin;
    return { a:[-s(th), c(th) * s(ph), c(th) * c(ph)], g:[dp - ds * s(th), dt * c(ph) + ds * c(th) * s(ph), -dt * s(ph) + ds * c(th) * c(ph)] };
  }
  isiMpu(p, q) { // sensor asli selalu punya geseran nol; di sini kecil dan tetap supaya kalibrasi bisa dilatih
    const tidur = q.reg[0x6B] & 0x40, m = this.gerakan(p), kA = 16384 >> ((q.reg[0x1C] >> 3) & 3), kG = [131, 65.5, 32.8, 16.4][(q.reg[0x1B] >> 3) & 3], n = k => (this.derau() - 0.5) * k; if (tidur) return;
    const v = [(m.a[0] + 0.02) * kA + n(90), (m.a[1] - 0.015) * kA + n(90), (m.a[2] + 0.03) * kA + n(140), (31 - 36.53) * 340 + n(40), (m.g[0] - 2.1) * kG + n(14), (m.g[1] + 1.4) * kG + n(14), (m.g[2] - 0.8) * kG + n(14)];
    v.forEach((x, i) => { const y = Math.max(-32768, Math.min(32767, Math.round(x))) & 65535; q.reg[0x3B + i * 2] = y >> 8; q.reg[0x3C + i * 2] = y & 255; }); q.reg[0x3A] = 1;
  }
  // LED biru SuperMini di GPIO8, menyala saat LOW
  biru(H) { const q = this.pin[8]; return !!this.esp && q.mode === 1 && (q.duty >= 0 ? q.duty < 0.95 : !q.v) && H.V('3V3') > 2.8; }
  // apakah papan masih mendapat daya yang cukup untuk menjalankan program
  hidup() { return !this.esp || this.hasil().V('3V3') >= 2.8; }
  // ---- antarmuka untuk Mesin ----
  mode(p, m, us) { const q = this.pin[p]; if (m !== 1) q.v = 0; if (q.mode !== m) { q.mode = m; if (m !== 1) { q.duty = -1; q.nada = 0; } this.kotor = true; } this.pulsaTrig(p, us); }
  tulis(p, v, us) { const q = this.pin[p]; if (q.v !== v || q.duty >= 0) { q.v = v; q.duty = -1; if (q.mode !== 1 && !this.esp) q.mode = v ? 2 : 0; this.kotor = true; } this.pulsaTrig(p, us); this.catat?.(p, v, us); }
  pwm(p, v, us) {
    const q = this.pin[p]; q.mode = 1;
    const servo = this.pin.some(x => x.servo), nada = this.pin.some(x => x.nada);
    const bisa = this.esp || PWM.has(p); // semua GPIO ESP32-C3 bisa PWM
    if (v <= 0 || v >= 255 || !bisa) { const x = bisa ? (v <= 0 ? 0 : 1) : v < 128 ? 0 : 1; if (!bisa && v > 0 && v < 255) this.catatan?.(`Pin ${p} tidak punya PWM, jadi analogWrite hanya menghasilkan LOW atau HIGH. Pakai pin bertanda ~`); if (q.v !== x || q.duty >= 0) { q.v = x; q.duty = -1; this.kotor = true; } return; }
    if (!this.esp && ((servo && (p === 9 || p === 10)) || (nada && (p === 3 || p === 11)))) { this.catatan?.(servo ? 'Library Servo mematikan PWM di pin 9 dan 10' : 'tone() mengganggu PWM di pin 3 dan 11'); q.v = 0; q.duty = -1; this.kotor = true; return; }
    if (q.duty !== v / 255) { q.duty = v / 255; this.kotor = true; }
  }
  nada(p, f, ms, us) { const q = this.pin[p]; if (f > 0) { if (f < 31) { this.catatan?.('tone() paling rendah 31 Hz'); f = 31; } for (const x of this.pin) if (x !== q && x.nada) return; } if (q.nada !== f) { q.nada = f; q.v = 0; this.kotor = true; } q.nadaAkhir = f && ms ? us + ms * 1000 : 0; }
  servo(p, w) { const q = this.pin[p]; q.mode = 1; q.v = 0; q.duty = -1; if (q.servo !== w) { q.servo = w; this.kotor = true; } }
  baud(b) { this.laju = b; }
  serial(s, awas) { if (awas) this.catatan?.(awas); if (s) this.cetak?.(s); }
  namaPin(p) { return this.esp || p < 14 ? 'D' + p : 'A' + (p - 14); }
  derau() { this._d = (Math.imul(this._d || 7, 48271) >>> 0) % 2147483647; return this._d / 2147483647; }
  segarGema(us) { for (const id in this.gema) { const g = this.gema[id], t = us >= g.t0 && us < g.t1; if (t !== !!g.tinggi) { g.tinggi = t; this.kotor = true; } } }
  baca(p, us) {
    const q = this.pin[p], n = this.namaPin(p); this.segarGema(us);
    const H = this.hasil();
    if (q.mode !== 1 && H.apung(n)) return Math.sin(us / 3100) + this.derau() > 0.6 ? 1 : 0;
    for (const id in this.pantul) if (us < this.pantul[id]) { const b = this.parts.find(x => x.id === id); if (b && (this.sama(b.h[0], n) || this.sama(b.h[1], n))) return this.derau() > 0.5 ? 1 : 0; }
    const v = H.V(n); if (this.esp) return v >= 2.475 ? 1 : v <= 0.825 ? 0 : v > 1.65 ? 1 : 0; // 0,75 dan 0,25 kali 3,3 V
    return v >= 3 ? 1 : v <= 1.5 ? 0 : v > 2.4 ? 1 : 0;
  }
  adc(p, us) {
    const n = this.namaPin(p); this.segarGema(us); const H = this.hasil();
    if (H.apung(n)) return Math.round(330 + 140 * Math.sin(us / 260000) + 60 * this.derau());
    if (this.esp) return Math.min(4095, Math.max(0, Math.round(H.V(n) / 2.5 * 4095 + (this.derau() - 0.5) * 14))); // rentang ukur yang dianjurkan 0–2,5 V
    return Math.min(1023, Math.max(0, Math.floor(H.V(n) / Math.max(0.1, H.V('5V')) * 1024 + this.derau() * 1.2 - 0.6)));
  }
  pulsaTrig(p, us) {
    const q = this.pin[p], hi = q.mode === 1 && q.v === 1;
    if (hi && !q.naik) q.naik = us; else if (!hi && q.naik) {
      const lama = us - q.naik; q.naik = 0;
      for (const s of this.parts) if (s.t === 'us' && this.sama(s.h[1], this.namaPin(p))) {
        if (lama < 10) { this.catatan?.('Pulsa Trig kurang dari 10 µs, HC-SR04 tidak merespons'); continue; }
        if (this.hasil().daya[s.id] < 4.5) continue;
        const cm = s.v.cm, d = cm > 400 ? 38000 : Math.max(2, cm) * 58 + (this.derau() - 0.5) * 20;
        this.gema[s.id] = { t0:us + 450, t1:us + 450 + d, tinggi:false };
      }
    }
  }
  pulsa(p, nilai, batas, us) {
    if (nilai) for (const s of this.parts) if (s.t === 'us' && this.sama(s.h[2], this.namaPin(p))) {
      const g = this.gema[s.id]; if (g && g.t1 > us && g.t0 >= us && this.hasil().daya[s.id] >= 4.5) { if (g.t1 - us > batas) return { lama:0, tunggu:batas }; return { lama:Math.round(g.t1 - g.t0), tunggu:g.t1 - us }; }
    }
    return { lama:0, tunggu:batas };
  }
  // LCD menjawab bila daya, SDA, SCL, dan alamatnya benar
  lcd(o) { const k = '0x' + o.alamat.toString(16).toUpperCase(); const ada = this.parts.some(p => p.t === 'lcd' && p.v.alamat.toUpperCase() === k.toUpperCase() && this.lcdHidup(p)); if (!ada) this.catatan?.(`Tidak ada LCD yang menjawab di alamat ${k}. Cek VCC, GND, SDA, SCL, dan alamatnya`); this.layar[k.toUpperCase()] = o; this.gantiLayar = true; }
  lcdP(o) { const ada = this.parts.some(p => p.t === 'lcp' && this.lcpCocok(p, o)); if (!ada) this.catatan?.('LCD paralel tidak merespons. Cek urutan RS, E, D4 sampai D7, lalu pastikan RW ke GND'); this.layarP = o; this.gantiLayar = true; }
  lcpCocok(p, o) { return !!o && [3, 5, 10, 11, 12, 13].every((k, i) => this.sama(p.h[k], this.namaPin(o.pin[i]))) && this.sama(p.h[4], 'GND1') && this.hasil().daya[p.id] > 4.3; }
  kontras(p) { const H = this.hasil(); return H.apung(p.h[2]) ? 0 : Math.max(0, Math.min(1, (1.6 - (H.V(p.h[2]) - H.V(p.h[0]))) / 1.2)); } // terbaca jelas saat V0 sekitar 0–1 V
  lcdHidup(p) { return this.diBus(p, 2, 3) && this.hasil().daya[p.id] > 4.3; }
  // gerak servo, putaran motor, dan durasi nada, dipanggil tiap bingkai
  waktu(us, dt) {
    for (const p of this.parts) if (MOTOR[p.t]) {
      const m = MOTOR[p.t], s = dt / 1e6, i = this.hasil().motor[p.id] || 0; let w = this.rpm[p.id] || 0; const gesek = m.I0 + p.v.beban * 6 / m.R * 1.05;
      if (Math.abs(w) < 1e-6 && Math.abs(i) <= gesek) w = 0; else { const arah = Math.abs(w) > 1e-6 ? Math.sign(w) : Math.sign(i); w += m.k * (i - arah * gesek) * s; if (w * arah < 0 && Math.abs(i) <= gesek) w = 0; }
      const bts = 12 / m.Ke; w = Math.max(-bts, Math.min(bts, w)); this.rpm[p.id] = w; const h0 = (this.rpmHitung ||= {})[p.id] || 0; if (Math.abs(w - h0) > Math.abs(h0) * 0.002 + 1e-9 || (w === 0) !== (h0 === 0)) { this.rpmHitung[p.id] = w; this.kotor = true; }
      const tampak = Math.sign(w) * Math.min(Math.abs(w), p.t === 'ttm' ? 300 : Math.abs(w) / 40); this.putaran[p.id] = (this.putaran[p.id] || 0) + tampak / 60 * 2 * Math.PI * s;
    }
    this.dtCap = Math.max(1e-4, dt / 1e6); for (const p of this.parts) if (p.t === 'kap') { const v = this.vcap[p.id] || 0, b = v + (this.hasil().kap[p.id] || 0) * this.dtCap / 1e-4; if (Math.abs(b - v) > 2e-4) { this.vcap[p.id] = b; this.kotor = true; } }
    for (const p of this.parts) if (p.t === 'pir') { if (p.v.gerak) this.pirAkhir[p.id] = us + 5e6; const a = us < (this.pirAkhir[p.id] || 0); if (a !== !!this.pirAktif[p.id]) { this.pirAktif[p.id] = a; this.kotor = true; } }
    for (const q of this.pin) if (q.nadaAkhir && us >= q.nadaAkhir) { q.nada = 0; q.nadaAkhir = 0; this.kotor = true; }
    this.segarGema(us);
    for (const p of this.parts) if (p.t === 'mpu') { const q = this.dataImu(p), d = dt / 1e6; if (d > 0) ['dongak', 'guling', 'arah'].forEach((k, i) => { const w = Math.max(-200, Math.min(200, (p.v[k] - q.s[i]) / 0.12)); const b = Math.abs(p.v[k] - q.s[i]) < 0.02 ? p.v[k] : q.s[i] + w * Math.min(d, 0.1); q.w[i] = (b - q.s[i]) / d; q.s[i] = b; }); }
    for (const s of this.parts) if (s.t === 'srv') {
      if (this.sudut[s.id] == null) this.sudut[s.id] = 90;
      const i = this.pin.findIndex((q, k) => q.servo && this.sama(s.h[2], this.namaPin(k))), ok = i >= 0 && this.hasil().daya[s.id] > 4.3;
      const tuju = ok ? (this.pin[i].servo - 544) / 1856 * 180 : this.sudut[s.id], d = tuju - this.sudut[s.id], mk = dt / 1e6 * 600; // sekitar 0,1 detik per 60 derajat
      this.sudut[s.id] += Math.max(-mk, Math.min(mk, d)); const g = Math.abs(d) > 1;
      if (g !== !!this.gerak[s.id]) { this.gerak[s.id] = g; this.kotor = true; }
    }
  }
  bunyi() { for (let i = 0; i < 22; i++) if (this.pin[i].nada) for (const b of this.parts) if (b.t === 'buz') { const r = this.uji({ [i]:1 }); if (Math.abs(r.V(b.h[0]) - r.V(b.h[1])) > 2) return this.pin[i].nada; } return 0; }
  tekan(id, v, us) { const p = this.parts.find(x => x.id === id); if (!p || p.v.tekan === v) return; p.v.tekan = v; this.pantul[id] = us + 3000; this.kotor = true; }
  mulaiUlang() { this.pin.forEach(p => Object.assign(p, { mode:0, v:0, duty:-1, nada:0, servo:0, naik:0, nadaAkhir:0 })); this.gema = {}; this.gerak = {}; this.pantul = {}; this.rpm = {}; this.rpmHitung = {}; this.pirAkhir = {}; this.pirAktif = {}; this.layar = {}; this.layarP = null; this.bus = null; this.imu = {}; this.vcap = {}; this.gantiLayar = true; this.kotor = true; }
}
// GL5528: sekitar 15 kΩ pada 10 lux, gamma 0,7, gelap minimal 1 MΩ
const ldrOhm = lux => Math.min(1e6, 15000 * (Math.max(0.02, lux) / 10) ** -0.7);
root.Rkt = { T, UNO, BB, PAPAN, aturPapan, ATAS, BAWAH, PWM, INFO, KAT, BAT, MOTOR, WARNA_LED, label, lubang, jalurDasar, ldrOhm, ocv, arusCas, KAKI_C3, Rangkaian };
})(typeof window !== 'undefined' ? window : globalThis);
