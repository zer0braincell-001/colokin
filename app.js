(function () {
'use strict';
const { T, INFO, KAT, WARNA_LED, label, lubang, Rangkaian, ldrOhm } = Rkt, { L, statBaru, catat, catatSeri, pasang, WARNA } = Materi, { kompilasi, Mesin } = Bahasa;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), koma = (n, d = 1) => n.toFixed(d).replace('.', ',');
const IK = { gelap:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.500 10.500z"/>', terang:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>', on:'<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', off:'<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>', miring:'<path d="M12 3l9 5-9 5-9-5zM3 8v8l9 5 9-5V8M12 13v8"/>', atas:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>', plus:'<path d="M12 5v14M5 12h14"/>', min:'<path d="M5 12h14"/>', penuh:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', kecil:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', ukuran:'<path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4"/>', batal:'<path d="M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12"/>' };
const ikon = (id, n) => { $(id).innerHTML = `<svg viewBox="0 0 24 24">${IK[n]}</svg>`; };
const KUNCI = 'colokin1', dasar = { id:'kedip', per:{}, lulus:[], mode:null, suara:false, cek:{}, mat:null };
let D = { ...dasar }; const ambil = x => { if (x && typeof x === 'object' && x.per) D = { ...dasar, ...x }; };
try { ambil(JSON.parse(localStorage.getItem(KUNCI))); } catch (e) { /* penyimpanan tidak tersedia */ }
let S, M = null, st = statBaru(), P, tab = 'langkah', alat = { j:'kabel' }, warnaKabel = 'K', awal = null, kaki1 = null, pilih = null, jalan = false, urung = [], galat = null, keluar = '', arah = null, tSimpan = 0, teksCek = '', lolos = [], pernah = [], catatanSet = new Set(), beda3d = true;

// ---- tema ----
const MEJA = { terang:{ meja:'#ffcf4d', alas:'#ffe08a', garis:'#8a6410' }, gelap:{ meja:'#1c1430', alas:'#3f3066', garis:'#cdbcf5', gelap:true } };
const mode = () => D.mode || document.documentElement.dataset.theme?.replace('dark', 'gelap').replace('light', 'terang') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'gelap' : 'terang');
function tema() { const m = mode(); if (document.documentElement.dataset.mode === m && siap3d) return; document.documentElement.dataset.mode = m; ikon('#tema', m === 'gelap' ? 'terang' : 'gelap'); $('#tema').setAttribute('aria-label', m === 'gelap' ? 'Pakai mode terang' : 'Pakai mode gelap'); if (siap3d) Panggung.setTema(MEJA[m]); }
let siap3d = false;
new MutationObserver(tema).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tema);
$('#tema').onclick = () => { D.mode = mode() === 'gelap' ? 'terang' : 'gelap'; tema(); simpan(); };

// ---- simpan ----
function simpan() { D.per[P.id] = { c:S.simpan(), k:$('#kode').value }; clearTimeout(tSimpan); tSimpan = setTimeout(() => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch (e) { /* abaikan */ } }, 250); }
window.claude?.hot?.snapshot?.(() => { D.per[P.id] = { c:S.simpan(), k:$('#kode').value }; return D; });

let tPesan = 0;
function pesan(t, salah) { const e = $('#pesan'); e.textContent = t; e.hidden = !t; e.className = salah ? 'salah' : ''; clearTimeout(tPesan); if (salah) tPesan = setTimeout(petunjuk, 5000); }
function petunjuk() {
  if (alat.j === 'kabel') pesan(awal ? `Dari ${label(awal)}. Klik titik tujuan` : 'Kabel: klik lubang asal, lalu lubang tujuan');
  else if (kaki1) pesan(`Klik lubang untuk ${KAT[alat.t].kaki[1]}`);
  else pesan(KAT[alat.t].bebas ? `${KAT[alat.t].n}: klik lubang untuk ${KAT[alat.t].kaki[0]}` : alat.t === 'esp' ? 'SuperMini: klik kolom untuk kaki 5V. USB menghadap kiri, dan papan ini menggantikan Uno' : alat.t === 'btn' || KAT[alat.t].dip ? `${KAT[alat.t].n}: klik lubang kiri, ia dipasang melintasi celah` : `${KAT[alat.t].n}: klik lubang untuk kaki paling kiri`);
}

// ---- pelajaran ----
function buka(id) {
  berhenti(); P = L.find(l => l.id === id) || L[1]; D.id = P.id; Rkt.aturPapan(400); S = new Rangkaian(); st = statBaru(); urung = []; pilih = awal = kaki1 = null; alat = { j:'kabel' }; keluar = ''; galat = null; pernah = []; catatanSet.clear();
  const s = D.per[P.id]; $('#kode').value = s ? s.k : P.kode; if (s) try { S.muat(s.c); } catch (e) { Rkt.aturPapan(400); S = new Rangkaian(); }
  S.cetak = t => { keluar = (keluar + t).slice(-6000); catatSeri(S, st, t); }; S.catatan = t => { if (!catatanSet.has(t)) { catatanSet.add(t); keluar += `[catatan] ${t}\n`; } };
  const no = L.indexOf(P) + 1; $('#judulAtas').textContent = P.id === 'bebas' ? P.j : `${no}. ${P.j}`; $('#maju').textContent = `${D.lulus.length} dari ${L.length - 1} selesai`;
  $('#daftar').hidden = true; $('#bukaDaftar').setAttribute('aria-expanded', 'false'); teksCek = ''; $('#isi').scrollTop = 0;
  sorot(); berubah(true); petunjuk(); tulisSeri(); if (siap3d) Panggung.arah('miring');
}
function daftar() { let g; $('#daftar').innerHTML = L.map((l, i) => `${l.grup !== g ? (g = l.grup, `<h3>${g || 'Tanpa langkah'}</h3>`) : ''}<button data-id="${l.id}" class="${l === P ? 'kini' : ''} ${D.lulus.includes(l.id) ? 'lulus' : ''}"><i class="f">${D.lulus.includes(l.id) ? '✓' : l.id === 'bebas' ? '∞' : i + 1}</i><span>${l.j}</span><small>${l.s}</small></button>`).join(''); }
$('#bukaDaftar').onclick = e => { const n = $('#daftar'); daftar(); n.hidden = !n.hidden; e.currentTarget.setAttribute('aria-expanded', String(!n.hidden)); };
$('#daftar').onclick = e => { const b = e.target.closest('button'); if (b) { simpan(); buka(b.dataset.id); } };
document.addEventListener('pointerdown', e => { if (!e.target.closest('#daftar,#bukaDaftar')) $('#daftar').hidden = true; });

// ---- perubahan rangkaian ----
const rekam = () => { urung.push(S.simpan()); if (urung.length > 40) urung.shift(); };
function berubah(awalan) { if (siap3d) { Panggung.gambar(S); tandai(); } beda3d = true; alam(); inspektur(); teksCek = ''; panel(); $('#batal').disabled = !urung.length; if (!awalan) simpan(); }
$('#batal').onclick = () => { const s = urung.pop(); if (s) { S.muat(s); pilih = awal = kaki1 = null; berubah(); petunjuk(); } };
function coba(r) { if (typeof r === 'string') { urung.pop(); pesan(r, true); return false; } return true; }
// kebiasaan merakit: GND hitam, 5V merah
const warnaUntuk = (a, b) => { if (!T.has(a) || !T.has(b)) return WARNA[warnaKabel]; const kena = n => S.sama(a, n) || S.sama(b, n); return kena('GND1') ? WARNA.H : kena('5V') || kena('3V3') ? WARNA.M : WARNA[warnaKabel]; };
function klikTitik(t) {
  if (alat.j === 'kabel') {
    if (!awal) { if (S.terisi(t)) return pesan(`Lubang ${label(t)} sudah terisi. Pakai lubang lain di jalur yang sama`, true); awal = t; pilih = null; inspektur(); }
    else { const a = awal; awal = null; if (a !== t) { rekam(); if (coba(S.kabel(a, t, warnaUntuk(a, t)))) berubah(); else { awal = a; tandai(); return; } } }
    tandai(); petunjuk(); return;
  }
  const t0 = alat.t, k = KAT[t0];
  if (T.get(t).j !== 'bb') return pesan('Komponen dipasang di lubang a sampai j breadboard', true);
  let h; if (k.bebas) { if (!kaki1) { if (S.terisi(t)) return pesan('Lubang itu sudah terisi', true); kaki1 = t; tandai(); petunjuk(); return; } h = [kaki1, t]; } else { h = lubang(t0, t); if (!h) return pesan('Tidak muat di sini. Geser ke kiri', true); }
  rekam(); const r = S.tambah(t0, h, alat.v); if (!coba(r)) return; kaki1 = null; pilih = r.id; alat = { j:'kabel' }; rak(); berubah(); petunjuk();
}
function tandai() { if (!siap3d) return; const t = arah, c = []; if (t && alat.j === 'part' && !KAT[alat.t].bebas) c.push(...(lubang(alat.t, t) || [])); Panggung.tandai({ jalur:t ? S.sejalur(t) : [], kini:t, awal:awal || kaki1, calon:c }, pilih); }

