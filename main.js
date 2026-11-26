import * as THREE from './three.module.min.js';
import { Book, SHEETS } from './book.js';
import { createPages, CW, CH, ar } from './pages.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070b14); scene.fog = new THREE.Fog(0x070b14, 16, 34);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);

// ---- lights + desk ----------------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xbfd2ff, 0x2a1d10, 0.75));
const lamp = new THREE.SpotLight(0xffd9a0, 420, 40, 0.62, 0.85, 1.6); lamp.position.set(-5.5, 11, 3.5); lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0003; lamp.shadow.normalBias = 0.025; lamp.shadow.radius = 5; scene.add(lamp, lamp.target);
const rim = new THREE.PointLight(0x5aa0ff, 22, 18, 1.8); rim.position.set(6, 3, -4); scene.add(rim);
function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#3a2412'); g.addColorStop(0.5, '#4a2e17'); g.addColorStop(1, '#33200f'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const y = rnd() * 1024, a = rnd() * 0.13; x.strokeStyle = `rgba(${rnd() > 0.5 ? '20,10,4' : '120,80,40'},${a})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= 1024; px += 64) x.lineTo(px, y + Math.sin(px * 0.01 + i) * 6); x.stroke(); }
  for (let k = 1; k < 5; k++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, k * 205 - 2, 1024, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const desk = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.62, metalness: 0.05 }));
desk.rotation.x = -Math.PI / 2; desk.position.y = -0.071; desk.receiveShadow = true; scene.add(desk);
// floating dust lit by the lamp
const N = 160, dpos = new Float32Array(N * 3), dseed = [];
for (let i = 0; i < N; i++) { dpos.set([(Math.random() - 0.5) * 14, Math.random() * 7, (Math.random() - 0.5) * 10], i * 3); dseed.push(Math.random() * 6.28); }
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
const sp = document.createElement('canvas'); sp.width = sp.height = 64; { const x = sp.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.09, map: new THREE.CanvasTexture(sp), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); scene.add(dust);

// ---- book + layout ----------------------------------------------------------------------
const pages = createPages();
let book = null, tall = false, target = new THREE.Vector3(), tiltX = 0, tiltY = 0, tx = 0, ty = 0;
function makeBook() {
  const keep = book ? book.t : 0; if (book) book.dispose();
  book = new Book(scene, pages, tall, renderer);
  const want = params.get('t') != null ? +params.get('t') : keep;
  setInstant(want); fitCamera(); updateHud();
}
function setInstant(t) { for (let j = 0; j <= SHEETS; j++) book.setPhi(j, j < t ? Math.PI : 0); book.update(0, true); }
function layout() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const wantTall = params.get('tall') ? params.get('tall') === '1' : h / w > 1.05;
  if (!book || wantTall !== tall) { tall = wantTall; makeBook(); } else fitCamera();
}
function fitCamera() {
  const Ws = book.Ws, Ha = book.Ha, hx = tall ? Ha / 2 : Ws, hz = tall ? Ws : Ha / 2;
  const pts = []; for (const x of [-hx, hx]) for (const z of [-hz, hz]) for (const y of [-0.1, 0.35]) pts.push(new THREE.Vector3(x, y, z));
  const elev = tall ? 1.18 : 0.98, dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
  let lo = 4, hi = 60; target.set(0, 0, tall ? 0.0 : 0.15);
  for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2; camera.position.copy(target).addScaledVector(dir, d); camera.lookAt(target); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let ok = true; for (const p of pts) { const q = p.clone().project(camera); if (Math.abs(q.x) > (tall ? 0.97 : 0.88) || q.y > 0.82 || q.y < -0.74) ok = false; } if (ok) hi = d; else lo = d; }
  camDir = dir; camDist = hi * 1.0; applyCamera();
}
let camDir = new THREE.Vector3(0, 1, 1), camDist = 12;
function applyCamera() { camera.position.copy(target).addScaledVector(camDir, camDist); camera.position.x += tx * 1.2; camera.position.z += ty * 0.8; camera.lookAt(target); }

