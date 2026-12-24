// Materi. Setiap langkah punya pemasangan contoh (pasang) dan pemeriksaan elektrik (cek) yang tidak bergantung pada nomor lubang.
(function (root) {
'use strict';
const { WARNA_LED } = root.Rkt;
const M = '#e5383b', H = '#2b2833', K = '#f2b705', B = '#2f7de1', J = '#24a35a', O = '#f47a1f', U = '#8b5cf6', P = '#f5f3ee';
const ada = (S, t, n = 1) => S.parts.filter(p => p.t === t).length >= n;
const led = (S, w) => S.parts.filter(p => p.t === 'led' && (!w || p.v.warna === w));
const arusLed = (S, pin, w) => { const r = S.uji({ [pin]:1 }); return Math.max(0, ...led(S, w).map(p => r.led[p.id])); };
const aman = i => i > 1 && i <= 20.5;
const daya = (S, t, a, b) => S.parts.some(p => p.t === t && S.sama(p.h[a], '5V') && S.sama(p.h[b], 'GND1'));
const kaki = (S, t, i, titik) => S.parts.some(p => p.t === t && S.sama(p.h[i], titik));
const tengah = (S, t, val, pin, lo, hi) => { const p = S.parts.find(x => x.t === t); if (!p) return false; const a = S.uji({}, { [p.id]:val[0] }), b = S.uji({}, { [p.id]:val[1] }); if (a.apung(pin)) return false; const x = [a.V(pin), b.V(pin)].sort((q, w) => q - w); return x[0] < lo && x[1] > hi; };
const k = (a, b, w) => ['w', a, b, w], c = (t, h, v, n) => ['p', t, h, v, n]; // n: jumlah modul lepas sejenis yang dibutuhkan
const relAtas = k('GND3', 'T-1', H), relBawah = [k('GND2', 'B-1', H), k('5V', 'B+1', M)];
const relAtas2 = [relAtas, k('5V', 'T+1', M)];
const ledDi = (pin, col, warna, w) => [k(pin, 'j' + col, w), c('res', ['h' + col, 'h' + (col + 4)], { ohm:220 }), c('led', ['g' + (col + 4), 'g' + (col + 5)], { warna }), k('j' + (col + 5), 'T-' + Math.min(25, col + 4), H)];

// program tongkat Tilt Ninja, dipakai beberapa pelajaran. Bagian tombol hanya ada bila diminta
const kodeTongkat = tombol => `#include <Wire.h>

const int MPU = 0x68;
const int SDA_PIN = 6, SCL_PIN = 7, LED = 8;${tombol ? `
const int CAPTURE = 3, MODE = 4;` : ''}
const int KIRIM_TIAP = 33;               // milidetik, sekitar 30 paket per detik
const float D2R = PI / 180.0;

float ax, ay, az, gx, gy, gz;            // g dan derajat per detik
float gx0 = 0, gy0 = 0, gz0 = 0;         // geseran nol gyro
float w = 1, x = 0, y = 0, z = 0;        // arah tongkat sebagai quaternion
unsigned long tLalu, tKirim = 0;
long nomor = 0;
${tombol ? `
const int N = 9;                         // sekitar 300 ms arah terakhir
float rw[N], rx[N], ry[N], rz[N];
int isi = 0, ke = 0;
unsigned long capLalu = 0, modeLalu = 0;
` : ''}
void tulisReg(byte alamat, byte nilai) {
  Wire.beginTransmission(MPU);
  Wire.write(alamat);
  Wire.write(nilai);
  Wire.endTransmission();
}

int16_t baca16() {
  int tinggi = Wire.read();
  return (tinggi << 8) | Wire.read();
}

void bacaSensor() {
  Wire.beginTransmission(MPU);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU, 14);
  float sx = baca16() / 16384.0, sy = baca16() / 16384.0, sz = baca16() / 16384.0;
  baca16();                              // suhu, dilewati
  float px = baca16() / 16.4, py = baca16() / 16.4, pz = baca16() / 16.4;
  // Game membaca +Y sebagai ujung tongkat. Di breadboard, Y sensor menghadap
  // kiri (ke arah VCC) sedangkan ujungnya di kanan, jadi X dan Y dibalik.
  ax = -sx;  ay = -sy;  az = sz;
  gx = -px;  gy = -py;  gz = pz;
}

void hitungArah(float dt) {
  float p = (gx - gx0) * D2R, q = (gy - gy0) * D2R, r = (gz - gz0) * D2R;
  float n = sqrt(ax * ax + ay * ay + az * az);
  if (n > 0.7 && n < 1.3) {              // percepatan hanya dipercaya saat tidak diayun
    float ux = 2 * (x * z - w * y), uy = 2 * (w * x + y * z), uz = w * w - x * x - y * y + z * z;
    p += (ay * uz - az * uy) / n;        // tarik pelan ke arah "atas" yang sebenarnya
    q += (az * ux - ax * uz) / n;
    r += (ax * uy - ay * ux) / n;
  }
  float h = dt / 2, a = w, b = x, c = y, d = z;
  w = a - (b * p + c * q + d * r) * h;
  x = b + (a * p + c * r - d * q) * h;
  y = c + (a * q - b * r + d * p) * h;
  z = d + (a * r + b * q - c * p) * h;
  float m = sqrt(w * w + x * x + y * y + z * z);
  w /= m;  x /= m;  y /= m;  z /= m;
}

void kirimArah() {
  // di barang asli baris ini menjadi wsClient.sendTXT(...)
  Serial.printf("{\\"t\\":%ld,\\"q\\":[%.4f,%.4f,%.4f,%.4f],\\"ts\\":%lu}\\n", ++nomor, w, x, y, z, millis());${tombol ? `
  rw[ke] = w;  rx[ke] = x;  ry[ke] = y;  rz[ke] = z;
  ke = (ke + 1) % N;
  if (isi < N) isi++;` : ''}
}
${tombol ? `
void kirimCapture() {
  // rata-rata arah SEBELUM tombol ditekan, supaya goyangan jari tidak ikut
  float a = 0, b = 0, c = 0, d = 0;
  for (int i = 0; i < isi; i++) {
    float s = rw[i] * w + rx[i] * x + ry[i] * y + rz[i] * z < 0 ? -1.0 : 1.0;
    a += s * rw[i];  b += s * rx[i];  c += s * ry[i];  d += s * rz[i];
  }
  float n = sqrt(a * a + b * b + c * c + d * d);
  if (n < 0.001) return;
  Serial.printf("{\\"btn\\":\\"capture\\",\\"id\\":\\"%08lx\\",\\"q\\":[%.4f,%.4f,%.4f,%.4f]}\\n", random(2147483647), a / n, b / n, c / n, d / n);
}

void cekTombol() {
  unsigned long kini = millis();         // satu tekanan paling banyak tiap 500 ms
  if (digitalRead(CAPTURE) == LOW) {
    if (kini - capLalu > 500) kirimCapture();
    capLalu = kini;
  }
  if (digitalRead(MODE) == LOW) {
    if (kini - modeLalu > 500) Serial.printf("{\\"btn\\":\\"mode\\",\\"id\\":\\"%08lx\\"}\\n", random(2147483647));
    modeLalu = kini;
  }
}
` : ''}
void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  digitalWrite(LED, LOW);                // biru menyala selama kalibrasi${tombol ? `
  pinMode(CAPTURE, INPUT_PULLUP);
  pinMode(MODE, INPUT_PULLUP);` : ''}
  Wire.begin(SDA_PIN, SCL_PIN);
  Wire.setClock(400000);
  tulisReg(0x6B, 0);                     // bangun dari tidur
  tulisReg(0x1B, 0x18);                  // gyro sampai 2000 derajat per detik
  delay(50);
  float jx = 0, jy = 0, jz = 0;
  for (int i = 0; i < 100; i++) {        // kalibrasi, tongkat harus diam
    bacaSensor();
    jx += gx;  jy += gy;  jz += gz;
    delay(5);
  }
  gx0 = jx / 100;  gy0 = jy / 100;  gz0 = jz / 100;
  digitalWrite(LED, HIGH);
  tLalu = micros();
}

void loop() {
  bacaSensor();
  unsigned long kini = micros();
  hitungArah((kini - tLalu) / 1000000.0);
  tLalu = kini;${tombol ? `
  cekTombol();` : ''}
  if (millis() - tKirim >= KIRIM_TIAP) {
    tKirim = millis();
    kirimArah();
  }
  delay(5);
}
`;

const imuNinja = S => S.otak === 'c3' && kaki(S, 'mpu', 0, '3V3') && kaki(S, 'mpu', 1, 'GND1') && kaki(S, 'mpu', 3, 'D6') && kaki(S, 'mpu', 2, 'D7');
const tombolNinja = S => S.otak === 'c3' && [3, 4].every(g => S.parts.some(b => b.t === 'btn' && S.uji({ [g]:'pull' }, { [b.id]:{ tekan:false } }).V('D' + g) > 2.5 && S.uji({ [g]:'pull' }, { [b.id]:{ tekan:true } }).V('D' + g) < 0.8));
const pasangImu = () => [c('esp', 'c3'), c('mpu', 'j14'), k('i5', 'i14', M), k('i4', 'i15', H), k('a4', 'i17', B), k('a5', 'i16', J), k('a3', 'i21', U)];
const pasangTombol = () => [c('btn', 'f23', { tinggi:'11' }), c('btn', 'f27', { tinggi:'11' }), k('i7', 'j23', K), k('i6', 'j27', O), k('h4', 'B-3', H), k('a25', 'B-21', H), k('a29', 'B-25', H)];
const NINJA = 'Proyek: Tilt Ninja';

const L = [
{ id:'papan', j:'Kenali papannya', s:'Uno R3 tanpa komponen apa pun', d:'Mulai dari papan saja. LED kecil bertanda L sudah tersambung ke pin 13, jadi program pertamamu bisa jalan tanpa kabel.',
  langkah:[
    { t:'Arahkan penunjuk ke lubang header untuk melihat nama dan fungsinya. Lihat paling sedikit empat pin.', cek:(S, s) => s.lihat.size >= 4 },
    { t:'Tekan Jalankan dan perhatikan LED L.', cek:(S, s) => s.L >= 3 },
    { t:'Ganti kedua delay(1000) menjadi angka yang lebih kecil dari 300, lalu jalankan lagi.', cek:(S, s) => s.Lcepat >= 4 }],
  kode:`void setup() {
  pinMode(LED_BUILTIN, OUTPUT);   // LED_BUILTIN sama dengan pin 13
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);                    // 1000 milidetik = 1 detik
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}
`, nyata:['Pasang papan ke komputer dengan kabel USB data, bukan kabel yang hanya mengisi daya.', 'Di Arduino IDE pilih Tools > Board > Arduino Uno, lalu pilih port yang muncul saat papan dicolok.', 'Papan kompatibel dengan chip CH340 mungkin butuh driver CH340.'] },

{ id:'kedip', j:'LED berkedip', s:'Resistor, anoda, dan katoda', d:'LED tidak membatasi arusnya sendiri. Resistor 220 Ω menahan arus di kisaran aman, sekitar 13 mA untuk LED merah di pin 5 V.',
  langkah:[
    { t:'Pasang resistor 220 Ω dan LED merah di breadboard. Kaki panjang LED satu jalur dengan resistor.', pasang:[c('res', ['h10', 'h14'], { ohm:220 }), c('led', ['g14', 'g15'], { warna:'merah' })], cek:S => S.parts.some(l => l.t === 'led' && S.parts.some(r => r.t === 'res' && (l.h.some(a => r.h.some(b => S.sama(a, b)))))) },
    { t:'Sambungkan kaki pendek LED ke GND lewat rel minus atas.', pasang:[relAtas, k('j15', 'T-13', H)], cek:S => led(S).some(l => S.sama(l.h[1], 'GND1') || S.parts.some(r => r.t === 'res' && ((S.sama(r.h[0], l.h[1]) && S.sama(r.h[1], 'GND1')) || (S.sama(r.h[1], l.h[1]) && S.sama(r.h[0], 'GND1'))))) },
    { t:'Sambungkan ujung lain resistor ke pin 8.', pasang:[k('D8', 'j10', K)], cek:S => aman(arusLed(S, 8)) },
    { t:'Jalankan. LED harus berkedip paling sedikit tiga kali.', cek:(S, s) => led(S).some(l => s.kedip[l.id] >= 3) }],
  kode:`const int LED = 8;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`, nyata:['Kaki panjang LED adalah anoda (+). Kalau kakinya sudah dipotong, cari sisi rata di tepi bawah LED: itu katoda.', 'Resistor 220 Ω bergelang merah, merah, cokelat, emas. Tidak punya bacaan yakin? Ukur dengan multimeter.', 'Resistor boleh dipasang terbalik. LED tidak.'] },

{ id:'tombol', j:'Tombol', s:'INPUT_PULLUP dan pin mengambang', d:'Pin masukan yang tidak tersambung ke mana-mana akan membaca nilai acak. INPUT_PULLUP menahannya di HIGH lewat resistor di dalam chip, lalu tombol menariknya ke LOW.',
  langkah:[
    { t:'Bangun rangkaian LED di pin 8 seperti pelajaran sebelumnya.', pasang:[relAtas, ...ledDi('D8', 4, 'merah', K)], cek:S => aman(arusLed(S, 8)) },
    { t:'Pasang tombol melintasi celah tengah breadboard.', pasang:[c('btn', 'f20')], cek:S => ada(S, 'btn') },
    { t:'Sambungkan satu sisi tombol ke pin 2 dan sisi lainnya ke GND.', pasang:[k('D2', 'j20', B), k('j22', 'T-19', H)], cek:S => { const b = S.parts.find(p => p.t === 'btn'); return !!b && S.uji({ 2:'pull' }, { [b.id]:{ tekan:false } }).V('D2') > 3 && S.uji({ 2:'pull' }, { [b.id]:{ tekan:true } }).V('D2') < 1; } },
    { t:'Jalankan, lalu tahan tombolnya. LED menyala saat ditekan dan padam saat dilepas.', cek:(S, s) => s.tekanNyala && s.lepasPadam }],
  kode:`const int TOMBOL = 2;
const int LED = 8;

void setup() {
  pinMode(TOMBOL, INPUT_PULLUP);  // HIGH saat dilepas
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(TOMBOL) == LOW) {   // LOW berarti ditekan
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
`, nyata:['Kaki tombol yang saling berhadapan melintasi celah selalu tersambung. Cek dengan mode kontinuitas multimeter sebelum menyambung kabel.', 'Kontak tombol memantul beberapa milidetik. Untuk menghitung tekanan, tambahkan delay(20) setelah perubahan.'] },

{ id:'lalin', j:'Lampu lalu lintas', s:'Tiga keluaran dengan urutan', d:'Tiga LED, tiga resistor, tiga pin. Setiap LED butuh resistornya sendiri supaya arusnya tidak berebut.',
  langkah:[
    { t:'Sambungkan rel minus atas ke GND, lalu pasang LED merah di pin 10.', pasang:[relAtas, ...ledDi('D10', 2, 'merah', O)], cek:S => aman(arusLed(S, 10, 'merah')) },
    { t:'Pasang LED kuning di pin 9.', pasang:ledDi('D9', 11, 'kuning', K), cek:S => aman(arusLed(S, 9, 'kuning')) },
    { t:'Pasang LED hijau di pin 8.', pasang:ledDi('D8', 20, 'hijau', J), cek:S => aman(arusLed(S, 8, 'hijau')) },
    { t:'Jalankan sampai satu putaran penuh. Merah dan hijau tidak boleh menyala bersamaan.', cek:(S, s) => ['merah', 'kuning', 'hijau'].every(w => led(S, w).some(l => s.kedip[l.id] >= 1)) && !s.bentrok }],
  kode:`const int MERAH = 10;
const int KUNING = 9;
const int HIJAU = 8;

void lampu(int m, int k, int h) {
  digitalWrite(MERAH, m);
  digitalWrite(KUNING, k);
  digitalWrite(HIJAU, h);
}

void setup() {
  pinMode(MERAH, OUTPUT);
  pinMode(KUNING, OUTPUT);
  pinMode(HIJAU, OUTPUT);
}

void loop() {
  lampu(HIGH, LOW, LOW);
  delay(2000);
  lampu(LOW, LOW, HIGH);
  delay(2000);
  lampu(LOW, HIGH, LOW);
  delay(700);
}
`, nyata:['LED hijau murah ada dua jenis: redup sekitar 2,2 V dan terang sekitar 3,2 V. Keduanya aman dengan 220 Ω, hanya terangnya berbeda.'] },

{ id:'redup', j:'Peredup lampu', s:'Potensiometer, ADC, dan PWM', d:'Potensiometer membagi 5 V menjadi tegangan antara 0 dan 5 V. analogRead mengubahnya menjadi 0–1023, lalu analogWrite mengatur berapa lama LED menyala di setiap periode.',
  langkah:[
    { t:'Sambungkan rel bawah: plus ke 5V dan minus ke GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang potensiometer. Ujungnya ke 5V dan GND, kaki tengah ke A0.', pasang:[c('pot', 'c24'), k('a24', 'B-20', H), k('a25', 'A0', U), k('a26', 'B+22', M)], cek:S => tengah(S, 'pot', [{ putar:0 }, { putar:1 }], 'A0', 0.3, 4.6) },
    { t:'Pasang LED dengan resistor 220 Ω di pin 9.', pasang:[relAtas, ...ledDi('D9', 8, 'kuning', K)], cek:S => aman(arusLed(S, 9)) },
    { t:'Jalankan, lalu putar potensiometer dari ujung ke ujung.', cek:(S, s) => led(S).some(l => s.maks[l.id] > 8 && s.min[l.id] < 1) }],
  kode:`const int POT = A0;
const int LED = 9;     // harus pin bertanda ~

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int nilai = analogRead(POT);              // 0 sampai 1023
  int terang = map(nilai, 0, 1023, 0, 255); // 0 sampai 255
  analogWrite(LED, terang);
  delay(10);
}
`, nyata:['Potensiometer panel berkaki tebal sering tidak muat di breadboard. Cari jenis trimpot atau RV09 yang kakinya berjarak 2,5 mm, atau sambung dengan kabel.', 'Kalau arah putarnya terbalik, tukar kedua kaki ujungnya. Kaki tengah tetap ke A0.'] },

{ id:'rgb', j:'Campur warna', s:'LED RGB katoda bersama', d:'Satu LED RGB berisi tiga LED. Kaki terpanjang adalah katoda bersama, jadi ketiga warna memakai satu jalur GND tetapi butuh resistor masing-masing.',
  langkah:[
    { t:'Pasang LED RGB dan sambungkan kaki terpanjang ke GND.', pasang:[relAtas, c('rgb', 'g14'), k('j15', 'T-13', H)], cek:S => kaki(S, 'rgb', 1, 'GND1') },
    { t:'Pasang tiga resistor 220 Ω, satu untuk setiap warna.', pasang:[c('res', ['h14', 'h10'], { ohm:220 }), c('res', ['h16', 'h20'], { ohm:220 }), c('res', ['i17', 'i23'], { ohm:220 })], cek:S => { const p = S.parts.find(x => x.t === 'rgb'); return !!p && [0, 2, 3].every(i => S.parts.some(r => r.t === 'res' && r.h.some(h => S.sama(h, p.h[i])))); } },
    { t:'Merah ke pin 9, hijau ke pin 10, biru ke pin 11.', pasang:[k('D9', 'j10', M), k('D10', 'j20', J), k('D11', 'j23', B)], cek:S => { const p = S.parts.find(x => x.t === 'rgb'); return !!p && [[9, 0], [10, 2], [11, 3]].every(([q, i]) => aman(S.uji({ [q]:1 }).led[p.id + '.' + i])); } },
    { t:'Jalankan dan lihat ketiga warna dasar serta campurannya.', cek:(S, s) => { const p = S.parts.find(x => x.t === 'rgb'); return !!p && [0, 2, 3].every(i => s.maks[p.id + '.' + i] > 3) && s.campur; } }],
  kode:`const int MERAH = 9;
const int HIJAU = 10;
const int BIRU = 11;

void warna(int m, int h, int b) {
  analogWrite(MERAH, m);
  analogWrite(HIJAU, h);
  analogWrite(BIRU, b);
}

void setup() {
  pinMode(MERAH, OUTPUT);
  pinMode(HIJAU, OUTPUT);
  pinMode(BIRU, OUTPUT);
}

void loop() {
  warna(255, 0, 0);
  delay(700);
  warna(0, 255, 0);
  delay(700);
  warna(0, 0, 255);
  delay(700);
  warna(255, 60, 160);
  delay(700);
}
`, nyata:['Pastikan membeli jenis katoda bersama (common cathode). Pada jenis anoda bersama, kaki terpanjang ke 5V dan logikanya terbalik.', 'Beberapa produksi menukar kaki hijau dan biru. Uji satu per satu; kalau tertukar, tukar kabelnya.'] },

{ id:'malam', j:'Lampu malam', s:'LDR dan pembagi tegangan', d:'Hambatan LDR turun saat terang. Arduino membaca tegangan, bukan hambatan, jadi LDR dipasangkan dengan resistor 10 kΩ sebagai pembagi tegangan.',
  langkah:[
    { t:'Sambungkan rel bawah ke 5V dan GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang LDR dari 5V ke A0, dan resistor 10 kΩ dari A0 ke GND.', pasang:[c('ldr', ['c18', 'c20']), c('res', ['b20', 'b24'], { ohm:10000 }), k('a18', 'B+15', M), k('a20', 'A0', U), k('a24', 'B-20', H)], cek:S => { const l = S.parts.find(x => x.t === 'ldr'); if (!l) return false; const g = S.uji({}, { [l.id]:{ lux:1 } }), t = S.uji({}, { [l.id]:{ lux:500 } }); return !g.apung('A0') && t.V('A0') - g.V('A0') > 2; } },
    { t:'Pasang LED dengan resistor 220 Ω di pin 8.', pasang:[relAtas, ...ledDi('D8', 6, 'kuning', K)], cek:S => aman(arusLed(S, 8)) },
    { t:'Jalankan, lalu gelapkan ruangan dengan penggeser cahaya. LED harus menyala saat gelap dan padam saat terang.', cek:(S, s) => s.gelapNyala && s.terangPadam }],
  kode:`const int LDR = A0;
const int LED = 8;
const int BATAS = 400;   // sesuaikan dengan ruanganmu

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int cahaya = analogRead(LDR);
  Serial.println(cahaya);
  if (cahaya < BATAS) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(200);
}
`, nyata:['Nilai LDR berbeda jauh antar barang. Baca angkanya di Serial Monitor, lalu atur BATAS di antara nilai terang dan gelap.', 'Resistor 10 kΩ bergelang cokelat, hitam, oranye, emas.'] },

{ id:'nada', j:'Buzzer', s:'tone() dan frekuensi', d:'Buzzer pasif berbunyi hanya bila sinyalnya naik turun. tone() membuat gelombang kotak dengan frekuensi yang kamu tentukan.',
  langkah:[
    { t:'Pasang buzzer pasif di breadboard dan sambungkan kaki minusnya ke GND.', pasang:[relAtas, c('buz', 'f16'), k('j19', 'T-16', H)], cek:S => S.parts.some(p => p.t === 'buz' && p.h.some(h => S.sama(h, 'GND1'))) },
    { t:'Sambungkan kaki plus ke pin 8 lewat resistor 220 Ω.', pasang:[c('res', ['i10', 'i16'], { ohm:220 }), k('D8', 'j10', K)], cek:S => S.parts.some(p => { if (p.t !== 'buz') return false; const r = S.uji({ 8:1 }); return Math.abs(r.V(p.h[0]) - r.V(p.h[1])) > 3; }) },
    { t:'Jalankan sampai lima nada berbeda berbunyi. Nyalakan suara dengan tombol pengeras.', cek:(S, s) => s.nada.size >= 5 }],
  kode:`const int BUZZER = 8;
int nada[] = {262, 330, 392, 523, 392, 330, 294, 349};
const int JUMLAH = sizeof(nada) / sizeof(nada[0]);

void setup() {
}

void loop() {
  for (int i = 0; i < JUMLAH; i++) {
    tone(BUZZER, nada[i]);
    delay(220);
    noTone(BUZZER);
    delay(40);
  }
  delay(800);
}
`, nyata:['Buzzer aktif berbunyi satu nada saat langsung diberi 5 V. Untuk melodi kamu butuh yang pasif, jadi tanyakan ke penjual sebelum membeli.', 'Banyak buzzer murah berjenis magnetik dengan hambatan rendah. Resistor seri melindungi pin; kalau terlalu pelan, pakai transistor.'] },

{ id:'suhu', j:'Termometer', s:'TMP36 dan Serial Monitor', d:'TMP36 mengeluarkan 10 mV untuk setiap derajat, dimulai dari 500 mV pada 0 °C. Pada 25 °C keluarannya 750 mV.',
  langkah:[
    { t:'Sambungkan rel bawah ke 5V dan GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang TMP36 dengan sisi datar menghadap kamu. Kiri ke 5V, kanan ke GND.', pasang:[c('tmp', 'c15'), k('a15', 'B+13', M), k('a17', 'B-14', H)], cek:S => daya(S, 'tmp', 0, 2) },
    { t:'Sambungkan kaki tengah ke A0.', pasang:[k('a16', 'A0', U)], cek:S => daya(S, 'tmp', 0, 2) && kaki(S, 'tmp', 1, 'A0') },
    { t:'Jalankan. Suhu di Serial Monitor harus cocok dengan penggeser, selisih paling banyak 2 °C.', cek:(S, s) => s.suhuCocok }],
  kode:`const int SENSOR = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int nilai = analogRead(SENSOR);
  float volt = nilai * 5.0 / 1024.0;
  float suhu = (volt - 0.5) * 100.0;
  Serial.print("Suhu: ");
  Serial.print(suhu, 1);
  Serial.println(" C");
  delay(500);
}
`, nyata:['Jangan sampai terbalik. TMP36 yang terbalik cepat panas; sentuh sebentar saja dan langsung cabut USB.', 'TMP36 mirip sekali dengan transistor. Baca tulisan di sisi datarnya.', 'LM35 juga umum dijual di Indonesia, tetapi rumusnya berbeda: suhu = volt * 100, tanpa dikurangi 0,5.'] },

{ id:'jarak', j:'Pengukur jarak', s:'HC-SR04 dan pulseIn', d:'Sensor mengirim suara ultrasonik lalu menahan Echo tetap HIGH sampai pantulannya kembali. Lama Echo dalam mikrodetik dibagi 58 menghasilkan jarak dalam sentimeter.',
  langkah:[
    { t:'Sambungkan rel atas ke 5V dan GND.', pasang:relAtas2, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang HC-SR04. VCC ke 5V dan GND ke GND.', pasang:[c('us', 'a14'), k('e14', 'T+12', M), k('e17', 'T-15', H)], cek:S => daya(S, 'us', 0, 3) },
    { t:'Trig ke pin 9 dan Echo ke pin 10.', pasang:[k('e15', 'D9', K), k('e16', 'D10', J)], cek:S => kaki(S, 'us', 1, 'D9') && kaki(S, 'us', 2, 'D10') },
    { t:'Jalankan dan geser jarak bendanya. Hasil harus cocok pada dua jarak yang berbeda.', cek:(S, s) => s.jarakCocok.size >= 2 }],
  kode:`const int TRIG = 9;
const int ECHO = 10;

float bacaJarak() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long lama = pulseIn(ECHO, HIGH, 38000);
  return lama / 58.0;     // 0 berarti tidak ada pantulan
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  float cm = bacaJarak();
  Serial.print("Jarak: ");
  Serial.print(cm, 1);
  Serial.println(" cm");
  delay(200);
}
`, nyata:['Pasang modul di tepi breadboard menghadap keluar. Tabungnya menonjol ke depan, jadi kabel dipasang di belakangnya.', 'Baca tulisan di samping kaki modul. Urutan umumnya VCC, Trig, Echo, GND.', 'Permukaan miring atau lembut seperti kain memantulkan suara dengan buruk, jadi bacaan bisa melompat.', 'Sensor tidak bisa membaca di bawah sekitar 2 cm.'] },

{ id:'servo', j:'Servo', s:'SG90 dikendalikan potensiometer', d:'Servo membaca lebar pulsa yang datang setiap 20 milidetik. Library Servo menerjemahkan sudut 0–180 menjadi pulsa 544–2400 mikrodetik.',
  langkah:[
    { t:'Sambungkan rel bawah ke 5V dan GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang potensiometer dengan kaki tengah ke A0.', pasang:[c('pot', 'c24'), k('a24', 'B-20', H), k('a25', 'A0', U), k('a26', 'B+22', M)], cek:S => tengah(S, 'pot', [{ putar:0 }, { putar:1 }], 'A0', 0.3, 4.6) },
    { t:'Tambahkan servo. Cokelat ke GND, merah ke 5V, oranye ke pin 9.', pasang:[c('srv'), k('@srv.G', 'B-4', H), k('@srv.V', 'B+5', M), k('@srv.S', 'D9', O)], cek:S => daya(S, 'srv', 1, 0) && kaki(S, 'srv', 2, 'D9') },
    { t:'Jalankan, lalu putar potensiometer sampai servo bergerak lebih dari 90 derajat.', cek:(S, s) => s.sudutMaks - s.sudutMin > 90 }],
  kode:`#include <Servo.h>

Servo lengan;
const int POT = A0;

void setup() {
  lengan.attach(9);
}

void loop() {
  int nilai = analogRead(POT);
  int sudut = map(nilai, 0, 1023, 0, 180);
  lengan.write(sudut);
  delay(15);
}
`, nyata:['Satu SG90 tanpa beban biasanya jalan dari pin 5V. Tambahkan kapasitor 470 µF di rel 5V dan GND bila papan sering mereset.', 'Untuk beban berat atau lebih dari satu servo, pakai catu 5 V terpisah dan satukan GND-nya dengan Arduino.', 'Banyak SG90 berdengung di ujung 0 atau 180. Batasi sudutnya, misalnya 10 sampai 170.'] },

{ id:'parkir', j:'Proyek: sensor parkir', s:'Gabungkan jarak, lampu, dan bunyi', d:'Makin dekat bendanya, makin cepat bunyinya. Lampu hijau berarti aman, merah berarti berhenti.',
  langkah:[
    { t:'Pasang HC-SR04 dengan daya dari rel atas, Trig di pin 9 dan Echo di pin 10.', pasang:[...relAtas2, c('us', 'a17'), k('e17', 'T+15', M), k('e20', 'T-17', H), k('e18', 'D9', K), k('e19', 'D10', U)], cek:S => daya(S, 'us', 0, 3) && kaki(S, 'us', 1, 'D9') && kaki(S, 'us', 2, 'D10') },
    { t:'Pasang LED hijau di pin 7 dan LED merah di pin 6.', pasang:[...ledDi('D7', 2, 'hijau', J), ...ledDi('D6', 10, 'merah', O)], cek:S => aman(arusLed(S, 7, 'hijau')) && aman(arusLed(S, 6, 'merah')) },
    { t:'Pasang buzzer pasif di pin 5 lewat resistor 220 Ω.', pasang:[c('res', ['i19', 'i23'], { ohm:220 }), c('buz', 'f23'), k('D5', 'j19', B), k('j26', 'T-24', H)], cek:S => S.parts.some(p => { if (p.t !== 'buz') return false; const r = S.uji({ 5:1 }); return Math.abs(r.V(p.h[0]) - r.V(p.h[1])) > 3; }) },
    { t:'Jalankan. Di atas 50 cm hanya hijau; di bawah 20 cm merah dan buzzer berbunyi.', cek:(S, s) => s.jauhAman && s.dekatBahaya }],
  kode:`const int TRIG = 9;
const int ECHO = 10;
const int HIJAU = 7;
const int MERAH = 6;
const int BUZZER = 5;

float bacaJarak() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long lama = pulseIn(ECHO, HIGH, 38000);
  if (lama == 0) return 400;       // tidak ada benda
  return lama / 58.0;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(HIJAU, OUTPUT);
  pinMode(MERAH, OUTPUT);
}

void loop() {
  float cm = bacaJarak();
  bool dekat = cm < 20;
  digitalWrite(MERAH, dekat);
  digitalWrite(HIJAU, !dekat);
  if (cm < 50) {
    tone(BUZZER, 1200, 60);
    int jeda = map((int)cm, 2, 50, 80, 500);
    delay(constrain(jeda, 80, 500));
  } else {
    delay(100);
  }
}
`, nyata:['Bangun dan uji per bagian: sensor dulu lewat Serial Monitor, baru lampu, baru buzzer.', 'Kode ini memakai pin 9 dan 10 sebagai pin digital biasa, jadi tone() tidak mengganggunya.'] },

{ id:'dinamo', j:'Dinamo', s:'Transistor, dioda, dan arus besar', d:'Dinamo butuh arus jauh lebih besar dari kemampuan pin. Pin hanya menggerakkan basis transistor, dan transistorlah yang mengalirkan arus motor. Dioda menahan lonjakan tegangan saat motor dimatikan.',
  langkah:[
    { t:'Sambungkan rel bawah ke 5V dan GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang transistor PN2222A dengan sisi datar menghadap kamu. Emitor (kiri) ke GND, basis (tengah) ke pin 9 lewat resistor 1 kΩ.', pasang:[c('trn', 'c14'), k('a14', 'B-11', H), c('res', ['d10', 'd15'], { ohm:1000 }), k('D9', 'e10', K)], cek:S => S.parts.some(p => p.t === 'trn' && S.sama(p.h[0], 'GND1') && (v => v > 0.55 && v < 0.9)(S.uji({ 9:1 }).V(p.h[1]))) },
    { t:'Pasang dinamo di antara 5V dan kolektor (kanan).', pasang:[c('din'), k('@din.A', 'B+4', M), k('@din.B', 'a16', H)], cek:S => S.parts.some(m => m.t === 'din' && Math.abs(S.uji({ 9:1 }).motor[m.id]) > 0.1) },
    { t:'Pasang dioda 1N4007 sejajar dinamo. Sisi bergaris ke 5V, sisi lainnya ke kolektor.', pasang:[c('dio', ['b16', 'b21']), k('a21', 'B+18', M)], cek:S => { const t = S.parts.find(p => p.t === 'trn'); return !!t && S.parts.some(d => d.t === 'dio' && S.sama(d.h[0], t.h[2]) && S.sama(d.h[1], '5V')); } },
    { t:'Jalankan. Dinamo harus berputar pelan, lalu kencang.', cek:(S, s) => !!s.dinamoPelan && Object.values(s.rpm).some(q => Math.max(q.maks, -q.min) > 7000) }],
  kode:`const int MOTOR = 9;   // pin PWM ke basis lewat 1 kΩ

void setup() {
  pinMode(MOTOR, OUTPUT);
}

void loop() {
  analogWrite(MOTOR, 90);    // pelan
  delay(2000);
  analogWrite(MOTOR, 255);   // penuh
  delay(2000);
  analogWrite(MOTOR, 0);     // berhenti
  delay(1500);
}
`, nyata:['Jangan pernah menyambung dinamo langsung ke pin. Pin bisa rusak dalam hitungan detik.', 'P2N2222A urutan kakinya terbalik dari PN2222A. Cocokkan tulisan di badannya dengan datasheet.', 'Kalau Uno sering mereset saat dinamo mulai, pakai baterai terpisah untuk motor dan satukan GND-nya.', 'Pada putaran rendah dinamo asli bisa berdengung tanpa bergerak. Naikkan angka PWM-nya.'] },

{ id:'robot', j:'Robot dua roda', s:'L298N, baterai, dan dua motor roda', d:'Driver L298N berisi dua jembatan-H, jadi setiap motor bisa maju dan mundur. ENA dan ENB mengatur kecepatan, sedangkan pasangan IN mengatur arah.',
  langkah:[
    { t:'Tambahkan L298N dan baterai 2 x 18650. Merah ke terminal 12V, hitam ke GND.', pasang:[c('drv'), c('bat', null, { jenis:'2 x 18650' }), k('@bat.P', '@drv.VM', M), k('@bat.N', '@drv.GND', H)], cek:S => { const d = S.parts.find(p => p.t === 'drv'); return !!d && S.uji().daya[d.id] > 6.5; } },
    { t:'Satukan GND: sambungkan GND Uno ke GND L298N.', pasang:[k('GND2', '@drv.GND', H)], cek:S => S.parts.some(p => p.t === 'drv' && S.sama(p.h[1], 'GND1')) },
    { t:'Pasang dua motor roda. Motor kiri ke OUT1 dan OUT2, motor kanan ke OUT3 dan OUT4.', pasang:[c('ttm', null, null, 1), c('ttm', null, null, 2), k('@ttm:0.A', '@drv.O1', M), k('@ttm:0.B', '@drv.O2', H), k('@ttm:1.A', '@drv.O3', M), k('@ttm:1.B', '@drv.O4', H)], cek:S => { const d = S.parts.find(p => p.t === 'drv'); return !!d && [[9, 10], [11, 12]].every(([a, b]) => S.parts.some(m => m.t === 'ttm' && (S.sama(m.h[0], d.h[a]) && S.sama(m.h[1], d.h[b]) || S.sama(m.h[1], d.h[a]) && S.sama(m.h[0], d.h[b])))); } },
    { t:'Sambungkan kendali: ENA ke pin 5, IN1 ke 7, IN2 ke 8, IN3 ke 9, IN4 ke 10, ENB ke pin 6.', pasang:[k('D5', '@drv.ENA', K), k('D7', '@drv.IN1', B), k('D8', '@drv.IN2', J), k('D9', '@drv.IN3', O), k('D10', '@drv.IN4', U), k('D6', '@drv.ENB', K)], cek:S => { const d = S.parts.find(p => p.t === 'drv'); return !!d && [['D5', 3], ['D7', 4], ['D8', 5], ['D9', 6], ['D10', 7], ['D6', 8]].every(([a, i]) => S.sama(a, d.h[i])); } },
    { t:'Jalankan. Kedua roda harus maju bersama, lalu berputar berlawanan arah untuk berbelok.', cek:(S, s) => !!s.robotMaju && !!s.robotBelok }],
  kode:`const int ENA = 5, IN1 = 7, IN2 = 8;    // motor kiri
const int ENB = 6, IN3 = 9, IN4 = 10;   // motor kanan

// kecepatan -255 (mundur) sampai 255 (maju)
void motorKiri(int laju) {
  digitalWrite(IN1, laju > 0);
  digitalWrite(IN2, laju < 0);
  analogWrite(ENA, abs(laju));
}

void motorKanan(int laju) {
  digitalWrite(IN3, laju > 0);
  digitalWrite(IN4, laju < 0);
  analogWrite(ENB, abs(laju));
}

void jalan(int kiri, int kanan, int lama) {
  motorKiri(kiri);
  motorKanan(kanan);
  delay(lama);
}

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
}

void loop() {
  jalan(200, 200, 2000);    // maju
  jalan(0, 0, 500);         // berhenti
  jalan(200, -200, 1200);   // belok kanan di tempat
  jalan(0, 0, 500);
}
`, nyata:['Lepas topi jumper ENA dan ENB di modul sebelum memasang kabel PWM.', 'Di badan robot kedua motor dipasang berhadapan, jadi salah satu roda akan mundur. Tukar dua kabel motor itu.', 'Baterai 18650 bisa terbakar bila korslet. Pakai yang berpelindung, isi dengan charger khusus, dan jangan tinggalkan saat mengisi.', 'Selama Uno memakai USB, jangan sambungkan terminal 5V L298N ke pin 5V Uno.', 'Letak terminal OUT bisa berbeda antar pabrik. Ikuti tulisan di papannya.'] },

{ id:'layar', j:'Layar penyambut', s:'LCD I2C dan sensor gerak', d:'LCD dengan modul I2C hanya butuh dua kabel data: SDA di A4 dan SCL di A5. Sensor PIR mengeluarkan HIGH selama beberapa detik saat ada orang lewat.',
  langkah:[
    { t:'Sambungkan rel bawah ke 5V dan GND.', pasang:relBawah, cek:S => S.sama('B+1', '5V') && S.sama('B-1', 'GND1') || S.sama('T+1', '5V') && S.sama('T-1', 'GND1') },
    { t:'Pasang LCD: GND dan VCC ke rel, SDA ke A4, SCL ke A5.', pasang:[c('lcd'), k('@lcd.GND', 'B-3', H), k('@lcd.VCC', 'B+4', M), k('@lcd.SDA', 'A4', J), k('@lcd.SCL', 'A5', U)], cek:S => S.parts.some(p => p.t === 'lcd' && S.sama(p.h[0], 'GND1') && S.sama(p.h[1], '5V') && S.sama(p.h[2], 'A4') && S.sama(p.h[3], 'A5')) },
    { t:'Pasang sensor PIR: VCC dan GND ke rel, OUT ke pin 2.', pasang:[c('pir'), k('@pir.VCC', 'B+20', M), k('@pir.GND', 'B-21', H), k('@pir.OUT', 'D2', K)], cek:S => daya(S, 'pir', 0, 2) && kaki(S, 'pir', 1, 'D2') },
    { t:'Jalankan, lalu tahan tombol Ada gerakan. Tulisan di layar harus berubah.', cek:(S, s) => s.lcd.size >= 2 && !!s.lcdGerak }],
  kode:`#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int PIR = 2;
int terakhir = -1;

void setup() {
  pinMode(PIR, INPUT);
  lcd.init();
  lcd.backlight();
}

void loop() {
  int gerak = digitalRead(PIR);
  if (gerak != terakhir) {
    terakhir = gerak;
    lcd.clear();
    lcd.setCursor(0, 0);
    if (gerak == HIGH) {
      lcd.print("Halo, selamat");
      lcd.setCursor(0, 1);
      lcd.print("datang!");
    } else {
      lcd.print("Menunggu tamu");
    }
  }
  delay(100);
}
`, nyata:['Layar menyala tetapi kosong? Putar potensiometer kontras di belakang modul.', 'Tidak ada tulisan sama sekali? Ganti alamat 0x27 menjadi 0x3F.', 'PIR butuh sekitar satu menit setelah dinyalakan sebelum bacaannya stabil.', 'Pasang library LiquidCrystal I2C lewat Library Manager di Arduino IDE.'] },

{ id:'kemiringan', j:'Detektor miring', s:'Sensor bola dan pull-up', d:'Di dalam sensor ada bola logam. Saat tegak, bola menghubungkan kedua kaki. Saat dimiringkan, bola bergeser dan sambungannya putus.',
  langkah:[
    { t:'Bangun rangkaian LED di pin 8.', pasang:[relAtas, ...ledDi('D8', 4, 'merah', K)], cek:S => aman(arusLed(S, 8)) },
    { t:'Pasang sensor kemiringan. Satu kaki ke pin 2, kaki lainnya ke GND.', pasang:[c('mir', ['h20', 'h21']), k('D2', 'j20', B), k('j21', 'T-19', H)], cek:S => { const b = S.parts.find(p => p.t === 'mir'); return !!b && S.uji({ 2:'pull' }, { [b.id]:{ miring:false } }).V('D2') < 1 && S.uji({ 2:'pull' }, { [b.id]:{ miring:true } }).V('D2') > 3; } },
    { t:'Jalankan, lalu tahan tombol Miringkan. LED menyala saat miring dan padam saat tegak.', cek:(S, s) => !!s.miringNyala && !!s.tegakPadam }],
  kode:`const int SENSOR = 2;
const int LED = 8;

void setup() {
  pinMode(SENSOR, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  bool miring = digitalRead(SENSOR) == HIGH;   // sambungan putus
  digitalWrite(LED, miring);
  delay(50);                                   // redam getaran bola
}
`, nyata:['Sensor di kit resmi berkaki empat. Cari pasangan kaki yang tersambung saat tegak dengan multimeter sebelum merakit.', 'Bola mudah bergetar, jadi bacaan bisa berkedip di sekitar sudut batas.'] },

{ id:'kapasitor', j:'Kapasitor', s:'Mengisi dan membuang muatan', d:'Kapasitor 100 µF diisi lewat resistor 10 kΩ. Hasil kalinya 1 detik: setelah 1 detik tegangannya mencapai sekitar 63 persen, dan setelah 5 detik hampir penuh.',
  langkah:[
    { t:'Pasang resistor 10 kΩ, lalu kapasitor 100 µF di ujungnya. Sisi bergaris kapasitor ke GND.', pasang:[relAtas, c('res', ['h8', 'h13'], { ohm:10000 }), c('kap', ['g13', 'g14']), k('j14', 'T-12', H)], cek:S => S.parts.some(q => q.t === 'kap' && S.sama(q.h[1], 'GND1') && S.parts.some(r => r.t === 'res' && r.v.ohm >= 4700 && r.h.some(t => S.sama(t, q.h[0])))) },
    { t:'Sambungkan ujung resistor ke pin 8, dan titik di antara resistor dan kapasitor ke A0.', pasang:[k('D8', 'j8', K), k('A0', 'j13', U)], cek:S => S.parts.some(q => q.t === 'kap' && S.sama(q.h[0], 'A0')) && S.uji({ 8:1 }).V('A0') > 4.5 },
    { t:'Jalankan dan amati angka di Serial Monitor sampai kapasitor penuh, lalu kosong lagi.', cek:(S, s) => !!s.kapPenuh && !!s.kapKosong }],
  kode:`const int ISI = 8;
const int BACA = A0;

void pantau(int level) {
  digitalWrite(ISI, level);
  unsigned long mulai = millis();
  while (millis() - mulai < 5000) {
    float volt = analogRead(BACA) * 5.0 / 1024.0;
    Serial.print(millis() - mulai);
    Serial.print(" ms  ");
    Serial.print(volt);
    Serial.println(" V");
    delay(250);
  }
}

void setup() {
  pinMode(ISI, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  pantau(HIGH);   // mengisi
  pantau(LOW);    // membuang
}
`, nyata:['Kapasitor elektrolit punya kutub. Kaki pendek dan sisi bergaris adalah minus.', 'Nilai kapasitor elektrolit biasanya meleset sampai 20 persen, jadi waktunya tidak akan persis 1 detik.', 'Kapasitor yang sama, dipasang di antara 5V dan GND, membantu saat servo atau motor mulai bergerak.'] },

{ id:'mosfet', j:'MOSFET', s:'IRF520 dan baterai terpisah', d:'MOSFET dikendalikan oleh tegangan, jadi hampir tidak membebani pin. IRF520 baru benar-benar terbuka pada 10 V, tetapi 5 V dari Uno masih cukup untuk dinamo kecil.',
  langkah:[
    { t:'Pakai rel bawah untuk baterai: GND Uno dan minus baterai ke rel minus, plus baterai ke rel plus.', pasang:[k('GND2', 'B-1', H), c('bat', null, { jenis:'4 x AA' }), k('@bat.N', 'B-3', H), k('@bat.P', 'B+2', M)], cek:S => S.parts.some(b => b.t === 'bat' && S.sama(b.h[1], 'GND1') && !S.sama(b.h[0], '5V')) },
    { t:'Pasang IRF520 dengan tulisan menghadap kamu: gate, drain, source. Source ke GND, dan resistor 10 kΩ dari gate ke GND.', pasang:[c('mos', 'c14'), k('a16', 'B-14', H), c('res', ['b10', 'b14'], { ohm:10000 }), k('a10', 'B-8', H)], cek:S => S.parts.some(q => q.t === 'mos' && S.sama(q.h[2], 'GND1') && !S.uji().apung(q.h[0])) },
    { t:'Gate ke pin 9 lewat resistor 220 Ω.', pasang:[c('res', ['e8', 'e14'], { ohm:220 }), k('D9', 'd8', K)], cek:S => S.parts.some(q => q.t === 'mos' && S.uji({ 9:1 }).V(q.h[0]) > 4.5) },
    { t:'Pasang dinamo di antara plus baterai dan drain, dengan dioda 1N4007 sejajar.', pasang:[c('din'), k('@din.A', 'B+5', M), k('@din.B', 'a15', H), c('dio', ['b15', 'b22']), k('a22', 'B+19', M)], cek:S => { const q = S.parts.find(x => x.t === 'mos'), b = S.parts.find(x => x.t === 'bat'); return !!q && !!b && S.parts.some(m => m.t === 'din' && Math.abs(S.uji({ 9:1 }).motor[m.id]) > 0.3) && S.parts.some(d => d.t === 'dio' && S.sama(d.h[0], q.h[1]) && S.sama(d.h[1], b.h[0])); } },
    { t:'Jalankan. Dinamo berputar makin kencang, lalu berhenti.', cek:(S, s) => Object.values(s.rpm).some(q => Math.max(q.maks, -q.min) > 8000) }],
  kode:`const int GATE = 9;

void setup() {
  pinMode(GATE, OUTPUT);
}

void loop() {
  for (int laju = 60; laju <= 255; laju += 15) {
    analogWrite(GATE, laju);
    delay(250);
  }
  analogWrite(GATE, 0);
  delay(1500);
}
`, nyata:['Ambang gate IRF520 bervariasi 2–4 V antar barang. Kalau motormu lemah atau IRF520 panas, ganti dengan jenis logic-level seperti IRLZ44N.', 'Sirip logam di belakang tersambung ke drain. Jangan sampai menyentuh kabel lain.', 'GND baterai dan GND Uno wajib menjadi satu.'] },

{ id:'optocoupler', j:'Optocoupler', s:'Dua rangkaian tanpa sambungan listrik', d:'Di dalam 4N35 ada LED inframerah yang menyinari sebuah transistor. Sinyal menyeberang lewat cahaya, jadi rangkaian Uno dan rangkaian baterai tidak tersambung sama sekali.',
  langkah:[
    { t:'Pasang 4N35 melintasi celah. Kaki 1 ke pin 8 lewat resistor 220 Ω, kaki 2 ke GND.', pasang:[k('GND2', 'B-1', H), c('opt', 'e12'), c('res', ['b6', 'b12'], { ohm:220 }), k('D8', 'a6', K), k('a13', 'B-11', H)], cek:S => { const i = S.uji({ 8:1 }).pin[8]; return S.parts.some(q => q.t === 'opt' && S.sama(q.h[1], 'GND1')) && i > 5 && i <= 20.5; } },
    { t:'Bangun rangkaian kedua: plus baterai, resistor 330 Ω, LED, lalu ke kaki 5. Kaki 4 ke minus baterai.', pasang:[c('bat', null, { jenis:'4 x AA' }), k('@bat.P', 'j20', M), c('res', ['h20', 'h24'], { ohm:330 }), c('led', ['g24', 'g25'], { warna:'hijau' }), k('j25', 'j13', J), k('j14', '@bat.N', H)], cek:S => led(S).some(l => S.uji({ 8:1 }).led[l.id] > 3 && S.uji({ 8:0 }).led[l.id] < 0.1) },
    { t:'Pastikan minus baterai tidak tersambung ke GND Uno.', cek:S => S.parts.some(b => b.t === 'bat' && !S.sama(b.h[1], 'GND1') && !S.sama(b.h[0], '5V')) && led(S).some(l => S.uji({ 8:1 }).led[l.id] > 3) },
    { t:'Jalankan. LED di rangkaian baterai harus berkedip mengikuti pin 8.', cek:(S, s) => !!s.optNyala && !!s.optPadam }],
  kode:`const int KIRIM = 8;   // ke LED di dalam 4N35

void setup() {
  pinMode(KIRIM, OUTPUT);
}

void loop() {
  digitalWrite(KIRIM, HIGH);
  delay(700);
  digitalWrite(KIRIM, LOW);
  delay(700);
}
`, nyata:['Kaki 1 ditandai titik atau lekukan di badan IC.', 'Kaki 6 (basis) dibiarkan kosong.', 'Breadboard bukan tempat untuk tegangan listrik rumah, meskipun memakai optocoupler.'] },

{ id:'kipas', j:'Kipas dua arah', s:'IC L293D di breadboard', d:'L293D berisi empat setengah jembatan. Dua di antaranya cukup untuk memutar satu dinamo ke dua arah. Dioda pengaman sudah ada di dalam IC.',
  langkah:[
    { t:'Pasang L293D melintasi celah dengan lekukan di kiri. Kaki 16 ke 5V, kaki 13 ke GND.', pasang:[...relAtas2, c('hbr', 'e12'), k('j12', 'T+10', M), k('j15', 'T-13', H)], cek:S => S.parts.some(q => q.t === 'hbr' && S.sama(q.h[15], '5V') && S.sama(q.h[3], 'GND1')) },
    { t:'Baterai 4 x AA: plus ke kaki 8, minus ke GND.', pasang:[c('bat', null, { jenis:'4 x AA' }), k('@bat.P', 'a19', M), k('@bat.N', 'T-20', H)], cek:S => S.parts.some(q => q.t === 'hbr' && S.uji().V(q.h[7]) > 5.5 && !S.sama(q.h[7], '5V')) },
    { t:'Kaki 1 ke pin 9, kaki 2 ke pin 3, dan kaki 7 ke pin 2.', pasang:[k('D9', 'a12', K), k('D3', 'a13', B), k('D2', 'a18', J)], cek:S => kaki(S, 'hbr', 0, 'D9') && kaki(S, 'hbr', 1, 'D3') && kaki(S, 'hbr', 6, 'D2') },
    { t:'Pasang dinamo di antara kaki 3 dan kaki 6.', pasang:[c('din'), k('@din.A', 'a14', O), k('@din.B', 'a17', P)], cek:S => S.parts.some(m => m.t === 'din' && Math.abs(S.uji({ 9:1, 3:1, 2:0 }).motor[m.id]) > 0.2) },
    { t:'Jalankan. Kipas berputar ke satu arah, berhenti, lalu berbalik.', cek:(S, s) => !!s.kipasMaju && !!s.kipasMundur }],
  kode:`const int EN = 9;    // kaki 1, kecepatan
const int MASUK1 = 3;    // kaki 2
const int MASUK2 = 2;    // kaki 7

void putar(int a, int b, int laju) {
  digitalWrite(MASUK1, a);
  digitalWrite(MASUK2, b);
  analogWrite(EN, laju);
}

void setup() {
  pinMode(EN, OUTPUT);
  pinMode(MASUK1, OUTPUT);
  pinMode(MASUK2, OUTPUT);
}

void loop() {
  putar(HIGH, LOW, 220);
  delay(2000);
  putar(LOW, LOW, 0);
  delay(1000);
  putar(LOW, HIGH, 220);
  delay(2000);
  putar(LOW, LOW, 0);
  delay(1000);
}
`, nyata:['Beri jeda sebelum membalik arah. Pembalikan mendadak membuat lonjakan arus.', 'L293D membuang sekitar 2 V dan maksimal 600 mA per kanal. Untuk motor roda TT, pakai L298N.', 'IC terasa hangat saat bekerja. Kalau terlalu panas untuk disentuh, matikan.'] },

{ id:'paralel', j:'Layar paralel', s:'LCD 16x2 tanpa modul I2C', d:'LCD di kit resmi dikendalikan langsung lewat enam kabel data. Kaki V0 mengatur kontras, jadi layar bisa tampak kosong hanya karena potensiometernya belum pas.',
  langkah:[
    { t:'Pasang LCD di baris a. VSS ke GND dan VDD ke 5V.', pasang:[...relAtas2, c('lcp', 'a5'), k('e5', 'T-3', H), k('e6', 'T+4', M)], cek:S => daya(S, 'lcp', 1, 0) },
    { t:'Pasang potensiometer untuk kontras: kaki tengah ke V0, ujungnya ke 5V dan GND.', pasang:[c('pot', 'e26'), k('d27', 'd7', U), k('d26', 'T-22', H), k('d28', 'T+24', M)], cek:S => { const p = S.parts.find(x => x.t === 'pot'), l = S.parts.find(x => x.t === 'lcp'); if (!p || !l) return false; const a = S.uji({}, { [p.id]:{ putar:0 } }).V(l.h[2]), b = S.uji({}, { [p.id]:{ putar:1 } }).V(l.h[2]); return Math.abs(a - b) > 4; } },
    { t:'RS ke pin 12, RW ke GND, E ke pin 11, dan D4 sampai D7 ke pin 5, 4, 3, 2.', pasang:[k('D12', 'e8', K), k('e9', 'T-7', H), k('D11', 'e10', O), k('D5', 'e15', B), k('D4', 'e16', J), k('D3', 'e17', U), k('D2', 'e18', P)], cek:S => kaki(S, 'lcp', 4, 'GND1') && [[3, 'D12'], [5, 'D11'], [10, 'D5'], [11, 'D4'], [12, 'D3'], [13, 'D2']].every(([i, t]) => kaki(S, 'lcp', i, t)) },
    { t:'Lampu latar: kaki A ke 5V lewat resistor 220 Ω, kaki K ke GND.', pasang:[c('res', ['c19', 'c24'], { ohm:220 }), k('e24', 'T+19', M), k('e20', 'T-17', H)], cek:S => { const l = S.parts.find(x => x.t === 'lcp'); return !!l && (i => i > 2 && i < 25)(S.uji().lampu[l.id]); } },
    { t:'Jalankan, lalu putar potensiometer sampai tulisan terbaca dan angkanya bertambah.', cek:(S, s) => s.lcd.size >= 3 }],
  kode:`#include <LiquidCrystal.h>

// RS, E, D4, D5, D6, D7
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);

void setup() {
  lcd.begin(16, 2);
  lcd.print("Uno sudah hidup");
}

void loop() {
  lcd.setCursor(0, 1);        // kolom 0, baris kedua
  lcd.print(millis() / 1000);
  lcd.print(" detik");
  delay(200);
}
`, nyata:['LCD biasanya dijual tanpa kaki. Pin header 16 kaki harus disolder dulu.', 'Layar tampak kosong atau penuh kotak? Putar potensiometer kontras sebelum mencurigai kabel.', 'Ada LCD yang sudah punya resistor lampu latar. Memakai 220 Ω tambahan tetap aman, hanya lebih redup.'] },

{ id:'supermini', otak:'c3', j:'Ganti otak: ESP32-C3', s:'SuperMini, logika 3,3 V', d:'ESP32-C3 SuperMini ditancapkan langsung di breadboard dan menggantikan Uno. Semua pinnya memakai 3,3 V dan tidak tahan 5 V. LED birunya ada di GPIO8 dan menyala saat LOW.',
  langkah:[
    { t:'Pasang SuperMini melintasi celah breadboard. Dari sisi chip dengan USB di kiri, baris atas berisi 5V, G, 3.3, 4, 3, 2, 1, 0.', pasang:[c('esp', 'c3')], cek:S => S.otak === 'c3' },
    { t:'Pasang tombol. Satu sisi ke GPIO3, sisi lainnya ke G.', pasang:[c('btn', 'f20'), k('i7', 'j20', K), k('i4', 'T-3', H), k('j22', 'T-19', H)], cek:S => { const b = S.parts.find(p => p.t === 'btn'); return !!b && S.otak === 'c3' && S.uji({ 3:'pull' }, { [b.id]:{ tekan:false } }).V('D3') > 2.5 && S.uji({ 3:'pull' }, { [b.id]:{ tekan:true } }).V('D3') < 0.8; } },
    { t:'Jalankan. LED biru di papan harus berkedip.', cek:(S, s) => s.biru >= 3 },
    { t:'Tahan tombol sampai LED biru menyala terus.', cek:(S, s) => !!s.tekanBiru }],
  kode:`const int LED = 8;      // LED biru di papan, menyala saat LOW
const int TOMBOL = 3;

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  pinMode(TOMBOL, INPUT_PULLUP);
}

void loop() {
  bool ditekan = digitalRead(TOMBOL) == LOW;
  bool kedip = (millis() / 250) % 2;
  digitalWrite(LED, (ditekan || kedip) ? LOW : HIGH);
  delay(5);
}
`, nyata:['Di Arduino IDE pilih board ESP32C3 Dev Module dan nyalakan Tools > USB CDC On Boot. Tanpa itu Serial Monitor diam.', 'Banyak gambar pinout SuperMini menampilkan sisi belakang, jadi kiri dan kanannya terbalik dibanding saat chip menghadap kamu. Selalu ikuti tulisan di papannya.', 'Pin header biasanya belum disolder. Tanpa solder, kontaknya hilang timbul.', 'GPIO2, 8, dan 9 dibaca chip saat menyala. Hindari untuk tombol.'] },

{ id:'gerak', otak:'c3', j:'Sensor gerak MPU6050', s:'I2C, percepatan, dan putaran', d:'MPU6050 mengukur percepatan dan kecepatan putar di tiga sumbu. Sensor ini bangun dalam keadaan tidur, jadi program harus membangunkannya lewat register 0x6B.',
  langkah:[
    { t:'Pasang SuperMini dan modul GY-521 di breadboard.', pasang:[c('esp', 'c3'), c('mpu', 'j14')], cek:S => S.otak === 'c3' && ada(S, 'mpu') },
    { t:'Beri daya modul: VCC ke 3.3 dan GND ke G.', pasang:[k('i5', 'i14', M), k('i4', 'i15', H)], cek:S => S.otak === 'c3' && kaki(S, 'mpu', 0, '3V3') && kaki(S, 'mpu', 1, 'GND1') },
    { t:'Sambungkan SDA ke GPIO6 dan SCL ke GPIO7.', pasang:[k('a4', 'i17', B), k('a5', 'i16', J)], cek:S => S.otak === 'c3' && kaki(S, 'mpu', 3, 'D6') && kaki(S, 'mpu', 2, 'D7') },
    { t:'Jalankan dan biarkan modul datar. Angka dongak harus mendekati nol.', cek:(S, s) => !!s.datarCocok },
    { t:'Geser Dongak lewat 20 derajat. Angka di Serial Monitor harus mengikuti.', cek:(S, s) => !!s.dongakCocok }],
  kode:`#include <Wire.h>

const int MPU = 0x68;   // 0x69 bila AD0 dihubungkan ke 3.3

int16_t baca16() {
  int tinggi = Wire.read();
  return (tinggi << 8) | Wire.read();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(6, 7);               // SDA = GPIO6, SCL = GPIO7
  Wire.beginTransmission(MPU);
  Wire.write(0x6B);               // PWR_MGMT_1
  Wire.write(0);                  // bangun dari tidur
  if (Wire.endTransmission() != 0) Serial.println("MPU6050 tidak menjawab");
}

void loop() {
  Wire.beginTransmission(MPU);
  Wire.write(0x3B);               // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom(MPU, 6);
  float ax = baca16() / 16384.0;  // rentang bawaan 2 g
  float ay = baca16() / 16384.0;
  float az = baca16() / 16384.0;

  float dongak = degrees(atan2(ax, sqrt(ay * ay + az * az)));
  float guling = degrees(atan2(ay, az));
  Serial.printf("dongak %.1f  guling %.1f\\n", dongak, guling);
  delay(100);
}
`, nyata:['Sablon di modul menunjukkan arah sumbu: X menjauhi deretan kaki, Y ke arah VCC.', 'Setiap sensor punya geseran nol sendiri. Di simulator nilainya kecil dan tetap, di barang asli bisa lebih besar, jadi kalibrasi saat modul diam.', 'Alamat tidak ketemu? Cek solderan kaki SDA dan SCL dulu, baru kabelnya.', 'Ada modul GY-521 dengan chip pengganti yang membalas WHO_AM_I selain 0x68.'] },

{ id:'baterai', otak:'c3', j:'Lepas dari USB', s:'LiPo dan pengisi TP4056', d:'LiPo satu sel masuk ke TP4056, lalu keluar ke pin 5V SuperMini. Regulator di papan menurunkannya ke 3,3 V. Arus cas bawaan modul 1 A terlalu besar untuk sel kecil.',
  langkah:[
    { t:'Pasang SuperMini di breadboard, lalu letakkan LiPo dan TP4056 di meja.', pasang:[c('esp', 'c3'), c('lip'), c('tpc')], cek:S => S.otak === 'c3' && ada(S, 'lip') && ada(S, 'tpc') },
    { t:'Sambungkan LiPo merah ke B+ dan hitam ke B−.', pasang:[k('@lip.P', '@tpc.BP', M), k('@lip.N', '@tpc.BN', H)], cek:S => S.parts.some(t => t.t === 'tpc' && S.parts.some(b => b.t === 'lip' && S.sama(b.h[0], t.h[1]) && S.sama(b.h[1], t.h[2]))) },
    { t:'Klik TP4056 dan ganti Rprog sampai arus casnya paling tinggi setengah kapasitas sel (0,5C).', cek:S => S.parts.some(t => t.t === 'tpc' && S.parts.some(b => b.t === 'lip' && S.sama(b.h[0], t.h[1]) && root.Rkt.arusCas(t.v.rprog) <= +b.v.mah * 0.525)) },
    { t:'Cabut kabel USB SuperMini dengan tombol di bawah meja, baru sambungkan OUT+ ke 5V dan OUT− ke G.', pasang:[k('@tpc.OP', 'j3', M), k('@tpc.ON', 'j4', H)], cek:S => S.otak === 'c3' && kaki(S, 'tpc', 0, '5V') && kaki(S, 'tpc', 3, 'GND1') },
    { t:'Jalankan tanpa USB. LED biru harus tetap berkedip.', cek:(S, s) => s.biruBaterai >= 3 }],
  kode:`const int LED = 8;      // menyala saat LOW

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, LOW);
  delay(200);
  digitalWrite(LED, HIGH);
  delay(800);
}
`, nyata:['Jangan pernah mencolok USB SuperMini saat LiPo masih tersambung. OUT+ dan B+ satu jalur, jadi 5 V masuk ke sel tanpa pengatur arus. Pasang saklar di jalur OUT+ dan matikan sebelum mengunggah program.', 'Rprog adalah resistor SMD kecil di modul, jadi menggantinya butuh solder ujung kecil. Alternatif paling aman: beli modul yang arus casnya memang sudah kecil.', 'Datasheet beberapa sel 500 mAh membatasi pengisian 250 mA (0,5C). Baca punyamu sebelum mengecas.', 'Mengecas sambil dipakai membuat TP4056 sulit mengenali kapan baterai penuh. Matikan tongkat saat mengecas.', 'Jangan mengecas LiPo tanpa ditunggu, jangan dipakai bila menggembung, dan lindungi selnya dari benturan di dalam mainan.', 'Colok USB-C ke TP4056 untuk mengecas. USB-C di SuperMini tidak mengisi baterai.'] },

{ id:'ninja1', otak:'c3', grup:NINJA, layar:true, j:'Tilt Ninja 1: paket data', s:'Papan saja, arah masih palsu', d:'Tilt Ninja dimainkan dengan mengarahkan tongkat ke layar. Tongkat hanya mengirim arahnya sekitar 30 kali per detik, dan game yang menggambar. Mulai dari yang paling kecil: papan tanpa sensor yang mengirim paket palsu.',
  langkah:[
    { t:'Pasang SuperMini di breadboard.', pasang:[c('esp', 'c3')], cek:S => S.otak === 'c3' },
    { t:'Jalankan. Paket mulai mengalir di Serial Monitor, dan LED biru berkedip tiap detik.', cek:(S, s) => s.paket >= 45 && s.biru >= 2 },
    { t:'Lihat Layar uji. Titiknya diam karena q selalu [1,0,0,0]. Seret di layar itu, dan pastikan titiknya memang tidak ikut.', cek:(S, s) => s.paket >= 45 && !!s.layar && (s.layar.seret || 0) >= 1 }],
  kode:`const int LED = 8;            // LED biru di papan, menyala saat LOW
const int KIRIM_TIAP = 33;    // milidetik, sekitar 30 paket per detik

unsigned long tKirim = 0;
long nomor = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
}

void loop() {
  unsigned long kini = millis();
  if (kini - tKirim >= KIRIM_TIAP) {
    tKirim = kini;
    // t = nomor paket, q = arah [w,x,y,z], ts = waktu
    Serial.printf("{\\"t\\":%ld,\\"q\\":[1,0,0,0],\\"ts\\":%lu}\\n", ++nomor, kini);
  }
  digitalWrite(LED, (kini / 500) % 2 ? HIGH : LOW);
}
`, nyata:['Di barang asli bagian ini memakai firmware/wand/wand_step1 dari repo tilt-ninja. Isi paketnya sama, tetapi dikirim lewat WiFi ke relay, bukan dicetak ke Serial.', 'Coba dulu wifi_check. ESP32-C3 hanya mengenal WiFi 2,4 GHz, jadi jaringan 5 GHz tidak akan muncul.', 'Nama dan password WiFi ditaruh di secrets.h, dan file itu jangan pernah ikut di-commit karena reponya public.', 'Di Arduino IDE pilih ESP32C3 Dev Module dan nyalakan USB CDC On Boot.', 'Tiga puluh paket per detik itu disengaja. Saat dicoba 60, HP tidak sanggup mengirimnya.'] },

{ id:'ninja2', otak:'c3', grup:NINJA, layar:true, j:'Tilt Ninja 2: arah tongkat', s:'MPU6050 menggerakkan titik', d:'Papan biru GY-521 adalah modul sensor yang dibeli terpisah. Kakinya menancap di breadboard, dan setiap kabel di kolom yang sama otomatis tersambung ke kaki itu. Sekarang arahnya sungguhan. Anggap sisi kanan breadboard sebagai ujung tongkat. Layar uji menghitung titik dengan cara yang sama seperti mode relative di game.',
  langkah:[
    { t:'Pasang SuperMini dan GY-521, lalu sambungkan lima kabel: VCC ke 3.3, GND ke G, SDA ke GPIO6, SCL ke GPIO7, INT ke GPIO5.', pasang:pasangImu(), cek:S => imuNinja(S) && kaki(S, 'mpu', 7, 'D5') },
    { t:'Jalankan dan jangan sentuh apa pun selama LED biru menyala. Itu waktu kalibrasi.', cek:(S, s) => s.paket >= 20 && s.arahPaket !== undefined },
    { t:'Angkat ujung tongkat lebih dari 15 derajat: seret ke atas di Layar uji, atau geser Guling ke kiri. Titik harus naik.', cek:(S, s) => !!s.ujungNaik },
    { t:'Putar ke kanan lebih dari 15 derajat. Titik harus ikut ke kanan.', cek:(S, s) => !!s.putarKanan },
    { t:'Belah tiga batu dengan menyapukan titik melewatinya.', cek:(S, s) => !!s.layar && s.layar.kena >= 3 }],
  kode:kodeTongkat(false), nyata:['Di proyek asli quaternion diambil dari DMP di dalam MPU6050. Di sini ESP32 yang menghitungnya karena DMP tidak disimulasikan. Bentuk paketnya sama.', 'Kabel INT belum dipakai oleh program ini. Kaki itu dibutuhkan saat memakai DMP.', 'Arah pasang modul di dalam tongkat menentukan pembalikan sumbu. Kalau titik bergerak terbalik, betulkan di bacaSensor(), jangan di game.', 'Arah kiri-kanan tidak punya acuan, jadi lama-lama hanyut. Mode relative di game memaafkan itu.', 'Pin mengikuti ASSEMBLY.md yang masih tentatif. Cocokkan dengan tulisan di papanmu.', 'Ayunan keras bisa mencabut jumper. Untuk main sungguhan, solder dulu.'] },

{ id:'tongkat', otak:'c3', grup:NINJA, layar:true, j:'Tilt Ninja 3: dua tombol', s:'CAPTURE dan MODE', d:'CAPTURE menandai pojok layar saat kalibrasi, dan MODE mengganti cara membidik. Paket capture membawa rata-rata arah sesaat sebelum tombol ditekan, supaya goyangan jari tidak ikut.',
  langkah:[
    { t:'Pasang SuperMini dan GY-521 dengan lima kabelnya, sama seperti bagian 2.', pasang:pasangImu(), cek:S => imuNinja(S) && kaki(S, 'mpu', 7, 'D5') },
    { t:'Pasang dua tombol ke GND: CAPTURE di GPIO3 dan MODE di GPIO4.', pasang:pasangTombol(), cek:tombolNinja },
    { t:'Jalankan dan tunggu kalibrasi selesai.', cek:(S, s) => s.paket >= 30 },
    { t:'Tahan tombol 1 (CAPTURE) sebentar. Paketnya harus membawa id dan q.', cek:(S, s) => !!s.paketCapture },
    { t:'Tahan tombol 2 (MODE) sebentar. Paketnya hanya membawa id.', cek:(S, s) => !!s.paketMode }],
  kode:kodeTongkat(true), nyata:['Tombol 6×6 mm punya dua pasang kaki yang sudah tersambung di dalam. Kalau tombol terbaca tertekan terus, putar 90 derajat.', 'id harus acak. Kalau memakai nomor urut, nomornya mulai lagi dari 1 setelah tongkat di-reset, dan game mengabaikannya karena mengira paket lama.', 'Game hanya menerima capture saat mode kalibrasi, jadi di luar itu tombolnya memang tidak berefek.', 'INPUT_PULLUP sudah cukup, jadi tidak perlu resistor tambahan.', 'Beli satu atau dua tombol cadangan. Kakinya mudah rusak saat belajar solder.'] },

{ id:'ninja4', otak:'c3', grup:NINJA, layar:true, j:'Tilt Ninja 4: lepas dari kabel', s:'LiPo, TP4056, saklar, siap main', d:'Rakitan lengkap tongkat. Daya mengalir dari LiPo ke TP4056, lewat saklar, lalu ke pin 5V. Saklarnya wajib: tanpa itu, mencolok USB ke SuperMini mendorong 5 V langsung ke LiPo.',
  langkah:[
    { t:'Pasang papan, sensor, dan dua tombol seperti bagian 2 dan 3.', pasang:[...pasangImu(), ...pasangTombol()], cek:S => imuNinja(S) && tombolNinja(S) },
    { t:'Letakkan LiPo dan TP4056 di meja. Merah ke B+, hitam ke B−, dan OUT− ke G.', pasang:[c('lip'), c('tpc'), k('@lip.P', '@tpc.BP', M), k('@lip.N', '@tpc.BN', H), k('@tpc.ON', 'j4', H)], cek:S => S.otak === 'c3' && kaki(S, 'tpc', 3, 'GND1') && S.parts.some(t => t.t === 'tpc' && S.parts.some(b => b.t === 'lip' && S.sama(b.h[0], t.h[1]) && S.sama(b.h[1], t.h[2]))) },
    { t:'Pasang saklar di antara OUT+ dan pin 5V. OUT+ masuk ke kaki tengah. Biarkan saklarnya mati dulu.', pasang:[c('skl', 'c16'), k('@tpc.OP', 'a17', M), k('a18', 'j3', M)], cek:S => S.otak === 'c3' && S.parts.some(q => q.t === 'skl' && kaki(S, 'tpc', 0, q.h[1]) && (S.sama(q.h[0], '5V') !== S.sama(q.h[2], '5V'))) },
    { t:'Klik TP4056 dan ganti Rprog sampai arus casnya paling tinggi setengah kapasitas sel (0,5C).', cek:S => S.parts.some(t => t.t === 'tpc' && S.parts.some(b => b.t === 'lip' && S.sama(b.h[0], t.h[1]) && root.Rkt.arusCas(t.v.rprog) <= +b.v.mah * 0.525)) },
    { t:'Cabut USB SuperMini, geser saklar ke posisi nyala, lalu jalankan. Paket harus mengalir dari baterai.', cek:(S, s) => s.paketBaterai >= 30 },
    { t:'Nyalakan Beban WiFi. Jalur 3,3 V harus tetap di atas 3,0 V. Kalau tongkatnya mati, isi LiPo.', cek:(S, s) => !!s.wifiKuat },
    { t:'Belah lima batu dengan tongkat bertenaga baterai.', cek:(S, s) => (s.kenaBaterai || 0) >= 5 }],
  kode:kodeTongkat(true), nyata:['Urutan aman: saklar mati, baru colok USB ke SuperMini untuk mengunggah. Cabut USB, baru saklar dinyalakan.', 'Mengecas lewat USB-C di TP4056, dengan saklar mati. USB-C di SuperMini tidak mengisi baterai.', 'Saat memakai baterai tidak ada Serial Monitor. Di sini paket tetap terlihat sebagai pengganti WiFi.', 'Pindah dari breadboard ke solder: panjang tongkat menambah tenaga saat terbentur, jadi ikat baterai dan lapisi supaya tidak tertusuk kaki solder.', 'Sisakan lubang di badan tongkat untuk USB-C TP4056 dan saklar.', 'Rprog adalah resistor SMD kecil. Ukur dengan multimeter tanpa daya sebelum mengecas pertama kali.', 'Jangan mengecas LiPo tanpa ditunggu, dan jangan dipakai bila menggembung.', 'ASSEMBLY.md menyarankan breadboard 830. Meja ini memakai 400 karena rangkaiannya masih muat.'] },

{ id:'bebas', j:'Meja bebas', s:'Semua komponen, tanpa panduan', d:'Rangkai apa saja. Pemeriksa rangkaian tetap menghitung arus dan memberi tahu bila ada yang berbahaya.', langkah:[],
  kode:`void setup() {
  Serial.begin(9600);
  Serial.println("Halo dari meja");
}

void loop() {
}
`, nyata:['Selalu cabut USB sebelum mengubah kabel.', 'Pemeriksa di sini hanya mengenal komponen yang tersedia. Komponen lain harus dicek dengan datasheet-nya.'] }];

const statBaru = () => ({ lihat:new Set(), biru:0, biruBaterai:0, paket:0, paketBaterai:0, L:0, Lcepat:0, Lawal:0, Lnyala:false, kedip:{}, nyala:{}, maks:{}, min:{}, nada:new Set(), jarakCocok:new Set(), sudutMin:999, sudutMaks:-999, rpm:{}, belok:false, lcd:new Set(), seri:'' });
// dipanggil setiap bingkai saat program berjalan
function catat(S, st, us) {
  const h = S.hasil(), L13 = !S.esp && S.pin[13].mode === 1 && (S.pin[13].v === 1 || S.pin[13].duty > 0.05);
  if (L13 !== st.Lnyala) { if (L13) { st.L++; if (st.Lawal && us - st.Lawal < 600000) st.Lcepat++; else st.Lcepat = 0; st.Lawal = us; } st.Lnyala = L13; }
  if (S.esp) { const b = S.biru(h); if (b && !st.biruLalu) { st.biru++; if (!S.esp.v.usb) st.biruBaterai++; } st.biruLalu = b; }
  for (const k in h.led) { const i = h.led[k], on = i > 1; if (on && !st.nyala[k]) st.kedip[k] = (st.kedip[k] || 0) + 1; st.nyala[k] = on; st.maks[k] = Math.max(st.maks[k] ?? 0, i); st.min[k] = Math.min(st.min[k] ?? 99, i); }
  const on = w => S.parts.some(p => p.t === 'led' && p.v.warna === w && st.nyala[p.id]), anyLed = S.parts.some(p => p.t === 'led' && st.nyala[p.id]);
  if (on('merah') && on('hijau')) st.bentrok = true;
  const lama = (kunci, benar) => { if (!benar) { st['_' + kunci] = 0; return; } st['_' + kunci] ||= us; if (us - st['_' + kunci] > 300000) st[kunci] = true; };
  for (const p of S.parts) {
    if (p.t === 'btn') { lama('tekanNyala', p.v.tekan && anyLed); lama('lepasPadam', st.tekanNyala && !p.v.tekan && !anyLed); if (S.esp) lama('tekanBiru', p.v.tekan && !!st.biruLalu); }
    if (p.t === 'rgb') { const n = [0, 2, 3].filter(i => h.led[p.id + '.' + i] > 1).length; if (n > 1) st.campur = true; }
    if (p.t === 'ldr') { lama('gelapNyala', p.v.lux < 10 && anyLed); lama('terangPadam', p.v.lux > 100 && !anyLed); }
    if (p.t === 'srv' && S.sudut[p.id] != null) { st.sudutMin = Math.min(st.sudutMin, S.sudut[p.id]); st.sudutMaks = Math.max(st.sudutMaks, S.sudut[p.id]); }
    if (p.t === 'us') { lama('jauhAman', p.v.cm > 50 && on('hijau') && !on('merah')); if (p.v.cm < 20 && on('merah') && !on('hijau') && S.bunyi()) st.dekatBahaya = true; }
  }
  const f = S.bunyi(); if (f) st.nada.add(f);
  if (S.esp) lama('wifiKuat', S.esp.v.wifi && !S.esp.v.usb && h.V('3V3') >= 3.0);
  for (const id in S.rpm) { const w = S.rpm[id], q = (st.rpm[id] ||= { maks:0, min:0, pelan:false }); q.maks = Math.max(q.maks, w); q.min = Math.min(q.min, w); if (w > 1500 && w < 6500) lama('dinamoPelan', true); }
  const tt = S.parts.filter(p => p.t === 'ttm').map(p => S.rpm[p.id] || 0); if (tt.length > 1) { lama('robotMaju', tt[0] > 40 && tt[1] > 40); lama('robotBelok', Math.sign(tt[0]) !== Math.sign(tt[1]) && Math.abs(tt[0]) > 40 && Math.abs(tt[1]) > 40); }
  for (const p of S.parts) {
    if (p.t === 'mir') { lama('miringNyala', p.v.miring && anyLed); lama('tegakPadam', !!st.miringNyala && !p.v.miring && !anyLed); }
    if (p.t === 'kap') { const v = S.vcap[p.id] || 0; if (v > 4.5) st.kapPenuh = true; if (st.kapPenuh && v < 0.5) st.kapKosong = true; }
    if (p.t === 'lcp' && S.layarP && S.layarP.siap && S.lcpCocok(p, S.layarP) && S.kontras(p) > 0.35) { const s = S.layarP.isi.map(b => b.slice(0, 16).trim()).join('|'); if (s !== '|' && st.lcd.size < 40) st.lcd.add(s); }
    if (p.t === 'din') { const w = S.rpm[p.id] || 0; lama('kipasMaju', w > 2000); lama('kipasMundur', w < -2000); }
    if (p.t === 'opt') { const i = S.pin.findIndex(q => q.mode === 1); if (i >= 0) { lama('optNyala', S.pin.some(q => q.mode === 1 && q.v) && anyLed); lama('optPadam', !!st.optNyala && !anyLed); } }
  }
  for (const p of S.parts) if (p.t === 'lcd') { const o = S.layar[p.v.alamat.toUpperCase()]; if (o && o.siap && o.lampu && S.lcdHidup(p)) { const s = o.isi.map(b => b.slice(0, 16).trim()).join('|'); if (s !== '|' && st.lcd.size < 40) st.lcd.add(s); if (S.parts.some(q => q.t === 'pir' && S.pirAktif[q.id]) && s !== st.lcdDiam) st.lcdGerak = true; else if (!S.parts.some(q => q.t === 'pir' && S.pirAktif[q.id])) st.lcdDiam = s; } }
}
// Layar uji: mode relative seperti di game. Arah ujung = sumbu +Y tongkat, lebar layar = ayunan 35 derajat
const LAYAR = { w:320, h:200, ayun:35, r:17, batu:[[250, 60], [70, 70], [160, 160], [285, 140], [40, 150], [160, 40], [230, 120], [95, 115]] };
function layarUji(S, st, o, imu) {
  const [w, x, y, z] = o.q, D = 180 / Math.PI, v = [2 * (x * y - w * z), w * w - x * x + y * y - z * z, 2 * (y * z + w * x)], vz = Math.max(-1, Math.min(1, v[2])), naik = Math.asin(vz) * D, tegak = Math.abs(vz) > 0.98, putar = Math.atan2(v[1], v[0]) * D;
  let a = st.layar; const baru = !a || o.t <= a.t; if (baru) a = st.layar = { x:LAYAR.w / 2, y:LAYAR.h / 2, jejak:[], kena:a ? a.kena : 0, seret:a ? a.seret : 0, pecah:null };
  const lipat = q => ((q + 540) % 360) - 180, dt = baru ? 0 : (o.ts - a.ts) / 1000, px = a.x, py = a.y;
  if (dt > 0 && dt <= 0.2) { const dy = tegak || a.tegak ? 0 : lipat(putar - a.putar), dn = naik - a.naik; if (Math.hypot(dy, dn) / dt >= 0.3) { const g = LAYAR.w / LAYAR.ayun; a.x = Math.max(0, Math.min(LAYAR.w, a.x - dy * g)); a.y = Math.max(0, Math.min(LAYAR.h, a.y - dn * g)); } }
  Object.assign(a, { t:o.t, ts:o.ts, naik, putar, tegak }); a.jejak.push([a.x, a.y]); if (a.jejak.length > 12) a.jejak.shift();
  const [bx, by] = LAYAR.batu[a.kena % LAYAR.batu.length], ex = a.x - px, ey = a.y - py, l = ex * ex + ey * ey, u = l ? Math.max(0, Math.min(1, ((bx - px) * ex + (by - py) * ey) / l)) : 0;
  if (l > 1 && Math.hypot(px + u * ex - bx, py + u * ey - by) < LAYAR.r) { a.kena++; a.pecah = { x:bx, y:by, ts:o.ts }; if (S.esp && !S.esp.v.usb) st.kenaBaterai = (st.kenaBaterai || 0) + 1; }
  if (!imu) return;
  // bandingkan dengan sikap modul yang sebenarnya; ujung tongkat = kebalikan sumbu Y sensor
  const q = S.dataImu(imu).s, c = Math.cos, s = Math.sin, asli = -Math.asin(c(q[0] / D) * s(q[1] / D)) * D; if (baru) st.arahNol = lipat(putar - q[2]); st.arahPaket = lipat(putar - st.arahNol);
  if (asli > 15 && Math.abs(naik - asli) < 5) st.ujungNaik = true;
  if (st.putarAwal === undefined || baru) st.putarAwal = q[2]; const belok = lipat(q[2] - st.putarAwal); if (belok < -15 && Math.abs(lipat(st.arahPaket - q[2])) < 8) st.putarKanan = true;
}
function catatSeri(S, st, s) {
  st.seri += s; let i;
  while ((i = st.seri.indexOf('\n')) >= 0) {
    const b = st.seri.slice(0, i); st.seri = st.seri.slice(i + 1);
    const imu = S.parts.find(p => p.t === 'mpu');
    if (b[0] === '{') { try { const o = JSON.parse(b); if (Array.isArray(o.q) && o.q.length === 4 && Math.abs(Math.hypot(...o.q) - 1) < 0.01) { st.paket++; if (S.esp && !S.esp.v.usb) st.paketBaterai++; layarUji(S, st, o, imu); } if (o.btn === 'capture' && typeof o.id === 'string' && Array.isArray(o.q) && Math.abs(Math.hypot(...o.q) - 1) < 0.01) st.paketCapture = true; if (o.btn === 'mode' && typeof o.id === 'string') st.paketMode = true; } catch (e) { /* bukan paket utuh */ } continue; }
    const m = /-?\d+(\.\d+)?/.exec(b); if (!m) continue; const v = +m[0]; if (imu) { const d = imu.v.dongak; if (Math.abs(v - d) <= 4) { if (Math.abs(d) >= 20) st.dongakCocok = true; else if (Math.abs(d) < 5) st.datarCocok = true; } }
    for (const p of S.parts) { if (p.t === 'tmp' && Math.abs(v - p.v.suhu) <= 2) st.suhuCocok = true; if (p.t === 'us' && Math.abs(v - p.v.cm) <= Math.max(1.5, p.v.cm * 0.03)) st.jarakCocok.add(Math.round(p.v.cm / 10)); }
  }
}
// pasang daftar perintah contoh; komponen yang sudah ada dengan tempat sama dilewati
function pasang(S, daftar) {
  const { lubang } = root.Rkt; let err = null;
  for (const o of daftar || []) {
    let r;
    if (o[0] === 'w') { const [a, b] = [o[1], o[2]].map(t => { const m = /^@(\w+?)(?::(\d))?\.(\w+)$/.exec(t); if (!m) return t; const q = S.parts.filter(p => p.t === m[1]); return (m[2] ? q[+m[2]] : q[q.length - 1])?.id + '.' + m[3]; }); if (S.wires.length && S.sama(a, b)) continue; r = S.kabel(a, b, o[3]); }
    else { const h = Array.isArray(o[2]) ? o[2] : o[2] ? lubang(o[1], o[2]) : []; const lp = root.Rkt.KAT[o[1]].lepas; if (lp ? S.parts.filter(p => p.t === o[1]).length >= (o[4] || 1) : S.parts.some(p => p.t === o[1] && p.h.join() === h.join())) continue; r = S.tambah(o[1], h, o[3]); }
    if (typeof r === 'string') err ||= r;
  }
  return err;
}
root.Materi = { L, LAYAR, statBaru, catat, catatSeri, pasang, WARNA:{ M, H, K, B, J, O, U, P } };
})(typeof window !== 'undefined' ? window : globalThis);
