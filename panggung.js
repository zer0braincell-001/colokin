// Meja kerja 3D. Semua ukuran memakai satuan 2,54 mm.
(function (root) {
'use strict';
const { T, UNO, BB, ATAS, BAWAH, KAT, WARNA_LED, label } = root.Rkt;
const YB = BB.h, YU = 1.2 + 0.63 + 3.35; // tinggi permukaan breadboard dan header Uno
const TINTA = '#231a33';
let W, kam, dunia, rute, el, grup, lampuL, kabelG, cincin, titikG, matt, lantai, peta = new Map(), S, tema = {}, minta = false, kini = null;
const cam = { t:null, th:0, ph:0.62, d:95 };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const bahan = new Map();
let gradasi;
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!bahan.has(k)) bahan.set(k, new THREE.MeshToonMaterial({ color:c, gradientMap:gradasi, ...o })); return bahan.get(k); };
let matTepi;
function benda(geo, c, o = {}) {
  const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c, o.m)); m.castShadow = o.bayang !== false; m.receiveShadow = true;
  if (o.tepi !== 0) { geo.computeBoundingBox(); const b = geo.boundingBox, s = b.getSize(V3()), q = b.getCenter(V3()), t = o.tepi || 0.11; const e = new THREE.Mesh(geo, matTepi);
    const k = V3((s.x + 2 * t) / Math.max(s.x, 0.01), (s.y + 2 * t) / Math.max(s.y, 0.01), (s.z + 2 * t) / Math.max(s.z, 0.01)); e.scale.copy(k); e.position.set(q.x * (1 - k.x), q.y * (1 - k.y), q.z * (1 - k.z)); m.add(e); }
  if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); return m;
}
const kotak = (w, h, d, c, o) => benda(new THREE.BoxGeometry(w, h, d), c, o);
const tabung = (r1, r2, h, c, o = {}) => benda(new THREE.CylinderGeometry(r1, r2, h, o.n || 24), c, o);
function batang(a, b, r, c) { const d = b.clone().sub(a), m = tabung(r, r, d.length(), c, { n:8, tepi:0.05 }); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; }
function kanvas(w, h, f) { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); f(x); const t = new THREE.CanvasTexture(k); t.anisotropy = 8; return t; }
const pos = t => { const q = T.get(t); return V3(q.x, q.j === 'uno' ? YU : q.j === 'lepas' ? q.y : YB, q.z); };

