// © 2026 TIA Corporation · Global Technology Systems — Toporov Igor Aleksandrovich, tiacorp00@gmail.com
// Lumina Звуки (portable). Local GUI for the lumina-sfx library, which is NOT bundled.
// No dependencies, Node 22.12+, Windows.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(HERE, 'public');
const _portArg = process.argv.find(a => /^--port=\d+$/.test(a));
const _portIdx = process.argv.indexOf('--port');
const START_PORT = Number(_portArg ? _portArg.slice(7) : (_portIdx >= 0 ? process.argv[_portIdx + 1] : 0)) || 8780;
const APP_ID = 'lumina-zvuki';
const NO_BROWSER = process.argv.includes('--no-browser');
const REPO_URL = 'https://github.com/LuminaBench/lumina-sfx';
const ZIP_URL = REPO_URL + '/archive/refs/heads/main.zip';

// ---- data dir: next to the app, or %APPDATA% if the app folder is read-only ----
async function pickDataDir() {
  try { const p = path.join(HERE, '.w'); await fsp.writeFile(p, ''); await fsp.rm(p); return HERE; }
  catch { return path.join(process.env.APPDATA || os.homedir(), 'Lumina-Zvuki'); }
}
const DATA = await pickDataDir();
await fsp.mkdir(DATA, { recursive: true });
const CACHE = path.join(DATA, 'cache');
const SETTINGS = path.join(DATA, 'settings.json');
const DEFAULT_SAVE = path.join(os.homedir(), 'Music', 'Lumina-Zvuki');

let settings = { libDir: '', saveDir: DEFAULT_SAVE };
try { settings = { ...settings, ...JSON.parse(await fsp.readFile(SETTINGS, 'utf8')) }; } catch {}
const saveSettings = () => fsp.writeFile(SETTINGS, JSON.stringify(settings, null, 2), 'utf8');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wav': 'audio/wav', '.json': 'application/json; charset=utf-8' };

// ---- library validation / catalog ----
async function isDir(p) { try { return (await fsp.stat(p)).isDirectory(); } catch { return false; } }
async function isFile(p) { try { return (await fsp.stat(p)).isFile(); } catch { return false; } }

// returns { ok:true, sounds } or { ok:false, code, missing }
async function validateLib(dir) {
  if (!dir || typeof dir !== 'string') return { ok: false, code: 'empty' };
  if (!(await isDir(dir))) return { ok: false, code: 'nofolder' };
  const missing = [];
  if (!(await isFile(path.join(dir, 'catalog.json')))) missing.push('catalog.json');
  if (!(await isDir(path.join(dir, 'recipes')))) missing.push('recipes');
  if (!(await isDir(path.join(dir, 'engine')))) missing.push('engine');
  if (!(await isFile(path.join(dir, 'scripts', 'install-sfx.mjs')))) missing.push('scripts/install-sfx.mjs');
  if (missing.length) return { ok: false, code: 'missing', missing };
  try {
    const c = JSON.parse(await fsp.readFile(path.join(dir, 'catalog.json'), 'utf8'));
    if (!Array.isArray(c.sounds) || !c.sounds.length) return { ok: false, code: 'badcatalog' };
    return { ok: true, sounds: c.sounds };
  } catch { return { ok: false, code: 'badcatalog' }; }
}

let lib = null; // { dir, slim, known }
async function loadLib() {
  lib = null;
  const v = await validateLib(settings.libDir);
  if (!v.ok) return v;
  lib = {
    dir: settings.libDir,
    slim: v.sounds.map(s => [s.id, s.name, s.category, s.collection || '', s.tags || [], s.durationSec, s.loopable ? 1 : 0]),
    known: new Set(v.sounds.map(s => s.id)),
  };
  return { ok: true };
}
let libState = await loadLib();

// ---- rendering via the library's own scripts ----
const inflight = new Map();
let running = 0; const waiting = [];
const slot = () => new Promise(res => { if (running < 3) { running++; res(); } else waiting.push(res); });
const release = () => { const n = waiting.shift(); if (n) n(); else running--; };

