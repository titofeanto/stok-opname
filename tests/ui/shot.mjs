// Tangkapan layar dan audit Stok Opname lewat Chrome headless, data sintetis.
// Pakai: node shot.mjs <index|hitung> <tab> [lebar=390] [tema=light|dark] [--click 'sel|sel|wait:800'] [--audit]
// Hasil: $TMPDIR/so-shots/<halaman>-<tab>-<lebar>-<tema>[-klik].png ; --audit mencetak JSON probe (lebar minimal 500 = tata letak HP <=760).
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from './serve.mjs';

const argv = process.argv.slice(2); let click = '', audit = false;
const ci = argv.indexOf('--click'); if (ci >= 0) { click = argv[ci + 1] || ''; argv.splice(ci, 2); }
const ai = argv.indexOf('--audit'); if (ai >= 0) { audit = true; argv.splice(ai, 1); }
const [page = 'index', tab = 'hitung', width = '390', theme = 'light'] = argv;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dir = path.join(process.env.TMPDIR || os.tmpdir(), 'so-shots'); fs.mkdirSync(dir, { recursive: true });
const out = path.join(dir, `${page}-${tab}-${width}-${theme}${click ? '-klik' : ''}.png`);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'so-prof-'));
const port = 8795 + Math.floor(Math.random() * 100);
const srv = await startServer(port, theme);
try {
  const q = `?tab=${tab}${page === 'hitung' ? '&k=HITUNG-UJI' : ''}${click ? '&click=' + encodeURIComponent(click) : ''}${audit ? '&audit=1' : ''}`;
  const target = `/${page}.html${q}`;
  const base = ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + prof, '--virtual-time-budget=8000'];
  if (audit) {
    const w = Math.max(+width, 500);
    const { stdout } = await promisify(execFile)(CHROME, [...base, `--window-size=${w},900`, '--dump-dom', `http://localhost:${port}${target}`], { timeout: 60000, maxBuffer: 30e6 });
    const m = stdout.match(/<script type="application\/json" id="audit">([\s\S]*?)<\/script>/);
    console.log(m ? JSON.stringify(JSON.parse(m[1]), null, 1) : 'AUDIT GAGAL: probe tidak tertulis');
  } else {
    const url = +width < 500 ? `http://localhost:${port}/__frame?w=${width}&h=1400&u=${encodeURIComponent(target)}` : `http://localhost:${port}${target}`;
    await promisify(execFile)(CHROME, [...base, `--window-size=${Math.max(+width, 500)},1400`, '--screenshot=' + out, url], { timeout: 60000 });
    console.log(out, fs.statSync(out).size + ' bytes');
  }
} finally { srv.close(); fs.rmSync(prof, { recursive: true, force: true }); }
