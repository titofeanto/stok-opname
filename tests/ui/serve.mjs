// Server uji tampilan Stok Opname: menyajikan akar repo di http://localhost:<port> tanpa dependensi.
// Untuk halaman HTML, skrip di awal <head> mengalihkan SEMUA fetch ke script.google.com ke data sintetis
// (tidak pernah menyentuh Apps Script produksi) dan mengisi localStorage supaya aplikasi langsung terbuka.
// Parameter URL halaman: ?click=<sel>|<sel>|wait:ms  (ketuk berurutan), ?audit=1 (tulis hasil probe ke <script id="audit">).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.env.SO_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

const STUB = `<script>
(function(){
var HIT = /hitung/.test(location.pathname);
try {
  localStorage.clear();
  localStorage.setItem('so-device-id', 'd-uji');
  localStorage.setItem('so-device-name', 'HP-UJI 01');
  if (!HIT) { localStorage.setItem('so-code', 'TES-ADMIN'); localStorage.setItem('so-session', 's1'); }
  var tab = new URLSearchParams(location.search).get('tab'); if (tab) localStorage.setItem(HIT ? 'so-tab-h' : 'so-tab', tab);
} catch (e) {}
window.__errs = []; addEventListener('error', function (e) { __errs.push(String(e.message)); });
var NOW = new Date().toISOString();
var SESS = [{ id: 's1', name: 'Opname Uji Gudang A', status: 'open', createdAt: NOW, kode: 'HITUNG-UJI', master: { version: 'v1', fileName: 'uji.csv', importedAt: NOW } },
            { id: 's0', name: 'Opname Uji Lama', status: 'closed', createdAt: '2026-01-01T08:00:00.000Z', kode: 'HITUNG-LAMA', master: { version: '', fileName: '', importedAt: '' } }];
var MASTER = [['sku','barcode','barcode_karton','nama','isi_karton','stok_karton','stok_lusin','stok_pcs'],
  ['SKU-001','899000000001','','Barang Uji Satu 100 ml','24','5','0','3'],
  ['SKU-002','899000000002','','Barang Uji Dua 250 gr','12','2','1','0'],
  ['SKU-003','899000000003','','Barang Uji Tiga Sachet','','0','4','6'],
  ['SKU-004','899000000004','','Barang Uji Empat Botol Besar','6','10','0','0']];
var ROWS = [['d-uji','HP-UJI 01','SKU-001',2,1,3,NOW],['d-uji','HP-UJI 01','SKU-002',1,0,0,NOW],['d-uji','HP-UJI 01','SKU-009',0,0,4,NOW],
            ['d-lain','HP-UJI 02','SKU-001',1,0,0,NOW],['d-lain','HP-UJI 02','SKU-004',3,0,0,NOW]];
function reply(a) {
  if (a === 'init') return HIT ? { ok: true, role: 'hitung', gudang: 'Gudang Uji', serverTime: NOW, scopedSesi: 's1', sessions: [SESS[0]], master: SESS[0].master }
                             : { ok: true, role: 'admin', gudang: 'Gudang Uji', serverTime: NOW, sessions: SESS };
  if (a === 'master') return { ok: true, master: SESS[0].master, values: MASTER };
  if (a === 'rekap' || a === 'myRows') return { ok: true, rows: a === 'myRows' ? ROWS.filter(function (r) { return r[0] === 'd-uji'; }) : ROWS, serverTime: NOW };
  return { ok: true, sessions: SESS, id: 's1' };
}
var of = window.fetch;
window.fetch = function (u, o) {
  if (String(u).indexOf('script.google.com') < 0) return of(u, o);
  var a = new URL(String(u)).searchParams.get('action');
  if (o && o.body) { try { a = JSON.parse(o.body).action; } catch (e) {} }
  return Promise.resolve(new Response(JSON.stringify(reply(a)), { headers: { 'Content-Type': 'application/json' } }));
};
var CLICK = new URLSearchParams(location.search).get('click');
if (CLICK) { var steps = CLICK.split('|'), i = 0, n = 0, t = setInterval(function () {
  var st = steps[i]; if (st === undefined) { clearInterval(t); return; }
  if (st.indexOf('wait:') === 0) { n += 200; if (n >= +st.slice(5)) { i++; n = 0; } return; }
  var el = document.querySelector(st);
  if (el && el.getClientRects().length) { el.click(); i++; n = 0; } else if (++n > 40) clearInterval(t);
}, 200); }
if (new URLSearchParams(location.search).get('audit')) setTimeout(function () {
  function vis(el) { for (var e = el; e && e !== document.documentElement; e = e.parentElement) { if (e.hidden) return false; var c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return false; } var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function nm(el) { return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '') + ' «' + (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 24) + '»'; }
  var out = { primary: [], small: [], tabs: [], pressedFilled: [], errs: window.__errs };
  document.querySelectorAll('button,a[href],summary,label.btn,select').forEach(function (el) {
    if (!vis(el)) return; var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (el.classList.contains('primary')) out.primary.push(nm(el));
    if (r.height < 44 || r.width < 44) out.small.push(nm(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (el.getAttribute('role') === 'tab') out.tabs.push(nm(el) + ' sel=' + el.getAttribute('aria-selected') + ' bg=' + cs.backgroundColor + ' color=' + cs.color);
    if (el.getAttribute('aria-pressed') === 'true' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== getComputedStyle(el.parentElement).backgroundColor) out.pressedFilled.push(nm(el) + ' bg=' + cs.backgroundColor);
  });
  var s = document.createElement('script'); s.type = 'application/json'; s.id = 'audit'; s.textContent = JSON.stringify(out); document.body.appendChild(s);
}, 3500);
})();
</script>`;

// theme 'light' | 'dark' memaksa tema lewat penulisan ulang CSS (Chrome headless mengikuti tema sistem).
export function startServer(port = 8795, theme = '') {
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    // Chrome headless tidak mau lebih sempit dari ~500 px; halaman lebar HP dibungkus iframe.
    if (url.pathname === '/__frame') {
      const w = +url.searchParams.get('w') || 390, h = +url.searchParams.get('h') || 1400, u = url.searchParams.get('u') || '/';
      res.writeHead(200, { 'content-type': TYPES['.html'] });
      res.end('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#888"><iframe src="' + u.replace(/"/g, '') + '" width="' + w + '" height="' + h + '" style="border:0;display:block"></iframe>');
      return;
    }
    let rel = decodeURIComponent(url.pathname); if (rel === '/') rel = '/index.html';
    const file = path.resolve(ROOT, '.' + rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('tidak ada'); return; }
    let body = fs.readFileSync(file);
    const ext = path.extname(file);
    if (ext === '.html') body = Buffer.from(body.toString('utf8').replace(/<head>/i, '<head>' + STUB));
    if (ext === '.css' && theme) body = Buffer.from(body.toString('utf8').replace(/@media \(prefers-color-scheme: ?dark\)/g, theme === 'dark' ? '@media all' : '@media not all'));
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise(ok => srv.listen(port, () => ok(srv)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer(+(process.argv[2] || 8795), process.argv[3] || '').then(() => console.log('http://localhost:' + (process.argv[2] || 8795) + '  root=' + ROOT));
}
