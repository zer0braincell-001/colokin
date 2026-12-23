// Menyamakan prompt dasar dengan isi kode. Jalankan: node alat/prompt.js   Memeriksa saja: node alat/prompt.js --cek
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '..');
for (const f of ['bahasa', 'rangkaian', 'pelajaran']) require(path.join(A, f + '.js'));
global.window = global; require(path.join(A, 'data.js'));
const { KAT } = Rkt, { L } = Materi, { OTAK } = Bahasa;
const part = Object.entries(KAT).map(([k, v]) => `${k}=${v.n}`).join('; ');
const STATUS = `Papan: ${Object.entries(OTAK).map(([k, o]) => `${o.n} (${k}, ${o.b32 ? '3,3 V, int 32 bit' : '5 V, int 16 bit'})`).join('; ')}
Part (${Object.keys(KAT).length}): ${part}
Pelajaran (${L.length - 1}): ${L.filter(l => l.id !== 'bebas').map(l => `${l.id}=${l.j}`).join('; ')}
Library sketch: Servo (Uno saja), Wire, LiquidCrystal, LiquidCrystal_I2C
Yang disederhanakan:
${Batasan.map(b => '- ' + b).join('\n')}`;
const f = path.join(A, 'PROMPT.md'), lama = fs.readFileSync(f, 'utf8'), baru = lama.replace(/\[STATUS\][\s\S]*?\[\/STATUS\]/, () => `[STATUS]\n${STATUS}\n[/STATUS]`);
const isi = /```text\n([\s\S]*?)\n```/.exec(baru)[1], js = `// Dibuat oleh alat/prompt.js. Jangan diedit.\nwindow.PromptDasar = ${JSON.stringify(isi)};\n`, fj = path.join(A, 'prompt.js');
if (process.argv.includes('--cek')) { const ok = baru === lama && fs.existsSync(fj) && fs.readFileSync(fj, 'utf8') === js; console.log(ok ? 'PROMPT SINKRON' : 'PROMPT BASI. Jalankan node alat/prompt.js'); process.exitCode = ok ? 0 : 1; }
else { fs.writeFileSync(f, baru); fs.writeFileSync(fj, js); console.log(`PROMPT.md dan prompt.js diperbarui, ${isi.length} karakter`); }
