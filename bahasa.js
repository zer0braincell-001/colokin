// Penerjemah sketch: sebagian bahasa C++ Arduino. Ukuran tipe mengikuti papan: Uno int = 16 bit, ESP32-C3 int = 32 bit.
// Di dalam sini 'int' dan 'uint' selalu 16 bit, 'long' dan 'ulong' selalu 32 bit; papan 32 bit memetakan int milik sketch ke 'long'.
(function (root) {
'use strict';
class Galat extends Error { constructor(pesan, baris) { super(pesan); this.baris = baris; } }

const TIPE = { void:'void', int:'int', short:'int', int16_t:'int', word:'uint', uint16_t:'uint', size_t:'uint', long:'long', int32_t:'long',
  uint32_t:'ulong', float:'float', double:'float', bool:'bool', boolean:'bool', char:'char', int8_t:'char', byte:'byte', uint8_t:'byte', String:'String', Servo:'Servo', LiquidCrystal_I2C:'LCD', LiquidCrystal:'LCDP' };
const TIPE32 = { ...TIPE, int:'long', size_t:'ulong' };
// papan yang dikenal: pin yang ada, ADC, dan aturan yang berbeda
const OTAK = {
  uno:{ n:'Uno', b32:false, ram:1500, sram:'2 KB', pin:v => v >= 0 && v <= 19, adc:p => p < 6 ? p + 14 : p, adcAda:p => p >= 14 && p <= 19, adcKet:'A0 sampai A5', sda:18, scl:19, bufI2c:32, tetap:{ LED_BUILTIN:[13,'int'], A0:[14,'int'], A1:[15,'int'], A2:[16,'int'], A3:[17,'int'], A4:[18,'int'], A5:[19,'int'], SDA:[18,'int'], SCL:[19,'int'] } },
  c3:{ n:'ESP32-C3 SuperMini', b32:true, ram:200000, sram:'400 KB', pin:v => (v >= 0 && v <= 10) || v === 20 || v === 21, adc:p => p, adcAda:p => p >= 0 && p <= 5, adcKet:'GPIO0 sampai GPIO5', sda:8, scl:9, bufI2c:128, tetap:{ INPUT_PULLDOWN:[3,'int'], A0:[0,'int'], A1:[1,'int'], A2:[2,'int'], A3:[3,'int'], A4:[4,'int'], A5:[5,'int'], SDA:[8,'int'], SCL:[9,'int'], RX:[20,'int'], TX:[21,'int'] } } };
const SIFAT = new Set(['const', 'static', 'volatile', 'unsigned', 'signed']);
const TOLAK = { struct:1, class:1, enum:1, typedef:1, template:1, union:1, goto:1, new:1, delete:1, namespace:1, using:1 };
const TETAP = { HIGH:[1,'int'], LOW:[0,'int'], INPUT:[0,'int'], OUTPUT:[1,'int'], INPUT_PULLUP:[2,'int'],
  true:[1,'bool'], false:[0,'bool'], PI:[Math.fround(Math.PI),'float'], HEX:[16,'int'], DEC:[10,'int'], BIN:[2,'int'], OCT:[8,'int'],
  M_PI:[Math.fround(Math.PI),'float'], TWO_PI:[Math.fround(2 * Math.PI),'float'], HALF_PI:[Math.fround(Math.PI / 2),'float'], RAD_TO_DEG:[Math.fround(180 / Math.PI),'float'], DEG_TO_RAD:[Math.fround(Math.PI / 180),'float'] };
// nama fungsi bawaan: [minimal argumen, maksimal argumen]
const BAWAAN = { pinMode:[2,2], digitalWrite:[2,2], digitalRead:[1,1], analogWrite:[2,2], analogRead:[1,1], delay:[1,1], delayMicroseconds:[1,1],
  millis:[0,0], micros:[0,0], pulseIn:[2,3], tone:[2,3], noTone:[1,1], map:[5,5], constrain:[3,3], random:[1,2], randomSeed:[1,1], min:[2,2], max:[2,2],
  abs:[1,1], sq:[1,1], sqrt:[1,1], pow:[2,2], sin:[1,1], cos:[1,1], round:[1,1], floor:[1,1], ceil:[1,1], bitRead:[2,2], isnan:[1,1], tan:[1,1], atan:[1,1], atan2:[2,2], asin:[1,1], acos:[1,1], exp:[1,1], log:[1,1], fabs:[1,1], radians:[1,1], degrees:[1,1] };
const BAWAAN_C3 = { analogReadMilliVolts:[1,1], analogReadResolution:[1,1] };
const TUNGGU = new Set(['delay', 'delayMicroseconds', 'pulseIn']);
const METODE = { Serial:{ begin:[1,1], print:[1,2], println:[0,2], available:[0,0], read:[0,0], parseInt:[0,0], write:[1,1], flush:[0,0], printf:[1,16] },
  Servo:{ attach:[1,3], write:[1,1], writeMicroseconds:[1,1], read:[0,0], detach:[0,0], attached:[0,0] },
  Wire:{ begin:[0,3], setClock:[1,1], beginTransmission:[1,1], write:[1,1], endTransmission:[0,1], requestFrom:[2,3], available:[0,0], read:[0,0] },
  LCD:{ init:[0,0], begin:[0,3], backlight:[0,0], noBacklight:[0,0], clear:[0,0], home:[0,0], setCursor:[2,2], print:[1,2], write:[1,1] },
  LCDP:{ begin:[2,3], clear:[0,0], home:[0,0], setCursor:[2,2], print:[1,2], write:[1,1] },
  String:{ length:[0,0], toInt:[0,0], toFloat:[0,0], charAt:[1,1] } };

function pecah(src, O) {
  const tok = [], def = new Map();
  let i = 0, b = 1;
  const OP = ['<<=','>>=','<<','>>','<=','>=','==','!=','&&','||','++','--','+=','-=','*=','/=','%=','&=','|=','^=','->','::'];
  const dorong = t => { t.awal = i; tok.push(t); };
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { b++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const a = b; i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') b++; i++; }
      if (i >= src.length) throw new Galat('Komentar /* belum ditutup dengan */', a);
      i += 2; continue;
    }
    if (c === '#') {
      let j = src.indexOf('\n', i); if (j < 0) j = src.length;
      const baris = src.slice(i, j).replace(/\/\/.*$/, '').trim(); i = j;
      let m;
      if ((m = /^#\s*include\s*[<"]([^>"]+)[>"]/.exec(baris))) {
        if (O.b32 && m[1] === 'Servo.h') throw new Galat('Servo.h tidak mendukung ESP32. Di papan asli pakai library ESP32Servo, yang belum disimulasikan di sini', b);
        if (/^(WiFi|WebSocket|HTTP|WebServer|ESPAsync|PubSub|BLE|esp_)/.test(m[1])) throw new Galat(`${m[1]}: WiFi dan Bluetooth tidak disimulasikan. Uji bagian sensor dan tombol di sini, lalu gabungkan dengan sketch WiFi-mu`, b);
        if (/^(MPU6050|Adafruit_MPU|I2Cdev)/.test(m[1])) throw new Galat(`${m[1]} belum disimulasikan. Baca MPU6050 langsung lewat register dengan Wire.h, contohnya ada di pelajaran Sensor gerak`, b);
        if (!['math.h', 'Servo.h', 'Arduino.h', 'Wire.h', 'LiquidCrystal_I2C.h', 'LiquidCrystal.h'].includes(m[1])) throw new Galat(`Library ${m[1]} belum disimulasikan di sini. Yang tersedia: Servo.h, Wire.h, LiquidCrystal.h, LiquidCrystal_I2C.h`, b);
        def.set({ 'Servo.h':'#servo', 'Wire.h':'#wire', 'LiquidCrystal_I2C.h':'#lcd', 'LiquidCrystal.h':'#lcp' }[m[1]] || '#', []);
      } else if ((m = /^#\s*define\s+(\w+)(\()?\s*(.*)$/.exec(baris))) {
        if (m[2]) throw new Galat('#define dengan parameter belum didukung. Pakai fungsi biasa', b);
        const isi = pecah(m[3], O).tok.slice(0, -1); def.set(m[1], isi);
      } else throw new Galat('Perintah # ini belum didukung', b);
      continue;
    }
    let m;
    const sisa = src.slice(i, i + 80);
    if ((m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?)([uUlLfF]*)/.exec(sisa))) {
      const s = m[1], ak = m[4].toLowerCase(), hex = /^0[xXbB]/.test(s);
      const v = /^0[bB]/.test(s) ? parseInt(s.slice(2), 2) : Number(s);
      let ty = !hex && (/[.eE]/.test(s) || ak.includes('f')) ? 'float' : O.b32 ? (ak.includes('u') || v > 2147483647 ? 'ulong' : 'long') : ak.includes('l') ? (ak.includes('u') ? 'ulong' : 'long') : ak.includes('u') ? (v > 65535 ? 'ulong' : 'uint')
        : v <= 32767 ? 'int' : hex && v <= 65535 ? 'uint' : v <= 2147483647 ? 'long' : 'ulong';
      dorong({ t:'num', v, ty, b }); i += m[0].length; continue;
    }
    if ((m = /^[A-Za-z_]\w*/.exec(src.slice(i, i + 200)))) {
      if (def.has(m[0])) for (const t of def.get(m[0])) dorong({ ...t, b });
      else dorong({ t:'id', v:m[0], b });
      i += m[0].length; continue;
    }
    if (c === '"' || c === "'") {
      let s = '', j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') {
        if (src[j] === '\\') { j++; s += { n:'\n', t:'\t', r:'\r', 0:'\0' }[src[j]] ?? src[j]; } else s += src[j];
        j++;
      }
      if (src[j] !== c) throw new Galat(`Tanda ${c} belum ditutup di baris ini`, b);
      i = j + 1;
      dorong(c === '"' ? { t:'str', v:s, b } : { t:'num', v:s.charCodeAt(0) || 0, ty:'char', b }); continue;
    }
    const op = OP.find(o => src.startsWith(o, i)) || (/[-+*\/%=<>!&|^~?:;,.(){}\[\]]/.test(c) ? c : null);
    if (!op) throw new Galat(`Karakter ${c} tidak dikenal`, b);
    dorong({ t:'op', v:op, b }); i += op.length;
  }
  tok.push({ t:'eof', v:'akhir sketch', b });
  return { tok, def };
}

const PREC = { '||':3, '&&':4, '|':5, '^':6, '&':7, '==':8, '!=':8, '<':9, '>':9, '<=':9, '>=':9, '<<':10, '>>':10, '+':11, '-':11, '*':12, '/':12, '%':12 };

function kompilasi(src, otak = 'uno') {
  const O = OTAK[otak], TP = O.b32 ? TIPE32 : TIPE, BW = O.b32 ? { ...BAWAAN, ...BAWAAN_C3 } : BAWAAN, TT = { ...TETAP, ...O.tetap }, { tok, def } = pecah(src, O);
  let p = 0;
  const fungsi = new Map(), global = [], panggilan = [];
  const lingkup = [new Map()];
  const kini = () => tok[p], maju = () => tok[p++];
  const is = v => tok[p].t === 'op' && tok[p].v === v;
  const isId = v => tok[p].t === 'id' && tok[p].v === v;
  const makan = v => is(v) ? maju() : null;
  const wajib = (v, ket) => {
    if (is(v)) return maju();
    const seb = tok[p - 1] || tok[p];
    if (v === ';') throw new Galat(`Kurang titik koma ; di akhir baris ${seb.b}`, seb.b);
    throw new Galat(`Seharusnya ada ${v} ${ket || ''}, tetapi ketemu ${kini().v}`.replace('  ', ' '), kini().b);
  };
  const cari = n => { for (let i = lingkup.length - 1; i >= 0; i--) if (lingkup[i].has(n)) return lingkup[i].get(n); };
  const daftar = (n, ty, b) => {
    const l = lingkup[lingkup.length - 1];
    if (l.has(n)) throw new Galat(`${n} sudah dibuat sebelumnya di tempat yang sama`, b);
    l.set(n, ty);
  };
  const awalTipe = () => tok[p].t === 'id' && (SIFAT.has(tok[p].v) || (Object.hasOwn(TP, tok[p].v) && !(tok[p + 1].t === 'op' && tok[p + 1].v === '(')));
  function tipe() {
    let uns = false, dasar = null, konst = false, stat = false; const b = kini().b;
    while (kini().t === 'id' && (SIFAT.has(kini().v) || Object.hasOwn(TP, kini().v))) {
      const v = maju().v;
      if (v === 'unsigned') uns = true; else if (v === 'const') konst = true; else if (v === 'static') stat = true;
      else if (!SIFAT.has(v)) dasar = dasar && v === 'int' ? dasar : TP[v];
    }
    if (!dasar) { if (!uns) throw new Galat('Tipe data belum ditulis, misalnya int', b); dasar = TP.int; }
    if (dasar === 'Servo' && !def.has('#servo')) throw new Galat('Tambahkan #include <Servo.h> di baris paling atas', b);
    if (dasar === 'LCD' && !def.has('#lcd')) throw new Galat('Tambahkan #include <LiquidCrystal_I2C.h> di baris paling atas', b);
    if (dasar === 'LCDP' && !def.has('#lcp')) throw new Galat('Tambahkan #include <LiquidCrystal.h> di baris paling atas', b);
    if (uns) dasar = { int:'uint', long:'ulong', char:'byte' }[dasar] || dasar;
    if (is('*') || is('&')) throw new Galat('Pointer dan referensi belum didukung di simulator ini', kini().b);
    return { ty:dasar, konst, stat };
  }
  const nama = () => { const t = maju(); if (t.t !== 'id') throw new Galat(`Seharusnya nama, tetapi ketemu ${t.v}`, t.b); return t; };
  const node = (o, ...anak) => { o.imp = o.imp || anak.some(a => a && a.imp); return o; };

  function deklarasi(ti, n, diGlobal) {
    const out = [];
    for (;;) {
      const d = { n:n.v, b:n.b, ...ti, dim:null, isi:null };
      if (makan('[')) { d.dim = is(']') ? -1 : ekspresi(); wajib(']'); if (is('[')) throw new Galat('Array dua dimensi belum didukung', n.b); }
      daftar(n.v, d.dim ? 'arr' : ti.ty, n.b);
      if (makan('=')) {
        if (d.dim && is('{')) { maju(); d.isi = []; while (!is('}')) { d.isi.push(tugas()); if (!makan(',')) break; } wajib('}'); }
        else d.isi = tugas();
      } else if (d.dim === -1) throw new Galat(`Ukuran array ${n.v} belum diisi`, n.b);
      else if (ti.konst) throw new Galat(`Konstanta ${n.v} harus langsung diberi nilai`, n.b);
      out.push(d);
      if (!makan(',')) break;
      n = nama();
    }
    wajib(';');
    return { k:'var', d:out, b:out[0].b, global:diGlobal };
  }
  const ekspresi = () => { let e = tugas(); while (makan(',')) { const r = tugas(); e = node({ k:'koma', l:e, r, b:r.b }, e, r); } return e; };
  function bisaDiisi(e, b) {
    if (e.k === 'id' ) { const t = cari(e.n); if (!t) throw new Galat(`${e.n} tidak bisa diubah nilainya`, b); return; }
    if (e.k !== 'idx') throw new Galat('Sisi kiri tanda = harus berupa variabel', b);
  }
  function tugas() {
    const l = ternary();
    const t = kini();
    if (t.t === 'op' && /^([-+*\/%&|^]|<<|>>)?=$/.test(t.v)) { maju(); bisaDiisi(l, t.b); const r = tugas(); return node({ k:'asg', op:t.v.slice(0, -1), l, r, b:t.b }, l, r); }
    return l;
  }
  function ternary() {
    const c = biner(3);
    if (is('?')) { const b = maju().b; const a = tugas(); wajib(':'); const z = tugas(); return node({ k:'cond', c, a, z, b }, c, a, z); }
    return c;
  }
  function biner(min) {
    let l = unary();
    for (;;) {
      const t = kini(), pr = t.t === 'op' ? PREC[t.v] : 0;
      if (!pr || pr < min) return l;
      maju(); const r = biner(pr + 1);
      l = node({ k:pr <= 4 ? 'log' : 'bin', op:t.v, l, r, b:t.b }, l, r);
    }
  }
  function unary() {
    const t = kini();
    if (t.t === 'op') {
      if (['-', '+', '!', '~'].includes(t.v)) { maju(); const e = unary(); return node({ k:'un', op:t.v, e, b:t.b }, e); }
      if (t.v === '++' || t.v === '--') { maju(); const e = unary(); bisaDiisi(e, t.b); return node({ k:'inc', op:t.v[0], pre:true, e, b:t.b }, e); }
      if (t.v === '&' || t.v === '*') throw new Galat('Pointer belum didukung di simulator ini', t.b);
      if (t.v === '(' && tok[p + 1].t === 'id' && (Object.hasOwn(TP, tok[p + 1].v) || SIFAT.has(tok[p + 1].v))) {
        const s = p; maju(); const ti = tipe();
        if (makan(')')) { const e = unary(); return node({ k:'cast', ty:ti.ty, e, b:t.b }, e); }
        p = s;
      }
    }
    if (isId('sizeof')) { const b = maju().b; wajib('('); if (awalTipe()) { const ti = tipe(); wajib(')'); return { k:'num', v:BYTE[ti.ty] || 6, ty:O.b32 ? 'ulong' : 'uint', b }; } const e = ekspresi(); wajib(')'); return { k:'sizeof', e, b }; }
    return akhiran(primer());
  }
  function argumen() { const a = []; wajib('('); while (!is(')')) { a.push(tugas()); if (!makan(',')) break; } wajib(')', 'untuk menutup kurung'); return a; }
  const cekArg = (nm, a, [mn, mx], b) => { if (a.length < mn || a.length > mx) throw new Galat(`${nm}() butuh ${mn === mx ? mn : mn + ' sampai ' + mx} nilai di dalam kurung, tertulis ${a.length}`, b); };
  function primer() {
    const t = maju();
    if (t.t === 'num') return { k:'num', v:t.v, ty:t.ty, b:t.b };
    if (t.t === 'str') { let v = t.v; while (kini().t === 'str') v += maju().v; return { k:'num', v, ty:'String', b:t.b }; }
    if (t.t === 'op' && t.v === '(') { const e = ekspresi(); wajib(')', 'untuk menutup kurung'); return e; }
    if (t.t !== 'id') throw new Galat(`Tidak menyangka ada ${t.v} di sini`, t.b);
    if (Object.hasOwn(TOLAK, t.v)) throw new Galat(`${t.v} belum didukung di simulator ini`, t.b);
    if (is('(')) {
      if (Object.hasOwn(TP, t.v)) { const a = argumen(); if (a.length !== 1) throw new Galat(`${t.v}() butuh satu nilai`, t.b); return node({ k:'cast', ty:TP[t.v], e:a[0], b:t.b }, a[0]); }
      if (t.v === 'F') return argumen()[0];
      const a = argumen(), bw = Object.hasOwn(BW, t.v);
      if (bw) cekArg(t.v, a, BW[t.v], t.b); else panggilan.push({ n:t.v, a, b:t.b });
      return node({ k:'call', n:t.v, a, bw, b:t.b, imp:!bw || TUNGGU.has(t.v), user:!bw }, ...a);
    }
    if (is('.')) {
      maju(); const m = nama(), ty = t.v === 'Serial' ? 'Serial' : t.v === 'Wire' ? 'Wire' : cari(t.v);
      if (ty === 'Wire' && !def.has('#wire')) throw new Galat('Tambahkan #include <Wire.h> di baris paling atas', t.b);
      if (!ty) throw new Galat(`${t.v} belum dibuat. Cek ejaan dan huruf besar kecilnya`, t.b);
      const M = METODE[ty];
      if (!M || !Object.hasOwn(M, m.v)) throw new Galat(`${t.v}.${m.v}() belum didukung di simulator ini`, m.b);
      if (m.v === 'printf' && !O.b32) throw new Galat('Serial.printf() tidak ada di Uno. Pakai Serial.print()', m.b);
      const a = argumen(); cekArg(`${t.v}.${m.v}`, a, M[m.v], m.b);
      if (ty === 'Wire' && m.v === 'begin' && a.length && !O.b32) throw new Galat('Di Uno pin I2C tetap A4 (SDA) dan A5 (SCL). Tulis Wire.begin() tanpa angka', m.b);
      if (ty === 'Wire' && m.v === 'begin' && a.length === 1) throw new Galat('Tulis Wire.begin(SDA, SCL), misalnya Wire.begin(6, 7)', m.b);
      return node({ k:'met', o:t.v, ty, m:m.v, a, b:t.b }, ...a);
    }
    if (t.v === 'Serial') return { k:'num', v:1, ty:'bool', b:t.b };
    if (O.b32 && t.v === 'LED_BUILTIN' && !cari(t.v)) throw new Galat('LED_BUILTIN pada setelan ESP32C3 Dev Module bukan LED biru SuperMini. Tulis angka 8 langsung, dan ingat: LOW = menyala', t.b);
    if (Object.hasOwn(TT, t.v) && !cari(t.v)) return { k:'num', v:TT[t.v][0], ty:TT[t.v][1], b:t.b };
    if (!cari(t.v)) {
      const mirip = [...Object.keys(TT), ...Object.keys(BW), ...lingkup.flatMap(l => [...l.keys()])].find(k => k.toLowerCase() === t.v.toLowerCase());
      throw new Galat(`${t.v} belum dibuat${mirip ? `. Maksudnya ${mirip}?` : ''}`, t.b);
    }
    return { k:'id', n:t.v, b:t.b };
  }
  function akhiran(e) {
    for (;;) {
      const t = kini();
      if (is('[')) { maju(); const i = ekspresi(); wajib(']'); e = node({ k:'idx', a:e, i, b:t.b }, e, i); }
      else if (is('++') || is('--')) { maju(); bisaDiisi(e, t.b); e = node({ k:'inc', op:t.v[0], e, b:t.b }, e); }
      else return e;
    }
  }
  function blok() { const b = wajib('{').b, s = []; lingkup.push(new Map()); while (!is('}')) { if (kini().t === 'eof') throw new Galat('Kurung kurawal { belum ditutup dengan }', b); s.push(pernyataan()); } maju(); lingkup.pop(); return { k:'blok', s, b }; }
  let dlmLoop = 0, dlmSwitch = 0;
  const badan = () => { dlmLoop++; const s = pernyataan(); dlmLoop--; return s; };
  function pernyataan() {
    const t = kini();
    if (is('{')) return blok();
    if (makan(';')) return { k:'kosong', b:t.b };
    if (t.t === 'id') {
      if (Object.hasOwn(TOLAK, t.v)) throw new Galat(`${t.v} belum didukung di simulator ini`, t.b);
      switch (t.v) {
        case 'if': { maju(); wajib('('); const c = ekspresi(); wajib(')'); const a = pernyataan(); let z = null; if (isId('else')) { maju(); z = pernyataan(); } return { k:'if', c, a, z, b:t.b, awas:c.k === 'asg' }; }
        case 'while': { maju(); wajib('('); const c = ekspresi(); wajib(')'); return { k:'while', c, s:badan(), b:t.b }; }
        case 'do': { maju(); const s = badan(); if (!isId('while')) throw new Galat('do harus diakhiri while (...);', kini().b); maju(); wajib('('); const c = ekspresi(); wajib(')'); wajib(';'); return { k:'do', c, s, b:t.b }; }
        case 'for': {
          maju(); wajib('('); lingkup.push(new Map());
          let i = null; if (awalTipe()) { const ti = tipe(); i = deklarasi(ti, nama()); } else if (!makan(';')) { i = { k:'eks', e:ekspresi(), b:t.b }; wajib(';'); }
          const c = is(';') ? null : ekspresi(); wajib(';'); const u = is(')') ? null : ekspresi(); wajib(')');
          const s = badan(); lingkup.pop(); return { k:'for', i, c, u, s, b:t.b };
        }
        case 'switch': {
          maju(); wajib('('); const e = ekspresi(); wajib(')'); wajib('{'); lingkup.push(new Map()); dlmSwitch++;
          const s = [], kasus = [];
          while (!is('}')) {
            if (kini().t === 'eof') throw new Galat('switch belum ditutup dengan }', t.b);
            if (isId('case')) { maju(); kasus.push({ e:ternary(), i:s.length }); wajib(':'); }
            else if (isId('default')) { maju(); kasus.push({ e:null, i:s.length }); wajib(':'); }
            else s.push(pernyataan());
          }
          maju(); lingkup.pop(); dlmSwitch--; return { k:'switch', e, s, kasus, b:t.b };
        }
        case 'break': case 'continue': if (!dlmLoop && !(dlmSwitch && t.v === 'break')) throw new Galat(`${t.v} hanya boleh di dalam perulangan`, t.b); maju(); wajib(';'); return { k:t.v, b:t.b };
        case 'return': { maju(); const e = is(';') ? null : ekspresi(); wajib(';'); return { k:'return', e, b:t.b }; }
        case 'else': throw new Galat('else tanpa pasangan if. Cek titik koma atau kurung kurawal sebelumnya', t.b);
      }
      if (awalTipe()) { const ti = tipe(); return deklarasi(ti, nama()); }
    }
    const e = ekspresi(); wajib(';');
    return { k:'eks', e, b:t.b };
  }
  while (kini().t !== 'eof') {
    if (makan(';')) continue;
    if (kini().t === 'id' && Object.hasOwn(TOLAK, kini().v)) throw new Galat(`${kini().v} belum didukung di simulator ini`, kini().b);
    if (!awalTipe()) throw new Galat(is('}') ? 'Ada } berlebih' : `${kini().v} berada di luar fungsi. Perintah harus di dalam setup() atau loop()`, kini().b);
    const ti = tipe(), n = nama();
    if (ti.ty === 'LCD' || ti.ty === 'LCDP') { const pr = ti.ty === 'LCDP'; if (!is('(')) throw new Galat(pr ? `Tulis ${n.v}(12, 11, 5, 4, 3, 2); berisi pin RS, E, D4, D5, D6, D7` : `Tulis ${n.v}(0x27, 16, 2); lengkap dengan alamat dan ukurannya`, n.b); const a = argumen(); cekArg(n.v, a, pr ? [6, 6] : [3, 3], n.b); daftar(n.v, ti.ty, n.b); wajib(';'); global.push({ k:'var', b:n.b, d:[{ n:n.v, b:n.b, ty:ti.ty, arg:a }] }); continue; }
    if (is('(')) {
      maju(); const par = []; lingkup.push(new Map());
      if (isId('void') && tok[p + 1].v === ')') maju();
      while (!is(')')) { const pt = tipe(), pn = nama(); if (is('[')) throw new Galat('Array sebagai parameter belum didukung', pn.b); daftar(pn.v, pt.ty, pn.b); par.push({ n:pn.v, ty:pt.ty }); if (!makan(',')) break; }
      wajib(')');
      if (makan(';')) { lingkup.pop(); continue; }
      if (fungsi.has(n.v)) throw new Galat(`Fungsi ${n.v}() dibuat dua kali`, n.b);
      if (Object.hasOwn(BW, n.v)) throw new Galat(`${n.v} adalah nama fungsi bawaan. Pakai nama lain`, n.b);
      const f = { n:n.v, ty:ti.ty, par, b:n.b }; fungsi.set(n.v, f); f.s = blok(); lingkup.pop();
    } else global.push(deklarasi(ti, n, true));
  }
  for (const c of panggilan) {
    const f = fungsi.get(c.n);
    if (!f) { const m = [...Object.keys(BW), ...fungsi.keys()].find(k => k.toLowerCase() === c.n.toLowerCase()); throw new Galat(`Fungsi ${c.n}() tidak ada${m ? `. Maksudnya ${m}()?` : ''}`, c.b); }
    cekArg(c.n, c.a, [f.par.length, f.par.length], c.b);
  }
  for (const w of ['setup', 'loop']) if (!fungsi.has(w)) throw new Galat(`Fungsi void ${w}() belum ada. Setiap sketch butuh setup() dan loop()`, 1);
  return { fungsi, global, otak, O };
}

// ---- aritmetika sesuai ukuran tipe ----
function bungkus(v, ty) {
  switch (ty) {
    case 'float': return Math.fround(v);
    case 'bool': return v ? 1 : 0;
    case 'String': return typeof v === 'string' ? v : String(v);
    case 'Servo': case 'LCD': case 'LCDP': case 'void': return v;
  }
  if (typeof v === 'string') v = Number(v) || 0;
  if (!Number.isFinite(v)) v = 0;
  v = Math.trunc(v);
  if (Math.abs(v) > 4294967296) v = v % 4294967296;
  switch (ty) {
    case 'int': return (v % 65536) << 16 >> 16;
    case 'uint': return ((v % 65536) + 65536) % 65536;
    case 'long': return v | 0;
    case 'ulong': return v >>> 0;
    case 'byte': return ((v % 256) + 256) % 256;
    case 'char': return (v % 256) << 24 >> 24;
  }
  return v;
}
const naik = (a, b) => a === 'float' || b === 'float' ? 'float' : a === 'ulong' || b === 'ulong' ? 'ulong' : a === 'long' || b === 'long' ? 'long' : a === 'uint' || b === 'uint' ? 'uint' : 'int';
const BYTE = { int:2, uint:2, long:4, ulong:4, float:4, bool:1, char:1, byte:1 };
const keTeks = (v, ty) => ty === 'float' ? v.toFixed(2) : ty === 'char' ? String.fromCharCode(v & 255) : String(v);

class Mesin {
  constructor(prog, hw) { this.prog = prog; this.hw = hw; this.us = 0; this.sampai = 0; this.ops = 0; this.maks = 60000; this.T = 'int'; this.baris = 0; this.dalam = 0; this.masuk = ''; this.txAkhir = 0; this.baud = 0; this.benih = 1; this.G = Object.create(null); this.statis = new Map(); this.O = prog.O; this.b32 = prog.O.b32; this.bitAdc = 12; this.kawat = { tx:null, rx:[], alamat:0, sda:prog.O.sda, scl:prog.O.scl, siap:false }; this.gen = this.utama(); this.pelan = false; }
  naik(a, b) { const t = naik(a, b); return this.b32 && (t === 'int' || t === 'uint') ? 'long' : t; }
  // jalankan sampai waktu simulasi bertambah dt mikrodetik; true bila mengejar waktu nyata
  langkah(dt) {
    this.sampai = Math.max(this.us, this.sampai) + dt; this.ops = 0;
    this.gen.next();
    this.pelan = this.us < this.sampai - 2000;
    if (this.pelan) this.sampai = this.us;
    return !this.pelan;
  }
  *utama() {
    for (const g of this.prog.global) yield* this.S(g, this.G);
    yield* this.panggil(this.prog.fungsi.get('setup'), []);
    const l = this.prog.fungsi.get('loop');
    for (;;) { yield* this.panggil(l, []); this.us += 1; if (this.us >= this.sampai || ++this.ops > this.maks) yield; }
  }
  *panggil(f, a) {
    if (++this.dalam > 60) throw new Galat(`${f.n}() memanggil dirinya terlalu dalam. Memori ${this.O.n} hanya ${this.O.sram}`, f.b);
    const L = Object.create(this.G);
    f.par.forEach((q, i) => { L[q.n] = { v:bungkus(a[i][0], q.ty), ty:q.ty }; });
    this.rv = 0; const s = yield* this.S(f.s, L); this.dalam--;
    this.us += 1;
    const v = s === 'return' ? this.rv : 0; this.T = f.ty; return f.ty === 'void' ? 0 : bungkus(v, f.ty);
  }
  *tunda(us) { const t = this.us + us; while (this.us < t) { if (t <= this.sampai) { this.us = t; break; } this.us = Math.max(this.us, this.sampai); yield; } }
  *S(s, L) {
    this.baris = s.b; this.us += 0.6;
    if (++this.ops > this.maks || this.us >= this.sampai) yield;
    switch (s.k) {
      case 'blok': { const M = Object.create(L); for (const x of s.s) { const r = yield* this.S(x, M); if (r) return r; } return; }
      case 'eks': if (s.e.imp) yield* this.X(s.e, L); else this.E(s.e, L); return;
      case 'var': for (const d of s.d) {
        if (d.stat && this.statis.has(d)) { L[d.n] = this.statis.get(d); continue; }
        const c = { v:d.ty === 'String' ? '' : 0, ty:d.ty, konst:d.konst };
        if (d.dim) {
          if (d.ty === 'char' && d.isi && !Array.isArray(d.isi)) { c.ty = 'String'; c.v = this.E(d.isi, L); c.konst = false; }
          else {
            const n = d.dim === -1 ? d.isi.length : this.E(d.dim, L);
            if (!(n > 0 && n * (BYTE[d.ty] || 6) <= this.O.ram)) throw new Galat(`Array ${d.n} tidak muat di RAM ${this.O.n} (${this.O.sram})`, d.b);
            c.arr = new Array(n).fill(d.ty === 'String' ? '' : 0);
            if (d.isi) { if (d.isi.length > n) throw new Galat(`Isi array ${d.n} lebih banyak dari ukurannya`, d.b); for (let i = 0; i < d.isi.length; i++) c.arr[i] = bungkus(this.E(d.isi[i], L), d.ty); }
          }
        } else if (d.ty === 'LCDP') c.v = { pin:d.arg.map(x => this.pin(this.E(x, L), d.b)), isi:[' '.repeat(40), ' '.repeat(40)], x:0, y:0, lampu:true, siap:false };
        else if (d.ty === 'LCD') { const [al, ko, br] = d.arg.map(x => this.E(x, L)); c.v = { alamat:al, kolom:ko, baris:br, isi:[' '.repeat(40), ' '.repeat(40)], x:0, y:0, lampu:false, siap:false }; }
        else if (d.ty === 'Servo') c.v = { pin:-1, us:1500 };
        else if (d.isi) { const v = d.isi.imp ? yield* this.X(d.isi, L) : this.E(d.isi, L); c.v = d.ty === 'String' ? keTeks(v, this.T) : bungkus(v, d.ty); }
        L[d.n] = c; if (d.stat) this.statis.set(d, c);
      } return;
      case 'if': { const c = s.c.imp ? yield* this.X(s.c, L) : this.E(s.c, L); if (c) return yield* this.S(s.a, L); if (s.z) return yield* this.S(s.z, L); return; }
      case 'while': for (;;) { const c = s.c.imp ? yield* this.X(s.c, L) : this.E(s.c, L); if (!c) return; const r = yield* this.S(s.s, L); if (r === 'break') return; if (r === 'return') return r; }
      case 'do': for (;;) { const r = yield* this.S(s.s, L); if (r === 'break') return; if (r === 'return') return r; const c = s.c.imp ? yield* this.X(s.c, L) : this.E(s.c, L); if (!c) return; }
      case 'for': { const M = Object.create(L); if (s.i) yield* this.S(s.i, M);
        for (;;) { if (s.c) { const c = s.c.imp ? yield* this.X(s.c, M) : this.E(s.c, M); if (!c) return; } const r = yield* this.S(s.s, M); if (r === 'break') return; if (r === 'return') return r; if (s.u) { if (s.u.imp) yield* this.X(s.u, M); else this.E(s.u, M); } } }
      case 'switch': { const v = s.e.imp ? yield* this.X(s.e, L) : this.E(s.e, L), M = Object.create(L); let k = s.kasus.find(q => q.e && this.E(q.e, L) === v) || s.kasus.find(q => !q.e); if (!k) return;
        for (let i = k.i; i < s.s.length; i++) { const r = yield* this.S(s.s[i], M); if (r === 'break') return; if (r) return r; } return; }
      case 'return': this.rv = s.e ? (s.e.imp ? yield* this.X(s.e, L) : this.E(s.e, L)) : 0; return 'return';
      case 'break': case 'continue': return s.k;
    }
  }
  // ekspresi yang mengandung jeda atau fungsi buatan pengguna
  *X(e, L) {
    if (!e.imp) return this.E(e, L);
    const lit = function* (m, a) { const v = yield* m.X(a, L); return { k:'num', v, ty:m.T, b:a.b }; };
    switch (e.k) {
      case 'log': { const l = yield* this.X(e.l, L); if (e.op === '&&' ? !l : l) { this.T = 'bool'; return l ? 1 : 0; } const r = yield* this.X(e.r, L); this.T = 'bool'; return r ? 1 : 0; }
      case 'cond': return yield* this.X((yield* this.X(e.c, L)) ? e.a : e.z, L);
      case 'koma': yield* this.X(e.l, L); return yield* this.X(e.r, L);
      case 'asg': { const l = e.l.k === 'idx' && e.l.i.imp ? { ...e.l, i:yield* lit(this, e.l.i) } : e.l; return this.E({ ...e, l, r:yield* lit(this, e.r) }, L); }
      case 'bin': return this.E({ ...e, l:yield* lit(this, e.l), r:yield* lit(this, e.r) }, L);
      case 'un': case 'cast': return this.E({ ...e, e:yield* lit(this, e.e) }, L);
      case 'idx': return this.E({ ...e, i:yield* lit(this, e.i) }, L);
      case 'met': { const a = []; for (const x of e.a) a.push(yield* lit(this, x)); return this.E({ ...e, a }, L); }
      case 'call': {
        const a = []; for (const x of e.a) { const v = yield* this.X(x, L); a.push([v, this.T]); }
        if (e.user) return yield* this.panggil(this.prog.fungsi.get(e.n), a);
        if (e.n === 'delay') { yield* this.tunda(bungkus(a[0][0], 'ulong') * 1000); this.T = 'void'; return 0; }
        if (e.n === 'delayMicroseconds') { yield* this.tunda(bungkus(a[0][0], 'uint')); this.T = 'void'; return 0; }
        if (e.n === 'pulseIn') { const r = this.hw.pulsa(a[0][0], a[1][0], a[2] ? a[2][0] : 1000000, this.us); yield* this.tunda(r.tunggu); this.T = 'ulong'; return r.lama; }
        return this.E({ ...e, a:a.map(q => ({ k:'num', v:q[0], ty:q[1] })) }, L);
      }
    }
    throw new Galat('Bentuk ekspresi ini belum didukung', e.b);
  }
  sel(e, L) {
    if (e.k === 'id') { const c = L[e.n]; if (!c) throw new Galat(`${e.n} belum dibuat`, e.b); return c; }
    const c = this.sel(e.a, L); if (!c.arr) throw new Galat('Tanda [ ] hanya untuk array', e.b);
    const i = this.E(e.i, L); if (!(i >= 0 && i < c.arr.length)) throw new Galat(`Indeks ${i} di luar array (0 sampai ${c.arr.length - 1}). Di papan asli ini merusak memori tanpa peringatan`, e.b);
    return { get v() { return c.arr[i]; }, set v(x) { c.arr[i] = x; }, ty:c.ty, konst:c.konst };
  }
  hitung(op, a, ta, b, tb, br) {
    if (ta === 'String' || tb === 'String') {
      if (op === '+') { this.T = 'String'; return keTeks(a, ta) + keTeks(b, tb); }
      if (op === '==' || op === '!=') { this.T = 'bool'; return (keTeks(a, ta) === keTeks(b, tb)) === (op === '==') ? 1 : 0; }
      throw new Galat(`Operator ${op} tidak bisa untuk teks`, br);
    }
    const t = this.naik(ta, tb);
    if (op !== '<<' && op !== '>>') { a = bungkus(a, t); b = bungkus(b, t); }
    switch (op) {
      case '==': this.T = 'bool'; return a === b ? 1 : 0; case '!=': this.T = 'bool'; return a !== b ? 1 : 0;
      case '<': this.T = 'bool'; return a < b ? 1 : 0; case '>': this.T = 'bool'; return a > b ? 1 : 0;
      case '<=': this.T = 'bool'; return a <= b ? 1 : 0; case '>=': this.T = 'bool'; return a >= b ? 1 : 0;
    }
    this.T = t; let v;
    switch (op) {
      case '+': v = a + b; break; case '-': v = a - b; break;
      case '*': v = t === 'long' || t === 'ulong' ? Math.imul(a, b) : a * b; break;
      case '/': if (t === 'float') v = a / b; else { if (b === 0) throw new Galat('Pembagian dengan nol', br); v = Math.trunc(a / b); } break;
      case '%': if (t === 'float') throw new Galat('% hanya untuk bilangan bulat', br); if (b === 0) throw new Galat('Pembagian dengan nol', br); v = a % b; break;
      default: {
        if (t === 'float') throw new Galat(`${op} hanya untuk bilangan bulat`, br);
        if (op === '<<' || op === '>>') { const tl = this.naik(ta, 'int'); this.T = tl; v = op === '<<' ? a * 2 ** b : Math.floor(a / 2 ** b); return bungkus(v, tl); }
        v = op === '&' ? a & b : op === '|' ? a | b : a ^ b;
      }
    }
    if (t === 'float') return Number.isFinite(v) ? Math.fround(v) : v;
    return bungkus(v, t);
  }
  E(e, L) {
    switch (e.k) {
      case 'num': this.T = e.ty; return e.v;
      case 'id': { const c = L[e.n]; if (!c) throw new Galat(`${e.n} belum dibuat`, e.b); this.T = c.ty; return c.v; }
      case 'idx': { if (e.a.k === 'id' && L[e.a.n] && L[e.a.n].ty === 'String' && !L[e.a.n].arr) { const i = this.E(e.i, L); this.T = 'char'; return L[e.a.n].v.charCodeAt(i) || 0; } const c = this.sel(e, L); this.T = c.ty; return c.v; }
      case 'bin': { const a = this.E(e.l, L), ta = this.T, b = this.E(e.r, L); return this.hitung(e.op, a, ta, b, this.T, e.b); }
      case 'log': { const l = this.E(e.l, L); if (e.op === '&&' ? !l : l) { this.T = 'bool'; return l ? 1 : 0; } const r = this.E(e.r, L); this.T = 'bool'; return r ? 1 : 0; }
      case 'cond': return this.E(this.E(e.c, L) ? e.a : e.z, L);
      case 'koma': this.E(e.l, L); return this.E(e.r, L);
      case 'un': { const v = this.E(e.e, L), t = this.T; if (e.op === '!') { this.T = 'bool'; return v ? 0 : 1; } const n = this.naik(t, 'int'); this.T = n; return e.op === '-' ? bungkus(-v, n) : e.op === '~' ? bungkus(~v, n) : v; }
      case 'cast': { const v = this.E(e.e, L), t = this.T; this.T = e.ty; return e.ty === 'String' ? keTeks(v, t) : bungkus(v, e.ty); }
      case 'sizeof': { const c = e.e.k === 'id' ? L[e.e.n] : null; let n; if (c && c.arr) n = c.arr.length * (BYTE[c.ty] || 6); else { const v = this.E(e.e, L); n = this.T === 'String' ? v.length + 1 : BYTE[this.T] || 1; } this.T = 'uint'; return n; }
      case 'inc': { const c = this.sel(e.e, L); this.cekKonst(c, e); const a = c.v; c.v = bungkus(a + (e.op === '+' ? 1 : -1), c.ty); this.T = c.ty; return e.pre ? c.v : a; }
      case 'asg': { const c = this.sel(e.l, L); this.cekKonst(c, e); let v = this.E(e.r, L), t = this.T; if (e.op) { v = this.hitung(e.op, c.v, c.ty, v, t, e.b); t = this.T; } c.v = c.ty === 'String' ? keTeks(v, t) : bungkus(v, c.ty); this.T = c.ty; return c.v; }
      case 'met': return this.metode(e, L);
      case 'call': return this.bawaan(e, L);
    }
    throw new Galat('Bentuk ekspresi ini belum didukung', e.b);
  }
  cekKonst(c, e) { if (c.arr) throw new Galat('Isi array harus diubah satu per satu dengan [ ]', e.b); if (c.konst) throw new Galat('Nilai ini const, jadi tidak bisa diubah', e.b); }
  pin(v, b) { if (!this.O.pin(v)) throw new Galat(`${this.O.n} tidak punya pin ${v}`, b); return v; }
  bawaan(e, L) {
    const a = [], t = []; for (const x of e.a) { a.push(this.E(x, L)); t.push(this.T); }
    const h = this.hw, F = v => { this.T = 'float'; return Math.fround(v); };
    switch (e.n) {
      case 'pinMode': h.mode(this.pin(a[0], e.b), a[1], this.us); this.us += 4; this.T = 'void'; return 0;
      case 'digitalWrite': h.tulis(this.pin(a[0], e.b), a[1] ? 1 : 0, this.us); this.us += 4; this.T = 'void'; return 0;
      case 'digitalRead': this.us += 4; this.T = 'int'; return h.baca(this.pin(a[0], e.b), this.us);
      case 'analogWrite': h.pwm(this.pin(a[0], e.b), bungkus(a[1], 'int'), this.us); this.us += 8; this.T = 'void'; return 0;
      case 'analogRead': { const p = this.O.adc(a[0]); if (!this.O.adcAda(p)) throw new Galat(`analogRead hanya untuk ${this.O.adcKet}, bukan pin ${a[0]}`, e.b); this.us += 112; this.T = 'int'; const v = h.adc(p, this.us); return this.b32 && this.bitAdc !== 12 ? Math.floor(v * 2 ** (this.bitAdc - 12)) : v; }
      case 'analogReadMilliVolts': { if (!this.O.adcAda(a[0])) throw new Galat(`analogReadMilliVolts hanya untuk ${this.O.adcKet}`, e.b); this.us += 112; this.T = 'ulong'; return Math.round(h.adc(a[0], this.us) / 4095 * 2500); }
      case 'analogReadResolution': this.bitAdc = Math.max(1, Math.min(16, a[0])); this.T = 'void'; return 0;
      case 'tan': return F(Math.tan(a[0])); case 'atan': return F(Math.atan(a[0])); case 'atan2': return F(Math.atan2(a[0], a[1])); case 'asin': return F(Math.asin(a[0])); case 'acos': return F(Math.acos(a[0])); case 'exp': return F(Math.exp(a[0])); case 'log': return F(Math.log(a[0])); case 'fabs': return F(Math.abs(a[0]));
      case 'radians': return F(a[0] * Math.PI / 180); case 'degrees': return F(a[0] * 180 / Math.PI);
      case 'millis': this.T = 'ulong'; return Math.floor(this.us / 1000) >>> 0;
      case 'micros': this.T = 'ulong'; return (this.b32 ? Math.floor(this.us) : Math.floor(this.us / 4) * 4) >>> 0;
      case 'tone': h.nada(this.pin(a[0], e.b), bungkus(a[1], 'uint'), a[2] || 0, this.us); this.T = 'void'; return 0;
      case 'noTone': h.nada(this.pin(a[0], e.b), 0, 0, this.us); this.T = 'void'; return 0;
      case 'map': { const l = a.map(v => bungkus(v, 'long')); this.T = 'long'; if (l[2] === l[1]) throw new Galat('map(): batas awal tidak boleh sama', e.b); return bungkus(Math.trunc(Math.imul(l[0] - l[1], l[4] - l[3]) / (l[2] - l[1])) + l[3], 'long'); }
      case 'constrain': { const i = a[0] < a[1] ? 1 : a[0] > a[2] ? 2 : 0; this.T = t[i]; return a[i]; }
      case 'random': { const lo = a.length > 1 ? a[0] : 0, hi = a.length > 1 ? a[1] : a[0]; this.benih = (Math.imul(this.benih, 16807) >>> 0) % 2147483647 || 1; this.T = 'long'; return hi > lo ? lo + this.benih % (hi - lo) : lo; }
      case 'randomSeed': if (a[0]) this.benih = a[0] >>> 0; this.T = 'void'; return 0;
      case 'min': case 'max': { const i = (e.n === 'min') === (a[0] < a[1]) ? 0 : 1; this.T = t[i]; return a[i]; }
      case 'abs': this.T = t[0]; return bungkus(Math.abs(a[0]), t[0]);
      case 'sq': return this.hitung('*', a[0], t[0], a[0], t[0], e.b);
      case 'sqrt': return F(Math.sqrt(a[0])); case 'pow': return F(a[0] ** a[1]); case 'sin': return F(Math.sin(a[0])); case 'cos': return F(Math.cos(a[0]));
      case 'floor': return F(Math.floor(a[0])); case 'ceil': return F(Math.ceil(a[0]));
      case 'round': this.T = 'long'; return Math.sign(a[0]) * Math.floor(Math.abs(a[0]) + 0.5);
      case 'bitRead': this.T = 'int'; return Math.floor(a[0] / 2 ** a[1]) & 1;
      case 'isnan': this.T = 'bool'; return Number.isNaN(a[0]) ? 1 : 0;
    }
  }
  kirim(s) {
    if (!this.baud) { this.hw.serial('', 'Serial.begin() belum dipanggil, jadi tidak ada yang terkirim'); return; }
    const per = 1e7 / this.baud; this.txAkhir = Math.max(this.us, this.txAkhir) + s.length * per;
    if (this.txAkhir - this.us > 64 * per) this.us = this.txAkhir - 64 * per; // penyangga 64 byte penuh, program menunggu
    this.hw.serial(s);
  }
  metode(e, L) {
    const a = [], t = []; for (const x of e.a) { a.push(this.E(x, L)); t.push(this.T); }
    if (e.ty === 'Serial') {
      switch (e.m) {
        case 'begin': this.baud = a[0]; this.hw.baud(a[0]); this.T = 'void'; return 0;
        case 'print': case 'println': { let s = '';
          if (a.length) s = t[0] === 'float' ? (Number.isFinite(a[0]) ? a[0].toFixed(a[1] ?? 2) : Number.isNaN(a[0]) ? 'nan' : 'inf') : a.length > 1 && t[0] !== 'String' ? (a[0] < 0 && a[1] !== 10 ? a[0] >>> 0 : a[0]).toString(a[1]).toUpperCase() : keTeks(a[0], t[0]);
          this.kirim(e.m === 'println' ? s + '\n' : s); this.T = 'uint'; return s.length; }
        case 'printf': { let n = 0; const q = String(a[0]).replace(/%([-+ 0]*)(\d*)(?:\.(\d+))?(?:l|ll|h)?([dioufFeEgGsScxX%])/g, (m, fl, lb, pr, c) => { if (c === '%') return '%'; if (++n >= a.length) throw new Galat('Jumlah % di printf lebih banyak dari nilainya', e.b); const v = a[n], fx = 'fFeEgG'.includes(c); if (fx !== (t[n] === 'float') && c !== 's' && c !== 'S') throw new Galat(`%${c} di printf tidak cocok dengan tipe nilainya. Pakai ${fx ? '%d' : '%f'}`, e.b); let o = fx ? (Number.isFinite(v) ? v.toFixed(pr ?? 6) : 'nan') : c === 's' || c === 'S' ? String(v) : c === 'c' ? String.fromCharCode(v & 255) : c === 'x' ? (v >>> 0).toString(16) : c === 'X' ? (v >>> 0).toString(16).toUpperCase() : c === 'o' ? (v >>> 0).toString(8) : c === 'u' ? String(v >>> 0) : String(v); if (fl.includes('+') && v >= 0 && c !== 's') o = '+' + o; const L0 = +lb || 0; if (o.length < L0) o = fl.includes('-') ? o.padEnd(L0) : fl.includes('0') ? (/^[-+]/.test(o) ? o[0] + o.slice(1).padStart(L0 - 1, '0') : o.padStart(L0, '0')) : o.padStart(L0); return o; }); this.kirim(q); this.T = 'uint'; return q.length; }
        case 'write': this.kirim(t[0] === 'String' ? a[0] : String.fromCharCode(a[0] & 255)); this.T = 'uint'; return 1;
        case 'available': this.T = 'int'; return this.masuk.length;
        case 'read': { this.T = 'int'; if (!this.masuk) return -1; const c = this.masuk.charCodeAt(0); this.masuk = this.masuk.slice(1); return c; }
        case 'parseInt': { this.T = 'long'; const m = /^[^\d-]*(-?\d+)/.exec(this.masuk); this.masuk = m ? this.masuk.slice(m[0].length) : ''; return m ? bungkus(+m[1], 'long') : 0; }
        case 'flush': this.T = 'void'; return 0;
      }
    }
    if (e.ty === 'Wire') {
      const w = this.kawat, h = this.hw; if (e.m !== 'begin' && e.m !== 'setClock' && !w.siap) h.catatan?.('Wire.begin() belum dipanggil di setup()');
      switch (e.m) {
        case 'begin': if (a.length > 1) { w.sda = this.pin(a[0], e.b); w.scl = this.pin(a[1], e.b); } w.siap = true; h.i2c?.(w.sda, w.scl); this.T = 'bool'; return 1;
        case 'setClock': this.T = 'void'; return 0;
        case 'beginTransmission': w.alamat = a[0] & 127; w.tx = []; this.T = 'void'; return 0;
        case 'write': this.T = 'byte'; if (!w.tx) { h.catatan?.('Wire.write() harus di antara beginTransmission() dan endTransmission()'); return 0; } if (w.tx.length >= this.O.bufI2c) return 0; w.tx.push(a[0] & 255); return 1;
        case 'endTransmission': { this.T = 'byte'; const q = w.tx || []; w.tx = null; this.us += 90 * (q.length + 1); return w.siap && h.i2cTulis?.(w.alamat, q) ? 0 : 2; }
        case 'requestFrom': { this.T = 'byte'; const n = Math.min(this.O.bufI2c, Math.max(0, a[1])), q = w.siap ? h.i2cBaca?.(a[0] & 127, n) : null; this.us += 90 * (n + 1); w.rx = q || []; return w.rx.length; }
        case 'available': this.T = 'int'; return w.rx.length;
        case 'read': this.T = 'int'; return w.rx.length ? w.rx.shift() : -1;
      }
    }
    const c = L[e.o];
    if (e.ty === 'LCD' || e.ty === 'LCDP') {
      const o = c.v; this.T = 'void';
      const tulis = s => { for (const h of s) { if (o.y < 2 && o.x < 40) o.isi[o.y] = o.isi[o.y].slice(0, o.x) + (h < ' ' ? '?' : h) + o.isi[o.y].slice(o.x + 1); o.x++; } this.us += s.length * 1000; };
      switch (e.m) {
        case 'init': case 'begin': o.siap = true; if (o.pin) for (const q of o.pin) this.hw.mode(q, 1, this.us); o.isi = [' '.repeat(40), ' '.repeat(40)]; o.x = o.y = 0; this.us += 50000; break;
        case 'clear': o.isi = [' '.repeat(40), ' '.repeat(40)]; o.x = o.y = 0; this.us += 2000; break;
        case 'home': o.x = o.y = 0; this.us += 2000; break;
        case 'backlight': o.lampu = true; break; case 'noBacklight': o.lampu = false; break;
        case 'setCursor': o.x = Math.max(0, a[0]); o.y = Math.max(0, a[1]); break;
        case 'print': tulis(t[0] === 'float' ? a[0].toFixed(a[1] ?? 2) : keTeks(a[0], t[0])); break;
        case 'write': tulis(String.fromCharCode(a[0] & 255)); break;
      }
      if (!o.siap) this.hw.catatan?.(`LCD belum dinyalakan. Panggil ${o.pin ? 'lcd.begin(16, 2)' : 'lcd.init()'} di setup()`); if (o.pin) this.hw.lcdP(o); else this.hw.lcd(o); return 0;
    }
    if (e.ty === 'Servo') {
      const s = c.v; this.T = 'int';
      switch (e.m) {
        case 'attach': s.pin = this.pin(a[0], e.b); s.lo = a[1] ?? 544; s.hi = a[2] ?? 2400; this.hw.servo(s.pin, s.us, this.us); return 0;
        case 'write': { const v = a[0] < 544 ? s.lo + Math.min(180, Math.max(0, a[0])) / 180 * (s.hi - s.lo) : a[0]; s.us = Math.min(s.hi ?? 2400, Math.max(s.lo ?? 544, v)) || 1500; if (s.pin >= 0) this.hw.servo(s.pin, s.us, this.us); return 0; }
        case 'writeMicroseconds': s.us = Math.min(s.hi ?? 2400, Math.max(s.lo ?? 544, a[0])); if (s.pin >= 0) this.hw.servo(s.pin, s.us, this.us); return 0;
        case 'read': return Math.round((s.us - (s.lo ?? 544)) / ((s.hi ?? 2400) - (s.lo ?? 544)) * 180);
        case 'attached': return s.pin >= 0 ? 1 : 0;
        case 'detach': if (s.pin >= 0) this.hw.servo(s.pin, 0, this.us); s.pin = -1; return 0;
      }
    }
    switch (e.m) {
      case 'length': this.T = 'uint'; return c.v.length; case 'toInt': this.T = 'long'; return parseInt(c.v, 10) || 0;
      case 'toFloat': this.T = 'float'; return Math.fround(parseFloat(c.v) || 0); case 'charAt': this.T = 'char'; return c.v.charCodeAt(a[0]) || 0;
    }
  }
}
root.Bahasa = { kompilasi, Mesin, Galat, OTAK };
})(typeof window !== 'undefined' ? window : globalThis);