function buatUno() {
  const g = new THREE.Group(), y0 = 1.2, pcb = '#1d6fa5', X = m => UNO.x0 + m * 10, Z = m => UNO.z0 - m * 10; // inci -> satuan
  const s = new THREE.Shape(); [[0, 0], [2.6, 0], [2.6, .06], [2.7, .16], [2.7, 1.45], [2.6, 1.55], [2.6, 2.04], [2.54, 2.1], [0, 2.1]].forEach(([x, y], i) => i ? s.lineTo(x * 10, y * 10) : s.moveTo(x * 10, y * 10));
  for (const [x, y] of [[.6, 2], [2.6, 1.4], [2.6, .3], [.55, .1]]) { const h = new THREE.Path(); h.absarc(x * 10, y * 10, .63, 0, 7); s.holes.push(h); }
  const p = benda(new THREE.ExtrudeGeometry(s, { depth:.63, bevelEnabled:false }), pcb, { tepi:.22 }); p.rotation.x = -Math.PI / 2; p.position.set(UNO.x0, y0, UNO.z0); g.add(p);
  // sablon
  const tx = kanvas(27 * 64, 21 * 64, x => { x.scale(64, 64); x.fillStyle = '#f7f4ec'; x.strokeStyle = '#f7f4ec'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const tulis = (t, a, b, u, r = 0) => { x.save(); x.translate(a, b); x.rotate(r); x.font = `700 ${u}px "JetBrains Mono", monospace`; x.fillText(t, 0, 0); x.restore(); };
    ATAS.forEach(n => tulis(n === 'GND3' ? 'GND' : n.replace(/^D/, '') + (root.Rkt.PWM.has(+n.slice(1)) ? '~' : ''), T.get(n).x - UNO.x0, 2.75, .78, -Math.PI / 2));
    BAWAH.forEach(n => n !== 'NC' && tulis(n.replace(/^GND\d/, 'GND'), T.get(n).x - UNO.x0, n === 'IOREF' || n === 'RESET' ? 17.7 : 18.2, .74, -Math.PI / 2));
    tulis('DIGITAL (PWM~)', 20.2, 4.3, .8); tulis('DAYA', 14.5, 16, .8); tulis('ANALOG', 22.6, 16, .8); tulis('UNO R3', 19.6, 8, 2.1); tulis('papan kompatibel', 19.6, 9.8, .8);
    x.font = '700 .7px monospace'; x.fillText('L', 9.6, 4.4); x.fillText('ON', 25.2, 6.2); x.lineWidth = .1; x.strokeRect(10.4, .35, 6.5, 1.3); x.strokeRect(17.4, .35, 8.2, 1.3); });
  const sab = new THREE.Mesh(new THREE.PlaneGeometry(27, 21), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); sab.rotation.x = -Math.PI / 2; sab.position.set(UNO.x0 + 13.5, y0 + .66, UNO.z0 - 10.5); g.add(sab);
  const yt = y0 + .63, hd = (n0, n1) => { const a = T.get(n0), b = T.get(n1), w = b.x - a.x + 1; g.add(kotak(w, 3.35, 1, '#2f2b3a', { p:[(a.x + b.x) / 2, yt + 1.675, a.z] })); for (let x = a.x; x <= b.x + .01; x++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), new THREE.MeshBasicMaterial({ color:'#08060d' })); l.rotation.x = -Math.PI / 2; l.position.set(x, YU + .13, a.z); g.add(l); } };
  hd('SCL', 'D8'); hd('D7', 'D0'); hd('NC', 'VIN'); hd('A0', 'A5');
  g.add(kotak(6.4, 4.3, 4.75, '#cfd3da', { p:[X(-.25) + 3.2, yt + 2.15, Z(1.5)] })); g.add(kotak(.2, 2.8, 3, '#4a4658', { p:[X(-.25) - .02, yt + 2.1, Z(1.5)], tepi:.04 }));
  g.add(kotak(5.4, 4.3, 3.55, '#2f2b3a', { p:[X(-.07) + 2.7, yt + 2.15, Z(.3)] })); g.add(tabung(1.25, 1.25, .3, '#0d0a14', { p:[X(-.07), yt + 2.3, Z(.3)], r:[0, 0, Math.PI / 2], tepi:.05 }));
  g.add(kotak(14, 1.5, 2.8, '#2f2b3a', { p:[X(1.88), yt + 1.1, Z(.52)] })); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) g.add(kotak(.3, .9, .25, '#dfe2e8', { p:[X(1.88) - 6.5 + i, yt + .5, Z(.52) + s * 1.6], tepi:.05 }));
  const cap = tabung(.12, .12, .1, '#0d0a14', { p:[X(1.88) - 6.2, yt + 1.86, Z(.52) + .8], tepi:0 }); g.add(cap);
  for (const y of [.42, .72]) { g.add(tabung(1.24, 1.24, 2.1, '#d9dce2', { p:[X(.78), yt + 1.05, Z(y)] })); }
  g.add(kotak(1.7, .5, 1.7, '#2f2b3a', { p:[X(.95), yt + .25, Z(1.38)], tepi:.07 })); g.add(kotak(2.4, .6, 1, '#d9dce2', { p:[X(.62), yt + .3, Z(1.22)], tepi:.07 }));
  g.add(kotak(2.4, .9, 2.4, '#cfd3da', { p:[X(.23), yt + .45, Z(1.93)], tepi:.08 })); g.add(tabung(.6, .6, .7, '#e5383b', { p:[X(.23), yt + 1.1, Z(1.93)], tepi:.07 }));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.add(kotak(.3, 2.3, .3, '#dfe2e8', { p:[X(2.5) + j, yt + 1.2, Z(1.02) + i - 1], tepi:.05 })); }
  g.add(kotak(2, 1, 3, '#2f2b3a', { p:[X(2.55), yt + .5, Z(1.02)], tepi:.07 }));
  lampuL = kotak(.8, .3, .45, mat('#f3efe2').clone(), { p:[X(1.05), yt + .2, Z(1.66)], tepi:.06 }); g.add(lampuL);
  g.add(kotak(.8, .3, .45, '#2fd05a', { p:[X(2.42), yt + .2, Z(1.48)], tepi:.06 }));
  return g;
}
function buatBB() {
  const g = new THREE.Group(); g.add(kotak(BB.w, BB.h, BB.d, '#fbf8f0', { p:[BB.x, BB.h / 2, 0], tepi:.24 }));
  const P = Math.min(56, 3900 / BB.w), tg = (BB.kol + 1) / 2, ada = BB.rel > 0, tx = kanvas(Math.round(BB.w * P), Math.round(BB.d * P), x => { x.scale(P, P); x.translate(BB.w / 2 - BB.x, BB.d / 2); x.fillStyle = '#fbf8f0'; x.fillRect(BB.x - BB.w / 2, -BB.d / 2, BB.w, BB.d);
    x.fillStyle = '#ddd6c4'; x.fillRect(BB.x - BB.w / 2, -.55, BB.w, 1.1); if (ada) { x.fillRect(BB.x - BB.w / 2, -7.35, BB.w, .12); x.fillRect(BB.x - BB.w / 2, 7.23, BB.w, .12); }
    const garis = (z, c) => { x.fillStyle = c; const p = BB.w / 2 - 1.6; if (BB.putus) { x.fillRect(BB.x - p, z, p - .8, .14); x.fillRect(BB.x + .8, z, p - .8, .14); } else x.fillRect(BB.x - p, z, p * 2, .14); }; if (ada) { garis(-10.2, '#2f7de1'); garis(-7.9, '#e5383b'); garis(7.76, '#e5383b'); garis(10.06, '#2f7de1'); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [n, q] of T) if (q.j === 'bb' || q.j === 'rel') { x.fillStyle = '#c9c1ad'; x.fillRect(q.x - .29, q.z - .29, .58, .58); x.fillStyle = '#2f2b3a'; x.fillRect(q.x - .2, q.z - .2, .4, .4); }
    x.fillStyle = '#6d6580'; x.font = '700 .66px "JetBrains Mono", monospace';
    for (let c = 1; c <= BB.kol; c++) if (c === 1 || c % 5 === 0) { x.fillText(c, BB.x + c - tg, ada ? -6.45 : -6.25); x.fillText(c, BB.x + c - tg, ada ? 6.5 : 6.3); }
    for (const r of 'abcdefghij') { const z = T.get(r + 1).z; x.fillText(r, BB.x - tg + .2, z); x.fillText(r, BB.x + tg - .2, z); }
    x.font = '800 1px monospace'; if (ada) for (const s of [-1, 1]) { x.fillStyle = '#2f7de1'; x.fillText('−', BB.x + s * (BB.w / 2 - .8), -9.5); x.fillText('−', BB.x + s * (BB.w / 2 - .8), 9.5); x.fillStyle = '#e5383b'; x.fillText('+', BB.x + s * (BB.w / 2 - .8), -8.5); x.fillText('+', BB.x + s * (BB.w / 2 - .8), 8.5); } });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(BB.w, BB.d), new THREE.MeshToonMaterial({ map:tx, gradientMap:gradasi })); a.rotation.x = -Math.PI / 2; a.position.set(BB.x, BB.h + .02, 0); a.receiveShadow = true; g.add(a); return g;
}
const GELANG = ['#1b1523', '#8a4b22', '#e5383b', '#f47a1f', '#f7d117', '#24a35a', '#2f7de1', '#8b5cf6', '#9a97a3', '#fbf8f0'];
function buatPart(p) {
  const g = new THREE.Group(); g.userData.id = p.id; const h = p.h.map(pos), kawat = '#c9ccd4';
  const cx = h.reduce((a, b) => a.add(b), V3()).multiplyScalar(1 / h.length), arah = h[h.length - 1].clone().sub(h[0]).setY(0).normalize(), putar = Math.atan2(-arah.z, arah.x);
  const isi = new THREE.Group(); isi.position.copy(cx); isi.rotation.y = putar; g.add(isi);
  if (p.t === 'res') {
    const y = YB + 1; const tg = arah.clone().multiplyScalar(1.45), c = cx.clone().setY(y);
    for (const [a, s] of [[h[0], -1], [h[1], 1]]) { const k = a.clone().setY(y); g.add(batang(a, k, .1, kawat)); g.add(batang(k, c.clone().addScaledVector(tg, s * .8), .1, kawat)); }
    isi.position.y = y; isi.add(tabung(.5, .5, 2.5, '#e9cf9c', { r:[0, 0, Math.PI / 2] }));
    const d = String(p.v.ohm), pita = [+d[0], +d[1], d.length - 2]; pita.map(i => GELANG[i]).concat('#c9992e').forEach((c, i) => isi.add(tabung(.54, .54, .24, c, { p:[[-.85, -.4, .05, .85][i], 0, 0], r:[0, 0, Math.PI / 2], tepi:0 })));
  } else if (p.t === 'led' || p.t === 'rgb') {
    const w = p.t === 'led' ? WARNA_LED[p.v.warna][1] : '#f3f0ff', y = YB + 2.6; const sb = p.t === 'led' ? .5 : 1;
    h.forEach((a, i) => { const s = p.t === 'led' ? (i ? .5 : -.5) : (i - 1.5) * .5; const b = cx.clone().addScaledVector(arah, s).setY(y); const k = V3(a.x, YB + 1.3, a.z); g.add(batang(a, k, .11, kawat)); g.add(batang(k, b, .11, kawat)); });
    isi.position.y = y; const m = new THREE.MeshToonMaterial({ color:w, gradientMap:gradasi, transparent:true, opacity:.9 });
    isi.add(tabung(1.14, 1.14, .4, m, { p:[0, .2, 0] })); isi.add(tabung(.98, .98, 2.1, m, { p:[0, 1.4, 0], tepi:.12 })); const k = benda(new THREE.SphereGeometry(.98, 24, 12, 0, 7, 0, Math.PI / 2), m, { tepi:.12 }); k.position.y = 2.45; isi.add(k);
    if (p.t === 'led') isi.add(kotak(.1, .42, 1.3, TINTA, { p:[1.12, .2, 0], tepi:0 }));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:cahaya, color:w, transparent:true, opacity:0, depthWrite:false })); sp.renderOrder = -1; sp.scale.set(9, 9, 1); sp.position.y = 2; isi.add(sp); g.userData.led = { m, sp, w };
  } else if (p.t === 'esp') { buatEsp(p, g, isi, h, cx);
  } else if (p.t === 'mpu') { buatMpu(p, g, isi, h);
  } else if (p.t === 'btn') {
    const tg = p.v.tinggi === '11' ? 11 / 2.54 : 1.97; isi.rotation.y = 0; isi.position.y = YB; isi.add(kotak(2.36, 1.38, 2.36, '#3b3648', { p:[0, .9, 0] })); isi.add(kotak(2.2, .12, 2.2, '#cfd3da', { p:[0, 1.64, 0], tepi:.04 }));
    const pj = tg - 1.4, t = tabung(.69, .69, pj, '#ff5a4e', { p:[0, 1.6 + pj / 2, 0] }); isi.add(t); g.userData.tutup = t; g.userData.tutupY = 1.6 + pj / 2; h.forEach(a => g.add(batang(a, V3(a.x, YB + .7, a.z * .8), .13, kawat)));
  } else if (p.t === 'pot') {
    h.forEach(a => g.add(batang(a, V3(a.x, YB + 1.2, a.z), .13, kawat))); isi.rotation.y = 0; isi.position.set(cx.x, YB, cx.z - 2.2); isi.add(kotak(3.8, 2.6, 3.8, '#3a78c9', { p:[0, 1.7, 0] }));
    const k = new THREE.Group(); k.position.y = 3; k.add(tabung(1.25, 1.4, 2.4, '#f5f3ee', { p:[0, 1.2, 0] })); k.add(kotak(.3, .15, 1.2, '#ff5a4e', { p:[0, 2.45, -.6], tepi:0 })); isi.add(k); g.userData.knob = k;
  } else if (p.t === 'ldr') {
    const y = YB + 1.8; h.forEach((a, i) => g.add(batang(a, cx.clone().addScaledVector(arah, i ? .5 : -.5).setY(y), .1, kawat))); isi.position.y = y; isi.add(tabung(1, 1, .8, '#e8a33d', { p:[0, .4, 0] }));
    for (let i = -2; i <= 2; i++) isi.add(kotak(1.3 - Math.abs(i) * .2, .05, .12, '#8a4b22', { p:[i % 2 ? .1 : -.1, .84, i * .3], tepi:0 }));
  } else if (p.t === 'buz') { isi.position.y = YB; isi.add(tabung(2.36, 2.36, 3.5, '#2f2b3a', { p:[0, 1.9, 0], n:32 })); isi.add(tabung(.5, .5, .1, '#0d0a14', { p:[0, 3.7, 0], tepi:0 })); isi.add(kotak(.8, .06, .2, '#fbf8f0', { p:[-1.5, 3.7, 0], tepi:0 })); isi.add(kotak(.2, .06, .8, '#fbf8f0', { p:[-1.5, 3.7, 0], tepi:0 }));
  } else if (p.t === 'tmp' || p.t === 'trn') {
    h.forEach((a, i) => g.add(batang(a, cx.clone().addScaledVector(arah, (i - 1) * .5).setY(YB + 2), .1, kawat))); isi.position.y = YB + 2; const s = new THREE.Shape(); s.absarc(0, 0, .95, -.5, Math.PI + .5); s.closePath();
    const b = benda(new THREE.ExtrudeGeometry(s, { depth:1.9, bevelEnabled:false, curveSegments:16 }), '#2f2b3a'); b.rotation.x = -Math.PI / 2; isi.add(b);
    const tx = kanvas(128, 128, x => { x.fillStyle = '#f5f3ee'; x.font = '700 40px monospace'; x.textAlign = 'center'; x.fillText(p.t === 'tmp' ? 'TMP' : 'PN', 64, 55); x.fillText(p.t === 'tmp' ? '36' : '2222A', 64, 100); }); const l = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.position.set(0, .95, .62); isi.add(l);
  } else if (p.t === 'us') {
    isi.position.y = YB; h.forEach(a => g.add(batang(a, V3(a.x, YB + 1.6, a.z), .14, kawat))); isi.add(kotak(17.7, 7.9, .5, '#2a78b8', { p:[0, 5.2, 0] }));
    for (const s of [-1, 1]) { isi.add(tabung(3.15, 3.15, 4.7, '#d9dce2', { p:[s * 5.1, 5.6, 2.55], r:[Math.PI / 2, 0, 0], n:32 })); isi.add(tabung(2.6, 2.6, .1, '#4a4658', { p:[s * 5.1, 5.6, 4.96], r:[Math.PI / 2, 0, 0], tepi:0, n:32 })); }
    const tx = kanvas(512, 256, x => { x.fillStyle = '#fbf8f0'; x.textAlign = 'center'; x.font = '700 52px monospace'; x.fillText('HC-SR04', 256, 60); x.font = '700 34px monospace'; ['VCC', 'TRIG', 'ECHO', 'GND'].forEach((t, i) => { x.save(); x.translate(100 + i * 104, 190); x.rotate(-Math.PI / 2); x.fillText(t, 0, 10); x.restore(); }); });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.position.set(0, 2.8, .3); isi.add(l); g.userData.us = isi;
    const o = kotak(12, 9, 1, '#ff8a7a', { p:[0, 4.5, 12] }); g.add(o); o.position.set(cx.x, 4.5, cx.z + 12); g.userData.objek = o; o.userData.z0 = cx.z + (Math.cos(putar) < 0 ? -5 : 5); o.userData.s = Math.cos(putar) < 0 ? -1 : 1;
  } else if (KAT[p.t].lepas && p.t !== 'srv') { buatModul(p, g, h);
  } else if (p.t === 'kap' || p.t === 'mir') {
    const y = YB + 1.1, r = p.t === 'kap' ? 1.24 : 1.1, t = p.t === 'kap' ? 4.3 : 3.6; h.forEach((a, i) => g.add(batang(a, cx.clone().addScaledVector(arah, i ? .5 : -.5).setY(y), .1, kawat))); isi.position.y = y;
    const b = new THREE.Group(); b.add(tabung(r, r, t, p.t === 'kap' ? '#2b4fa8' : '#d9b24a', { p:[0, t / 2, 0], n:28 })); b.add(tabung(r * .8, r * .8, .1, '#d9dce2', { p:[0, t + .02, 0], tepi:0 })); if (p.t === 'kap') b.add(kotak(.12, t * .92, .9, '#e8ecf5', { p:[r - .02, t / 2, 0], tepi:0 })); isi.add(b); if (p.t === 'mir') g.userData.miring = b;
  } else if (p.t === 'mos') {
    h.forEach(a => g.add(batang(a, V3(a.x, YB + 1.8, a.z), .16, kawat))); isi.position.y = YB + 1.6; isi.add(kotak(4, 3.6, 1.3, '#2f2b3a', { p:[0, 1.8, -.1] })); isi.add(kotak(4, 6, .4, '#cfd3da', { p:[0, 3.1, -.95], tepi:.08 })); isi.add(tabung(.72, .72, .1, '#4a4658', { p:[0, 5, -.7], r:[Math.PI / 2, 0, 0], tepi:0 }));
    const tx = kanvas(256, 200, x => { x.fillStyle = '#f5f3ee'; x.font = '700 54px monospace'; x.textAlign = 'center'; x.fillText('IRF520', 128, 80); x.font = '700 44px monospace'; x.fillText('G  D  S', 128, 160); }); const l = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.7), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.position.set(0, 1.7, .6); isi.add(l);
  } else if (KAT[p.t].dip) {
    const n = KAT[p.t].dip, w = n === 8 ? 7.8 : 3.5; isi.rotation.y = 0; isi.position.set(cx.x, YB, 0); isi.add(kotak(w, 1.3, 2.5, p.t === 'opt' ? '#f0ece0' : '#2f2b3a', { p:[0, 1.05, 0] })); isi.add(tabung(.35, .35, .06, p.t === 'opt' ? '#8d86a3' : '#0d0a14', { p:[-w / 2 + .05, 1.72, 0], tepi:0 })); isi.add(tabung(.18, .18, .06, p.t === 'opt' ? '#2f2b3a' : '#f5f3ee', { p:[-w / 2 + .6, 1.72, .8], tepi:0 })); h.forEach(a => { g.add(batang(a, V3(a.x, YB + .9, a.z), .16, kawat)); g.add(batang(V3(a.x, YB + .9, a.z), V3(a.x, YB + .9, a.z * .82), .16, kawat)); });
    const tx = kanvas(512, 160, x => { x.fillStyle = p.t === 'opt' ? '#2f2b3a' : '#f5f3ee'; x.font = '700 92px monospace'; x.textAlign = 'center'; x.fillText(p.t === 'opt' ? '4N35' : 'L293D', 256, 112); }); const l = new THREE.Mesh(new THREE.PlaneGeometry(n === 8 ? 5 : 2.7, n === 8 ? 1.56 : .85), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.rotation.x = -Math.PI / 2; l.position.set(.2, 1.73, 0); isi.add(l);
  } else if (p.t === 'lcp') {
    const b = Math.cos(putar) < 0 ? -1 : 1, z = 5.9; isi.position.y = YB; h.forEach(a => g.add(batang(a, V3(a.x, YB + 1.6, a.z), .14, kawat))); isi.add(kotak(31.5, .6, 14.2, '#24804a', { p:[4.7, 1.5, z] })); isi.add(kotak(28, 2.4, 9.6, '#2f2b3a', { p:[4.7, 3, z + .6] })); isi.add(kotak(16.4, .5, 1, '#2f2b3a', { p:[0, 2, 0], tepi:.05 }));
    const c = document.createElement('canvas'); c.width = 1040; c.height = 260; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const l = new THREE.Mesh(new THREE.PlaneGeometry(25.4, 6.6), new THREE.MeshBasicMaterial({ map:t })); l.rotation.x = -Math.PI / 2; l.position.set(4.7, 4.26, z + .6); isi.add(l); g.userData.lcp = { c, t }; gambarLcd(g.userData.lcp, null, false);
  } else if (p.t === 'dio') {
    const y = YB + .9, c = cx.clone().setY(y); h.forEach((a, i) => { const q = a.clone().setY(y); g.add(batang(a, q, .12, kawat)); g.add(batang(q, c.clone().addScaledVector(arah, i ? .9 : -.9), .12, kawat)); });
    isi.position.y = y; isi.add(tabung(.53, .53, 2.05, '#2f2b3a', { r:[0, 0, Math.PI / 2], tepi:.09 })); isi.add(tabung(.56, .56, .35, '#e6e7ec', { p:[.65, 0, 0], r:[0, 0, Math.PI / 2], tepi:0 }));
  } else if (p.t === 'skl') {
    h.forEach(a => g.add(batang(a, V3(a.x, YB + .7, a.z), .13, kawat))); isi.rotation.y = 0; isi.position.y = YB; isi.add(kotak(3.35, 1.4, 1.4, '#cfd3da', { p:[0, 1.2, 0], tepi:.08 })); const t = kotak(.8, 1.3, .7, '#2f2b3a', { p:[0, 2.4, 0], tepi:.07 }); isi.add(t); g.userData.geser = t;
  } else if (p.t === 'srv') {
    const x = h[0].x + 9, z = h[0].z + 5; isi.rotation.y = 0; isi.position.set(x, 0, z); isi.add(kotak(9.05, 8.9, 4.8, '#3f7fe0', { p:[0, 4.45, 0] })); isi.add(kotak(12.7, .9, 4.8, '#3f7fe0', { p:[0, 6.6, 0] })); isi.add(tabung(2.3, 2.3, 1.6, '#3f7fe0', { p:[2.2, 9.7, 0] }));
    const a = new THREE.Group(); a.position.set(2.2, 10.7, 0); a.add(tabung(1.1, 1.1, .9, '#fbf8f0', { p:[0, .4, 0] })); a.add(kotak(6, .5, 1, '#fbf8f0', { p:[3, .6, 0] })); isi.add(a); g.userData.lengan = a;
    g.add(kotak(3.1, 1, 3.4, '#2f2b3a', { p:[h[1].x, .5, h[1].z + 1.2] })); ['#7a4a2a', '#e5383b', '#f47a1f'].forEach((c, i) => { const k = new THREE.CatmullRomCurve3([V3(h[i].x, .5, h[i].z + 2.8), V3(h[i].x, .5, h[i].z + 5), V3(x - 4.5, .5 + i * .3, z + 1 - i)]); g.add(benda(new THREE.TubeGeometry(k, 16, .22, 6), c, { tepi:0 })); });
  }
  return g;
}
function buatKabel(w) {
  const g = new THREE.Group(); g.userData.id = w.id; const a = pos(w.a), b = pos(w.b), d = Math.hypot(a.x - b.x, a.z - b.z), n = 2;
  for (const p of [a, b]) g.add(kotak(.8, n, .8, '#2f2b3a', { p:[p.x, p.y + n / 2 + .1, p.z], tepi:.06 }));
  const A = a.clone(), B = b.clone(); A.y += n; B.y += n; const t = Math.max(A.y, B.y) + 1 + d * .13, l = A.clone().lerp(B, .22), m = A.clone().lerp(B, .78); l.y = m.y = t;
  g.add(benda(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, A.clone().setY(A.y + .7), l, m, B.clone().setY(B.y + .7), B], false, 'centripetal'), 40, .27, 8), w.w, { tepi:0 })); const luar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, A.clone().setY(A.y + .7), l, m, B.clone().setY(B.y + .7), B], false, 'centripetal'), 40, .37, 8), matTepi); g.add(luar); return g;
}
// SuperMini 22,5 x 18 mm, USB-C di kiri; tampak dari sisi chip
function buatEsp(p, g, isi, h, cx) {
  const y = YB + 1.05, d = cx.z, u = g.userData; isi.rotation.y = 0; isi.position.set(cx.x, 0, d);
  h.forEach(a => { g.add(kotak(.95, 1, .95, '#2f2b3a', { p:[a.x, YB + .5, a.z], tepi:.05 })); g.add(tabung(.36, .36, .14, '#e6c25a', { p:[a.x, y + .68, a.z], tepi:.03, n:14 })); });
  isi.add(kotak(8.86, .6, 7.09, '#26222f', { p:[.18, y + .3, 0] }));
  const tx = kanvas(886, 709, x => { x.scale(100, 100); x.fillStyle = '#fbf8f0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 .72px "JetBrains Mono", monospace'; ['5V', 'G', '3.3', '4', '3', '2', '1', '0'].forEach((t, i) => x.fillText(t, .75 + i, 1.38)); ['5', '6', '7', '8', '9', '10', '20', '21'].forEach((t, i) => x.fillText(t, .75 + i, 5.75)); x.font = '700 .4px "JetBrains Mono", monospace'; x.fillText('RST', 3.25, 2.05); x.fillText('BOOT', 3.25, 5.05); });
  const l = new THREE.Mesh(new THREE.PlaneGeometry(8.86, 7.09), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.rotation.x = -Math.PI / 2; l.position.set(.18, y + .62, 0); isi.add(l);
  isi.add(kotak(2.9, 1.26, 3.52, '#cfd3da', { p:[-3.2, y + 1.2, 0], tepi:.09 })); isi.add(kotak(.1, .6, 2.5, '#4a4658', { p:[-4.68, y + 1.2, 0], tepi:0 }));
  isi.add(kotak(1.97, .35, 1.97, '#3b3648', { p:[1.15, y + .78, 0], tepi:.05 })); for (const s of [-1, 1]) { isi.add(kotak(1.1, .5, 1, '#cfd3da', { p:[-1, y + .85, s * .95], tepi:.05 })); isi.add(tabung(.28, .28, .2, '#2f2b3a', { p:[-1, y + 1.18, s * .95], tepi:0, n:14 })); }
  isi.add(kotak(.9, .45, 2.3, '#e5383b', { p:[3.6, y + .82, 0], tepi:.05 })); isi.add(kotak(.8, .3, 1.2, '#d9b24a', { p:[2.75, y + .75, 1.15], tepi:.04 }));
  u.dayaC3 = kotak(.4, .25, .3, mat('#f3efe2').clone(), { p:[.1, y + .74, -1.5], tepi:.03 }); isi.add(u.dayaC3); u.biruC3 = kotak(.4, .25, .3, mat('#f3efe2').clone(), { p:[.1, y + .74, 1.5], tepi:.03 }); isi.add(u.biruC3);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:cahaya, color:'#3a7bff', transparent:true, opacity:0, depthWrite:false })); sp.scale.set(5, 5, 1); sp.position.set(.1, y + 1.6, 1.5); isi.add(sp); u.pijarC3 = sp;
  const kb = new THREE.Group(); kb.add(kotak(4.2, 1.5, 3.3, '#fbf8f0', { p:[-7, y + 1.2, 0], tepi:.09 })); kb.add(benda(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-9, y + 1.2, 0), V3(-13, y + .8, -.5), V3(-18, 1, -5), V3(-24, .7, -9)]), 26, .6, 8), '#fbf8f0', { tepi:.08 })); isi.add(kb); u.kabelUsb = kb;
}
// GY-521 21 x 16 mm: dari sisi chip dengan kaki di bawah, VCC di kiri; X menjauhi kaki, Y ke arah VCC
function buatMpu(p, g, isi, h) {
  const y = YB + 1.05; h.forEach(a => g.add(kotak(.95, 1, .95, '#2f2b3a', { p:[a.x, YB + .5, a.z], tepi:.05 }))); isi.position.y = y;
  const m = new THREE.Group(); isi.add(m); g.userData.imu = m; m.add(kotak(8.27, .5, 6.3, '#2f7de1', { p:[0, .25, -2.55] }));
  const tx = kanvas(827, 630, x => { x.scale(100, 100); x.fillStyle = x.strokeStyle = '#fbf8f0'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 .66px "JetBrains Mono", monospace'; ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'].forEach((t, i) => { x.save(); x.translate(.635 + i, 5.1); x.rotate(-Math.PI / 2); x.fillText(t, 0, 0); x.restore(); }); x.lineWidth = .1; const ph = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); const q = Math.atan2(d - b, c - a); for (const s of [.5, -.5]) { x.moveTo(c, d); x.lineTo(c - .35 * Math.cos(q + s), d - .35 * Math.sin(q + s)); } x.stroke(); }; ph(6.9, 3.2, 6.9, 1.9); ph(6.9, 3.2, 5.7, 3.2); x.font = '700 .6px monospace'; x.fillText('X', 7.1, 2); x.fillText('Y', 5.3, 3.65); });
  const l = new THREE.Mesh(new THREE.PlaneGeometry(8.27, 6.3), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.rotation.x = -Math.PI / 2; l.position.set(0, .53, -2.55); m.add(l);
  for (let i = 0; i < 8; i++) m.add(tabung(.36, .36, .14, '#e6c25a', { p:[i - 3.5, .56, 0], tepi:.03, n:14 })); for (const s of [-1, 1]) m.add(tabung(.62, .62, .08, '#1c1430', { p:[s * 3.1, .54, -4.8], tepi:.03, n:20 }));
  m.add(kotak(1.57, .36, 1.57, '#2b2833', { p:[-.2, .7, -3.2], tepi:.05 })); m.add(kotak(.6, .3, 1.1, '#2b2833', { p:[-3.2, .66, -2.9], tepi:.04 })); g.userData.dayaMpu = kotak(.35, .22, .3, mat('#f3efe2').clone(), { p:[1.6, .64, -4.6], tepi:.03 }); m.add(g.userData.dayaMpu);
}
let cahaya;
// papan sirkuit modul dengan tulisan; (0,0) pojok kiri belakang modul
function papanModul(g, o, x, z, w, d, y, warna, tulis) {
  g.add(kotak(w, .6, d, warna, { p:[o.x + x + w / 2, y, o.z + z + d / 2] }));
  const tx = kanvas(Math.round(w * 40), Math.round(d * 40), c => { c.scale(40, 40); c.fillStyle = '#fbf8f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, a, b, u, r] of tulis) { c.save(); c.translate(a - x, b - z); if (r) c.rotate(-Math.PI / 2); c.font = `700 ${u}px "JetBrains Mono", monospace`; c.fillText(t, 0, 0); c.restore(); } });
  const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.rotation.x = -Math.PI / 2; l.position.set(o.x + x + w / 2, y + .32, o.z + z + d / 2); g.add(l);
}
const pinModul = (g, h, y0, c = '#2f2b3a') => h.forEach(a => { g.add(kotak(.95, a.y - y0 - .6, .95, c, { p:[a.x, (a.y + y0) / 2 - .3, a.z], tepi:.05 })); g.add(kotak(.28, 1, .28, '#dfe2e8', { p:[a.x, a.y - .3, a.z], tepi:.03 })); });
const sekrup = (g, a, y0) => { g.add(kotak(1.95, a.y - y0, 2.6, '#2f7de1', { p:[a.x, (a.y + y0) / 2, a.z], tepi:.07 })); g.add(tabung(.6, .6, .1, '#d9dce2', { p:[a.x, a.y + .03, a.z], tepi:.04, n:14 })); };
function buatModul(p, g, h) {
  const o = p.o, u = g.userData, at = (x, y, z) => [o.x + x, y, o.z + z];
  if (p.t === 'din' || p.t === 'ttm') {
    const tt = p.t === 'ttm', mx = tt ? 25 : 9, mz = 6, my = tt ? 12.8 : 4;
    h.forEach((a, i) => { const w = i ? '#2b2833' : '#e5383b'; g.add(kotak(.95, 1, 2, '#2f2b3a', { p:[a.x, .5, a.z + .4], tepi:.05 })); g.add(benda(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(a.x, .5, a.z + 1.2), V3(a.x + .5, .4, a.z + 3), V3(...at(tt ? 7 : 4.6, my + (i ? -1 : 1), mz))]), 18, .2, 6), w, { tepi:0 })); });
    if (tt) {
      // motor + gearbox 70 x 22 x 18 mm, roda 65 x 28 mm
      g.add(tabung(3.9, 3.9, 8, '#cfd3da', { p:at(11, my, mz), r:[0, 0, Math.PI / 2], n:28 })); g.add(kotak(15, 8.7, 7, '#ffc81f', { p:at(21.500, my, mz) })); g.add(kotak(17, my - 4.4, 6, '#8d86a3', { p:at(18, (my - 4.4) / 2, mz) }));
      const r = new THREE.Group(); r.position.set(...at(mx, my, 16)); r.add(tabung(12.6, 12.6, 9, '#2f2b3a', { r:[Math.PI / 2, 0, 0], n:40, tepi:.2 })); r.add(tabung(9.6, 9.6, .3, '#ffd84a', { p:[0, 0, 4.6], r:[Math.PI / 2, 0, 0], n:36, tepi:.1 }));
      for (let i = 0; i < 6; i++) { const q = kotak(1.6, 6.4, .3, '#2f2b3a', { tepi:0 }); q.position.set(Math.sin(i * Math.PI / 3) * 5.4, Math.cos(i * Math.PI / 3) * 5.4, 4.85); q.rotation.z = -i * Math.PI / 3; r.add(q); } const tanda = kotak(1.6, 2, .32, '#ff5a4e', { p:[0, 11, 4.55], tepi:.06 }); r.add(tanda); r.add(tabung(1.6, 1.6, .5, '#fbf8f0', { p:[0, 0, 4.9], r:[Math.PI / 2, 0, 0], tepi:.06 })); g.add(r); u.putar = r;
    } else {
      g.add(tabung(3.9, 3.9, 9.4, '#cfd3da', { p:at(mx, my, mz), r:[0, 0, Math.PI / 2], n:28 })); g.add(tabung(3.9, 3.9, .8, '#2f7de1', { p:at(mx - 5, my, mz), r:[0, 0, Math.PI / 2], n:28 })); g.add(kotak(8, .8, 6, '#8d86a3', { p:at(mx, .4, mz) })); g.add(tabung(.4, .4, 3.2, '#eef0f4', { p:at(mx + 6.2, my, mz), r:[0, 0, Math.PI / 2], tepi:.05 }));
      const r = new THREE.Group(); r.position.set(...at(mx + 7.4, my, mz)); r.add(tabung(.9, .9, .8, '#ff5a4e', { r:[0, 0, Math.PI / 2] })); for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.rotation.x = i * Math.PI * 2 / 3; const b = kotak(.2, 3.2, 1.2, i ? '#ff8a7a' : '#fbf8f0', { p:[0, 2.1, 0], tepi:.06 }); b.rotation.y = .5; q.add(b); r.add(q); } g.add(r); u.putarX = r;
    }
  } else if (p.t === 'drv') {
    papanModul(g, o, .5, 1, 17, 17, 1, '#c22f3a', [['12V', 2, 13.6, .8], ['GND', 4, 13.6, .8], ['5V', 6, 13.6, .8], ...['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].map((t, i) => [t, 8.5 + i, 14.500, .72, 1]), ['OUT1', 3.700, 7, .8], ['OUT2', 3.700, 9, .8], ['OUT3', 13.200, 9, .8], ['OUT4', 13.200, 7, .8], ['L298N', 8.500, 11.500, 1.300]]);
    [0, 1, 2, 9, 10, 11, 12].forEach(i => sekrup(g, h[i], 1.3)); pinModul(g, h.slice(3, 9), 1.3); g.add(kotak(6, 8, 1, '#2f2b3a', { p:at(8.5, 5.4, 5.6) })); for (let i = 0; i < 6; i++) g.add(kotak(.5, 9, 3.4, '#3b3648', { p:at(6 + i, 5.9, 3.4), tepi:.07 })); for (const x of [6.8, 10.4]) g.add(tabung(1, 1, 2.6, '#d9dce2', { p:at(x, 2.6, 9), tepi:.07 }));
  } else if (p.t === 'bat') {
    const J = p.v.jenis, n = J === '6 x AA' ? 6 : J === '4 x AA' ? 4 : 2, li = n === 2 && J !== 'Kotak 9 V'; h.forEach((a, i) => { g.add(kotak(.95, 1, 2, '#2f2b3a', { p:[a.x, .5, a.z + .4], tepi:.05 })); g.add(batang(V3(a.x, .5, a.z + 1.4), V3(a.x, .8, a.z + 3.4), .2, i ? '#2b2833' : '#e5383b')); });
    if (J === 'Kotak 9 V') { g.add(kotak(19, 6.9, 10.4, '#2f2b3a', { p:at(12, 3.5, 11) })); g.add(kotak(6, 7, 10.5, '#e8a33d', { p:at(18.6, 3.5, 11) })); }
    else { const r = li ? 3.6 : 2.85, pj = li ? 25.6 : 19.9, lapis = n === 6 ? 2 : 1, jml = n / lapis, lb = jml * r * 2 + 1.4, sk = li ? .86 : 1; g.add(kotak(pj * sk + 2, 2.6, lb, '#2f2b3a', { p:at(12, 1.3, 4 + lb / 2) }));
      for (let i = 0; i < n; i++) { const z = 4.7 + r + (i % jml) * r * 2, y = r + .8 + Math.floor(i / jml) * r * 1.8, s = i % 2 ? -1 : 1; g.add(tabung(r - .1, r - .1, pj * sk * .72, li ? '#3fa7d6' : '#4a4658', { p:at(12 - s * pj * sk * .13, y, z), r:[0, 0, Math.PI / 2] })); g.add(tabung(r - .1, r - .1, pj * sk * .26, li ? '#3fa7d6' : '#e8a33d', { p:at(12 + s * pj * sk * .36, y, z), r:[0, 0, Math.PI / 2] })); g.add(tabung(r * .35, r * .35, .5, '#d9dce2', { p:at(12 + s * pj * sk * .5, y, z), r:[0, 0, Math.PI / 2], tepi:.04 })); } }
  } else if (p.t === 'rly') {
    papanModul(g, o, .8, .3, 13.4, 11, .8, '#2a62a8', [['VCC', 3, 8.900, .7, 1], ['GND', 4, 8.900, .7, 1], ['IN', 5, 8.900, .7, 1], ['NO', 4.700, 3.600, .8], ['COM', 6.700, 3.600, .8], ['NC', 8.700, 3.600, .8]]); pinModul(g, h.slice(0, 3), 1.1); h.slice(3).forEach(a => sekrup(g, a, 1.1)); g.add(kotak(7.5, 6, 4.3, '#2f7de1', { p:at(9.6, 4.1, 6.6) }));
    const l = kotak(.7, .4, .5, mat('#f3efe2').clone(), { p:at(12.8, 1.3, 9.8), tepi:.05 }); g.add(l); u.lampu = l;
  } else if (p.t === 'pir') {
    papanModul(g, o, .7, 1.5, 12.6, 9.4, .8, '#24804a', [['VCC', 5.100, 9.900, .1]]); g.add(kotak(9.2, 1, 9, '#fbf8f0', { p:at(7, 1.6, 5.6) })); const k = benda(new THREE.SphereGeometry(4.500, 24, 12, 0, 7, 0, Math.PI / 2), mat('#fdfcf8').clone(), { tepi:.14 }); k.position.set(...at(7, 2.1, 5.2)); g.add(k); u.kubah = k; pinModul(g, h, 1.1);
  } else if (p.t === 'tcr') {
    papanModul(g, o, .6, 2.4, 16.5, 4.2, 1.2, '#2a62a8', [['VCC', 3.300, 3, .7], ['GND', 3.300, 4, .7], ['DO', 3.300, 5, .7], ['AO', 3.300, 6, .7]]); pinModul(g, h, 1.500); g.add(kotak(2.6, 1.2, 2.3, '#2f2b3a', { p:at(15.2, 2, 4.5), tepi:.07 })); g.add(tabung(.6, .6, 1, '#8b5cf6', { p:at(14.6, 2.7, 4.5), tepi:.05 })); g.add(tabung(.6, .6, 1, '#2f2b3a', { p:at(15.9, 2.7, 4.5), tepi:.05 }));
    const m = kotak(5, .2, 7, mat('#fbf8f0').clone(), { p:at(15.5, 5, 4.5) }); g.add(m); u.kertas = m;
  } else if (p.t === 'joy') {
    papanModul(g, o, .8, .8, 13.4, 10.2, .8, '#2f2b3a', [['GND', 3.300, 4, .7], ['+5V', 3.300, 5, .7], ['VRx', 3.300, 6, .7], ['VRy', 3.300, 7, .7], ['SW', 3.300, 8, .7]]); pinModul(g, h, 1.1); g.add(kotak(6.4, 4, 6.4, '#4a4658', { p:at(9.2, 3.1, 6) })); const t = new THREE.Group(); t.position.set(...at(9.2, 4.5, 6)); t.add(tabung(.7, .7, 4, '#2f2b3a', { p:[0, 2, 0], tepi:.06 })); t.add(tabung(3.4, 3, 1.3, '#3b3648', { p:[0, 4.4, 0] })); t.add(tabung(2.2, 2.2, .1, '#6b657d', { p:[0, 5.1, 0], tepi:0 })); g.add(t); u.tuas = t;
  } else if (p.t === 'lip') {
    h.forEach((a, i) => { g.add(kotak(.95, 1, 2, '#2f2b3a', { p:[a.x, .5, a.z + .4], tepi:.05 })); g.add(benda(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(a.x, .5, a.z + 1.3), V3(a.x + .3, .5, a.z + 2.5), V3(...at(i ? 5.6 : 3.4, .9, 4.6))]), 14, .18, 6), i ? '#2b2833' : '#e5383b', { tepi:0 })); });
    const b = { 300:[7.9, 9.8, 1.6], 500:[11.8, 13.8, 2], 1000:[13.4, 19.7, 2], 2000:[13.4, 23.6, 3.2] }[p.v.mah], pj = Math.min(b[1], 11), lb = b[0]; g.add(kotak(lb, b[2], pj, '#dfe2e8', { p:at(7.5, b[2] / 2, 4.8 + pj / 2) })); g.add(kotak(lb, b[2] + .1, 1, '#f2b705', { p:at(7.5, b[2] / 2, 5.3), tepi:.05 }));
    const tx = kanvas(512, 256, x => { x.fillStyle = '#231a33'; x.textAlign = 'center'; x.font = '700 76px "JetBrains Mono", monospace'; x.fillText('LiPo 3.7V', 256, 100); x.fillText(p.v.mah + 'mAh', 256, 190); }), l = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(8, lb), Math.min(8, lb) / 2), new THREE.MeshBasicMaterial({ map:tx, transparent:true })); l.rotation.x = -Math.PI / 2; l.position.set(...at(7.5, b[2] + .03, 10.8)); g.add(l);
  } else if (p.t === 'tpc') {
    papanModul(g, o, 1.1, .7, 8.1, 11.4, .8, '#2a62a8', [['OUT+', 2.35, 2.9, .62], ['B+', 4.1, 2.9, .62], ['B−', 6.1, 2.9, .62], ['OUT−', 7.9, 2.9, .62], ['+', 2.2, 10.1, .8], ['−', 8, 10.1, .8], ['Rprog', 3, 6.6, .55]]); h.forEach(a => g.add(kotak(1.2, .1, 1.2, '#dfe2e8', { p:[a.x, 1.16, a.z], tepi:.03 })));
    g.add(kotak(3.5, 1.26, 2.9, '#cfd3da', { p:at(5.1, 1.75, 11.2), tepi:.08 })); g.add(kotak(1.9, .6, 1.5, '#2b2833', { p:at(5.3, 1.4, 7.6), tepi:.05 })); g.add(kotak(1.2, .45, .7, '#2b2833', { p:at(3.9, 1.32, 4.3), tepi:.04 })); g.add(kotak(1.2, .5, .9, '#2b2833', { p:at(6.2, 1.35, 4.3), tepi:.04 })); g.add(kotak(.5, .2, .8, '#2b2833', { p:at(3, 1.2, 7.5), tepi:.03 }));
    u.casMerah = kotak(.35, .22, .5, mat('#f3efe2').clone(), { p:at(1.7, 1.2, 5), tepi:.03 }); u.casBiru = kotak(.35, .22, .5, mat('#f3efe2').clone(), { p:at(1.7, 1.2, 6), tepi:.03 }); g.add(u.casMerah, u.casBiru);
    const kb = new THREE.Group(); kb.add(kotak(3.3, 1.5, 3.4, '#fbf8f0', { p:at(5.1, 1.75, 14.4), tepi:.09 })); kb.add(benda(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(...at(5.1, 1.7, 16)), V3(...at(5.4, .9, 18.5)), V3(...at(7.5, .7, 21))]), 14, .6, 8), '#fbf8f0', { tepi:.08 })); g.add(kb); u.kabelCas = kb;
  } else if (p.t === 'lcd') {
    papanModul(g, o, 2.4, .6, 31.5, 14.2, 1, '#24804a', [['GND', 4.500, 5, .7], ['VCC', 4.500, 6, .7], ['SDA', 4.500, 7, .7], ['SCL', 4.500, 8, .7]]); g.add(kotak(2.4, .5, 5, '#2f2b3a', { p:at(1.6, 1.5, 6.5), tepi:.05 })); pinModul(g, h, 1.5); g.add(kotak(27, 2.6, 9.4, '#2f2b3a', { p:at(19, 2.6, 7.6) }));
    const c = document.createElement('canvas'); c.width = 1040; c.height = 260; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const l = new THREE.Mesh(new THREE.PlaneGeometry(25.2, 6.6), new THREE.MeshBasicMaterial({ map:t })); l.rotation.x = -Math.PI / 2; l.position.set(...at(19, 4.06, 7.6)); g.add(l); u.lcd = { c, t }; gambarLcd(u.lcd, null, false);
  }
}
function gambarLcd(l, o, hidup, lampu = hidup && o && o.lampu, kon = 1) { const x = l.c.getContext('2d'); x.fillStyle = lampu ? '#2457d6' : hidup ? '#22356b' : '#1b2238'; x.fillRect(0, 0, 1040, 260); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 92px "JetBrains Mono", monospace'; for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) { const a = 24 + k * 62, b = 14 + r * 118; x.fillStyle = lampu ? '#1f4dc2' : '#1a2138'; x.fillRect(a, b, 56, 110); const h = o && o.siap && hidup ? o.isi[r][k] : ' '; if (h && h !== ' ' && kon > .02) { x.globalAlpha = kon; x.fillStyle = lampu ? '#fff' : '#6b7cb8'; x.fillText(h, a + 28, b + 58); x.globalAlpha = 1; } } l.t.needsUpdate = true; }
let rakit3 = null, kotakP = null, unoG = null, meja = null, dalamKini = 12, papanG = null, papanK = '', ukMat = null; // ukMat: [lebar, panjang] dalam cm, atau null untuk otomatis
function ukur() { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; W.setSize(r.width, r.height, false); kam.aspect = r.width / r.height; kam.updateProjectionMatrix(); minta = true; }
function kameraKe() { const c = Math.cos(cam.ph), s = Math.sin(cam.ph); kam.position.set(cam.t.x + cam.d * s * Math.sin(cam.th), cam.t.y + cam.d * c, cam.t.z + cam.d * s * Math.cos(cam.th)); kam.up.set(0, 1, 0); kam.lookAt(cam.t); minta = true; }
function pas(ph, th) {
  cam.ph = ph; cam.th = th; const lp = S ? S.parts.filter(p => p.o) : [], pts = []; const x0 = Math.min(S && S.esp ? BB.x - BB.w / 2 - 8 : -31, ...lp.map(p => p.o.x)), x1 = Math.max(35, BB.x + BB.w / 2 + 1, ...lp.map(p => p.o.x + KAT[p.t].lepas.w)), z0 = -11, z1 = lp.length ? S.dalam + 1 : 12;
  for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, 6]) pts.push(V3(x, y, z)); cam.t.set((x0 + x1) / 2, 2, (z0 + z1) / 2);
  for (cam.d = 40; cam.d < 620; cam.d *= 1.03) { kameraKe(); kam.updateMatrixWorld(); const q = pts.map(p => p.clone().project(kam)), r = f => { const v = q.map(f); return [Math.min(...v), Math.max(...v)]; }, [xa, xb] = r(v => v.x), [ya, yb] = r(v => v.y); if (xb - xa < 1.88 && yb - ya < 1.6) { const h = cam.d * Math.tan(13 * Math.PI / 180), dx = (xa + xb) / 2 * h * kam.aspect, dy = ((ya + yb) / 2 - .02) * h / Math.max(.3, Math.cos(ph)); cam.t.x += dx * Math.cos(th) - dy * Math.sin(th); cam.t.z += -dx * Math.sin(th) - dy * Math.cos(th); kameraKe(); break; } }
}
function mulai(kv, warna) {
  el = kv; W = new THREE.WebGLRenderer({ canvas:kv, antialias:true, preserveDrawingBuffer:false }); W.setPixelRatio(Math.min(2, devicePixelRatio || 1)); W.shadowMap.enabled = true; W.shadowMap.type = THREE.PCFSoftShadowMap; W.shadowMap.autoUpdate = false;
  gradasi = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.LuminanceFormat); gradasi.minFilter = gradasi.magFilter = THREE.NearestFilter; gradasi.needsUpdate = true;
  matTepi = new THREE.MeshBasicMaterial({ color:TINTA, side:THREE.BackSide }); cahaya = kanvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  dunia = new THREE.Scene(); kam = new THREE.PerspectiveCamera(26, 1, 5, 900); cam.t = V3(2, 2, 0);
  const am = new THREE.AmbientLight('#ffffff', .44), mt = new THREE.DirectionalLight('#ffffff', .56); mt.position.set(-30, 70, 34); mt.castShadow = true; mt.shadow.mapSize.set(2048, 2048); Object.assign(mt.shadow.camera, { left:-60, right:60, top:60, bottom:-70, near:5, far:240 }); mt.shadow.bias = -.002; dunia.add(am, mt); tema.am = am; tema.mt = mt;
  lantai = new THREE.Group(); dunia.add(lantai); grup = new THREE.Group(); kabelG = new THREE.Group(); titikG = new THREE.Group(); papanG = buatBB(); papanK = BB.jenis + BB.putus; unoG = buatUno(); rakit3 = new THREE.Group(); kotakP = new THREE.Group(); rakit3.add(unoG, papanG, grup, kabelG, titikG); dunia.add(rakit3, kotakP);
  setTema(warna); new ResizeObserver(() => { ukur(); if (!disentuh) pas(.72, .4); }).observe(kv.parentElement); ukur(); pas(.72, .4); kendali(); (function putar() { requestAnimationFrame(putar); if (minta) { minta = false; W.render(dunia, kam); } })();
}
function setTema(w) {
  meja = w; const dl = Math.max(31, dalamKini + 5), kn = Math.max(44, BB.x + BB.w / 2 + 6), auto = [kn + 40, dl + 21], [aw, ad] = ukMat ? ukMat.map(v => v / .254) : auto, tx0 = (kn - 40) / 2, tz0 = ukMat ? Math.max(-21, (dalamKini - 12) / 2 - ad / 2) : -21, sk = Math.min(22, 3900 / Math.max(aw, ad));
  const jg = Math.max(60, aw / 2 + 8, ad / 2 + 20), sc = tema.mt.shadow.camera; sc.left = -jg; sc.right = jg; sc.top = jg; sc.bottom = -jg - 10; sc.far = 260 + jg; sc.updateProjectionMatrix();
  while (lantai.children.length) lantai.remove(lantai.children[0]); dunia.background = new THREE.Color(w.meja);
  const pj = aw, lb = ad, s = new THREE.Shape(), r = 4, a = -pj / 2, b = -lb / 2; s.moveTo(a + r, b); s.lineTo(-a - r, b); s.quadraticCurveTo(-a, b, -a, b + r); s.lineTo(-a, -b - r); s.quadraticCurveTo(-a, -b, -a - r, -b); s.lineTo(a + r, -b); s.quadraticCurveTo(a, -b, a, -b - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b);
  const m = benda(new THREE.ExtrudeGeometry(s, { depth:.5, bevelEnabled:false }), w.alas, { tepi:.2, bayang:false }); m.rotation.x = -Math.PI / 2; m.position.set(tx0, -.55, tz0 + lb / 2); lantai.add(m);
  // penggaris sentimeter sungguhan di tepi alas
  const tx = kanvas(Math.round(pj * sk), Math.round(lb * sk), x => { x.scale(sk, sk); x.fillStyle = x.strokeStyle = w.garis; x.font = '700 1px "Atkinson Hyperlegible", sans-serif'; x.textAlign = 'center'; const cm = 10 / 2.54; for (let i = 0; ; i++) { const q = 3 + i * cm; if (q > pj - 3) break; x.fillRect(q - .06, .5, .12, 1.3); if (i) x.fillText(i, q, 2.8); for (let j = 1; j < 10 && q + j * cm / 10 < pj - 3; j++) x.fillRect(q + j * cm / 10 - .03, .5, .06, j === 5 ? 1 : .6); } x.fillText('cm', 3, 2.8); x.lineWidth = .1; x.setLineDash([.7, .5]); x.strokeRect(2.2, 3.8, pj - 4.4, lb - 6.4); });
  const l = new THREE.Mesh(new THREE.PlaneGeometry(pj, lb), new THREE.MeshBasicMaterial({ map:tx, transparent:true, opacity:.75 })); l.rotation.x = -Math.PI / 2; l.position.set(tx0, .02, tz0 + lb / 2); lantai.add(l); infoMat = [pj * .254, lb * .254];
  tema.am.intensity = w.gelap ? .4 : .44; tema.mt.intensity = w.gelap ? .5 : .56; W.shadowMap.needsUpdate = true; minta = true;
}
function gambar(s) {
  S = s; const ada = new Set(), dl = s.parts.some(p => p.o) ? s.dalam : 12;
  const pk = BB.jenis + BB.putus; if (pk !== papanK) { papanK = pk; rakit3.remove(papanG); papanG = buatBB(); rakit3.add(papanG); if (meja) setTema(meja); if (!disentuh) pas(cam.ph, cam.th); }
  if (unoG && unoG.visible === !!s.esp) { unoG.visible = !s.esp; if (!disentuh) pas(cam.ph, cam.th); }
  if (dl !== dalamKini) { dalamKini = dl; if (meja) setTema(meja); if (!disentuh) pas(cam.ph, cam.th); }
  const tt = t => t.includes('.') ? [T.get(t)?.x, T.get(t)?.z] : 0;
  const kunci = o => JSON.stringify([o.h || [o.a, o.b, tt(o.a), tt(o.b)], o.w, o.o, o.v && [o.v.ohm, o.v.warna, o.v.jenis, o.v.tinggi, o.v.mah]]);
  for (const [G, L, f] of [[grup, s.parts, buatPart], [kabelG, s.wires, buatKabel]]) for (const o of L) { ada.add(o.id); const k = kunci(o), q = peta.get(o.id); if (q && q.userData.k === k) continue; if (q) q.parent.remove(q); const g = f(o); g.userData.k = k; peta.set(o.id, g); G.add(g); }
  for (const [id, g] of peta) if (!ada.has(id)) { g.parent.remove(g); peta.delete(id); }
  W.shadowMap.needsUpdate = true; minta = true;
}
function segar(s, H, jalan) {
  const L = jalan && !s.esp && s.pin[13].mode === 1 ? (s.pin[13].duty >= 0 ? s.pin[13].duty : s.pin[13].v) : 0; lampuL.material.color.set(L > .02 ? '#ffb01f' : '#f3efe2');
  for (const p of s.parts) { const g = peta.get(p.id); if (!g) continue; const u = g.userData;
    if (u.led) { let k = 0, c = new THREE.Color(u.led.w); if (p.t === 'led') k = H ? H.led[p.id] || 0 : 0; else { const q = [0, 2, 3].map(i => H ? H.led[p.id + '.' + i] || 0 : 0); k = Math.max(...q); if (k > .05) c = new THREE.Color(...q.map(v => Math.pow(v / k, .6))); }
      const t = Math.min(1, Math.pow(k / 12, .5)); u.led.m.emissive.copy(c).multiplyScalar(t * .4); u.led.m.opacity = .82 + .18 * t; if (p.t === 'rgb') u.led.m.color.copy(new THREE.Color('#f3f0ff')).lerp(c, t); u.led.sp.material.color.copy(c); u.led.sp.material.opacity = t * .85; }
    if (u.tutup) u.tutup.position.y = u.tutupY - (p.v.tekan ? .2 : 0); if (u.knob) u.knob.rotation.y = 2.35 - p.v.putar * 4.7; if (u.lengan) u.lengan.rotation.y = ((s.sudut[p.id] ?? 90)) * Math.PI / 180;
    if (u.putar) u.putar.rotation.z = -(s.putaran[p.id] || 0); if (u.putarX) u.putarX.rotation.x = s.putaran[p.id] || 0; if (u.geser) u.geser.position.x = p.v.kanan ? .8 : -.8;
    if (u.lampu) u.lampu.material.color.set(H && H.tarik[p.id] ? '#ff3b30' : '#f3efe2'); if (u.kubah) u.kubah.material.color.set(H && s.pirAktif[p.id] ? '#ffb3a8' : '#fdfcf8'); if (u.kertas) u.kertas.material.color.set('#fbf8f0').lerp(new THREE.Color('#17121f'), p.v.gelap); if (u.tuas) u.tuas.rotation.set((p.v.y - .5) * -.8, 0, (p.v.x - .5) * -.8);
    if (u.biruC3) { const b = !!H && s.biru(H), on = H ? H.V('3V3') > 2.5 : p.v.usb; u.biruC3.material.color.set(b ? '#3a7bff' : '#f3efe2'); u.pijarC3.material.opacity = b ? .8 : 0; u.dayaC3.material.color.set(on ? '#ff3b30' : '#f3efe2'); u.kabelUsb.visible = !!p.v.usb; }
    if (u.imu) { u.dayaMpu.material.color.set(H && H.daya[p.id] > 2.9 ? '#2fd05a' : '#f3efe2'); }
    if (u.kabelCas) { u.kabelCas.visible = !!p.v.usb; const c = H ? H.tp[p.id] : null, ber = !!c && p.v.usb && c.cas > 60; u.casMerah.material.color.set(ber ? '#ff3b30' : '#f3efe2'); u.casBiru.material.color.set(c && p.v.usb && !ber ? '#3a7bff' : '#f3efe2'); }
    if (u.miring) u.miring.rotation.z = p.v.miring ? -1 : 0;
    if (u.lcp) { const hd = !!H && H.daya[p.id] > 4.3, o = hd && s.lcpCocok(p, s.layarP) ? s.layarP : null, la = !!H && H.lampu[p.id] > 1, kon = hd ? Math.round(s.kontras(p) * 20) / 20 : 0, kk = [hd, la, kon, o && o.siap + o.isi.join()].join('|'); if (kk !== u.lcpK) { u.lcpK = kk; gambarLcd(u.lcp, o, hd, la, kon); } }
    if (u.lcd) { const o = s.layar[p.v.alamat.toUpperCase()], hd = !!H && H.daya[p.id] > 4.3, ok = hd && s.lcdHidup(p) ? o : null, kk = hd + (ok ? ok.lampu + '|' + ok.siap + ok.isi.join() : ''); if (kk !== u.lcdK) { u.lcdK = kk; gambarLcd(u.lcd, ok, hd); } }
    if (u.objek) u.objek.position.z = u.objek.userData.z0 + u.objek.userData.s * (1 + Math.min(100, p.v.cm) * .22); }
  miringkan(s); minta = true;
}
// Kaki sensor menancap di breadboard, jadi yang miring adalah seluruh rakitan, bukan modulnya saja
function miringkan(s) {
  const p = s.parts.find(o => o.t === 'mpu'), D = Math.PI / 180, q = p ? s.imu[p.id]?.s || [p.v.dongak, p.v.guling, p.v.arah] : [0, 0, 0], isi = p && peta.get(p.id)?.userData.imu?.parent;
  const m = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), isi ? isi.rotation.y : 0), e = new THREE.Quaternion().setFromEuler(new THREE.Euler(q[0] * D, q[2] * D, -q[1] * D, 'YXZ')); rakit3.quaternion.copy(m).multiply(e).multiply(m.clone().invert());
  // diputar di tengah breadboard dan diangkat secukupnya supaya sudutnya tidak menembus meja
  const c = V3(BB.x, 0, 0), n = V3(0, 1, 0).applyQuaternion(rakit3.quaternion.clone().invert()), naik = Math.abs(n.x) * (s.esp ? BB.w / 2 + 2 : Math.max(BB.w / 2 + 2, BB.x + 31)) + Math.abs(n.z) * (s.dalam > 12 ? s.dalam + 4 : 12); rakit3.position.copy(c).sub(c.clone().applyQuaternion(rakit3.quaternion)); rakit3.position.y += naik; rakit3.updateMatrixWorld(true);
}
function tandai(list, pilih) {
  while (kotakP.children.length) kotakP.remove(kotakP.children[0]);
  while (titikG.children.length) titikG.remove(titikG.children[0]);
  const buat = (t, c, r) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + .2, 20), new THREE.MeshBasicMaterial({ color:c, depthTest:false, transparent:true })); m.rotation.x = -Math.PI / 2; m.position.copy(pos(t)); m.position.y += .15; m.renderOrder = 5; titikG.add(m); };
  for (const t of list.jalur || []) buat(t, '#ff5a4e', .33); if (list.awal) buat(list.awal, '#6d3be0', .62); if (list.kini) buat(list.kini, '#ff5a4e', .55); for (const t of list.calon || []) buat(t, '#6d3be0', .45);
  for (const g of peta.values()) g.scale.set(1, 1, 1);
  const p = pilih && peta.get(pilih); if (p) { const b = new THREE.Box3().setFromObject(p), h = new THREE.Box3Helper(b, new THREE.Color('#ff5a4e')); kotakP.add(h); }
  minta = true;
}
const ray = () => { const r = new THREE.Raycaster(); r.far = 2000; return r; };
let disentuh = false, infoMat = [0, 0];
const cb = {};
function titikDi(x, y, jari) { const r = el.getBoundingClientRect(); let best = null, bd = jari; const v = V3(); for (const [t, q] of T) { if (q.j === 'uno' && S.esp) continue; if (q.j === 'lepas' && !S.parts.some(p => p.h.includes(t))) continue; v.copy(pos(t)).applyMatrix4(rakit3.matrixWorld).project(kam); const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = t; } } return best; }
function bendaDi(x, y) { const r = el.getBoundingClientRect(), q = ray(); q.setFromCamera({ x:x / r.width * 2 - 1, y:1 - y / r.height * 2 }, kam); const k = q.intersectObjects([grup, kabelG], true)[0]; if (!k) return null; let o = k.object; while (o && !o.userData.id) o = o.parent; return o && o.userData.id; }
const layar = t => { const r = el.getBoundingClientRect(), v = pos(t).applyMatrix4(rakit3.matrixWorld).project(kam); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; };
function kendali() {
  const jari = new Map(); let geser = 0, d0 = 0, m0 = null; const xy = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const pan = (dx, dy) => { const k = cam.d * Math.tan(13 * Math.PI / 180) * 2 / el.clientHeight; cam.t.x -= (dx * Math.cos(cam.th) + dy * Math.sin(cam.th)) * k; cam.t.z -= (dy * Math.cos(cam.th) - dx * Math.sin(cam.th)) * k; cam.t.x = Math.max(-45, Math.min(BB.x + BB.w / 2 + 10, cam.t.x)); cam.t.z = Math.max(-30, Math.min(dalamKini + 30, cam.t.z)); };
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); jari.set(e.pointerId, [e.clientX, e.clientY]); if (jari.size === 1) { geser = 0; const [x, y] = xy(e); cb.turun?.(bendaDi(x, y), titikDi(x, y, 9)); } });
  el.addEventListener('pointermove', e => {
    const p = jari.get(e.pointerId); const [x, y] = xy(e);
    if (!p) { if (e.pointerType !== 'touch') cb.lewat?.(titikDi(x, y, 13), bendaDi(x, y), x, y); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (jari.size === 2) { jari.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...jari.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (d0) { cam.d = Math.max(22, Math.min(620, cam.d * d0 / d)); pan(m[0] - m0[0], m[1] - m0[1]); } d0 = d; m0 = m; geser = 99; disentuh = true; kameraKe(); return; }
    geser += Math.abs(dx) + Math.abs(dy); if (geser < 6) return; jari.set(e.pointerId, [e.clientX, e.clientY]); disentuh = true;
    if (e.buttons & 6 || e.shiftKey) pan(dx, dy); else { cam.th -= dx * .006; cam.ph = Math.max(.02, Math.min(1.35, cam.ph - dy * .005)); } kameraKe();
  });
  const up = e => { const ada = jari.delete(e.pointerId); if (jari.size < 2) d0 = 0; cb.naik?.(); if (ada && !jari.size && geser < 6 && e.type === 'pointerup' && e.button === 0) { const [x, y] = xy(e); cb.klik?.(titikDi(x, y, e.pointerType === 'touch' ? 20 : 12), bendaDi(x, y)); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', () => cb.lewat?.(null));
  el.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = xy(e), k = Math.exp(e.deltaY * .0012), q = ray(), g = V3(), d0 = cam.d; q.setFromCamera({ x:x / el.clientWidth * 2 - 1, y:1 - y / el.clientHeight * 2 }, kam); const kena = q.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -2), g); zoom(k); if (kena) { const f = 1 - cam.d / d0; cam.t.x += (g.x - cam.t.x) * f; cam.t.z += (g.z - cam.t.z) * f; kameraKe(); } }, { passive:false });
}
function zoom(k) { cam.d = Math.max(22, Math.min(620, cam.d * k)); disentuh = true; kameraKe(); }
root.Panggung = { mulai, setTema, gambar, segar, tandai, zoom, layar, titikDi, cb, arah(n) { disentuh = false; n === 'atas' ? pas(.02, 0) : pas(.72, .4); }, aturMat(u) { ukMat = u; if (meja) setTema(meja); }, get mat() { return infoMat; }, get kamera() { return cam; } };
})(window);