// ---- audio ------------------------------------------------------------------------------
let actx = null, master = null, soundOn = true, drone = null;
function audioInit() { if (actx) return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(actx.destination); startDrone(); } catch { /* no audio */ } }
function startDrone() { const g = actx.createGain(); g.gain.value = 0.0; g.connect(master); g.gain.linearRampToValueAtTime(0.05, actx.currentTime + 3); [110, 164.8, 220.4].forEach((f, i) => { const o = actx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const l = actx.createOscillator(), lg = actx.createGain(); l.frequency.value = 0.07 + i * 0.03; lg.gain.value = 1.5; l.connect(lg).connect(o.frequency); o.connect(g); o.start(); l.start(); }); drone = g; }
function swish(speed = 1) { if (!actx) return; const dur = 0.5 / speed, b = actx.createBuffer(1, actx.sampleRate * dur, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
  const s = actx.createBufferSource(); s.buffer = b; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(900, actx.currentTime); f.frequency.exponentialRampToValueAtTime(3800, actx.currentTime + dur * 0.8);
  const g = actx.createGain(); g.gain.value = 0.35; s.connect(f).connect(g).connect(master); s.start(); }
function ping(freq = 880) { if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.7); o.connect(g).connect(master); o.start(); o.stop(actx.currentTime + 0.75); }
const buzz = (p) => { if (soundOn && navigator.vibrate) navigator.vibrate(p); };

// ---- turning ----------------------------------------------------------------------------
let drag = null;
function updateHud() { const t = book.t; $('#pos').textContent = t === 0 ? 'الغلاف' : t > SHEETS ? 'النهاية' : `${ar(t)} / ${ar(SHEETS + 1)}`; $('#prev').disabled = t === 0; $('#next').disabled = t > SHEETS; }
function stepDir(dir, dur = 0.85) {
  if (book.busy()) return false; const t = book.t;
  if (dir > 0 && t <= SHEETS) { book.animateTo(t, Math.PI, dur, done); swish(0.85 / dur * 0.85); return true; }
  if (dir < 0 && t >= 1) { book.animateTo(t - 1, 0, dur, done); swish(0.85 / dur * 0.85); return true; }
  return false;
}
function done() { updateHud(); buzz(10); ping(520 + book.t * 40); }
function goTo(n) { if (n === book.t) return; const dir = n > book.t ? 1 : -1; const tick = () => { if (book.t === n) return; if (!stepDir(dir, 0.42)) return setTimeout(tick, 60); setTimeout(tick, 120); }; tick(); }
const api = { goTo };
$('#next').onclick = () => { audioInit(); stepDir(1); }; $('#prev').onclick = () => { audioInit(); stepDir(-1); };
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') stepDir(1); if (e.key === 'ArrowRight') stepDir(-1); if (e.key === 'ArrowUp' && tall) stepDir(1); if (e.key === 'ArrowDown' && tall) stepDir(-1); });

