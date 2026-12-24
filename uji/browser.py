"""Uji tampilan di browser sungguhan. Butuh: pip install playwright && playwright install chromium
Jalankan: python3 uji/browser.py [folder_gambar]
three.js diambil dari CDN; kalau jaringan ditutup, taruh salinan r128 di uji/three.min.js."""
import sys, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
AKAR = pathlib.Path(__file__).resolve().parent.parent; KE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); KE.mkdir(parents=True, exist_ok=True)
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(AKAR))); threading.Thread(target=sv.serve_forever, daemon=True).start()
lokal = AKAR / 'uji' / 'three.min.js'; galat = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
    def buka(w, h, gelap=False):
        g = b.new_context(viewport={'width': w, 'height': h}, color_scheme='dark' if gelap else 'light').new_page(); g.on('pageerror', lambda e: galat.append(str(e)))
        if lokal.exists(): g.route('**/three.min.js', lambda r: r.fulfill(body=lokal.read_text(), content_type='text/javascript'))
        g.route('**/fonts.g*/**', lambda r: r.abort()); g.goto(f'http://127.0.0.1:{sv.server_port}/'); g.wait_for_timeout(1500); return g
    ids = buka(1200, 800).evaluate("Materi.L.filter(l => l.id !== 'bebas').map(l => l.id)")
    g = buka(1440, 900)
    for i in ids:  # setiap pelajaran: pasang semua contoh, jalankan sebentar, simpan gambarnya
        g.click('.tab[data-t=langkah]'); g.click('#bukaDaftar'); g.click(f'#daftar [data-id={i}]')
        for _ in range(12):
            if not g.locator('[data-bantu]').count():
                n = g.evaluate("(() => { const i = document.querySelector('.lk li.kini'); if (!i) return false; const k = [...i.parentNode.children].indexOf(i), P = Materi.L.find(l => l.id === '%s'); return P.langkah.slice(k + 1).some(q => q.pasang); })()" % i)
                if n: g.evaluate("(() => { const P = Materi.L.find(l => l.id === '%s'); P.langkah.forEach(q => q.pasang && Materi.pasang(__uji.S, q.pasang)); __uji.S.ubah(); Panggung.gambar(__uji.S); })()" % i)
                break
            g.click('[data-bantu]'); g.wait_for_timeout(120)
        if i == 'baterai': g.click('#alam [data-k=usb]')
        g.click('#jalan'); g.wait_for_timeout(900); jalan = g.evaluate('!!__uji.M'); g.screenshot(path=str(KE / f'{i}.png')); print(i, 'jalan' if jalan else 'TIDAK JALAN: ' + g.inner_text('#pesan'))
        if not jalan: galat.append(i + ' tidak jalan')
        else: g.click('#jalan')
    # Layar uji: seretan sungguhan harus sampai ke titik lewat sensor, program, dan paket
    g.click('.tab[data-t=langkah]'); g.click('#bukaDaftar'); g.screenshot(path=str(KE / '_daftar.png')); g.click('#daftar [data-id=ninja2]'); g.wait_for_timeout(300)
    g.click('#jalan'); g.wait_for_function('__uji.st.paket > 5', timeout=60000); g.locator('#layarUji').scroll_into_view_if_needed(); k = g.locator('#layarUji').bounding_box(); cx, cy = k['x'] + k['width'] / 2, k['y'] + k['height'] / 2
    g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx + 90, cy - 60, steps=12); g.mouse.up(); g.wait_for_timeout(5000); t = g.evaluate('[__uji.st.layar.x, __uji.st.layar.y]'); print('titik setelah seret kanan-atas:', t); g.screenshot(path=str(KE / '_layar.png'))
    # rakitan miring utuh: jarak kaki sensor ke lubangnya tidak boleh berubah, dan lubang tetap bisa ditunjuk
    q = g.evaluate("(() => { const h = __uji.S.parts.find(p => p.t === 'mpu').h; return h.map(t => { const [x, y] = Panggung.layar(t); return Panggung.titikDi(x, y, 6) === t; }); })()"); print('lubang tetap cocok saat miring:', all(q))
    if not all(q): galat.append('titik meleset saat rakitan miring')
    if not (t[0] > 190 and t[1] < 85): galat.append(f'layar uji tidak mengikuti seretan {t}')
    for nama, w, h, gelap in [('gelap', 1440, 900, True), ('hp', 390, 800, False)]:
        q = buka(w, h, gelap); lebar = q.evaluate('document.documentElement.scrollWidth'); q.screenshot(path=str(KE / f'_{nama}.png'))
        if lebar > w: galat.append(f'{nama}: halaman melebar {lebar}px')
    b.close()
print('\n'.join(galat) if galat else 'BROWSER LOLOS'); sys.exit(bool(galat))