// ---- rak ----
const G = (d, x = '') => `<svg viewBox="0 0 34 30" fill="none" stroke="#231a33" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, KW = 'stroke="#9a97a3"';
const RAK = [
  ['kabel', 'Kabel', G('<path d="M6 23C6 4 28 26 28 8" stroke-width="7"/><path d="M6 23C6 4 28 26 28 8" stroke="#f2b705" stroke-width="3.500"/><rect x="3" y="20" width="6" height="8" rx="1" fill="#4a4658"/><rect x="25" y="2" width="6" height="8" rx="1" fill="#4a4658"/>')],
  ['res', 'Resistor', G(`<path d="M1 15h32" ${KW}/><rect x="7" y="9" width="20" height="12" rx="4" fill="#e9cf9c"/><path d="M12 9.500v11M16 9.500v11" stroke="#e5383b" stroke-width="2.500"/><path d="M20 9.500v11" stroke="#8a4b22" stroke-width="2.500"/>`)],
  ['led', 'LED', G(`<path d="M14 19v10M20 19v7" ${KW}/><path d="M10 17V10a7 7 0 0 1 14 0v7z" fill="#ff3b30"/><path d="M8 18h18"/>`)],
  ['btn', 'Tombol', G(`<path d="M8 8H3M8 22H3M26 8h5M26 22h5" ${KW}/><rect x="7" y="5" width="20" height="20" rx="2" fill="#6b657d"/><circle cx="17" cy="15" r="5.500" fill="#ff5a4e"/>`)],
  ['pot', 'Potensio', G(`<path d="M11 24v5M17 24v5M23 24v5" ${KW}/><rect x="6" y="15" width="22" height="10" rx="1" fill="#3a78c9"/><path d="M11 15V4h12v11z" fill="#f5f3ee"/><path d="M17 4v6" stroke="#ff5a4e"/>`)],
  ['ldr', 'LDR', G(`<path d="M13 21v8M21 21v8" ${KW}/><circle cx="17" cy="12" r="10" fill="#e8a33d"/><path d="M11 8h11v4H12v4h10" stroke="#8a4b22"/>`)],
  ['rgb', 'LED RGB', G(`<path d="M11 19v7M15 19v10M19 19v7M23 19v6" ${KW}/><path d="M10 17V10a7 7 0 0 1 14 0v7z" fill="#f3f0ff"/><path d="M13.500 13h.1" stroke="#e5383b" stroke-width="4"/><path d="M17 9h.1" stroke="#24a35a" stroke-width="4"/><path d="M20.500 13h.1" stroke="#2f7de1" stroke-width="4"/><path d="M8 18h18"/>`)],
  ['buz', 'Buzzer', G('<circle cx="17" cy="15" r="12" fill="#4a4658"/><circle cx="17" cy="15" r="3" fill="#0d0a14"/><path d="M8 11h4M10 9v4" stroke="#fff" stroke-width="1.500"/>')],
  ['tmp', 'TMP36', G(`<path d="M12 18v11M17 18v11M22 18v11" ${KW}/><path d="M8 18V6q9-6 18 0v12z" fill="#4a4658"/><path d="M13 11h8" stroke="#fff"/>`)],
  ['us', 'HC-SR04', G(`<path d="M12 23v6M15.500 23v6M19 23v6M22.500 23v6" ${KW}/><rect x="1" y="5" width="32" height="18" rx="1" fill="#2a78b8"/><circle cx="9" cy="14" r="6" fill="#d9dce2"/><circle cx="25" cy="14" r="6" fill="#d9dce2"/><circle cx="9" cy="14" r="2.500" fill="#4a4658"/><circle cx="25" cy="14" r="2.500" fill="#4a4658"/>`)],
  ['srv', 'Servo', G('<path d="M3 15h28v4H3z" fill="#3f7fe0"/><rect x="7" y="11" width="20" height="17" rx="1" fill="#3f7fe0"/><circle cx="21" cy="8" r="3.500" fill="#fff"/><path d="M21 8L8 4" stroke-width="5"/><path d="M21 8L8 4" stroke="#fff" stroke-width="2"/>')]];
RAK.push(
  ['skl', 'Saklar', G(`<path d="M10 20v8M17 20v8M24 20v8" ${KW}/><rect x="4" y="11" width="26" height="10" rx="1" fill="#cfd3da"/><path d="M8 4h6v7H8z" fill="#4a4658"/>`)],
  ['dio', 'Dioda', G(`<path d="M1 15h32" ${KW}/><rect x="8" y="9" width="18" height="12" rx="2" fill="#4a4658"/><path d="M22 9.500v11" stroke="#e6e7ec" stroke-width="3"/>`)],
  ['trn', 'Transistor', G(`<path d="M12 18v11M17 18v11M22 18v11" ${KW}/><path d="M8 18V6q9-6 18 0v12z" fill="#4a4658"/><path d="M13 9h8M13 13h8" stroke="#fff" stroke-width="1.500"/>`)],
  ['din', 'Dinamo', G('<path d="M20 15h8"/><rect x="4" y="7" width="17" height="16" rx="5" fill="#cfd3da"/><path d="M8 7.500v15" stroke="#2f7de1" stroke-width="3"/><path d="M29 4v22" stroke-width="5"/><path d="M29 4v22" stroke="#ff8a7a" stroke-width="2"/>')],
  ['ttm', 'Motor + roda', G('<rect x="1" y="8" width="16" height="9" rx="1" fill="#ffc81f"/><circle cx="21" cy="15" r="11.500" fill="#4a4658"/><circle cx="21" cy="15" r="6.500" fill="#ffd84a"/><path d="M21 9v12M16 12l10 6M26 12l-10 6" stroke-width="1.500"/>')],
  ['drv', 'L298N', G('<rect x="3" y="3" width="28" height="24" rx="1" fill="#c22f3a"/><path d="M11 6h12v9H11z" fill="#4a4658"/><path d="M14 6v9M17 6v9M20 6v9" stroke="#8d86a3" stroke-width="1.500"/><path d="M6 21h9v5H6zM3 9h4v8H3zM27 9h4v8h-4z" fill="#2f7de1" stroke-width="1.500"/>')],
  ['bat', 'Baterai', G('<rect x="2" y="3" width="28" height="11" rx="2" fill="#4a4658"/><rect x="2" y="16" width="28" height="11" rx="2" fill="#4a4658"/><path d="M22 3.500h7v10h-7zM3 16.500h7v10H3z" fill="#e8a33d"/>')],
  ['rly', 'Relay', G('<rect x="2" y="5" width="30" height="21" rx="1" fill="#2a62a8"/><rect x="13" y="8" width="15" height="15" fill="#2f7de1"/><path d="M6 10v10" stroke="#fff"/>')],
  ['pir', 'Gerak PIR', G(`<path d="M12 22v7M17 22v7M22 22v7" ${KW}/><rect x="3" y="17" width="28" height="6" fill="#24804a"/><path d="M7 17a10 10 0 0 1 20 0z" fill="#fdfcf8"/><path d="M12 13h10M17 8v9" stroke-width="1"/>`)],
  ['tcr', 'Sensor garis', G('<rect x="2" y="8" width="30" height="10" rx="1" fill="#2a62a8"/><rect x="22" y="10" width="8" height="6" fill="#4a4658"/><path d="M2 25h12" stroke="#fff" stroke-width="4"/><path d="M14 25h7" stroke-width="5"/><path d="M21 25h11" stroke="#fff" stroke-width="4"/>')],
  ['joy', 'Joystick', G('<rect x="4" y="16" width="26" height="11" rx="2" fill="#4a4658"/><path d="M17 16V9" stroke-width="4"/><ellipse cx="17" cy="7" rx="9" ry="4" fill="#6b657d"/>')],
  ['lcd', 'LCD I2C', G('<rect x="1" y="5" width="32" height="20" rx="1" fill="#24804a"/><rect x="4" y="9" width="26" height="12" fill="#2457d6"/><path d="M7 13h12M7 17h8" stroke="#fff" stroke-width="1.500"/>')]);
RAK.push(
  ['kap', 'Elko', G(`<path d="M13 20v9M20 20v7" ${KW}/><rect x="8" y="2" width="17" height="18" rx="2" fill="#2b4fa8"/><path d="M21 3v16" stroke="#e8ecf5" stroke-width="4"/>`)],
  ['mir', 'Miring', G(`<path d="M13 20v9M20 20v9" ${KW}/><rect x="9" y="3" width="15" height="17" rx="2" fill="#d9b24a"/><circle cx="16.500" cy="14" r="4" fill="#fff"/>`)],
  ['mos', 'MOSFET', G(`<path d="M11 19v10M17 19v10M23 19v10" ${KW}/><rect x="7" y="1" width="20" height="8" fill="#cfd3da"/><circle cx="17" cy="5" r="1.500" fill="#4a4658"/><rect x="7" y="8" width="20" height="12" fill="#4a4658"/>`)],
  ['opt', '4N35', G(`<path d="M10 4v22M17 4v22M24 4v22" ${KW}/><rect x="5" y="8" width="24" height="14" rx="1" fill="#f0ece0"/><circle cx="9.500" cy="18" r="1"/>`)],
  ['hbr', 'L293D', G(`<path d="M5 5v20M11 5v20M17 5v20M23 5v20M29 5v20" ${KW}/><rect x="1.500" y="9" width="31" height="12" rx="1" fill="#4a4658"/><circle cx="5.500" cy="17" r="1" stroke="#fff"/>`)],
  ['lcp', 'LCD paralel', G('<path d="M5 2v4M9 2v4M13 2v4M17 2v4M21 2v4" stroke="#c9992e"/><rect x="1" y="5" width="32" height="22" rx="1" fill="#24804a"/><rect x="4" y="11" width="26" height="12" fill="#2457d6"/><path d="M7 15h12M7 19h8" stroke="#fff" stroke-width="1.500"/>')]);
RAK.push(
  ['esp', 'ESP32', G(`<path d="M6 4v22M10 4v22M14 4v22M18 4v22M22 4v22M26 4v22" ${KW}/><rect x="2" y="7" width="29" height="16" rx="1" fill="#2b2833"/><rect x="0.500" y="10" width="8" height="10" rx="2" fill="#cfd3da"/><path d="M14 12h7v7h-7z" fill="#4a4658" stroke="#fff" stroke-width="1"/><path d="M26 11v8" stroke="#e5383b" stroke-width="4"/>`)],
  ['mpu', 'GY-521', G(`<path d="M6 22v7M10 22v7M14 22v7M18 22v7M22 22v7M26 22v7" ${KW}/><rect x="2" y="4" width="30" height="20" rx="1" fill="#2f7de1"/><rect x="12" y="10" width="9" height="8" fill="#2b2833"/><circle cx="6.500" cy="8.500" r="2" fill="#fff"/><circle cx="27.500" cy="8.500" r="2" fill="#fff"/>`)],
  ['lip', 'LiPo', G('<path d="M22 11h9M22 19h9" stroke-width="4"/><path d="M22 11h9" stroke="#e5383b" stroke-width="2"/><rect x="2" y="4" width="21" height="22" rx="2" fill="#cfd3da"/><path d="M18 4v22" stroke="#f2b705" stroke-width="5"/><path d="M6 12h7M6 17h5" stroke-width="1.500"/>')],
  ['tpc', 'TP4056', G('<rect x="4" y="2" width="26" height="24" rx="1" fill="#2a62a8"/><rect x="11" y="18" width="12" height="11" rx="2" fill="#cfd3da"/><path d="M12 9h9v5h-9z" fill="#2b2833"/><path d="M7.500 5.500h.1M13.500 5.500h.1M20.500 5.500h.1M26.500 5.500h.1" stroke="#dfe2e8" stroke-width="3.500"/>')]);
const KEL = { dasar:['Dasar', ['kabel', 'res', 'led', 'rgb', 'btn', 'pot', 'skl', 'buz', 'kap', 'dio']], sensor:['Sensor', ['kabel', 'ldr', 'tmp', 'us', 'pir', 'tcr', 'joy', 'mir', 'mpu']], otak:['ESP32 dan baterai', ['kabel', 'esp', 'mpu', 'lip', 'tpc', 'btn', 'skl']], chip:['Chip', ['kabel', 'trn', 'mos', 'opt', 'hbr']], modul:['Motor dan modul', ['kabel', 'din', 'ttm', 'srv', 'drv', 'bat', 'rly', 'lcd', 'lcp']], kit:['Kit resmi', ['kabel', 'res', 'led', 'rgb', 'btn', 'pot', 'ldr', 'tmp', 'mir', 'buz', 'din', 'srv', 'lcp', 'hbr', 'opt', 'mos', 'kap', 'dio', 'bat']] };
let kel = 'dasar';
const NW = { M:'merah', H:'hitam', K:'kuning', B:'biru', J:'hijau', O:'oranye', U:'ungu', P:'putih' };
let teksRak = '', perlu = new Set();
function rak() {
  $('#kel').innerHTML = Object.entries(KEL).map(([k, [n, q]]) => `<button data-k="${k}" aria-pressed="${kel === k}" class="${[...perlu].some(t => t !== 'kabel' && q.includes(t)) ? 'ada' : ''}">${n}</button>`).join('');
  const h = KEL[kel][1].map(t => RAK.find(r => r[0] === t)).map(([t, n, g]) => `<button data-t="${t}" class="${perlu.has(t) ? 'perlu' : ''}" aria-pressed="${t === 'kabel' ? alat.j === 'kabel' : alat.t === t}">${g}<span>${n}</span></button>`).join('');
  if (h !== teksRak && !seret) { const e = $('#rak'), x = e.scrollLeft, f = e.contains(document.activeElement) && document.activeElement.dataset.t; e.innerHTML = teksRak = h; e.scrollLeft = x; if (f) e.querySelector(`[data-t="${f}"]`).focus(); }
  $('#warna').hidden = alat.j !== 'kabel' || !!pilih; $('#warna').innerHTML = '<span>Warna kabel</span>' + Object.keys(NW).map(k => `<button data-w="${k}" style="--w:${WARNA[k]}" aria-label="Kabel ${NW[k]}" aria-pressed="${warnaKabel === k}"></button>`).join('');
}
// rangkaian contoh selalu disusun di papan 400 titik, terpisah dari meja pengguna
let simpanContoh = new Map();
function contoh(lk) { const k = P.id + lk.length; if (!simpanContoh.has(k)) { Rkt.aturPapan(400); const R = new Rangkaian(); R.no = 9000; lk.forEach(l => pasang(R, l.pasang)); Rkt.aturPapan(S.papan, S.putus); simpanContoh.set(k, R); } return simpanContoh.get(k); }
// tandai komponen yang dibutuhkan langkah sekarang
function tandaiPerlu() {
  const q = P.langkah[lolos.indexOf(false)], n = new Set();
  if (q && q.pasang) { const R = contoh(P.langkah.slice(0, lolos.indexOf(false) + 1)); const hit = (X, t) => X.parts.filter(p => p.t === t).length; for (const p of R.parts) if (hit(S, p.t) < hit(R, p.t)) n.add(p.t); if (!n.size) n.add('kabel'); }
  if ([...n].join() !== [...perlu].join()) { perlu = n; const b = [...n].filter(t => t !== 'kabel'); if (b.length && !b.some(t => KEL[kel][1].includes(t))) kel = Object.keys(KEL).find(k => KEL[k][1].includes(b[0])); rak(); }
}
function pakai(t) {
  kaki1 = null; pilih = null; inspektur();
  if (t === 'kabel') alat = { j:'kabel' }; else if (KAT[t].lepas) { rekam(); pilih = S.tambah(t).id; alat = { j:'kabel' }; berubah(); if (siap3d) { Panggung.arah('miring'); tandai(); } } else { alat = alat.t === t ? { j:'kabel' } : { j:'part', t }; awal = null; }
  rak(); tandai(); petunjuk();
}
// lubang untuk komponen yang dijatuhkan dengan sekali seret
const RENTANG = { res:4, led:1, ldr:2, dio:5, kap:1, mir:1 };
const lubangJatuh = (t, a) => { if (!a || T.get(a).j !== 'bb') return null; if (!KAT[t].bebas) return lubang(t, a); const b = a[0] + (+a.slice(1) + RENTANG[t]); return T.has(b) ? [a, b] : null; };
let seret = null, abaikan = false;
$('#rak').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== 'kabel' && e.button === 0) seret = { t:b.dataset.t, x:e.clientX, y:e.clientY, aktif:false }; abaikan = false; });
addEventListener('pointermove', e => {
  if (!seret) return; if (!seret.aktif) { if (Math.hypot(e.clientX - seret.x, e.clientY - seret.y) < 9) return; seret.aktif = true; pilih = awal = kaki1 = null; inspektur(); $('#hantu').innerHTML = RAK.find(r => r[0] === seret.t)[2]; }
  e.preventDefault(); const g = $('#hantu'); g.hidden = false; g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
  if (!siap3d) return; const r = $('#kv').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dalam = y < r.height && y > 0 && x > 0 && x < r.width; seret.dalam = dalam; seret.a = dalam ? Panggung.titikDi(x, y, 34) : null;
  const h = KAT[seret.t].lepas ? [] : lubangJatuh(seret.t, seret.a) || []; Panggung.tandai({ calon:h, kini:h[0], jalur:[] }); pesan(KAT[seret.t].lepas ? `Lepas di meja. ${KAT[seret.t].n} diletakkan di depan breadboard` : h.length ? `Lepas untuk memasang di ${h.join(', ')}` : 'Arahkan ke lubang breadboard');
}, { passive:false });
function lepas(e) { const q = seret; seret = null; if (!q) return; $('#hantu').hidden = true; if (!q.aktif) return; abaikan = true; setTimeout(() => { abaikan = false; }, 60);
  if (e.type === 'pointerup' && q.dalam) { if (KAT[q.t].lepas) { alat = { j:'kabel' }; pakai(q.t); return; } const h = lubangJatuh(q.t, q.a); if (!h) { tandai(); return pesan('Lepaskan di lubang a sampai j breadboard', true); } rekam(); const r = S.tambah(q.t, h); alat = { j:'kabel' }; if (coba(r)) { pilih = r.id; berubah(); petunjuk(); } } else petunjuk();
  rak(); tandai(); }
addEventListener('pointerup', lepas); addEventListener('pointercancel', lepas);
$('#rak').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !abaikan) pakai(b.dataset.t); });
$('#kel').onclick = e => { const b = e.target.closest('button'); if (b) { kel = b.dataset.k; $('#rak').scrollLeft = 0; rak(); } };
$('#warna').onclick = e => { const b = e.target.closest('button'); if (b) { warnaKabel = b.dataset.w; rak(); } };

// ---- inspektur ----
const ohm = v => v >= 1e6 ? v / 1e6 + ' MΩ' : v >= 1000 ? koma(v / 1000, v % 1000 ? 1 : 0) + ' kΩ' : v + ' Ω';
const cariId = id => S.parts.find(p => p.id === id) || S.wires.find(w => w.id === id);
function inspektur() {
  const e = $('#inspektur'), o = pilih && cariId(pilih); e.hidden = !o; $('#warna').hidden = !!o || alat.j !== 'kabel'; if (!o) return;
  if (o.a) { e.innerHTML = `<b class="f">Kabel</b><span>${label(o.a)} ke ${label(o.b)}</span><div class="brs"><button data-x="hapus">Hapus</button><button data-x="tutup">Tutup</button></div>`; return; }
  const k = KAT[o.t]; let s = `<b class="f">${k.n}</b><span id="ukur" class="st"></span>`;
  if (o.t === 'res') s += `<select id="nOhm" aria-label="Nilai resistor">${[100, 220, 330, 470, 560, 1000, 4700, 10000, 47000, 1000000, 10000000].map(v => `<option value="${v}" ${v === o.v.ohm ? 'selected' : ''}>${ohm(v)}</option>`).join('')}</select>`;
  if (o.t === 'led') s += `<select id="nWarna" aria-label="Warna LED">${Object.keys(WARNA_LED).map(v => `<option ${v === o.v.warna ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  const PIL = { bat:['jenis', 'Jenis baterai', Object.keys(Rkt.BAT), v => `${v}${v === 'Kotak 9 V' ? '' : ` (${koma(Rkt.BAT[v][0], Rkt.BAT[v][0] % 1 ? 1 : 0)} V)`}`], rly:['aktif', 'Relay aktif saat IN', ['HIGH', 'LOW'], v => `Aktif saat IN ${v}`], lcd:['alamat', 'Alamat I2C', ['0x27', '0x3F'], v => `Alamat ${v}`],
    btn:['tinggi', 'Tinggi tombol', ['5', '11'], v => `Tinggi ${v} mm`], lip:['mah', 'Kapasitas', ['300', '500', '1000', '2000'], v => `${v} mAh`], tpc:['rprog', 'Resistor Rprog', ['1.2', '2.4', '4.7', '10'], v => `Rprog ${v.replace('.', ',')} kΩ, cas ${Math.round(Rkt.arusCas(v) / 10) * 10} mA`] }[o.t];
  if (PIL) s += `<select id="nPil" data-v="${PIL[0]}" aria-label="${PIL[1]}">${PIL[2].map(v => `<option value="${v}" ${v === o.v[PIL[0]] ? 'selected' : ''}>${PIL[3](v)}</option>`).join('')}</select>`;
  s += `<div class="brs">${['led', 'tmp', 'rgb', 'us', 'buz', 'dio', 'trn', 'skl', 'kap', 'mos', 'mir', 'mpu'].includes(o.t) ? '<button data-x="balik">Balik</button>' : ''}<button data-x="hapus">Hapus</button><button data-x="tutup">Tutup</button></div>`; e.innerHTML = s; ukurPilih();
}
function nilai(o, H) {
  const mA = v => `${koma(v)} mA`;
  switch (o.t) {
    case 'led': return Math.abs(H.led[o.id] - H.puncak[o.id]) < 0.05 ? mA(H.led[o.id]) : `${mA(H.led[o.id])}, puncak ${mA(H.puncak[o.id])}`;
    case 'rgb': return ['M', 'H', 'B'].map((n, i) => `${n} ${koma(H.led[`${o.id}.${[0, 2, 3][i]}`])}`).join('  ') + ' mA';
    case 'srv': return `${Math.round(S.sudut[o.id] ?? 90)}°`;
    case 'din': case 'ttm': return `${Math.abs(S.rpm[o.id] || 0).toFixed(0)} rpm${S.rpm[o.id] < -1 ? ' mundur' : ''}, ${(Math.abs(H.motor[o.id]) * 1000).toFixed(0)} mA`;
    case 'kap': return `terisi ${koma(S.vcap[o.id] || 0, 2)} V`;
    case 'trn': case 'mos': return `puncak ${H.kol[o.id].toFixed(0)} mA`; case 'opt': return `puncak ${mA(H.kol[o.id])}`;
    case 'lcp': return `V0 ${koma(H.V(o.h[2]), 2)} V, lampu ${H.lampu[o.id].toFixed(0)} mA`;
    case 'bat': return `${koma(H.V(o.h[0]) - H.V(o.h[1]), 2)} V, puncak ${H.bat[o.id].toFixed(0)} mA`;
    case 'rly': return H.tarik[o.id] ? 'COM ke NO' : 'COM ke NC';
    case 'esp': return `5V ${koma(H.V('5V'), 2)} V, 3,3V ${koma(H.V('3V3'), 2)} V`;
    case 'lip': { const i = H.bat[o.id] || 0; return `${koma(H.V(o.h[0]) - H.V(o.h[1]), 2)} V, ${i < -1 ? `dicas ${(-i).toFixed(0)}` : `keluar ${Math.max(0, i).toFixed(0)}`} mA`; }
    case 'tpc': { const q = H.tp[o.id]; return q.putus ? 'proteksi memutus' : o.v.usb ? `mengisi ${q.cas.toFixed(0)} mA` : 'charger lepas'; }
    case 'mpu': { const a = S.gerakan(o).a; return ['X', 'Y', 'Z'].map((n, i) => `${n} ${koma(a[i], 2)}`).join('  ') + ' g'; }
    case 'res': return `${koma(Math.abs(H.V(o.h[0]) - H.V(o.h[1])), 2)} V di kedua ujung`;
    case 'btn': return o.v.tekan ? 'ditekan' : 'dilepas'; case 'mir': return o.v.miring ? 'miring' : 'tegak'; case 'pir': return S.pirAktif[o.id] ? 'ada gerakan' : 'sepi';
    case 'skl': return o.v.kanan ? 'ke kanan' : 'ke kiri'; case 'drv': case 'hbr': return `${koma(H.daya[o.id])} V masuk`;
    case 'buz': return S.bunyi() ? `${S.bunyi()} Hz` : 'diam'; case 'dio': return '';
  }
  return (ATUR[o.t] || []).map(a => a[6](o.v[a[1]])).join(', ');
}
function ukurPilih() { const o = pilih && cariId(pilih), u = $('#ukur'); if (!o || !u) return; const t = jalan && !o.a ? nilai(o, S.hasil()) : KAT[o.t].lepas ? '' : o.h.length > 4 ? `Kaki 1 di ${o.h[0]}` : o.h.map((h, i) => `${KAT[o.t].kaki[i]}: ${h}`).join(', '); if (u.textContent !== t) u.textContent = t; }
$('#inspektur').onclick = e => { const x = e.target.dataset.x; if (!x) return; const o = cariId(pilih); if (x === 'tutup') { pilih = null; inspektur(); tandai(); return; } rekam(); if (x === 'hapus') { S.hapus(pilih); pilih = null; } else { o.h.reverse(); S.ubah(); } berubah(); };
$('#inspektur').onchange = e => { const o = cariId(pilih); rekam(); if (e.target.id === 'nOhm') o.v.ohm = +e.target.value; else if (e.target.id === 'nPil') o.v[e.target.dataset.v] = e.target.value; else o.v.warna = e.target.value; S.ubah(); berubah(); };

// ---- lingkungan ----
const sama = v => v, pers = v => Math.round(v * 100) + '%';
const ATUR = {
  pot:[['Potensiometer', 'putar', 0, 100, v => v / 100, v => v * 100, pers]], ldr:[['Cahaya', 'lux', 0, 100, v => 10 ** (v / 25 - 1), v => (Math.log10(v) + 1) * 25, v => `${v < 10 ? koma(v) : Math.round(v)} lux`]],
  tmp:[['Suhu', 'suhu', -10, 100, sama, sama, v => v + ' °C']], us:[['Jarak benda', 'cm', 2, 420, sama, sama, v => v > 400 ? 'di luar jangkauan' : v + ' cm']],
  din:[['Tahan dinamo', 'beban', 0, 100, v => v / 100, v => v * 100, pers]], ttm:[['Tahan roda', 'beban', 0, 100, v => v / 100, v => v * 100, pers]],
  tcr:[['Permukaan', 'gelap', 0, 100, v => v / 100, v => v * 100, v => v > .5 ? 'hitam' : 'putih']], mpu:[['Dongak (ujung X)', 'dongak', -90, 90, sama, sama, v => v + '°'], ['Guling', 'guling', -90, 90, sama, sama, v => v + '°'], ['Arah putar', 'arah', -180, 180, sama, sama, v => v + '°']], lip:[['Isi LiPo', 'isi', 0, 100, v => v / 100, v => v * 100, pers]], joy:[['Joystick X', 'x', 0, 100, v => v / 100, v => v * 100, pers], ['Joystick Y', 'y', 0, 100, v => v / 100, v => v * 100, pers]] };
const GANTI = { skl:[['kanan', v => v ? 'Saklar: di kanan' : 'Saklar: di kiri']], esp:[['usb', v => v ? 'USB SuperMini: tercolok' : 'USB SuperMini: dicabut'], ['wifi', v => v ? 'Beban WiFi: puncak 335 mA' : 'Beban WiFi: mati']], tpc:[['usb', v => v ? 'Charger TP4056: tercolok' : 'Charger TP4056: dicabut']] };
const TAHAN = { btn:['Tahan tombol', 'tekan'], joy:['Tekan joystick', 'tekan'], pir:['Ada gerakan', 'gerak'], mir:['Miringkan', 'miring'] };
function alam() {
  const no = p => { const q = S.parts.filter(x => x.t === p.t); return q.length > 1 ? ' ' + (q.indexOf(p) + 1) : ''; };
  $('#alam').innerHTML = S.parts.map(p => (ATUR[p.t] || []).map(a => `<label for="s-${p.id}-${a[1]}">${a[0]}${no(p)}<b>${a[6](p.v[a[1]])}</b><input type="range" id="s-${p.id}-${a[1]}" data-p="${p.id}" data-a="${a[1]}" min="${a[2]}" max="${a[3]}" value="${a[5](p.v[a[1]])}"></label>`).join('') + (TAHAN[p.t] ? `<button data-btn="${p.id}">${TAHAN[p.t][0]}${no(p)}</button>` : '') + (GANTI[p.t] || []).map(([k, n]) => `<button data-skl="${p.id}" data-k="${k}" aria-pressed="${!!p.v[k]}">${n(p.v[k])}${no(p)}</button>`).join('')).join('') || `<span class="st">${jalan ? 'Program sedang berjalan.' : S.parts.length ? 'Siap dijalankan.' : 'Papan masih kosong.'}</span>`;
}
$('#alam').oninput = e => { const d = e.target.dataset, p = cariId(d.p), a = ATUR[p.t].find(q => q[1] === d.a); p.v[a[1]] = a[4](+e.target.value); S.kotor = true; e.target.previousElementSibling.textContent = a[6](p.v[a[1]]); beda3d = true; simpan(); };
$('#alam').addEventListener('click', e => { const k = e.target.dataset.skl; if (k) { const p = cariId(k), n = e.target.dataset.k; p.v[n] = !p.v[n]; alam(); $(`#alam [data-skl="${k}"][data-k="${n}"]`)?.focus(); S.kotor = true; if (p.t !== 'skl') { jejak.clear(); teksCek = ''; } beda3d = true; simpan(); } });
let ditahan = null; const tekan = (id, v) => { const p = cariId(id); if (p.t === 'btn') S.tekan(id, v, M ? M.us : 0); else { p.v[TAHAN[p.t][1]] = v; S.kotor = true; } ditahan = v ? id : null; beda3d = true; };
$('#alam').addEventListener('pointerdown', e => { const b = e.target.dataset.btn; if (b) tekan(b, true); });
$('#alam').addEventListener('keydown', e => { const b = e.target.dataset.btn; if (b && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tekan(b, true); } });
$('#alam').addEventListener('keyup', () => ditahan && tekan(ditahan, false));
addEventListener('pointerup', () => ditahan && tekan(ditahan, false)); addEventListener('pointercancel', () => ditahan && tekan(ditahan, false));

// ---- editor ----
const KT = /\b(void|int|long|unsigned|float|double|bool|boolean|char|byte|const|static|String|Servo|if|else|for|while|do|switch|case|default|break|continue|return|sizeof|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|INPUT_PULLDOWN|LED_BUILTIN|int16_t|uint16_t|uint8_t|int32_t|uint32_t|Wire|Serial|LiquidCrystal_I2C|LiquidCrystal|A[0-5])\b/, POLA = new RegExp(`(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|^\\s*#[^\\n]*)|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\\b\\d[\\w.]*)|${KT.source}|\\b([a-zA-Z_]\\w*)(?=\\s*\\()`, 'gm');
function sorot() { const v = $('#kode').value; let o = '', i = 0; for (const m of v.matchAll(POLA)) { o += esc(v.slice(i, m.index)) + `<span class="${m[1] ? 'ko' : m[2] ? 'kn' : m[3] ? 'kt' : 'kk'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } $('#ed pre').innerHTML = o + esc(v.slice(i)) + '\n'; $('#ed .ln').textContent = v.split('\n').map((_, i) => i + 1).join('\n'); const b = $('#ed .bl'); b.hidden = !galat?.baris; if (galat?.baris) b.style.top = `calc(12px + ${(galat.baris - 1) * 1.55}em)`; const g = $('#galat'); g.hidden = !galat; if (galat) g.textContent = galat.baris ? `Baris ${galat.baris}: ${galat.message}` : galat.message; }
$('#kode').oninput = () => { galat = null; sorot(); simpan(); if (jalan) $('#jalan').textContent = 'Unggah ulang'; };
$('#kode').onkeydown = e => { const t = e.target; if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); t.setRangeText('  ', t.selectionStart, t.selectionEnd, 'end'); t.oninput(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); mulai(); } else if (e.key === 'Enter') { const b = t.value.slice(0, t.selectionStart).split('\n').pop(), s = /^\s*/.exec(b)[0] + (/\{\s*$/.test(b) ? '  ' : ''); if (s) { e.preventDefault(); t.setRangeText('\n' + s, t.selectionStart, t.selectionEnd, 'end'); t.oninput(); } } };
async function salin(teks, b) { const a = b.textContent; try { await navigator.clipboard.writeText(teks); b.textContent = 'Tersalin'; } catch (e) { b.textContent = 'Gagal menyalin'; } setTimeout(() => { b.textContent = a; }, 1600); }
$('#salin').onclick = e => salin($('#kode').value, e.currentTarget);
let sebelumContoh = null; $('#ulang').onclick = e => { const k = $('#kode'), b = e.currentTarget; if (sebelumContoh != null) { k.value = sebelumContoh; sebelumContoh = null; b.textContent = 'Contoh awal'; } else if (k.value !== P.kode) { sebelumContoh = k.value; k.value = P.kode; b.textContent = 'Kembalikan'; setTimeout(() => { sebelumContoh = null; b.textContent = 'Contoh awal'; }, 8000); } galat = null; sorot(); simpan(); };

// ---- simulasi ----
// peringatan yang pernah muncul tetap ditampilkan sampai rangkaian diubah atau program diulang
let jejak = new Map(), versiJejak = -1;
function peringatan() { if (versiJejak !== S.versi) { jejak.clear(); versiJejak = S.versi; } const n = S.periksa(jalan ? S.hasil() : null); if (!jalan) return n.concat([...jejak.values()].filter(x => !n.some(y => y.k === x.k))); for (const x of n) { const q = jejak.get(x.k + (x.id || '')); if (!q || x.lv >= q.lv) jejak.set(x.k + (x.id || ''), x); } return [...jejak.values()].sort((a, b) => b.lv - a.lv); }
let au = null, osc = null, vol = null;
$('#suara').onclick = () => { D.suara = !D.suara; suara(); simpan(); };
function suara() { ikon('#suara', D.suara ? 'on' : 'off'); $('#suara').setAttribute('aria-pressed', String(!!D.suara)); $('#suara').setAttribute('aria-label', D.suara ? 'Matikan suara' : 'Nyalakan suara'); if (D.suara && !au) try { au = new (window.AudioContext || window.webkitAudioContext)(); osc = au.createOscillator(); osc.type = 'square'; vol = au.createGain(); vol.gain.value = 0; osc.connect(vol).connect(au.destination); osc.start(); } catch (e) { au = null; } if (au && D.suara) au.resume(); }
function bunyi(f) { if (!au) return; vol.gain.setTargetAtTime(D.suara && f ? .05 : 0, au.currentTime, .004); if (f) osc.frequency.setTargetAtTime(f, au.currentTime, .002); }
function mulai() {
  galat = null; keluar = ''; catatanSet.clear(); if (P.otak && S.otak !== P.otak) { gantiTab('langkah'); return pesan('Pelajaran ini memakai SuperMini. Pasang dulu di breadboard', true); } if (!S.hidup()) return pesan('SuperMini tidak mendapat daya. Colok USB atau baterainya', true); let p; try { p = kompilasi($('#kode').value, S.otak); } catch (e) { galat = e; berhenti(); sorot(); if (penuh) pesan($('#galat').textContent, true); else if (matchMedia('(max-width:760px)').matches) gantiTab('kode'); return; }
  sorot(); S.mulaiUlang(); jejak.clear(); S.laju = 0; const lihat = st.lihat; st = statBaru(); st.lihat = lihat; M = new Mesin(p, S); jalan = true; terakhir = 0; lebih5 = 0; $('#jalan').textContent = 'Berhenti'; if (D.suara) suara(); alam(); tulisSeri();
}
function berhenti() { jalan = false; M = null; if (S) S.mulaiUlang(); bunyi(0); $('#jalan').textContent = 'Jalankan'; $('#jam').textContent = '0,0 s'; beda3d = true; if (S) alam(); }
$('#jalan').onclick = () => { if (jalan && $('#jalan').textContent === 'Berhenti') { berhenti(); teksCek = ''; panel(); } else mulai(); };
function tulisSeri() { const e = $('#keluar'), bawah = e.scrollHeight - e.scrollTop - e.clientHeight < 40; if (e.textContent !== keluar) { e.textContent = keluar; if (bawah) e.scrollTop = e.scrollHeight; } const l = S.laju ? `${S.laju} baud` : ''; if ($('#laju').textContent !== l) $('#laju').textContent = l; }
$('#fSeri').onsubmit = e => { e.preventDefault(); const k = $('#kirim'); if (M && k.value) M.masuk = (M.masuk + k.value + '\n').slice(0, 64); else if (!M) { keluar += '[catatan] Jalankan sketch dulu\n'; tulisSeri(); } k.value = ''; };
let terakhir = 0, tPanel = 0, lebih5 = 0;
function putar(now) {
  gambarLayar();
  requestAnimationFrame(putar);
  if (jalan && M) {
    const dt = Math.min(50, terakhir ? now - terakhir : 16) * 1000; terakhir = now;
    try { const u0 = M.us; M.langkah(dt); S.waktu(M.us, M.us - u0); catat(S, st, M.us); } catch (e) { galat = e; if (!(e instanceof Bahasa.Galat)) console.error(e); berhenti(); sorot(); if (penuh) pesan($('#galat').textContent, true); }
    if (jalan && !S.hidup()) { berhenti(); pesan('SuperMini mati karena dayanya hilang atau tegangannya turun', true); }
    if (jalan) { const pr = peringatan(); const lebih = Math.abs(S.hasil().pinMaks['5V']) > 500; lebih5 = lebih ? lebih5 + dt : 0;
      if (S.usbKeLipo()) { berhenti(); pesan('Dihentikan: USB 5 V masuk langsung ke LiPo. Cabut USB SuperMini dulu', true); } else if (pr.some(x => /korsleting/i.test(x.k)) || lebih5 > 1e6) { const k = lebih5 > 1e6 ? 'Sekering USB putus karena beban 5V terlalu besar. Lihat tab Cek' : 'Korsleting. Papan dimatikan, lihat tab Cek'; berhenti(); pesan(k, true); } if (jalan) bunyi(S.bunyi()); beda3d = true; }
  } else terakhir = 0;
  if (now - tPanel > 200) { tPanel = now; if (jalan) { $('#jam').textContent = koma(M.us / 1e6) + ' s' + (M.pelan ? ', lambat' : ''); tulisSeri(); ukurPilih(); if (arah) tip(arah); } panel(); statistik(); }
  if (beda3d && siap3d) { beda3d = false; Panggung.segar(S, jalan ? S.hasil() : null, jalan); }
}

// ---- panel kiri ----
const TAB = [['langkah', 'Langkah'], ['kode', 'Kode'], ['cek', 'Cek'], ['rakit', 'Rakit asli'], ['data', 'Data']];
function gantiTab(t) { tab = t; document.body.dataset.tab = t; teksCek = ''; $('#isi').scrollTop = 0; panel(); }
$('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) gantiTab(b.dataset.t); };
addEventListener('resize', () => { if (tab === 'kode' && innerWidth > 760) gantiTab('langkah'); });
// ---- Layar uji: titik digerakkan oleh paket dari program, bukan oleh seretan ----
const kotakLayar = document.createElement('div'); kotakLayar.innerHTML = '<div class="lbl2"><b class="f">Layar uji</b><span id="kenaLayar"></span></div><canvas id="layarUji" role="img" aria-label="Layar uji arah tongkat. Seret untuk mengayun tongkat, atau pakai penggeser Guling dan Arah putar."></canvas>';
const kanvasL = kotakLayar.querySelector('canvas'), kenaL = kotakLayar.querySelector('#kenaLayar'); let seretL = null, tandaL = '';
function geserImu(k, v, lo, hi) { const p = S.parts.find(q => q.t === 'mpu'); if (!p) return; p.v[k] = Math.max(lo, Math.min(hi, p.v[k] + v)); const e = $(`#alam [data-p="${p.id}"][data-a="${k}"]`); if (e) { e.value = p.v[k]; e.previousElementSibling.textContent = Math.round(p.v[k]) + '°'; } }
kanvasL.addEventListener('pointerdown', e => { e.preventDefault(); seretL = { id:e.pointerId, x:e.clientX, y:e.clientY, jauh:0 }; });
addEventListener('pointermove', e => { if (!seretL || e.pointerId !== seretL.id) return; const g = Materi.LAYAR.ayun / kanvasL.clientWidth || 0.1, dx = e.clientX - seretL.x, dy = e.clientY - seretL.y; seretL.x = e.clientX; seretL.y = e.clientY; seretL.jauh += Math.hypot(dx, dy); if (seretL.jauh > 40 && st.layar && jalan) st.layar.seret = 1; geserImu('arah', -dx * g, -180, 180); geserImu('guling', dy * g, -90, 90); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (seretL?.id === e.pointerId) seretL = null; });
function gambarLayar() {
  if (!P.layar || !kanvasL.isConnected || !kanvasL.clientWidth) return; const a = st.layar, tanda = [kanvasL.clientWidth, document.documentElement.dataset.mode, jalan, a && a.t, a && a.kena].join(); if (tanda === tandaL) return; tandaL = tanda;
  const { w, h, r, batu } = Materi.LAYAR, dpr = Math.min(2, devicePixelRatio || 1), lb = kanvasL.clientWidth, sk = lb * dpr / w; kanvasL.width = lb * dpr; kanvasL.height = Math.round(h * sk);
  const x = kanvasL.getContext('2d'), W = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); x.scale(sk, sk); x.lineJoin = x.lineCap = 'round'; x.fillStyle = '#231a4a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3d3170'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  const n = a ? a.kena : 0, bt = (bx, by, k) => { x.beginPath(); [0, 1, 2, 3, 4, 5, 6].forEach(i => { const q = i * Math.PI * 2 / 7 + n, j = r * (i % 2 ? .82 : 1.05) * k; x[i ? 'lineTo' : 'moveTo'](bx + Math.cos(q) * j, by + Math.sin(q) * j); }); x.closePath(); x.fillStyle = '#ffcf4d'; x.fill(); x.strokeStyle = '#0c0716'; x.lineWidth = 3; x.stroke(); };
  if (a) { const [bx, by] = batu[n % batu.length]; bt(bx, by, 1); if (a.pecah && a.ts - a.pecah.ts < 400) { const u = (a.ts - a.pecah.ts) / 400; x.strokeStyle = '#ffcf4d'; x.lineWidth = 4 * (1 - u) + .5; for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; x.beginPath(); x.moveTo(a.pecah.x + Math.cos(q) * (10 + 22 * u), a.pecah.y + Math.sin(q) * (10 + 22 * u)); x.lineTo(a.pecah.x + Math.cos(q) * (16 + 34 * u), a.pecah.y + Math.sin(q) * (16 + 34 * u)); x.stroke(); } }
    for (let i = 1; i < a.jejak.length; i++) { x.strokeStyle = '#ff6a5c'; x.globalAlpha = i / a.jejak.length; x.lineWidth = 1 + 6 * i / a.jejak.length; x.beginPath(); x.moveTo(...a.jejak[i - 1]); x.lineTo(...a.jejak[i]); x.stroke(); } x.globalAlpha = 1; x.beginPath(); x.arc(a.x, a.y, 7, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#0c0716'; x.lineWidth = 3; x.stroke(); }
  if (!jalan || !a) { x.fillStyle = '#0c0716b0'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 17px Fredoka, system-ui, sans-serif'; x.fillText(jalan ? 'Menunggu paket. Jangan digerakkan' : 'Jalankan untuk menyalakan layar', w / 2, h / 2 + 6); }
  kenaL.textContent = `${n} batu terbelah`;
}
let teksTab = '';
function panel() {
  const pr = peringatan(), n = pr.length;
  const tb = TAB.map(([k, j]) => `<button class="tab ${k === 'kode' ? 'hanya-k' : ''}" role="tab" data-t="${k}" aria-selected="${tab === k}">${j}${k === 'cek' && n ? `<em>${n}</em>` : ''}</button>`).join(''); if (tb !== teksTab) { const f = document.activeElement?.dataset?.t, x = $('.tabs').scrollLeft; $('.tabs').innerHTML = teksTab = tb; $('.tabs').scrollLeft = x; if (f) $(`.tab[data-t="${f}"]`)?.focus(); }
  lolos = P.langkah.map((q, i) => { let ok = false; try { ok = !!q.cek(S, st); } catch (e) { ok = false; } if (ok && !q.pasang) pernah[i] = true; return q.pasang ? ok : ok || !!pernah[i]; });
  tandaiPerlu();
  if (P.langkah.length && lolos.every(Boolean) && !D.lulus.includes(P.id)) { D.lulus.push(P.id); $('#maju').textContent = `${D.lulus.length} dari ${L.length - 1} selesai`; simpan(); }
  const h = ({ langkah:pLangkah, cek:() => pCek(pr), rakit:pRakit, data:pData, kode:() => '' })[tab](); if (h === teksCek) return; if (document.activeElement?.closest?.('#sambung') && teksCek) return; teksCek = h; const y = $('#isi').scrollTop; $('#isi').innerHTML = h; $('#wadahLayar')?.append(kotakLayar); $('#isi').scrollTop = y;
}
function pLangkah() {
  const i = lolos.indexOf(false); const nx = L[L.indexOf(P) + 1];
  return `<h2>${P.j}</h2><p>${P.d}</p>${P.layar ? '<div id="wadahLayar"></div>' : ''}<ol class="lk">${P.langkah.map((q, k) => `<li class="${lolos[k] ? 'ok' : k === i ? 'kini' : ''}"><i>${lolos[k] ? '✓' : k + 1}</i><span>${q.t}</span>${k === i && q.pasang ? `<button data-bantu="${k}">Tunjukkan caranya</button>` : ''}</li>`).join('')}</ol>${P.langkah.length && i < 0 ? `<div id="lulus"><b class="f">Rangkaian dan program lolos</b><p>Lanjutkan ke tab Rakit asli untuk membuatnya dengan komponen sungguhan.</p>${nx ? `<button data-buka="${nx.id}">Lanjut: ${nx.j}</button>` : ''}</div>` : ''}${S.parts.length || S.wires.length ? '<p><button data-kosong>Kosongkan meja</button></p>' : ''}`;
}
function pCek(pr) { return `<h2>Pemeriksaan rangkaian</h2>${pr.map(x => `<div class="awas l${x.lv}"><b>${x.k}</b>${x.s}</div>`).join('') || `<p>${S.parts.length ? 'Tidak ada masalah yang terdeteksi' : 'Belum ada komponen'}${jalan || !S.parts.length ? '.' : '. Arus pin baru bisa dihitung saat program berjalan.'}</p>`}<h3>Sambungkan dengan mengetik</h3><p>Tulis nama titik seperti D8, A0, 5V, GND3, j10, atau T-1 (rel atas minus) dan B+1 (rel bawah plus).</p><form id="sambung"><input id="dari" aria-label="Dari titik" placeholder="D8" autocomplete="off"><input id="ke" aria-label="Ke titik" placeholder="j10" autocomplete="off"><button>Pasang</button></form>`; }
const warnaNama = w => NW[Object.keys(WARNA).find(k => WARNA[k] === w)] || '';
const titik = t => /^GND\d/.test(t) ? 'GND' : /^D\d/.test(t) ? 'pin ' + t.slice(1) : /^[TB][+-]/.test(t) || t.includes('.') ? label(t) : t;
// ujung kabel mengikuti barang aslinya: modul berkaki pin butuh ujung female, pad TP4056 dan terminal motor disolder
const BERPIN = { pir:1, tcr:1, joy:1, lcd:1, rly:['VCC', 'GND', 'IN'], drv:['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'] };
function jenisKabel(w) { const u = [w.a, w.b].filter(t => t.includes('.')).map(t => { const [p, k] = t.split('.'), n = p.replace(/\d+$/, ''), q = BERPIN[n]; return n === 'tpc' ? 'solder' : q === 1 || q?.includes?.(k) ? 'female' : 'biasa'; }); return u.includes('solder') ? 'Kabel kecil untuk disolder ke pad TP4056' : u.filter(x => x === 'female').length === 2 ? 'Kabel jumper female–female' : u.includes('female') ? 'Kabel jumper male–female' : 'Kabel jumper male–male'; }
function belanja() {
  const acuan = P.langkah.length ? contoh(P.langkah) : S, m = new Map(), t = (n, k = 1) => m.set(n, (m.get(n) || 0) + k);
  if (acuan.esp) t('Kabel USB-C (data)'); else { t('Uno R3 atau papan kompatibel'); t('Kabel USB A ke B (data)'); } if (acuan.parts.length) t(`Breadboard ${S.papan} titik${S.papan === '830' && S.putus ? ' (rel terputus di tengah)' : ''}`); for (const w of acuan.wires) t(jenisKabel(w));
  for (const p of acuan.parts) t(KAT[p.t].beli ? KAT[p.t].beli : p.t === 'bat' ? { '4 x AA':'Dudukan 4 x AA + baterai', '6 x AA':'Dudukan 6 x AA + baterai', '2 x 18650':'Dudukan 2 x 18650 + sel berpelindung + charger', 'Kotak 9 V':'Baterai kotak 9 V + klip' }[p.v.jenis] : p.t === 'led' ? `LED 5 mm ${p.v.warna}` : p.t === 'res' ? `Resistor ${ohm(p.v.ohm)} ¼ W` : { btn:`Tombol tactile 6×6×${p.v.tinggi || 5} mm 4 kaki`, lip:`LiPo 3,7 V ${p.v.mah} mAh dengan papan proteksi`, pot:'Potensiometer 10 kΩ kaki 2,5 mm', ldr:'LDR GL5528', buz:'Buzzer pasif 5 V', tmp:'Sensor suhu TMP36', rgb:'LED RGB 5 mm katoda bersama', us:'Sensor ultrasonik HC-SR04', srv:'Servo SG90' }[p.t]); return [...m];
}
const CEKLIS = ['USB sudah dicabut sebelum memasang atau memindah kabel', '5V dan GND tidak saling tersambung (uji kontinuitas dengan multimeter)', 'Setiap LED punya resistor sendiri', 'Arah LED, sensor, dan servo sudah dicocokkan dengan tulisan di barangnya', 'Semua GND menjadi satu'], CEKLIS_C3 = ['USB dan baterai sudah dilepas sebelum memindah kabel', 'Posisi SuperMini cocok dengan tulisan 5V, G, dan 3.3 di papannya', '5V, 3.3, dan G tidak saling tersambung (uji kontinuitas dengan multimeter)', 'Tidak ada sinyal 5 V yang masuk ke GPIO', 'Bila memakai LiPo: merah ke B+, dan arus cas sesuai datasheet sel'];
function pRakit() {
  const c = D.cek[P.id] || []; return `<h2>Rakit yang asli</h2><h3>Daftar belanja</h3><table>${belanja().map(([n, k]) => `<tr><td>${n}</td><td>${k}</td></tr>`).join('')}</table><p><button data-salin="belanja">Salin daftar</button></p>
<h3>Tabel sambungan di mejamu</h3>${S.parts.length || S.wires.length ? `<table class="kab">${S.parts.filter(p => !KAT[p.t].lepas).map(p => `<tr><td>${KAT[p.t].n}${p.t === 'res' ? ` ${ohm(p.v.ohm)}` : p.t === 'led' ? ` ${p.v.warna}` : ''}</td><td>${p.t === 'btn' ? p.h.join(', ') : p.h.map((h, i) => `${KAT[p.t].kaki[i]} di ${h}`).join('<br>')}</td></tr>`).join('')}${S.wires.map(w => `<tr><td><i style="background:${w.w}"></i> kabel ${warnaNama(w.w)}</td><td>${titik(w.a)} ke ${titik(w.b)}</td></tr>`).join('')}</table>` : '<p>Pasang rangkaiannya dulu, nanti tabelnya muncul di sini.</p>'}
<h3>Sebelum mencolok USB</h3>${(P.otak === 'c3' || S.esp ? CEKLIS_C3 : CEKLIS).map((t, i) => `<label class="cek"><input type="checkbox" id="ck${i}" data-ck="${i}" ${c[i] ? 'checked' : ''}><span>${t}</span></label>`).join('')}<h3>Yang sering berbeda di dunia nyata</h3><ul>${P.nyata.map(t => `<li>${t}</li>`).join('')}</ul>`;
}
function pData() { const N = { datasheet:'Dari datasheet atau manual', penjual:'Dari halaman penjual', umum:'Pengetahuan umum, belum dicek ke sumber resmi' }; return `<h2>Data komponen</h2><p>Angka yang dipakai simulator, beserta asalnya.</p>${window.PromptDasar ? '<div class="awas"><b>Part yang kamu cari belum ada?</b>Salin prompt dasar ke chat Claude baru, lalu ceritakan proyekmu. Claude menambahkan part-nya ke repo Colokin.<p style="margin-top:8px"><button data-salin="prompt">Salin prompt</button></p></div>' : ''}${DataNyata.map(([n, s, u, d], i) => `<details ${i ? '' : 'open'}><summary>${n}</summary><ul>${d.map(x => `<li>${x}</li>`).join('')}</ul><span class="st">${N[s]}${u ? `. <a href="${u}">Buka sumber</a>` : ''}</span></details>`).join('')}<h3>Yang disederhanakan</h3><ul>${Batasan.map(t => `<li>${t}</li>`).join('')}</ul>`; }
$('#isi').addEventListener('click', e => { const d = e.target.dataset;
  if (d.bantu) { rekam(); const r = pasang(S, P.langkah[d.bantu].pasang); berubah(); if (r) pesan(`${r}. Kosongkan meja bila posisinya bentrok`, true); }
  if (d.buka) { simpan(); buka(d.buka); } if ('kosong' in d) { rekam(); S.parts = []; S.wires = []; S.ubah(); pilih = awal = null; berubah(); pesan('Dikosongkan. Tombol urungkan bisa mengembalikannya'); }
  if (d.salin === 'prompt') salin(window.PromptDasar, e.target); else if (d.salin) salin(belanja().map(([n, k]) => `${k}x ${n}`).join('\n'), e.target); });
$('#isi').addEventListener('change', e => { const i = e.target.dataset.ck; if (i != null) { (D.cek[P.id] ||= [])[i] = e.target.checked; teksCek = ''; simpan(); } });
$('#isi').addEventListener('submit', e => { e.preventDefault(); const nm = v => { v = v.trim(); if (/^\d{1,2}$/.test(v)) return 'D' + v; if (/^gnd$/i.test(v)) return ['GND3', 'GND2', 'GND1'].find(t => !S.terisi(t)) || 'GND3'; return [...T.keys()].find(k => k.toLowerCase() === v.toLowerCase()) || v; }; rekam(); if (coba(S.kabel(nm($('#dari').value), nm($('#ke').value), warnaUntuk(nm($('#dari').value), nm($('#ke').value))))) { document.activeElement.blur(); berubah(); pesan('Kabel terpasang'); } });

// ---- 3D ----
function tip(t, x, y) { const e = $('#tip'); if (!t) { e.hidden = true; return; } if (x == null) { [x, y] = Panggung.layar(t); } const j = T.get(t).j; let s = `<b>${j === 'bb' ? t : label(t)}</b>`; if (INFO[t]) s += `<br>${INFO[t]}`; else if (/^D/.test(t) && Rkt.PWM.has(+t.slice(1))) s += '<br>Digital, bisa PWM'; else if (/^A\d/.test(t)) s += '<br>Masukan analog, bisa juga digital'; else if (j === 'bb') { const q = S.kakiOtak(t); s += `<br>satu jalur dengan ${T.get(t).jalur}`; if (q) s += `<br>tersambung ke kaki ${/^\d+( |$)/.test(q) ? 'GPIO' + q : q}`; } if (jalan) { const H = S.hasil(); s += `<br>${H.apung(t) ? 'mengambang, tidak tersambung' : koma(H.V(t), 2) + ' V'}`; } e.innerHTML = s; e.hidden = false; const w = $('#meja').clientWidth; e.style.left = Math.min(x + 16, w - e.offsetWidth - 8) + 'px'; e.style.top = Math.max(8, y - e.offsetHeight - 14) + 'px'; }
const c = Panggung.cb;
c.lewat = (t, b, x, y) => { if (t !== arah) { arah = t; if (t && T.get(t).j === 'uno') st.lihat.add(t); tandai(); } $('#kv').style.cursor = t ? 'crosshair' : b ? 'pointer' : 'grab'; tip(t, x, y); };
c.turun = (b, t) => { const p = b && !t && S.parts.find(q => q.id === b); if (p && p.t === 'btn' && jalan) tekan(p.id, true); };
c.naik = () => ditahan && tekan(ditahan, false);
c.klik = (t, b) => { const p = b && cariId(b); if (t && (awal || kaki1 || alat.j === 'part')) { arah = t; klikTitik(t); return; } if (p && !(t && !S.terisi(t) && !p.a && p.t !== 'us' && p.t !== 'pot' && p.t !== 'mpu' && p.t !== 'esp' && !KAT[p.t].lepas)) { if (p.t === 'btn' && jalan) return; pilih = b; awal = null; inspektur(); tandai(); petunjuk(); return; } if (t) { if (T.get(t).j === 'uno') st.lihat.add(t); arah = t; tip(t); klikTitik(t); return; } pilih = awal = kaki1 = null; inspektur(); tandai(); petunjuk(); };
addEventListener('keydown', e => { if (e.target.closest('textarea,input,select')) return; if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#jalan').click(); } if (e.key === 'Escape') { const kosongEsc = !!(awal || kaki1 || pilih || alat.j === 'part'); awal = kaki1 = pilih = null; alat = { j:'kabel' }; $('#daftar').hidden = true; rak(); inspektur(); tandai(); petunjuk(); if (!$('#ukuran').hidden) $('#ukuran').hidden = true; else if (penuh && !kosongEsc) layarPenuh(false); } if ((e.key === 'Delete' || e.key === 'Backspace') && pilih) { rekam(); S.hapus(pilih); pilih = null; berubah(); } if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); $('#batal').click(); } });
[['#vMiring', 'miring'], ['#vAtas', 'atas'], ['#vDekat', 'plus'], ['#vJauh', 'min'], ['#batal', 'batal'], ['#vPenuh', 'penuh'], ['#vUkuran', 'ukuran']].forEach(([a, b]) => ikon(a, b));
$('#vMiring').onclick = () => Panggung.arah('miring'); $('#vAtas').onclick = () => Panggung.arah('atas'); $('#vDekat').onclick = () => Panggung.zoom(.8); $('#vJauh').onclick = () => Panggung.zoom(1.25);

// ---- layar penuh dan statistik ----
let penuh = false, asli = false, teksStat = '';
function layarPenuh(v) {
  penuh = v; document.body.classList.toggle('penuh', v); ikon('#vPenuh', v ? 'kecil' : 'penuh'); $('#vPenuh').setAttribute('aria-label', v ? 'Keluar dari layar penuh' : 'Layar penuh'); $('#vPenuh').setAttribute('aria-pressed', String(v));
  if (v) document.documentElement.requestFullscreen?.().then(() => { asli = true; }).catch(() => { asli = false; }); else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (!v) asli = false; teksStat = ''; statistik(); petunjuk(); if (siap3d) setTimeout(() => Panggung.arah('miring'), 60);
}
$('#vPenuh').onclick = () => layarPenuh(!penuh);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && penuh && asli) layarPenuh(false); });
const saklarLihat = (id, kelas) => { $(id).onclick = e => { const m = document.body.classList.toggle(kelas); e.currentTarget.setAttribute('aria-pressed', String(!m)); teksStat = ''; statistik(); }; };
saklarLihat('#bStat', 'tanpa-stat'); saklarLihat('#bRak', 'tanpa-rak');
function statistik() {
  const e = $('#stat'); e.hidden = !penuh || document.body.classList.contains('tanpa-stat'); if (e.hidden) return;
  const H = jalan ? S.hasil() : null, a5 = H ? Math.abs(H.pinMaks['5V']) : 0, pin = H ? Object.entries(H.pinMaks).reduce((s, [k, v]) => s + (/^\d+$/.test(k) ? Math.abs(v) : 0), 0) : 0;
  const batang = (n, v, m) => `<div class="bt"><span>${n}</span><b>${H ? v.toFixed(v < 10 ? 1 : 0).replace('.', ',') : '–'} / ${m} mA</b><i><u class="${v > m ? 'l2' : ''}" style="width:${Math.min(100, v / m * 100).toFixed(0)}%"></u></i></div>`;
  const pr = peringatan(), i = lolos.indexOf(false), no = {}, jml = {}; S.parts.forEach(p => { jml[p.t] = (jml[p.t] || 0) + 1; });
  const baris = H ? S.parts.map(p => { no[p.t] = (no[p.t] || 0) + 1; const v = nilai(p, H); return v && !(p.t === 'res') ? `<tr><td>${KAT[p.t].n.replace(/ 5 mm| 6×6 mm| 1:48.*| DC tipe 130| 100 µF| 10 kΩ/, '')}${p.t === 'led' ? ' ' + p.v.warna : ''}${jml[p.t] > 1 ? ' ' + no[p.t] : ''}</td><td>${esc(v)}</td></tr>` : ''; }).join('') : '';
  const h = `${P.langkah.length ? `<p class="lkn">${i < 0 ? '<b class="f">Pelajaran ini sudah lolos</b>' : `<b class="f">Langkah ${i + 1} dari ${P.langkah.length}</b> ${P.langkah[i].t}`}</p>` : ''}${pr.length ? `<div class="awas l${pr[0].lv}"><b>${pr[0].k}</b>${pr[0].s}${pr.length > 1 ? ` (+${pr.length - 1} lainnya)` : ''}</div>` : ''}${S.esp ? batang('Regulator 3,3 V', H ? Math.abs(H.pinMaks['3V3'] || 0) : 0, 500) + batang('Total arus pin', pin, 200).replace(/ \/ 200 mA/, ' mA') : batang('Arus pin 5V', a5, 500) + batang('Total arus pin', pin, 200)}${H ? (baris ? `<table>${baris}</table>` : '') : '<p class="st">Tekan Jalankan untuk melihat angka.</p>'}${keluar ? `<pre>${esc(keluar.trimEnd().split('\n').slice(-4).join('\n'))}</pre>` : ''}`;
  if (h !== teksStat) { teksStat = h; const y = e.scrollTop; e.innerHTML = h; e.scrollTop = y; }
}

// ---- ukuran breadboard dan alas ----
const MAT = { A5:[21, 14.8], A4:[29.7, 21], A3:[42, 29.7], A2:[59.4, 42] };
function panelUkuran() {
  const m = D.mat, jn = !m ? 'auto' : Object.keys(MAT).find(k => MAT[k][0] === m[0] && MAT[k][1] === m[1]) || 'bebas', [w, d] = m || (siap3d ? Panggung.mat : [21, 13]);
  $('#ukuran').innerHTML = `<b class="f">Breadboard</b><div class="pl" role="group" aria-label="Ukuran breadboard">${Object.entries(Rkt.PAPAN).map(([k, q]) => `<button data-p="${k}" aria-pressed="${S.papan === k}">${k} titik<small>${koma(q.w / 10)} × ${koma(q.d / 10)} cm</small></button>`).join('')}</div>${S.papan === '830' ? `<label class="cek"><input type="checkbox" id="cPutus" ${S.putus ? 'checked' : ''}><span>Rel daya terputus di tengah. Sebagian papan 830 titik memang begitu, jadi samakan dengan punyamu</span></label>` : ''}${S.papan === '170' ? '<p class="st">Papan mini tidak punya rel daya, jadi tombol Tunjukkan caranya di pelajaran tidak bisa dipakai.</p>' : ''}
<b class="f">Alas</b><select id="sMat" aria-label="Ukuran alas">${[['auto', 'Otomatis mengikuti isi meja'], ...Object.keys(MAT).map(k => [k, `${k}, ${koma(MAT[k][0])} × ${koma(MAT[k][1])} cm`]), ['bebas', 'Ukuran sendiri']].map(([k, n]) => `<option value="${k}" ${k === jn ? 'selected' : ''}>${n}</option>`).join('')}</select>${['w', 'd'].map((k, i) => `<label class="gs" for="mat${k}">${i ? 'Panjang' : 'Lebar'}<b>${koma([w, d][i])} cm</b><input type="range" id="mat${k}" min="${i ? 12 : 18}" max="${i ? 70 : 90}" step="0.5" value="${[w, d][i]}"></label>`).join('')}<div class="brs"><button data-x="tutup">Tutup</button></div>`;
}
$('#vUkuran').onclick = () => { const e = $('#ukuran'); e.hidden = !e.hidden; if (!e.hidden) { pilih = null; inspektur(); panelUkuran(); } };
const pakaiMat = (m, gambarUlang) => { D.mat = m; if (siap3d) { Panggung.aturMat(m); beda3d = true; } simpan(); if (gambarUlang) panelUkuran(); };
function gantiPapan(j, putus) { rekam(); const r = S.gantiPapan(j, putus); if (r !== true) { urung.pop(); pesan(r, true); } else { awal = kaki1 = pilih = null; berubah(); if (siap3d) Panggung.arah('miring'); petunjuk(); } panelUkuran(); }
$('#ukuran').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) $('#ukuran').hidden = true; else gantiPapan(b.dataset.p, S.putus); };
$('#ukuran').addEventListener('change', e => { if (e.target.id === 'cPutus') gantiPapan('830', e.target.checked); if (e.target.id === 'sMat') { const v = e.target.value; pakaiMat(v === 'auto' ? null : v === 'bebas' ? [...Panggung.mat].map(q => Math.round(q * 2) / 2) : [...MAT[v]], true); } if (/^mat/.test(e.target.id)) panelUkuran(); });
$('#ukuran').addEventListener('input', e => { if (!/^mat/.test(e.target.id)) return; e.target.previousElementSibling.textContent = koma(+e.target.value) + ' cm'; pakaiMat([+$('#matw').value, +$('#matd').value]); });

const nyala = d => {
  ambil(d); document.body.dataset.tab = tab; tema(); suaraIkon(); rak(); buka(D.id);
  try { if (!window.THREE) throw new Error('three.js tidak termuat'); Panggung.mulai($('#kv'), MEJA[mode()]); siap3d = true; if (D.mat) Panggung.aturMat(D.mat); Panggung.gambar(S); Panggung.arah('miring'); tandai(); } catch (e) { console.error(e); pesan('Tampilan 3D tidak bisa dibuka di browser ini. Pasang kabel lewat tab Cek', true); }
  requestAnimationFrame(putar);
};
const suaraIkon = () => { ikon('#suara', D.suara ? 'on' : 'off'); $('#suara').setAttribute('aria-pressed', String(!!D.suara)); };
window.__uji = { get S() { return S; }, get st() { return st; }, get M() { return M; } };
if (window.claude?.hot?.ready) window.claude.hot.ready(nyala); else nyala(window.claude?.hot?.data);
})();