// ---- pointer: raycast to page canvas coordinates for the interactive pages -------------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(ev) {
  ndc.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const h = book.hitMeshes(); const out = [];
  for (const [mesh, idx] of [[h.L, h.Lidx], [h.R, h.Ridx]]) { if (!mesh) continue; const r = ray.intersectObject(mesh, false)[0]; if (r && r.uv) return { idx, x: r.uv.x * CW, y: (1 - r.uv.y) * CH }; }
  return null;
}
const now = () => performance.now() / 1000;
canvas.addEventListener('pointerdown', (e) => {
  if (!started) return; audioInit(); canvas.setPointerCapture(e.pointerId);
  const hit = book.busy() ? null : pick(e); const pg = hit && pages[hit.idx];
  drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, mode: 'wait', hit, pg, unit: null, p: 0, vx: 0, last: performance.now() };
  if (pg && pg.demo && pg.demo.onMove) { drag.mode = 'demo'; pg.demo.onDown && pg.demo.onDown(pg, hit.x, hit.y, now(), api); buzz(6); }
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) { if (!drag && started) { tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5); } return; }
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, nowT = performance.now(); drag.vx = (e.clientX - drag.x) / Math.max(1, nowT - drag.last); drag.vy = (e.clientY - drag.y) / Math.max(1, nowT - drag.last); drag.x = e.clientX; drag.y = e.clientY; drag.last = nowT;
  if (drag.mode === 'demo') { const hit = pick(e); if (hit && hit.idx === drag.pg.i) drag.pg.demo.onMove(drag.pg, hit.x, hit.y, now()); return; }
  const major = tall ? -dy : dx, minor = tall ? dx : dy;
  if (drag.mode === 'wait' && Math.abs(major) > 10 && Math.abs(major) > Math.abs(minor)) {
    const dir = major > 0 ? 1 : -1, t = book.t; if ((dir > 0 && t > SHEETS) || (dir < 0 && t < 1)) { drag.mode = 'none'; return; }
    drag.mode = 'turn'; drag.dir = dir; drag.unit = dir > 0 ? t : t - 1; book.dragging = drag.unit; swish(0.7);
  }
  if (drag.mode === 'turn') { const span = tall ? innerHeight * 0.55 : innerWidth * 0.5; let p = (drag.dir * major) / span; p = Math.max(0, Math.min(1, p)); drag.p = p; const from = drag.dir > 0 ? 0 : Math.PI, to = drag.dir > 0 ? Math.PI : 0; book.setPhi(drag.unit, from + (to - from) * p); }
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
  if (d.mode === 'turn') { const v = (tall ? -d.vy : d.vx) * d.dir; const commit = d.p > 0.35 || v > 0.6; book.dragging = null; const target = d.dir > 0 ? (commit ? Math.PI : 0) : (commit ? 0 : Math.PI); book.animateTo(d.unit, target, 0.5, commit ? done : () => updateHud()); if (commit) swish(1.2); }
  else if (d.mode === 'wait' && d.pg && d.pg.demo && d.pg.demo.onDown) { d.pg.demo.onDown(d.pg, d.hit.x, d.hit.y, now(), api); buzz(8); ping(700); }
  else if (d.mode === 'wait') { /* tap on a text page: nothing */ }
  book.dragging = null;
}
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

// ---- device tilt (phones) ----------------------------------------------------------------------
function onTilt(e) { if (e.gamma == null) return; const g = Math.max(-30, Math.min(30, e.gamma)) / 30, b = Math.max(-30, Math.min(30, (e.beta || 45) - 45)) / 30; tx += (g * 0.5 - tx) * 0.1; ty += (b * 0.5 - ty) * 0.1; }
async function enableTilt() { try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } addEventListener('deviceorientation', onTilt); } catch { /* denied */ } }

// ---- start overlay + HUD ------------------------------------------------------------------------
let started = !!params.get('nostart');
if (started) $('#intro').remove();
if ($('#go')) $('#go').onclick = () => { started = true; audioInit(); enableTilt(); $('#intro').classList.add('hide'); setTimeout(() => $('#intro')?.remove(), 700); setTimeout(() => stepDir(1, 1.1), 500); };
$('#snd').onclick = () => { soundOn = !soundOn; $('#snd').setAttribute('aria-pressed', String(soundOn)); $('#snd').textContent = soundOn ? '🔊' : '🔇'; if (master) master.gain.value = soundOn ? 1 : 0; };
addEventListener('resize', layout); layout();
setTimeout(() => $('#loading')?.remove(), 100);

// ---- frame loop -----------------------------------------------------------------------------------
const clock = new THREE.Clock(); let acc = 0, shown = new Set();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime; acc += dt;
  book.update(dt);
  const h = book.hitMeshes(), vis = [h.Lidx, h.Ridx].filter((i) => i >= 0 && i <= 16);
  for (const i of vis) if (!shown.has(i)) { pages[i].onShow && pages[i].onShow(pages[i]); }
  shown = new Set(vis);
  if (acc > 1 / 30) { acc = 0; for (const i of vis) { const p = pages[i]; if (p.live) { p.draw(p.ctx, now()); book.tex[i].needsUpdate = true; } } }
  const p = dust.geometry.getAttribute('position'); for (let i = 0; i < N; i++) { let y = p.getY(i) + dt * 0.12; if (y > 7) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.3 + dseed[i]) * dt * 0.08); } p.needsUpdate = true;
  applyCamera(); renderer.render(scene, camera);
});
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !params.get('nosw')) navigator.serviceWorker.register('./sw.js').catch(() => {});