async function listVariants(id) {
  try { return (await fsp.readdir(path.join(CACHE, id, 'audio'))).filter(f => f.endsWith('.wav')).sort(); } catch { return []; }
}
async function fileSha256(fp) {
  const h = createHash('sha256');
  const s = fs.createReadStream(fp);
  for await (const chunk of s) h.update(chunk);
  return h.digest('hex');
}
// First unique WAV by SHA256. When removeDups, delete later copies this render just wrote.
async function uniqueVariants(id, { removeDups = false } = {}) {
  const dir = path.join(CACHE, id, 'audio');
  const files = await listVariants(id);
  const kept = [];
  const seen = new Set();
  for (const f of files) {
    const fp = path.join(dir, f);
    const hash = await fileSha256(fp);
    if (seen.has(hash)) {
      if (removeDups) await fsp.unlink(fp);
      continue;
    }
    seen.add(hash);
    kept.push(f);
  }
  return kept;
}
function runRender(id) {
  return new Promise((resolve, reject) => {
    const dest = path.join(CACHE, id);
    const args = [path.join(lib.dir, 'scripts', 'install-sfx.mjs'), id, '--engine', 'wav', '--dest', dest];
    const t0 = Date.now();
    const p = spawn(process.execPath, args, { cwd: lib.dir, windowsHide: true });
    let err = '';
    p.stderr.on('data', d => err += d); p.stdout.on('data', () => {});
    const timer = setTimeout(() => p.kill(), 90000);
    p.on('error', e => { clearTimeout(timer); reject(e); });
    p.on('close', async code => {
      clearTimeout(timer);
      const raw = await listVariants(id);
      if (code === 0 && raw.length) resolve({ files: await uniqueVariants(id, { removeDups: true }), ms: Date.now() - t0 });
      else reject(new Error(err.trim().split('\n').pop() || 'render failed'));
    });
  });
}
async function render(id) {
  const cached = await listVariants(id);
  if (cached.length) return { files: await uniqueVariants(id), ms: 0, cached: true };
  if (inflight.has(id)) return inflight.get(id);
  const job = (async () => { await slot(); try { return await runRender(id); } finally { release(); } })();
  inflight.set(id, job);
  try { return await job; } finally { inflight.delete(id); }
}

// ---- helpers ----
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const readBody = req => new Promise((resolve, reject) => {
  let b = ''; req.on('data', c => { b += c; if (b.length > 1e6) req.destroy(); });
  req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(e); } });
});
const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id) && lib && lib.known.has(id);
let PORT = START_PORT;
const hostOk = req => { const h = (req.headers.host || '').toLowerCase(); return h === `127.0.0.1:${PORT}` || h === `localhost:${PORT}`; };

function pickFolder(initial, title) {
  return new Promise(resolve => {
    const ps = `
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
$f = New-Object Windows.Forms.Form
$f.TopMost = $true; $f.ShowInTaskbar = $false; $f.Opacity = 0
$f.StartPosition = 'CenterScreen'; $f.Show(); $f.Activate()
$d = New-Object Windows.Forms.FolderBrowserDialog
$d.Description = $env:LUMINA_TITLE
$d.ShowNewFolderButton = $true
if ($env:LUMINA_INIT -and (Test-Path -LiteralPath $env:LUMINA_INIT)) { $d.SelectedPath = $env:LUMINA_INIT }
if ($d.ShowDialog($f) -eq 'OK') { Write-Output $d.SelectedPath }
$f.Close()`;
    const enc = Buffer.from(ps, 'utf16le').toString('base64');
    const p = spawn('powershell.exe', ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-EncodedCommand', enc],
      { env: { ...process.env, LUMINA_INIT: initial || '', LUMINA_TITLE: title || '' }, windowsHide: true });
    let out = ''; p.stdout.on('data', d => out += d);
    p.on('close', () => resolve(out.trim())); p.on('error', () => resolve(''));
  });
}

function gitAvailable() {
  return new Promise(resolve => {
    const p = spawn('git', ['--version'], { windowsHide: true });
    p.on('error', () => resolve(false)); p.on('close', c => resolve(c === 0));
  });
}

// ---- git clone job ----
let clone = { state: 'idle', dir: '', log: '' };
async function startClone(parent) {
  if (clone.state === 'running') return { error: 'busy' };
  if (!(await gitAvailable())) return { error: 'nogit' };
  if (!parent || !(await isDir(parent))) return { error: 'nofolder' };
  const target = path.join(parent, 'lumina-sfx');
  if (await isDir(target)) return { error: 'exists', dir: target };
  clone = { state: 'running', dir: target, log: '' };
  const p = spawn('git', ['clone', '--depth', '1', REPO_URL, target], { windowsHide: true });
  p.stderr.on('data', d => { clone.log = (clone.log + d).slice(-1500); });
  p.on('error', e => { clone.state = 'error'; clone.log += String(e.message); });
  p.on('close', async code => {
    if (code !== 0) { clone.state = 'error'; return; }
    const v = await validateLib(target);
    if (!v.ok) { clone.state = 'error'; clone.log += ' validation failed'; return; }
    settings.libDir = target; await saveSettings(); libState = await loadLib();
    clone.state = 'done';
  });
  return { started: true, dir: target };
}

const statusObj = async () => ({
  configured: !!lib, libDir: settings.libDir, saveDir: settings.saveDir,
  libError: lib ? null : (settings.libDir ? libState : null),
  git: await gitAvailable(), repoUrl: REPO_URL, zipUrl: ZIP_URL,
});

