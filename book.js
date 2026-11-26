// 3D book: right-to-left binding. Unread pages stack on the LEFT of the spine, read pages on the RIGHT.
// "wide" mode: spine vertical on screen (landscape). "tall" mode: book rotated 90deg so the spine is horizontal (portrait phones).
import * as THREE from './three.module.min.js';
const M = 7, TH = 0.013, COLS = 30, CT = 0.07; // paper sheets, sheet thickness, columns, cover thickness
const ease = (x) => x * x * (3 - 2 * x);

export class Book {
  constructor(scene, pages, tall, renderer) {
    this.scene = scene; this.pages = pages; this.tall = tall;
    this.Ws = tall ? 4 : 3; this.Ha = tall ? 3 : 4;
    this.phi = new Array(M + 1).fill(0); // unit 0 = cover, 1..M = paper sheets
    this.anim = new Map(); this.dirty = true; this.t = 0;
    this.group = new THREE.Group(); this.group.rotation.y = tall ? Math.PI / 2 : 0; scene.add(this.group);
    this.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.tex = pages.map((p) => { const t = new THREE.CanvasTexture(p.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.maxAniso; if (p.live) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; });
    this.build();
  }
  geo(Ws, Ha, cols, face) {
    const g = new THREE.BufferGeometry(), n = (cols + 1) * 2, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= cols; i++) for (let r = 0; r < 2; r++) {
      const s = i / cols, z = r ? Ha / 2 : -Ha / 2, k = i * 2 + r;
      const along = (z + Ha / 2) / Ha; let u, v;
      if (!this.tall) { u = face === 'back' ? s : 1 - s; v = 1 - along; } else { v = face === 'back' ? s : 1 - s; u = along; }
      uv[k * 2] = u; uv[k * 2 + 1] = v;
      pos[k * 3] = -s * Ws; pos[k * 3 + 2] = z;
    }
    for (let i = 0; i < cols; i++) { const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3; idx.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  mat(map, side) { return new THREE.MeshStandardMaterial({ map, side, roughness: 0.85, metalness: 0, shadowSide: THREE.DoubleSide }); }
  build() {
    const { Ws, Ha, group } = this; this.units = [];
    // back board with end page on top (unread side, left)
    const Wc = Ws + 0.1, Hc = Ha + 0.12;
    const leather = new THREE.MeshStandardMaterial({ color: 0x0c3f4d, roughness: 0.55, metalness: 0.1 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(Wc, CT, Hc), leather); board.position.set(-Wc / 2, -CT / 2, 0); board.castShadow = board.receiveShadow = true; group.add(board);
    const endG = this.geo(Ws, Ha, 1, 'front'); const end = new THREE.Mesh(endG, this.mat(this.tex[16], THREE.FrontSide)); end.position.y = 0.002; end.receiveShadow = true; group.add(end); this.endMesh = end;
    this.spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, Hc), leather); this.spine.castShadow = true; group.add(this.spine);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe9dcbc, roughness: 1 });
    this.blockL = new THREE.Mesh(new THREE.BoxGeometry(Ws - 0.02, 1, Ha - 0.02), edgeMat); this.blockR = this.blockL.clone();
    this.blockL.receiveShadow = this.blockR.receiveShadow = true; group.add(this.blockL, this.blockR);
    // cover: rigid box hinged at the spine, art on the outside, first text page on the inside
    const cover = new THREE.Group(); const cb = new THREE.Mesh(new THREE.BoxGeometry(Wc, CT, Hc), leather); cb.position.set(-Wc / 2, CT / 2, 0); cb.castShadow = cb.receiveShadow = true; cover.add(cb);
    const out = new THREE.Mesh(this.geo(Wc, Hc - 0.12 + 0.12, 1, 'front'), this.mat(this.tex[0], THREE.FrontSide)); out.scale.set(1, 1, 1); out.position.y = CT + 0.002; out.receiveShadow = true; cover.add(out);
    const inn = new THREE.Mesh(this.geo(Wc - 0.04, Hc - 0.04, 1, 'back'), this.mat(this.tex[1], THREE.BackSide)); inn.position.set(0, -0.002, 0); inn.receiveShadow = true; cover.add(inn);
    this.cover = cover; this.coverInner = inn; this.coverOuter = out; group.add(cover);
    this.units[0] = { cover: true };
    for (let j = 1; j <= M; j++) {
      const gA = this.geo(Ws, Ha, COLS, 'front'), gB = this.geo(Ws, Ha, COLS, 'back'); gB.setAttribute('position', gA.getAttribute('position')); gB.setAttribute('normal', gA.getAttribute('normal'));
      const f = new THREE.Mesh(gA, this.mat(this.tex[2 * j], THREE.FrontSide)), b = new THREE.Mesh(gB, this.mat(this.tex[2 * j + 1], THREE.BackSide));
      f.castShadow = b.castShadow = true; f.receiveShadow = b.receiveShadow = true; group.add(f, b); this.units[j] = { f, b, g: gA };
    }
    this.update(0, true);
  }
  // visible, flat page meshes for hit testing: [rightPageMesh, leftPageMesh]
  hitMeshes() {
    const t = this.t, R = t === 0 ? null : (t === 1 ? this.coverInner : this.units[t - 1].b), L = t === M + 1 ? this.endMesh : (t === 0 ? this.coverOuter : this.units[t].f);
    return { R, L, Ridx: 2 * t - 1, Lidx: t === 0 ? 0 : 2 * t };
  }
  setPhi(j, v) { this.phi[j] = Math.max(0, Math.min(Math.PI, v)); this.dirty = true; }
  settleT() { let t = 0; for (let j = 0; j <= M; j++) if (this.phi[j] > Math.PI / 2) t++; this.t = t; return t; }
  animateTo(j, target, dur = 0.85, cb) { this.anim.set(j, { from: this.phi[j], to: target, t: 0, dur, cb }); }
  busy() { return this.anim.size > 0 || this.dragging != null; }
  update(dt, force) {
    for (const [j, a] of this.anim) { a.t += dt; const k = Math.min(1, a.t / a.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; this.phi[j] = a.from + (a.to - a.from) * e; this.dirty = true; if (k >= 1) { this.anim.delete(j); a.cb && a.cb(j); } }
    this.settleT();
    if (!this.dirty && !force) return; this.dirty = false;
    const { Ws, Ha, phi } = this, EPS = 1e-3;
    const st = []; let nL = 0, nR = 0; for (let j = 1; j <= M; j++) { st[j] = phi[j] < EPS ? 'L' : phi[j] > Math.PI - EPS ? 'R' : 'F'; if (st[j] === 'L') nL++; else if (st[j] === 'R') nR++; }
    // cover
    const pc = phi[0]; this.cover.rotation.z = -pc; this.cover.position.y = (nL + 1) * TH * (1 - ease(pc / Math.PI)) + (pc / Math.PI > 0.5 ? 0 : 0);
    const coverRestTop = (M + 1) * TH * (1 - ease(pc / Math.PI));
    this.cover.position.y = coverRestTop; this.cover.position.x = 0;
    const pad = this.tall ? 0 : 0;
    let lc = 0, rc = 0; for (let j = 1; j <= M; j++) { if (st[j] === 'L') lc++; else if (st[j] === 'R') rc++; }
    for (let j = 1; j <= M; j++) {
      const u = this.units[j], p = phi[j];
      let yl, yr; // top-of-stack heights on each side for this sheet
      if (st[j] === 'L') { let c = 0; for (let k = j; k <= M; k++) if (st[k] === 'L') c++; u.f.position.y = u.b.position.y = 0; this.bend(u, 0, c * TH, c * TH); continue; }
      if (st[j] === 'R') { let c = 0; for (let k = 1; k <= j; k++) if (st[k] === 'R') c++; this.bend(u, Math.PI, c * TH, c * TH); continue; }
      yl = (nL + 1) * TH; yr = (nR + 1) * TH; this.bend(u, p, yl, yr);
    }
    const hl = Math.max(0.001, nL * TH - 0.004), hr = Math.max(0.001, nR * TH - 0.004);
    this.blockL.visible = nL > 0; this.blockL.scale.y = hl; this.blockL.position.set(-Ws / 2, hl / 2, 0);
    this.blockR.visible = nR > 0; this.blockR.scale.y = hr; this.blockR.position.set(Ws / 2, hr / 2, 0);
    const sh = coverRestTop + CT + CT; this.spine.scale.y = sh; this.spine.position.set(0.04, sh / 2 - CT, 0);
    // centre a closed book
    this.group.position.set(0, 0, 0);
    const open = ease(Math.min(1, pc / Math.PI)); const off = (Ws / 2) * (1 - open) * 1;
    const o = new THREE.Vector3(off, 0, 0); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.tall ? Math.PI / 2 : 0); this.group.position.copy(o);
    // closed book also hides the right-hand (read) side objects naturally; keep cover-out visible only when closed-ish
    this.coverOuter.visible = pc < Math.PI / 2; this.coverInner.visible = pc >= Math.PI / 2 || true;
  }
  bend(u, phi, yl, yr) {
    const { Ws } = this, pos = u.g.getAttribute('position'), n = COLS; const w = Ws / n;
    const e = ease(phi / Math.PI), y0 = yl + (yr - yl) * e + 0.22 * Math.sin(phi), curl = 1.15 * Math.sin(phi) + 0.0;
    let x = 0, y = y0, a;
    for (let i = 0; i <= n; i++) {
      if (i > 0) { const s = (i - 0.5) / n; a = phi - curl * s; x += -Math.cos(a) * w; y += Math.sin(a) * w; }
      for (let r = 0; r < 2; r++) { const k = i * 2 + r; pos.setX(k, x); pos.setY(k, y); }
    }
    pos.needsUpdate = true; u.g.computeVertexNormals(); u.g.getAttribute('normal').needsUpdate = true; u.g.computeBoundingSphere();
  }
  dispose() { this.scene.remove(this.group); this.group.traverse((o) => { o.geometry?.dispose(); }); }
}
export const SHEETS = M;