// ---- routes ----
async function handle(req, res) {
  if (!hostOk(req)) { res.writeHead(403); return res.end('forbidden'); }
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  if (req.method === 'POST') {
    const o = req.headers.origin;
    if (o && o !== `http://127.0.0.1:${PORT}` && o !== `http://localhost:${PORT}`) { res.writeHead(403); return res.end('forbidden'); }
  }
  try {
    if (p === '/api/ping') return json(res, 200, { app: APP_ID });
    if (p === '/api/status') return json(res, 200, await statusObj());
    if (p === '/api/catalog') {
      if (!lib) return json(res, 409, { error: 'not configured' });
      return json(res, 200, { sounds: lib.slim, saveDir: settings.saveDir });
    }

    if (p === '/api/settings' && req.method === 'POST') {
      const b = await readBody(req);
      const libDir = String(b.libDir || '').trim().replace(/^"|"$/g, '');
      const saveDir = String(b.saveDir || '').trim().replace(/^"|"$/g, '') || DEFAULT_SAVE;
      const v = await validateLib(libDir);
      if (!v.ok) return json(res, 400, { error: v.code, missing: v.missing || [] });
      try { await fsp.mkdir(saveDir, { recursive: true }); } catch { return json(res, 400, { error: 'badsave' }); }
      settings.libDir = libDir; settings.saveDir = saveDir; await saveSettings();
      libState = await loadLib();
      return json(res, 200, await statusObj());
    }

    if (p === '/api/pick-folder' && req.method === 'POST') {
      const b = await readBody(req);
      const dir = await pickFolder(b.initial, b.title);
      return json(res, 200, { dir });
    }

    if (p === '/api/clone' && req.method === 'POST') {
      const b = await readBody(req);
      const r = await startClone(String(b.parent || '').trim());
      return json(res, r.error ? 400 : 200, r);
    }
    if (p === '/api/clone-status') return json(res, 200, clone);

    if (p === '/api/render') {
      const id = url.searchParams.get('id');
      if (!validId(id)) return json(res, 400, { error: 'unknown id' });
      try {
        const r = await render(id);
        return json(res, 200, { id, ms: r.ms, cached: !!r.cached, variants: r.files.map((f, i) => ({ n: i + 1, file: f, url: `/audio/${id}/${encodeURIComponent(f)}` })) });
      } catch (e) { return json(res, 500, { error: String(e.message || e) }); }
    }

    if (p.startsWith('/audio/')) {
      const [, , id, file] = p.split('/');
      const name = decodeURIComponent(file || '');
      if (!validId(id) || !/^[a-z0-9-]+\.wav$/.test(name)) { res.writeHead(404); return res.end(); }
      const fp = path.join(CACHE, id, 'audio', name);
      try {
        const st = await fsp.stat(fp);
        res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
        return fs.createReadStream(fp).pipe(res);
      } catch { res.writeHead(404); return res.end(); }
    }

    if (p === '/api/save' && req.method === 'POST') {
      const { id, variant } = await readBody(req);
      if (!validId(id)) return json(res, 400, { error: 'unknown id' });
      const r = await render(id);
      const files = variant ? r.files.filter((f, i) => i + 1 === Number(variant)) : r.files;
      await fsp.mkdir(settings.saveDir, { recursive: true });
      const saved = [];
      for (const f of files) { const dst = path.join(settings.saveDir, f); await fsp.copyFile(path.join(CACHE, id, 'audio', f), dst); saved.push(dst); }
      return json(res, 200, { saved, dir: settings.saveDir });
    }

    if (p === '/api/open-folder' && req.method === 'POST') {
      await fsp.mkdir(settings.saveDir, { recursive: true });
      spawn('explorer.exe', [settings.saveDir], { detached: true, stdio: 'ignore' }).unref();
      return json(res, 200, { ok: true });
    }
    if (p === '/api/quit' && req.method === 'POST') { json(res, 200, { ok: true }); setTimeout(() => process.exit(0), 200); return; }

    let rel = p === '/' ? '/index.html' : p;
    const fp = path.normalize(path.join(PUBLIC, rel));
    if (!fp.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
    const data = await fsp.readFile(fp);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') { res.writeHead(404); return res.end('not found'); }
    json(res, 500, { error: String(e.message || e) });
  }
}

function openBrowser(port) {
  if (NO_BROWSER) return;
  spawn('cmd.exe', ['/c', 'start', '""', `http://127.0.0.1:${port}/`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
}
async function alreadyRunning(port) {
  try { const r = await fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(1000) }); return (await r.json()).app === APP_ID; }
  catch { return false; }
}
function listen(port) {
  const server = http.createServer(handle);
  server.once('error', async e => {
    if (e.code !== 'EADDRINUSE') throw e;
    if (await alreadyRunning(port)) { console.log('Already running / Уже запущено. Opening browser...'); openBrowser(port); setTimeout(() => process.exit(0), 500); }
    else if (port < START_PORT + 10) listen(port + 1);
    else { console.error('No free port / Нет свободного порта'); process.exit(1); }
  });
  server.listen(port, '127.0.0.1', () => {
    PORT = port;
    console.log('');
    console.log('  Lumina Zvuki: http://127.0.0.1:' + port + '/');
    console.log('  Keep this window open while you work. Close it to quit.');
    console.log('  Не закрывайте это окно, пока работаете. Закройте его, чтобы выключить программу.');
    console.log('');
    openBrowser(port);
  });
}
listen(PORT);
