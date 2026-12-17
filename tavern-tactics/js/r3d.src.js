/* O'Neills Tavern Tactics 5.0 "The Third Dimension": the WebGL board (three.js).
 * Presentation only. It reads the live table through window.OnyxGame3D (set up in game.js) and sends taps back
 * through the same tap() the classic board uses, so rules, saves and online rooms are untouched.
 * Source: js/r3d.src.js, bundled with three.js into js/r3d.js (esbuild, see tavern-tactics/3d/BUILD.md).
 * Models: KayKit packs by Kay Lousberg (CC0), see CREDITS.md. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

const VER = (document.currentScript && (document.currentScript.src.match(/[?&]v=([\w.]+)/) || [])[1]) || "";
const BASE = "3d/";
const KM = "onyx-gfx", KQ = "onyx-gfxq";
const SQ3 = Math.sqrt(3), HS = 2 / SQ3; // hex circumradius (KayKit hexes are 2 wide flat-to-flat)
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const hasGL2 = (() => { try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch (e) { return false; } })();
let mode = ls.get(KM) || (hasGL2 && !(navigator.deviceMemory && navigator.deviceMemory < 2) ? "3d" : "2d");
if (!hasGL2) mode = "2d";
let quality = ls.get(KQ) || ((navigator.hardwareConcurrency || 4) <= 4 || Math.min(screen.width, screen.height) < 500 ? "med" : "high");
const A = () => window.OnyxGame3D;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- renderer, scene, lights ----------
let R = null, scene, camera, composer, bloom, fxaa, vig, canvas, ready = false, loading = null, lcKit = false, failed = false;
let sun, hemi, amb, lamps = [], tableMesh;
const clock = { elapsedTime: 0 };
const root = new THREE.Group(), boardG = new THREE.Group(), unitG = new THREE.Group(), fxG = new THREE.Group();
root.add(boardG, unitG, fxG);
const LIB = {}; // name -> Object3D prototype
const CH = {}; // character name -> gltf scene
let CLIPS = {};

function initGL() {
  canvas = document.createElement("canvas");
  canvas.id = "board3d"; canvas.setAttribute("aria-label", "Game board (3D)");
  const b = $("#board"); b.parentNode.insertBefore(canvas, b.nextSibling);
  R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.add(root);
  scene.background = new THREE.Color(0x0d1511);
  scene.fog = new THREE.Fog(0x0d1511, 40, 90);
  camera = new THREE.PerspectiveCamera(38, 1, 0.3, 200);
  sun = new THREE.DirectionalLight(0xffe6c4, 2.2); sun.position.set(-14, 26, 12); sun.castShadow = true;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  hemi = new THREE.HemisphereLight(0xcfe0ff, 0x3b4a2c, 1.0); scene.add(hemi);
  amb = new THREE.AmbientLight(0xffffff, 0.18); scene.add(amb);
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffc070, 0, 7, 1.6); l.visible = false; scene.add(l); lamps.push(l); }
  const tm = new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 0.9 });
  tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), tm); tableMesh.rotation.x = -Math.PI / 2; tableMesh.position.y = -1.02; tableMesh.receiveShadow = true; scene.add(tableMesh);
  composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.45, 0.88); composer.addPass(bloom);
  vig = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amt: { value: 0.32 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float amt;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.85,.2,length(d)*1.25);c.rgb*=mix(1.-amt,1.,v);gl_FragColor=c;}" });
  composer.addPass(vig);
  composer.addPass(new OutputPass());
  fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);
  bindInput(); addHud();
  window.addEventListener("resize", resize); resize();
  applyQuality();
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); failed = true; toast("3D stopped (the graphics driver reset). Classic 2D is showing."); setMode("2d"); });
}
function dprFor() { return Math.min(window.devicePixelRatio || 1, quality === "high" ? 2 : quality === "med" ? 1.5 : 1); }
function resize() {
  if (!R) return;
  const w = window.innerWidth, h = window.innerHeight, d = dprFor();
  R.setPixelRatio(d); R.setSize(w, h, false); composer.setPixelRatio(d); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  fxaa.material.uniforms.resolution.value.set(1 / (w * d), 1 / (h * d));
  bloom.resolution.set(w / 2, h / 2);
}
function applyQuality() {
  if (!R) return;
  const hi = quality === "high", lo = quality === "low";
  R.shadowMap.enabled = !lo; sun.castShadow = !lo;
  const sz = hi ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  bloom.enabled = hi; fxaa.enabled = !lo; vig.enabled = !lo;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  resize(); labels();
}

// ---------- assets ----------
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
function loadGLB(name, onp) { return new Promise((res, rej) => loader.load(BASE + name + ".glb" + (VER ? "?v=" + VER : ""), res, onp, rej)); }
async function loadKit(lc) {
  const files = ["hex", "gear", "chars/anims", "chars/Knight", "chars/Barbarian", "chars/Mage", "chars/Rogue", "chars/Rogue_Hooded", "chars/Skeleton_Warrior", "chars/Skeleton_Minion", "chars/Skeleton_Rogue", "chars/Skeleton_Mage"];
  if (lc) files.push("lc");
  const prog = new Array(files.length).fill(0), size = [1500, 200, 620, 170, 150, 145, 150, 145, 165, 145, 150, 130, 410];
  const tot = size.slice(0, files.length).reduce((a, b) => a + b, 0);
  showLoad(0);
  const res = await Promise.all(files.map((f, i) => loadGLB(f, (e) => { prog[i] = e.total ? e.loaded / e.total : 0.5; showLoad(prog.reduce((a, p, j) => a + p * size[j], 0) / tot); }).then((g) => { prog[i] = 1; return g; })));
  res.forEach((g, i) => {
    const f = files[i];
    if (f === "chars/anims") { CLIPS = {}; for (const c of g.animations) CLIPS[c.name] = c; return; }
    if (f === "hex" && g.scene.getObjectByName("hex_grass")) { const lt = g.scene.getObjectByName("hex_grass").clone(); lt.name = "hex_plain"; const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }); lt.traverse((o) => { if (o.isMesh) o.material = pm; }); LIB.hex_plain = lt; }
    if (f.startsWith("chars/")) { const nm = f.slice(6); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); CH[nm] = g.scene; return; }
    for (const n of g.scene.children) { LIB[n.name] = n; n.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  });
  if (lc) lcKit = true;
  showLoad(1);
}
function showLoad(p) {
  let el = $("#r3d-load");
  if (!el) { el = document.createElement("div"); el.id = "r3d-load"; el.innerHTML = '<b>Setting the 3D table</b><i><s></s></i>'; document.body.appendChild(el); }
  el.hidden = p >= 1; el.querySelector("s").style.width = Math.round(p * 100) + "%";
}

// ---------- instancing helper (board tiles and props) ----------
class Inst {
  constructor() { this.lists = new Map(); }
  add(name, m, tk, col) { const proto = LIB[name]; if (!proto) return; let l = this.lists.get(name); if (!l) this.lists.set(name, (l = [])); l.push({ m, tk, col: col || [1, 1, 1] }); }
  build(group) {
    this.meshes = [];
    for (const [name, list] of this.lists) {
      const proto = LIB[name]; proto.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(proto.matrixWorld).invert();
      proto.traverse((o) => {
        if (!o.isMesh) return;
        const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
        im.castShadow = true; im.receiveShadow = true;
        const mm = new THREE.Matrix4();
        list.forEach((it, i) => { mm.multiplyMatrices(it.m, local); im.setMatrixAt(i, mm); im.setColorAt(i, new THREE.Color(...it.col)); });
        im.userData.list = list; im.userData.local = local;
        group.add(im); this.meshes.push(im);
      });
    }
  }
  recolor(f) { // f(item) -> [r,g,b] or null to hide
    const c = new THREE.Color(), mm = new THREE.Matrix4(), z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const im of this.meshes) {
      const list = im.userData.list; let mtx = false;
      list.forEach((it, i) => {
        const k = f(it);
        if (!k) { if (!it.hid) { im.setMatrixAt(i, z); it.hid = 1; mtx = true; } return; }
        if (it.hid) { mm.multiplyMatrices(it.m, im.userData.local); im.setMatrixAt(i, mm); it.hid = 0; mtx = true; }
        c.setRGB(it.col[0] * k, it.col[1] * k, it.col[2] * k); im.setColorAt(i, c);
      });
      im.instanceColor.needsUpdate = true; if (mtx) im.instanceMatrix.needsUpdate = true;
    }
  }
}

// ---------- board ----------
let B = null; // { cols, rows, ox, oz, inst, water, mist, sig }
const TH = { ".": 0, p: 0, f: 0.03, r: 0.03, g: 0.06, G: 0.1, h: 0.16, x: 0.2, m: -0.1, d: -0.42, w: -0.42 };
const hexWorld = (c, r) => ({ x: 2 * (c + 0.5 * (r & 1)) - B.ox, z: 1.5 * HS * r - B.oz });
function tileH(c, r) { const G = A().G; const t = G.map[r * B.cols + c]; return t ? TH[t.t] || 0 : 0; }
function hexY(c, r) { const G = A().G; const t = G && G.map[r * B.cols + c]; if (!t) return 0; return t.t === "w" || t.t === "d" ? -0.18 : (TH[t.t] || 0) + (t.t === "h" ? 0.22 : t.t === "x" ? 0.6 : 0); }
const M4 = (x, y, z, ry, s, sy) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(s || 1, sy || s || 1, s || 1));
function mapSig(G) { let s = A().COLS + "x" + A().ROWS + (G.lc ? "L" : "O"); for (const t of G.map) s += t.t + (t.owner || "") + (t.searched ? "s" : "") + (t.tav ? "T" : ""); return s; }
function fogSig(G) { const v = A().vis; let s = ""; for (let i = 0; i < G.map.length; i++) s += (v[i] ? 2 : G.explored[i] ? 1 : 0); return s; }

function buildBoard() {
  const api = A(), G = api.G, cols = api.COLS, rows = api.ROWS, lc = !!G.lc;
  if (B) { boardG.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); boardG.clear(); }
  B = { cols, rows, lc, ox: (2 * (cols - 1) + 1) / 2, oz: (1.5 * HS * (rows - 1)) / 2 };
  const I = new Inst(); B.inst = I;
  const water = [];
  const LCT = { ".": [0.36, 0.37, 0.36], p: [0.42, 0.33, 0.22], r: [0.3, 0.3, 0.29], x: [0.26, 0.26, 0.26], g: [0.4, 0.38, 0.3], G: [0.45, 0.4, 0.28], h: [0.34, 0.36, 0.3], d: [0.4, 0.36, 0.28] };
  const GR = [0.5, 0.8, 0.52], tint = { ".": lc ? [0.5, 0.52, 0.46] : GR, p: [0.86, 0.84, 0.56], f: lc ? [0.42, 0.48, 0.36] : [0.5, 0.74, 0.5], r: lc ? [0.48, 0.48, 0.44] : [0.66, 0.74, 0.56], g: [0.74, 0.8, 0.56], G: [0.8, 0.8, 0.5], h: [0.68, 0.82, 0.56], x: lc ? [0.44, 0.45, 0.42] : [0.6, 0.72, 0.54], m: lc ? [0.36, 0.42, 0.28] : [0.44, 0.56, 0.36], d: [0.7, 0.7, 0.56], w: [0.6, 0.6, 0.5] };
  for (const t of G.map) {
    const { x, z } = hexWorld(t.c, t.r), k = t.r * cols + t.c, h = TH[t.t] || 0, rnd = (i) => hash(k * 7 + i, cols * 31 + (lc ? 5 : 0));
    const ry = Math.floor(rnd(1) * 6) * (Math.PI / 3);
    const wet = t.t === "w" || t.t === "d";
    I.add(wet ? "hex_grass_bottom" : lc && t.t !== "f" && t.t !== "m" ? "hex_plain" : "hex_grass", M4(x, h, z, ry), k, (lc && LCT[t.t]) || tint[t.t] || [1, 1, 1]);
    if (wet) water.push([x, z, k]);
    const add = (n, dx, dz, s, r2, col) => I.add(n, M4(x + (dx || 0), h, z + (dz || 0), r2 == null ? rnd(2) * 6.28 : r2, s), k, col);
    switch (t.t) {
      case "f": if (lc) { add(["tree_dead_large", "tree_dead_medium"][rnd(3) < 0.5 ? 0 : 1], -0.3, 0.1, 0.32); add("tree_dead_small", 0.4, -0.3, 0.3); add("bush", 0.1, 0.5, 1.1, 0, [0.7, 0.8, 0.6]); } else add(["trees_A_medium", "trees_B_medium", "trees_A_large", "trees_B_large"][Math.floor(rnd(3) * 4)], 0, 0, 0.95); break;
      case "h": add(["hills_A", "hills_B", "hills_C", "hills_A_trees", "hills_C_trees"][Math.floor(rnd(3) * 5)], 0, 0, 1); break;
      case "x": if (lc) { add(["building_A_withoutBase", "building_B_withoutBase", "building_C_withoutBase", "building_D_withoutBase", "building_G_withoutBase"][Math.floor(rnd(3) * 5)], 0, 0, 0.62, Math.floor(rnd(4) * 6) * 1.047, [0.62, 0.64, 0.6]); add("trash_A", 0.6, 0.5, 1.4); } else add(["mountain_A", "mountain_B", "mountain_C", "mountain_A_grass", "mountain_B_grass_trees", "mountain_C_grass"][Math.floor(rnd(3) * 6)], 0, 0, 1); break;
      case "g": add("building_mine_yellow", 0, 0, 0.7); add("resource_stone", 0.55, 0.4, 1, 0, [1.4, 1.15, 0.5]); break;
      case "G": add("building_mine_yellow", 0, 0, 0.8); add("resource_stone", 0.55, 0.45, 1.3, 0, [1.6, 1.25, 0.45]); add("resource_stone", -0.6, 0.35, 1, 0, [1.6, 1.25, 0.45]); break;
      case "p": if (lc) { add("building_dirt", 0, 0, 0.8); add("fence_wood_straight", 0, 0, 0.8); add("pumpkin_yellow", 0.3, 0.2, 0.18); } else { add("building_grain", 0, 0, 0.85); add("building_home_A_yellow", -0.35, -0.3, 0.55); } break;
      case "r": if (lc) { add("building_destroyed", 0, 0, 0.8, null, t.searched ? [0.55, 0.55, 0.5] : [0.85, 0.82, 0.75]); add(["car_sedan", "car_hatchback", "car_stationwagon"][Math.floor(rnd(4) * 3)], 0.5, 0.5, 1, null, [0.7, 0.68, 0.62]); } else add("building_destroyed", 0, 0, 0.8, null, t.searched ? [0.6, 0.6, 0.55] : [1, 1, 1]); break;
      case "m": add("waterplant_B", 0.3, 0.2, 1.6); add("waterplant_C", -0.4, -0.1, 1.5); add("waterlily_A", 0.1, -0.4, 2); if (lc) add("tree_dead_small", -0.2, 0.4, 0.28); break;
      case "d": add("rock_single_A", -0.5, 0.1, 1.6); add("rock_single_B", 0.1, 0.2, 1.6); add("rock_single_D", 0.6, -0.1, 1.6); break;
      case "w": if (rnd(4) < 0.3) add("waterlily_B", rnd(5) - 0.5, rnd(6) - 0.5, 2); if (lc && rnd(7) < 0.3) add("waterplant_A", 0.3, 0.3, 1.6); break;
      default:
        if (lc) { const q = rnd(4); if (q < 0.08) add(["car_sedan", "car_taxi", "car_police", "car_hatchback"][Math.floor(rnd(5) * 4)], rnd(6) - 0.5, rnd(8) - 0.5, 1, null, [0.75, 0.74, 0.7]); else if (q < 0.16) add("streetlight", 0.6, -0.4, 1); else if (q < 0.24) add("trash_B", rnd(6) - 0.5, rnd(8) - 0.5, 2); else if (q < 0.3) add("box_A", 0.4, 0.4, 1.2); else if (q < 0.36) add("firehydrant", -0.5, 0.4, 1); }
        else { const q = rnd(4); if (q < 0.12) add(["rock_single_A", "rock_single_C", "rock_single_E"][Math.floor(rnd(5) * 3)], rnd(6) - 0.5, rnd(8) - 0.5, 1.3); else if (q < 0.2) add(["tree_single_A", "tree_single_B"][rnd(5) < 0.5 ? 0 : 1], rnd(6) * 0.8 - 0.4, rnd(8) * 0.8 - 0.4, 0.7); }
    }
    if (t.tav) { add("building_tavern_yellow", 0, -0.05, 0.8, Math.PI); add("barrel", 0.55, 0.45, 1.3); }
    if (t.owner && (t.t === "g" || t.t === "G" || t.t === "p" || t.tav)) add(api.team(t.owner) === "p" ? "flag_green" : "flag_blue", -0.55, 0.45, 1.6, 0.4);
  }
  I.build(boardG);
  // water: one instanced hex sheet with a moving shader (still water, the ford, the bayou)
  if (water.length) {
    const geo = new THREE.CylinderGeometry(HS * 1.002, HS * 1.002, 0.02, 6, 1);
    const mat = waterMat(lc);
    const wm = new THREE.InstancedMesh(geo, mat, water.length);
    water.forEach(([x, z], i) => wm.setMatrixAt(i, M4(x, -0.16, z)));
    wm.receiveShadow = true; wm.frustumCulled = false; wm.userData.keys = water.map((w) => w[2]); boardG.add(wm); B.water = wm;
  }
  // fog mist: soft drifting sheets over unexplored (thick) and out-of-sight (thin) hexes
  const mg = new THREE.PlaneGeometry(HS * 2.6, HS * 2.6); mg.rotateX(-Math.PI / 2);
  const mist = new THREE.InstancedMesh(mg, mistMat(), G.map.length * 2);
  mist.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dens = new Float32Array(G.map.length * 2); mg.setAttribute("dens", new THREE.InstancedBufferAttribute(dens, 1));
  G.map.forEach((t, i) => { const { x, z } = hexWorld(t.c, t.r); mist.setMatrixAt(i * 2, M4(x, 0.75, z, hash(i, 3) * 6)); mist.setMatrixAt(i * 2 + 1, M4(x + 0.2, 1.35, z - 0.2, hash(i, 4) * 6, 1.1)); });
  mist.renderOrder = 5; mist.frustumCulled = false; boardG.add(mist); B.mist = mist; B.dens = dens;
  // move/attack highlights
  const hg = new THREE.CylinderGeometry(HS * 0.93, HS * 0.93, 0.03, 6, 1);
  B.hl = new THREE.InstancedMesh(hg, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }), 160);
  B.hl.setColorAt(0, new THREE.Color(1, 1, 1)); B.hl.count = 0; B.hl.renderOrder = 3; B.hl.frustumCulled = false; boardG.add(B.hl);
  const rg = new THREE.RingGeometry(HS * 0.84, HS * 0.95, 6, 1, Math.PI / 2); rg.rotateX(-Math.PI / 2);
  B.hlr = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), 160);
  B.hlr.setColorAt(0, new THREE.Color(1, 1, 1)); B.hlr.count = 0; B.hlr.renderOrder = 4; B.hlr.frustumCulled = false; boardG.add(B.hlr); hlKey = "";
  B.sig = mapSig(G); B.fog = "";
  // light and shadow frame the board
  const ext = Math.max(B.ox, B.oz) + 3;
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix();
  camFit(true); setTimeout(() => findHero(true), 0);
}
function waterMat(lc) {
  const m = new THREE.MeshStandardMaterial({ color: lc ? 0x34503a : 0x2f7d8c, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.92 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = WT; m.userData.sh = sh;
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vWp = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;");
    sh.fragmentShader = "uniform float uT; varying vec3 vWp;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n float w1 = sin(vWp.x*2.3+uT*1.3)*sin(vWp.z*1.9-uT*1.1); float w2 = sin((vWp.x+vWp.z)*4.1-uT*2.2); float sp = smoothstep(0.55,1.0, w1*0.6+w2*0.4); diffuseColor.rgb = mix(diffuseColor.rgb*0.85, diffuseColor.rgb*1.25 + vec3(0.10,0.12,0.08), 0.5+0.5*w1); diffuseColor.rgb += vec3(0.55,0.6,0.5)*sp*0.35;");
  };
  return m;
}
const WT = { value: 0 }, MT = { value: 0 }, MC = { value: new THREE.Color(0x0b100d) };
function mistMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: MT, uC: MC, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
    transparent: true, depthWrite: false,
    vertexShader: "attribute float dens; varying float vD; varying vec2 vUv; varying vec3 vW; void main(){ vD=dens; vUv=uv; vec4 w = modelMatrix*instanceMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: "uniform float uT; uniform vec3 uC; varying float vD; varying vec2 vUv; varying vec3 vW; float n(vec2 p){return sin(p.x*1.7+uT*.35)*sin(p.y*1.3-uT*.27)+.5*sin((p.x-p.y)*2.9+uT*.5);} void main(){ if(vD<=0.001) discard; float r=length(vUv-.5)*2.; float a=smoothstep(1.,.2,r)*(.8+.2*n(vW.xz)); a*=vD*1.35; gl_FragColor=vec4(uC*(1.+.25*n(vW.xz*0.7)),clamp(a,0.,1.)); }",
  });
}
function updateFog() {
  const api = A(), G = api.G, v = api.vis, s = fogSig(G);
  if (s === B.fog) return; B.fog = s;
  const st = (k) => (v[k] ? 2 : G.explored[k] ? 1 : 0);
  B.inst.recolor((it) => { const f = st(it.tk); return f === 2 ? 1 : f === 1 ? 0.5 : 0.06; });
  G.map.forEach((t, i) => { const f = st(i); B.dens[i * 2] = f === 2 ? 0 : f === 1 ? 0.28 : 1; B.dens[i * 2 + 1] = f === 2 ? 0 : f === 1 ? 0.12 : 0.95; });
  B.mist.geometry.attributes.dens.needsUpdate = true;
  if (B.water) { const c = new THREE.Color(); B.water.userData.keys.forEach((k, i) => { const f = st(k); c.setScalar(f === 2 ? 1 : f === 1 ? 0.55 : 0.12); B.water.setColorAt(i, c); }); B.water.instanceColor.needsUpdate = true; }
}

// ---------- units ----------
const U = new Map(); // id -> U3
const FACT = { humans: [1, 1, 1], elves: [0.85, 1.05, 0.85], orcs: [0.78, 0.96, 0.62], undead: [0.92, 0.95, 1.0], dwarves: [1.02, 0.9, 0.74], lizardfolk: [0.66, 0.92, 0.76], dragonborn: [1.05, 0.86, 0.6], goblins: [0.82, 0.98, 0.56], survivors: [0.95, 0.95, 0.9], horde: [0.55, 0.72, 0.48] };
const RING = { p: 0x2faa68, e: 0x9a70d0, q: 0x2ca096, n: 0xd8d2bc };
function role(u) {
  const t = u.type;
  if (/bow|ranger|marksman|slinger|sniper|hunter|archer/.test(t)) return "bow";
  if (/mage|coil|witch|medic|doctor|scien|chef|cook/.test(t)) return /chef|cook/.test(t) ? "cook" : "mage";
  if (/shield|polearm|sellsword|bouncer|soldier|riot|guard|cop/.test(t)) return "melee";
  if (/axe|brute|duel|scav|mech|electric|lumber/.test(t)) return "axe";
  if (/forager/.test(t)) return "forager";
  if (/gun|shot|rifle/.test(t)) return "bow";
  return t === "hero" ? "hero" : "melee";
}
function looks(u) {
  const api = A(), G = api.G, f = api.facOf(u.side) || (G.lc ? (u.side === "e" ? "horde" : "survivors") : u.side === "e" ? "undead" : "humans"), t = u.type, rl = role(u);
  const o = { ch: "Knight", tint: FACT[f] || [1, 1, 1], s: 1.0, show: ["1H_Sword", "Round_Shield"], idle: "Idle", walk: "Walking_A", atk: "1H_Melee_Attack_Chop", zombie: false, beast: false };
  if (t === "wolf" || t === "swolf" || t === "k9dog") return { beast: true, tint: t === "swolf" ? [0.8, 0.82, 0.95] : t === "k9dog" ? [0.55, 0.45, 0.3] : [0.55, 0.55, 0.52], s: t === "k9dog" ? 0.85 : 1 };
  if (t === "troll" || t === "trollking") return Object.assign(o, { ch: "Barbarian", tint: [0.5, 0.78, 0.45], s: t === "trollking" ? 1.75 : 1.5, show: ["2H_Axe"], atk: "2H_Melee_Attack_Slice" });
  if (t === "wight" || t === "skel") return Object.assign(o, { ch: "Skeleton_Minion", tint: t === "wight" ? [0.8, 0.9, 1.05] : [1, 1, 1], gear: ["Skeleton_Blade"] });
  if (t === "sgolem") return Object.assign(o, { ch: "Knight", tint: [0.6, 0.62, 0.6], s: 1.45, show: ["2H_Sword"], atk: "2H_Melee_Attack_Slice" });
  if (u.nac) return Object.assign(o, { ch: "Rogue_Hooded", tint: [0.7, 0.62, 0.95], s: 1.15, show: ["Knife", "Knife_Offhand"] });
  if (t === "momba") return Object.assign(o, { ch: "Rogue_Hooded", tint: [0.45, 0.45, 0.42], s: 1.15, show: ["Knife", "Knife_Offhand"] });
  if (f === "horde") {
    const pickc = ["Barbarian", "Rogue", "Knight"][u.id % 3];
    return Object.assign(o, { ch: pickc, tint: [0.55, 0.74, 0.48], s: /brute|tank|big|boss/.test(t) ? 1.35 : 1, show: [], idle: "Unarmed_Idle", walk: "Walking_C", atk: "Unarmed_Melee_Attack_Punch_A", zombie: true });
  }
  if (f === "undead") {
    if (rl === "bow") return Object.assign(o, { ch: "Skeleton_Rogue", gear: ["Skeleton_Crossbow"], atk: "2H_Ranged_Shoot" });
    if (rl === "mage") return Object.assign(o, { ch: "Skeleton_Mage", gear: ["Skeleton_Staff"], atk: "Spellcast_Shoot" });
    if (t === "hero") return Object.assign(o, { ch: "Skeleton_Warrior", s: 1.15, gear: ["Skeleton_Axe", "Skeleton_Shield_Large_A"] });
    if (rl === "melee") return Object.assign(o, { ch: "Skeleton_Warrior", gear: ["Skeleton_Blade", "Skeleton_Shield_Small_A"] });
    return Object.assign(o, { ch: "Skeleton_Minion", gear: ["Skeleton_Blade"] });
  }
  if (t === "hero") return Object.assign(o, { ch: f === "orcs" || f === "dwarves" || f === "goblins" ? "Barbarian" : "Knight", s: 1.15, show: f === "orcs" || f === "dwarves" || f === "goblins" ? ["1H_Axe", "Barbarian_Round_Shield"] : ["1H_Sword", "Badge_Shield"] });
  if (rl === "bow") return Object.assign(o, { ch: "Rogue_Hooded", show: ["2H_Crossbow"], atk: "2H_Ranged_Shoot" });
  if (rl === "mage") return Object.assign(o, { ch: "Mage", show: ["2H_Staff"], atk: "Spellcast_Shoot" });
  if (rl === "cook") return Object.assign(o, { ch: "Barbarian", show: ["Mug"], atk: "Unarmed_Melee_Attack_Punch_A" });
  if (rl === "forager") return Object.assign(o, { ch: "Rogue", show: ["Knife"], s: 0.9 });
  if (rl === "axe") return Object.assign(o, { ch: "Barbarian", show: ["1H_Axe", "1H_Axe_Offhand"] });
  if (t === "rider" || t === "flyer") return Object.assign(o, { ch: "Knight", s: 1.12, show: ["2H_Sword"], atk: "2H_Melee_Attack_Slice" });
  if (t === "polearm") return Object.assign(o, { show: ["2H_Sword"], atk: "2H_Melee_Attack_Slice" });
  return o;
}
function bldModel(u) {
  const api = A(), tm = u.side === "n" ? (u.ally ? api.team(u.ally) : "n") : api.team(u.side), col = tm === "p" ? "green" : tm === "e" ? "blue" : "yellow", t = u.type;
  const m = { heart: "tavern", larder: "home_A", barracks: "barracks", tower: "tower_A", watch: "tower_B", keep: "castle", thorn: "tower_catapult", drum: "archeryrange", spire: "church", bastion: "tower_base", venom: "tower_B", obelisk: "tower_A", coil: "tower_B", smithy: "blacksmith", inn: "tavern", hamlet: "home_B", lodge: "lumbermill", cturret: "tower_catapult" };
  if (t === "heart" && tm === "e" && !A().G.lc) return [["building_church_" + col, 0.95]];
  if (t === "wall" || /wall|fence/.test(t)) return [[/fence/.test(t) ? "fence_wood_straight" : "wall_straight", 0.85]];
  if (t === "heart") { const tier = api.rv19() ? api.tvTier(u.side) : 1; const out = [["building_tavern_" + col, 0.9 + 0.12 * (tier - 1)]]; if (tier >= 2) out.push(["building_home_B_" + col, 0.5, 0.75, 0.35]); if (tier >= 3) out.push(["building_tower_A_" + col, 0.45, -0.75, 0.4]); return out; }
  if (t === "smithy") return [["building_blacksmith_" + col, 0.8]];
  if (m[t]) return [["building_" + m[t] + "_" + col, t === "keep" ? 0.55 : t === "tower" || t === "watch" ? 0.6 : 0.78]];
  if (t === "cart") return [["wheelbarrow", 2.2]];
  if (t === "siege") return [["building_tower_catapult_" + col, 0.45]];
  if (/lab/.test(t)) return [["building_church_" + col, 0.7]];
  if (/radio|tower|turret/.test(t)) return [["building_tower_B_" + col, 0.55]];
  if (/plot|garden|farm/.test(t)) return [["building_dirt", 0.8], ["pumpkin_yellow", 0.2, 0.3, 0.2]];
  return [["building_home_A_" + col, 0.7]];
}
const _mats = new Map();
function tintMat(mat, tint, key) {
  const k = mat.uuid + key; let m = _mats.get(k);
  if (!m) { m = mat.clone(); m.color.setRGB(tint[0], tint[1], tint[2]); if (tint[3]) { m.emissive = new THREE.Color(tint[3]); m.emissiveIntensity = 0.4; } _mats.set(k, m); }
  return m;
}
function makeBeast(lk) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...lk.tint), roughness: 0.85 });
  const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  box(0.32, 0.26, 0.7, 0, 0.42, 0); const head = box(0.26, 0.24, 0.3, 0, 0.58, 0.42); box(0.14, 0.1, 0.18, 0, 0.53, 0.62);
  box(0.06, 0.12, 0.06, -0.08, 0.74, 0.38); box(0.06, 0.12, 0.06, 0.08, 0.74, 0.38); const tail = box(0.08, 0.08, 0.32, 0, 0.5, -0.46); tail.rotation.x = -0.5;
  const legs = [[-0.11, 0.25], [0.11, 0.25], [-0.11, -0.25], [0.11, -0.25]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.32, z); const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), mat); l.position.y = -0.16; l.castShadow = true; p.add(l); g.add(p); return p; });
  const eye = new THREE.MeshBasicMaterial({ color: 0xf6e7b4 }); for (const x of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), eye); e.position.set(x, 0.62, 0.575); g.add(e); }
  g.userData.legs = legs; g.userData.head = head;
  return g;
}
class U3 {
  constructor(u) {
    this.id = u.id; this.type = u.type; this.side = u.side; this.g = new THREE.Group(); this.face = null; this.busy = 0; this.hp = u.hp; this.mhp = u.mhp;
    const api = A();
    this.bld = api.isBld(u) || api.isCamp(u);
    this.body = new THREE.Group(); this.g.add(this.body);
    if (this.bld) {
      for (const [n, s, dx, dz] of bldModel(u)) { const p = LIB[n]; if (!p) continue; const o = p.clone(); o.scale.setScalar(s); o.position.set(dx || 0, 0, dz || 0); o.rotation.y = Math.PI; this.body.add(o); }
      this.h = 1.3;
    } else {
      const lk = (this.lk = looks(u));
      if (lk.beast) { this.beast = makeBeast(lk); this.beast.scale.setScalar(lk.s); this.body.add(this.beast); this.h = 0.8 * lk.s; }
      else {
        const src = CH[lk.ch] || CH.Knight, o = SkeletonUtils.clone(src);
        const showSet = new Set(lk.show || []);
        const tk = lk.tint.join(",");
        o.traverse((m) => {
          if (!m.isMesh) return;
          const nm = m.name || (m.parent && m.parent.name) || "";
          const prop = /Sword|Shield|Axe|Crossbow|Knife|Throwable|Mug|Spellbook|Wand|Staff/.test(nm) && !/Body|Arm|Leg|Head/.test(nm);
          if (prop && !showSet.has(nm) && !(m.parent && showSet.has(m.parent.name))) m.visible = false;
          m.material = tintMat(m.material, lk.zombie ? lk.tint.concat([0x1f3a12]) : lk.tint, tk + (lk.zombie ? "z" : ""));
        });
        if (lk.gear) { const hr = o.getObjectByName("handslot.r"), hl = o.getObjectByName("handslot.l"); lk.gear.forEach((gname, i) => { const p = LIB[gname]; if (!p) return; const w = p.clone(); const slot = /Shield/.test(gname) ? hl : hr; (slot || o).add(w); }); }
        const k = 0.5 * lk.s; o.scale.setScalar(k); this.body.add(o); this.model = o; this.h = 1.25 * lk.s;
        this.mixer = new THREE.AnimationMixer(o); this.act = {};
        this.play(lk.idle, 0);
      }
      // team base ring
      const tm = u.side === "n" || u.peace ? "n" : u.side === "q" ? "q" : api.team(u.side);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), new THREE.MeshBasicMaterial({ color: RING[tm] || RING.n, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.renderOrder = 2; this.g.add(ring); this.ring = ring;
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; this.g.add(sh);
      if (u.nac) { const a = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.78, 40), new THREE.MeshBasicMaterial({ color: 0x8fe3d0, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false })); a.rotation.x = -Math.PI / 2; a.position.y = 0.035; this.g.add(a); this.aura = a; }
    }
    // health bar billboard
    this.cv = document.createElement("canvas"); this.cv.width = 192; this.cv.height = 40;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false;
    this.bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, depthTest: false, toneMapped: false, transparent: true }));
    this.bar.scale.set(0.95, 0.2, 1); this.bar.position.y = this.h + 0.32; this.bar.renderOrder = 20; this.g.add(this.bar);
    this.barKey = "";
    unitG.add(this.g);
  }
  play(name, fade = 0.18, once = false) {
    if (!this.mixer) return null;
    const clip = CLIPS[name] || CLIPS.Idle; if (!clip) return null;
    let a = this.act[name]; if (!a) a = this.act[name] = this.mixer.clipAction(clip);
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false); a.play(); this.cur = a;
    return a;
  }
  idle() { if (this.lk && !this.dead) this.play(this.lk.idle); }
  drawBar(u) {
    const api = A(), tm = u.side === "n" || u.peace ? "n" : u.side === "q" ? "q" : api.team(u.side);
    const st = (u.stun ? "S" : "") + (u.cl ? "V" : "") + (u.hid ? "H" : "") + (u.buff && Object.keys(u.buff).length ? "B" : "") + (u.lv ? u.lv : "");
    const k = u.hp + "/" + u.mhp + tm + st; if (k === this.barKey) return; this.barKey = k;
    const c = this.cv.getContext("2d"), W = 192, H = 40; c.clearRect(0, 0, W, H);
    const icons = st.replace(/\d/g, "").split("").filter(Boolean), iw = icons.length * 26, x0 = 6 + iw, bw = W - x0 - 6;
    c.fillStyle = "rgba(8,12,10,0.82)"; c.beginPath(); c.roundRect(x0 - 2, 10, bw + 4, 20, 6); c.fill();
    const f = Math.max(0, Math.min(1, u.hp / u.mhp));
    c.fillStyle = tm === "p" ? "#3fc07a" : tm === "e" ? "#a985dd" : tm === "q" ? "#3cc2b2" : "#e9e1c8"; c.beginPath(); c.roundRect(x0, 12, Math.max(4, bw * f), 16, 5); c.fill();
    c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(x0 + 2, 13, Math.max(2, bw * f - 4), 4);
    c.strokeStyle = "rgba(240,212,142,0.9)"; c.lineWidth = 2; c.beginPath(); c.roundRect(x0 - 2, 10, bw + 4, 20, 6); c.stroke();
    icons.forEach((ic, i) => {
      const x = 6 + i * 26 + 11, y = 20; c.fillStyle = "rgba(8,12,10,0.85)"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill();
      c.fillStyle = ic === "S" ? "#f0d48e" : ic === "V" ? "#8fe36a" : ic === "H" ? "#cfd8e8" : "#7fe3a2"; c.font = "bold 15px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(ic === "S" ? "✦" : ic === "V" ? "●" : ic === "H" ? "◌" : "▲", x, y + 1);
    });
    this.tex.needsUpdate = true;
  }
  dispose() { unitG.remove(this.g); this.tex.dispose(); if (this.mixer) this.mixer.stopAllAction(); }
}
function unitPos(u) { const p = hexWorld(u.c, u.r); return new THREE.Vector3(p.x, hexY(u.c, u.r) + (u.tw ? 1.25 : 0), p.z); }
function defaultFace(u) {
  const api = A(), tm = api.team(u.side), G = api.G;
  if (u.side === "n") return hash(u.id, 9) * 6.28;
  // face the far side of the table: our side looks up the board, theirs down
  const H = G.units.find((o) => o.type === "heart" && api.team(o.side) !== tm && o.side !== "n");
  if (H) { const a = hexWorld(u.c, u.r), b = hexWorld(H.c, H.r); return Math.atan2(b.x - a.x, b.z - a.z); }
  return tm === "p" ? Math.PI : 0;
}
let selRing = null;
function syncUnits(dt) {
  const api = A(), G = api.G, seen = new Set();
  for (const u of G.units) {
    seen.add(u.id);
    let w = U.get(u.id);
    if (!w || w.type !== u.type || w.side !== u.side) { if (w) w.dispose(); w = new U3(u); U.set(u.id, w); w.g.position.copy(unitPos(u)); w.c = u.c; w.r = u.r; }
    const vis = api.unitSeen(u);
    w.g.visible = vis;
    if (!w.busy && (w.c !== u.c || w.r !== u.r)) {
      const to = unitPos(u), from = w.g.position.clone();
      w.c = u.c; w.r = u.r;
      if (vis && from.distanceTo(to) < 8 && !window.__onyxNoAnim) slide(w, from, to, 260); else w.g.position.copy(to);
    }
    if (!w.busy && w.c === u.c) { const to = unitPos(u); if (Math.abs(w.g.position.y - to.y) > 0.01 && !w.sliding) w.g.position.y = to.y; }
    if (w.face == null) w.face = defaultFace(u);
    if (!w.bld) { const cur = w.body.rotation.y; let d = w.face - cur; d = Math.atan2(Math.sin(d), Math.cos(d)); w.body.rotation.y = cur + d * Math.min(1, dt * 10); }
    if (u.hp < w.hp && vis && !w.bld) { hitReact(w, u); }
    if (u.hp < w.hp && vis) dmgFlash(w);
    w.hp = u.hp;
    w.drawBar(u);
    w.bar.visible = vis && (u.hp < u.mhp || u === api.sel || !w.bld || G.lc);
    if (u.hid && w.model) w.body.traverse((m) => { if (m.isMesh && m.material) m.material.opacity = 1; });
    if (w.aura) w.aura.material.opacity = 0.45 + 0.25 * Math.sin(clock.elapsedTime * 3);
  }
  for (const [id, w] of U) if (!seen.has(id) && !w.dead) {
    if (w.g.visible && !window.__onyxNoAnim) death(w); else { w.dispose(); U.delete(id); }
  }
  // selection glow
  const s = api.sel;
  if (!selRing) { selRing = new THREE.Mesh(new THREE.CircleGeometry(0.72, 40), new THREE.MeshBasicMaterial({ color: 0xf0d48e, transparent: true, opacity: 0.4, toneMapped: false, depthWrite: false })); selRing.rotation.x = -Math.PI / 2; selRing.renderOrder = 1; fxG.add(selRing); }
  const sw = s && U.get(s.id);
  selRing.visible = !!(sw && sw.g.visible);
  if (sw) { selRing.position.set(sw.g.position.x, sw.g.position.y + 0.025, sw.g.position.z); selRing.material.opacity = 0.3 + 0.2 * Math.sin(clock.elapsedTime * 5); }
}
function slide(w, from, to, ms) {
  w.sliding = 1; const t0 = performance.now();
  const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); w.g.position.lerpVectors(from, to, ease(t)); if (t < 1) requestAnimationFrame(step); else w.sliding = 0; };
  step();
}
function hitReact(w) { if (!w.mixer || w.dead) return; const a = w.play(Math.random() < 0.5 ? "Hit_A" : "Hit_B", 0.08, true); if (a) setTimeout(() => { if (!w.busy && !w.dead) w.idle(); }, 520); }
function dmgFlash(w) { w.flash = 0.25; }
function death(w) {
  w.dead = true; w.busy = 1;
  const zomb = w.lk && w.lk.zombie;
  if (w.mixer) w.play(Math.random() < 0.5 ? "Death_A" : "Death_B", 0.1, true);
  if (w.beast) w.beast.rotation.z = 0;
  burst(w.g.position.clone().add(new THREE.Vector3(0, 0.5, 0)), zomb ? 0x7cd65a : 0xf0d48e, zomb ? 26 : 22, zomb ? 1.2 : 1.6, zomb);
  w.bar.visible = false; if (w.ring) w.ring.visible = false;
  const t0 = performance.now();
  const step = () => {
    const t = (performance.now() - t0) / 1600;
    if (w.beast) w.beast.rotation.z = Math.min(1, t * 3) * 1.4;
    if (t > 0.6) w.g.position.y -= 0.012;
    if (t < 1) requestAnimationFrame(step); else { w.dispose(); U.delete(w.id); }
  };
  step();
}

// ---------- effects: floats, rings, bursts, projectiles ----------
const FX = [];
function float(c, r, text, col, big) {
  if (!B) return;
  const p = hexWorld(c, r), el = document.createElement("div");
  el.className = "r3f" + (big ? " big" : ""); el.textContent = text; el.style.color = col || "#f0d48e";
  document.body.appendChild(el);
  FX.push({ kind: "dom", el, pos: new THREE.Vector3(p.x, hexY(c, r) + 1.3, p.z), t0: performance.now(), dur: big ? 1500 : 1100 });
}
function ring(c, r, col) {
  if (!B) return;
  const p = hexWorld(c, r), m = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(col || "#f1e7cf"), transparent: true, toneMapped: false, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(p.x, hexY(c, r) + 0.06, p.z); fxG.add(m);
  FX.push({ kind: "ring", m, t0: performance.now(), dur: 700 });
}
const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
function pcount(n) { return quality === "low" ? Math.ceil(n * 0.35) : quality === "med" ? Math.ceil(n * 0.65) : n; }
function burst(pos, col, n, spd, drip) {
  n = pcount(n);
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), V = [];
  for (let i = 0; i < n; i++) { P.set([pos.x, pos.y, pos.z], i * 3); const a = Math.random() * 6.28, up = Math.random(); V.push(new THREE.Vector3(Math.cos(a) * (0.4 + Math.random()), drip ? 0.6 + up * 1.2 : 1 + up * 2, Math.sin(a) * (0.4 + Math.random())).multiplyScalar(spd)); }
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: drip ? 0.14 : 0.11, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fxG.add(m); FX.push({ kind: "pts", m, V, t0: performance.now(), dur: 1100, grav: drip ? 5 : 2.2 });
}
function projectile(a, b, kind) {
  return new Promise((res) => {
    const col = kind === "acid" ? 0x9be86f : kind === "gun" ? 0xfff2cc : kind === "arrow" || kind === "bolt" ? 0xe9dcc0 : 0xf3c86a;
    let m;
    if (kind === "gun") {
      const g = new THREE.BufferGeometry().setFromPoints([a, b]);
      m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, toneMapped: false }));
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffe2a0, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false })); fl.position.copy(a); fl.scale.setScalar(0.7); fxG.add(fl);
      FX.push({ kind: "fade", m: fl, t0: performance.now(), dur: 160 });
      fxG.add(m); FX.push({ kind: "fade", m, t0: performance.now(), dur: 200 });
      if (A().Snd) A().Snd.play("gun");
      setTimeout(res, 150); return;
    }
    if (kind === "arrow" || kind === "bolt") { m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 5), new THREE.MeshBasicMaterial({ color: col })); m.geometry.rotateX(Math.PI / 2); }
    else if (kind === "lob") m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x6b4a2c }));
    else m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: col, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false }));
    if (m.isSprite) m.scale.setScalar(0.45);
    fxG.add(m);
    const arc = kind === "lob" ? 2.2 : kind === "acid" ? 1.0 : kind === "arrow" || kind === "bolt" ? 0.6 : 0.8, ms = kind === "lob" ? 520 : kind === "acid" ? 380 : 320;
    const snd = A().Snd; if (snd) { if (kind === "acid") snd.play("acid"); else if (kind === "arrow" || kind === "bolt") snd.play("arrow"); }
    const t0 = performance.now(), prev = a.clone();
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / ms);
      m.position.lerpVectors(a, b, t); m.position.y += Math.sin(t * Math.PI) * arc;
      if (!m.isSprite) { m.lookAt(m.position.clone().add(m.position.clone().sub(prev))); if (kind === "lob") m.rotation.x += t * 9; }
      prev.copy(m.position);
      if (t < 1) requestAnimationFrame(step);
      else { fxG.remove(m); if (kind === "lob") { if (snd) snd.play("boom"); burst(b, 0xf6e7b4, 26, 1.4); shake(0.25); } else burst(b, col, 10, 0.8); res(); }
    };
    step();
  });
}
let shakeAmt = 0;
function shake(a) { shakeAmt = Math.max(shakeAmt, a); }
function tickFX(dt, now) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i], t = (now - f.t0) / f.dur;
    if (t >= 1) { if (f.el) f.el.remove(); if (f.m) { fxG.remove(f.m); if (f.m.geometry) f.m.geometry.dispose(); } FX.splice(i, 1); continue; }
    if (f.kind === "dom") {
      const p = f.pos.clone(); p.y += t * 0.9; p.project(camera);
      const x = (p.x * 0.5 + 0.5) * window.innerWidth, y = (-p.y * 0.5 + 0.5) * window.innerHeight;
      f.el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%)"; f.el.style.opacity = t < 0.7 ? 1 : (1 - t) / 0.3;
    } else if (f.kind === "ring") { const s = 1 + t * 2.6; f.m.scale.set(s, s, s); f.m.material.opacity = 1 - t; }
    else if (f.kind === "fade") { if (f.m.material) f.m.material.opacity = 1 - t; }
    else if (f.kind === "pts") { const P = f.m.geometry.attributes.position; for (let j = 0; j < f.V.length; j++) { const v = f.V[j]; v.y -= f.grav * dt; P.array[j * 3] += v.x * dt; P.array[j * 3 + 1] = Math.max(0.02, P.array[j * 3 + 1] + v.y * dt); P.array[j * 3 + 2] += v.z * dt; } P.needsUpdate = true; f.m.material.opacity = 1 - t * t; }
  }
}

// ---------- the hooks game.js calls (move, attack, float, ring, focus) ----------
async function move(u, path, step) {
  if (!B) return;
  let w = U.get(u.id); if (!w) { syncUnits(0); w = U.get(u.id); } if (!w) return;
  w.busy = 1;
  const per = clamp(step * 1.6, 150, 330);
  if (!A().isFriend(u)) focusXZ(hexWorld(path[path.length - 1].c, path[path.length - 1].r), true);
  if (w.lk) w.play(w.lk.walk, 0.12);
  let from = w.g.position.clone();
  for (const p of path) {
    const P = hexWorld(p.c, p.r), to = new THREE.Vector3(P.x, hexY(p.c, p.r), P.z);
    w.face = Math.atan2(to.x - from.x, to.z - from.z);
    if (A().Snd) A().Snd.play("step");
    await new Promise((res) => { const t0 = performance.now(); const stp = () => { const t = Math.min(1, (performance.now() - t0) / per); w.g.position.lerpVectors(from, to, t); w.g.position.y += Math.sin(t * Math.PI) * (w.beast ? 0.08 : 0.04); if (w.beast) w.beast.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * Math.PI * 2 + (i % 2 ? 0 : Math.PI)) * 0.6)); if (t < 1) requestAnimationFrame(stp); else res(); }; stp(); });
    from = to;
  }
  if (w.beast) w.beast.userData.legs.forEach((l) => (l.rotation.x = 0));
  const last = path[path.length - 1]; w.c = last.c; w.r = last.r; w.busy = 0; w.idle();
}
async function attack(a, d, kind) {
  if (!B) return;
  syncUnits(0);
  const wa = U.get(a.id), wd = U.get(d.id); if (!wa || !wd) return;
  const pa = wa.g.position.clone(), pd = wd.g.position.clone();
  wa.face = Math.atan2(pd.x - pa.x, pd.z - pa.z); if (!wd.bld) wd.face = Math.atan2(pa.x - pd.x, pa.z - pd.z);
  const look = camGoal.dist;
  if (wa.g.visible || wd.g.visible) { focusXZ({ x: (pa.x + pd.x) / 2, z: (pa.z + pd.z) / 2 }, false); camGoal.dist = Math.max(camMin(), Math.min(look, 9) * 0.88); }
  wa.busy = 1;
  if (kind === "melee") {
    if (wa.lk && wa.mixer) wa.play(wa.lk.atk, 0.08, true);
    if (wa.beast) { const s = performance.now(); const st = () => { const t = Math.min(1, (performance.now() - s) / 260); wa.beast.position.z = Math.sin(t * Math.PI) * 0.35; if (t < 1) requestAnimationFrame(st); }; st(); }
    // a short lunge toward the foe, then back
    const t0 = performance.now(), dir = pd.clone().sub(pa).multiplyScalar(0.22);
    await new Promise((res) => { const st = () => { const t = Math.min(1, (performance.now() - t0) / 380); wa.g.position.copy(pa).addScaledVector(dir, Math.sin(t * Math.PI)); if (t < 1) requestAnimationFrame(st); else res(); }; st(); });
    burst(pd.clone().add(new THREE.Vector3(0, 0.55, 0)), 0xffe6a8, 8, 0.7);
  } else {
    const anim = kind === "gun" ? "1H_Ranged_Shoot" : kind === "arrow" || kind === "bolt" ? (wa.lk && wa.lk.atk) || "2H_Ranged_Shoot" : kind === "lob" ? "Throw" : "Spellcast_Shoot";
    if (wa.mixer) wa.play(anim, 0.08, true);
    await wait(kind === "gun" ? 160 : 260);
    await projectile(pa.clone().add(new THREE.Vector3(0, wa.h * 0.62, 0)), pd.clone().add(new THREE.Vector3(0, Math.min(wd.h, 1.2) * 0.55, 0)), kind);
  }
  setTimeout(() => { if (!wa.dead) { wa.busy = 0; wa.idle(); } camGoal.dist = look; }, 380);
}

// ---------- camera ----------
const camCur = { x: 0, z: 0, dist: 20, yaw: 0, pitch: 0.95 }, camGoal = { x: 0, z: 0, dist: 20, yaw: 0, pitch: 0.95 };
const camMin = () => 4.5, camMax = () => (B ? Math.max(B.ox, B.oz) * 3.2 + 8 : 60);
function camFit(snap) {
  if (!B) return;
  const asp = window.innerWidth / Math.max(1, window.innerHeight), half = Math.max(B.oz + 1.5, (B.ox + 1.5) / Math.max(0.4, asp) * 0.95);
  Object.assign(camGoal, { x: 0, z: B.oz * 0.08, dist: clamp(half / Math.tan((camera.fov * Math.PI) / 360) * 1.02, camMin(), camMax()), pitch: 1.0, yaw: camGoal.yaw });
  if (snap) Object.assign(camCur, camGoal);
}
function focusXZ(p, soft) { camGoal.x = p.x; camGoal.z = p.z + (soft ? 0 : 0); if (camGoal.dist > 16) camGoal.dist = 14; }
function focus(c, r) { if (B && c >= 0 && r >= 0) focusXZ(hexWorld(c, r), true); }
function findHero(snap) { const api = A(), h = (api.hero && api.hero()) || api.G.units.find((u) => u.type === "heart" && u.side === api.me()); if (h && B) { focusXZ(hexWorld(h.c, h.r)); camGoal.z += 2.5; camGoal.dist = snap ? 17 : 10; camGoal.pitch = 0.98; if (snap) Object.assign(camCur, camGoal); else ring(h.c, h.r, "#f0d48e"); } }
function updateCam(dt) {
  const k = 1 - Math.exp(-dt * 7);
  for (const n of ["x", "z", "dist", "pitch"]) camCur[n] += (camGoal[n] - camCur[n]) * k;
  let dy = camGoal.yaw - camCur.yaw; camCur.yaw += dy * k;
  if (B) { camGoal.x = clamp(camGoal.x, -B.ox - 2, B.ox + 2); camGoal.z = clamp(camGoal.z, -B.oz - 2, B.oz + 2); }
  const { x, z, dist, yaw, pitch } = camCur;
  const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0, sz = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0; shakeAmt = Math.max(0, shakeAmt - dt * 1.2);
  camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist + sx, Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist + sz);
  camera.lookAt(x + sx, 0, z + sz);
  const pn = document.querySelector("#panel"), H = window.innerHeight, Wd = window.innerWidth;
  let top = H; if (pn && pn.offsetParent !== null) { const rc = pn.getBoundingClientRect(); if (rc.width > Wd * 0.8 && rc.top > H * 0.25) top = rc.top; }
  const off = Math.round((H - Math.min(H, top + 0)) / 2 - 24);
  if (off > 8) camera.setViewOffset(Wd, H, 0, off, Wd, H); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  scene.fog.near = dist * 1.2; scene.fog.far = dist * 3.2 + 20;
}

// ---------- input: drag pans, right-drag or two fingers rotate/tilt, pinch or wheel zooms, a tap picks ----------
const ptrs = new Map(); let gest = null;
function worldPerPx() { return (2 * camCur.dist * Math.tan((camera.fov * Math.PI) / 360)) / window.innerHeight; }
function bindInput() {
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (ptrs.size === 1) gest = { t0: performance.now(), moved: 0, rot: e.button === 2 || e.button === 1 || e.shiftKey || e.altKey };
    else gest = Object.assign(gest || {}, { moved: 99, two: twoState() });
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (!gest) return;
    gest.moved = Math.max(gest.moved, Math.hypot(e.clientX - p.x0, e.clientY - p.y0));
    if (ptrs.size === 1 && gest.moved > 8) {
      if (gest.rot) { camGoal.yaw -= dx * 0.008; camGoal.pitch = clamp(camGoal.pitch + dy * 0.005, 0.55, 1.35); }
      else { const s = worldPerPx() * 1.15, c = Math.cos(camCur.yaw), sn = Math.sin(camCur.yaw); camGoal.x -= (dx * c + dy * sn / Math.sin(camCur.pitch)) * s; camGoal.z -= (-dx * sn + (dy * c) / Math.sin(camCur.pitch)) * s; camCur.x = camGoal.x; camCur.z = camGoal.z; }
    } else if (ptrs.size === 2 && gest.two) {
      const n = twoState(), o = gest.two;
      camGoal.dist = clamp(camGoal.dist * (o.d / n.d), camMin(), camMax());
      let da = n.a - o.a; da = Math.atan2(Math.sin(da), Math.cos(da)); camGoal.yaw -= da;
      camGoal.pitch = clamp(camGoal.pitch + (n.my - o.my) * 0.004, 0.55, 1.35);
      gest.two = n;
    }
  });
  const up = (e) => {
    const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
    if (gest && p && ptrs.size === 0 && gest.moved <= 8 && performance.now() - gest.t0 < 700 && e.type === "pointerup" && !gest.rot) pickAt(e.clientX, e.clientY);
    if (ptrs.size === 0) gest = null; else if (gest) gest.two = null;
  };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); camGoal.dist = clamp(camGoal.dist * Math.pow(1.0015, e.deltaY), camMin(), camMax()); }, { passive: false });
  window.addEventListener("keydown", (e) => {
    if (!api3.active() || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) return;
    if (e.key === "q" || e.key === "Q") camGoal.yaw += 0.3; else if (e.key === "e" || e.key === "E") camGoal.yaw -= 0.3;
    else if (e.key === "+" || e.key === "=") { camGoal.dist = clamp(camGoal.dist * 0.8, camMin(), camMax()); e.stopImmediatePropagation(); }
    else if (e.key === "-" || e.key === "_") { camGoal.dist = clamp(camGoal.dist * 1.25, camMin(), camMax()); e.stopImmediatePropagation(); }
    else if (e.key === "0") { camGoal.yaw = 0; camFit(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener("click", (e) => {
    if (!api3.active()) return;
    const b = e.target.closest && e.target.closest("#btn-zin,#btn-zout,#btn-fit,#btn-home"); if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (b.id === "btn-zin") camGoal.dist = clamp(camGoal.dist * 0.75, camMin(), camMax());
    else if (b.id === "btn-zout") camGoal.dist = clamp(camGoal.dist * 1.33, camMin(), camMax());
    else if (b.id === "btn-fit") { camGoal.yaw = 0; camFit(); } else findHero();
  }, true);
  window.addEventListener("keyup", () => {
  });
}
function twoState() { const [a, b] = [...ptrs.values()]; return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x), my: (a.y + b.y) / 2 }; }
const ray = new THREE.Raycaster();
function hexAt(x, z) {
  const xx = x + B.ox, zz = z + B.oz;
  const q = (SQ3 / 3 * xx - zz / 3) / HS, r = (2 / 3 * zz) / HS;
  let rx = q, rz = r, ry = -q - r, a = Math.round(rx), b = Math.round(rz), c = Math.round(ry);
  const da = Math.abs(a - rx), db = Math.abs(b - rz), dc = Math.abs(c - ry);
  if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c;
  const row = b, col = a + (row - (row & 1)) / 2;
  if (row < 0 || col < 0 || row >= B.rows || col >= B.cols) return null;
  return { c: col, r: row };
}
function groundHex(sx, sy) {
  const G = A().G;
  ray.setFromCamera(new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1), camera);
  for (const y of [0.85, 0.4, 0.15, 0, -0.2]) {
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(pl, pt)) continue;
    const hh = hexAt(pt.x, pt.z); if (!hh) continue;
    const top = hexY(hh.c, hh.r) + (G.map[hh.r * B.cols + hh.c].t === "x" ? 0.4 : 0);
    if (top >= y - 0.12 || y <= -0.2) return hh;
  }
  return null;
}
function pickAt(sx, sy) {
  if (!B) return;
  const api = A(), G = api.G, h0 = groundHex(sx, sy);
  // a piece's body stands above the hex behind it: score each visible piece by distance to its on-screen body
  let best = null, bs = 1e9, onHex = null;
  const toS = (v) => { v.project(camera); return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight }; };
  for (const u of G.units) {
    const w = U.get(u.id); if (!w || !w.g.visible) continue;
    const f = toS(w.g.position.clone()), hd = toS(w.g.position.clone().add(new THREE.Vector3(0, w.h, 0)));
    const ppw = Math.hypot(hd.x - f.x, hd.y - f.y) / Math.max(0.3, w.h); // pixels per world unit here
    const rad = Math.max(16, ppw * (w.bld ? 0.7 : 0.42));
    // distance from the tap to the foot-head segment
    const vx = hd.x - f.x, vy = hd.y - f.y, L = vx * vx + vy * vy || 1, t = clamp(((sx - f.x) * vx + (sy - f.y) * vy) / L, 0, 1);
    const d = Math.hypot(sx - (f.x + vx * t), sy - (f.y + vy * t)) / rad;
    if (h0 && u.c === h0.c && u.r === h0.r) onHex = { u, d };
    if (d < 1 && d < bs) { bs = d; best = u; }
  }
  let h = h0;
  if (onHex && onHex.d < 1.6) h = { c: onHex.u.c, r: onHex.u.r };
  else if (best) h = { c: best.c, r: best.r };
  if (h) api.tapHex(h.c, h.r); else api.select(null);
}

// ---------- highlights ----------
let hlKey = "";
function updateHL() {
  const api = A(), o = api.hl(), G = api.G;
  const tg = o.tgt.map((u) => api.key(u.c, u.r));
  const k = o.reach.join(",") + "|" + tg.join(",") + "|" + o.gold.join(",") + "|" + o.green.join(",");
  const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 5);
  B.hlr.material.opacity = 0.65 + 0.3 * pulse;
  if (k === hlKey) return; hlKey = k;
  let n = 0, nr = 0; const c = new THREE.Color();
  const put = (key, col, fill) => {
    const cc = key % B.cols, rr = (key / B.cols) | 0, p = hexWorld(cc, rr), y = hexY(cc, rr) + (G.map[key].t === "x" ? 0.42 : 0.05);
    if (fill && n < 160) { B.hl.setMatrixAt(n, M4(p.x, y, p.z)); B.hl.setColorAt(n, c.set(col)); n++; }
    if (nr < 160) { B.hlr.setMatrixAt(nr, M4(p.x, y + 0.02, p.z)); B.hlr.setColorAt(nr, c.set(col)); nr++; }
  };
  for (const key of o.reach) put(key, 0xf0d48e, true);
  for (const key of o.gold) put(key, 0xe9c66a, true);
  for (const key of o.green) put(key, 0x7fe3a2, true);
  for (const key of tg) put(key, 0xf2a24a, true);
  B.hl.count = n; B.hlr.count = nr;
  for (const m of [B.hl, B.hlr]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

// ---------- day, night, Last Call lanterns ----------
const LT = { day: 1 };
function updateLight(dt) {
  const api = A(), G = api.G, W = api.wxNow ? api.wxNow() : { night: false, w: "clear" }, night = !!W.night, fog = W.w === "fog";
  LT.day += ((night ? 0 : 1) - LT.day) * Math.min(1, dt * 2);
  const d = LT.day;
  sun.color.setRGB(1 * d + 0.62 * (1 - d), 0.88 * d + 0.72 * (1 - d), 0.69 * d + 1 * (1 - d));
  sun.intensity = 2.6 * d + 0.55 * (1 - d);
  hemi.intensity = 1.0 * d + 0.32 * (1 - d); hemi.color.setRGB(0.81 * d + 0.4 * (1 - d), 0.88 * d + 0.5 * (1 - d), 1);
  R.toneMappingExposure = 1.05 * d + 0.9 * (1 - d);
  const bg = new THREE.Color(0x182219).lerp(new THREE.Color(0x070a10), 1 - d);
  if (fog) bg.lerp(new THREE.Color(0x4b5550), 0.35);
  scene.background.copy(bg); scene.fog.color.copy(bg);
  if (fog) { scene.fog.near *= 0.5; scene.fog.far *= 0.55; }
  MC.value.setRGB(0.04 + 0.03 * (1 - d), 0.06 + 0.02 * (1 - d), 0.05 + 0.06 * (1 - d));
  // lantern pools at night: your taverns first, then Roadside Taverns and Last Call lamp posts near the action
  const want = [];
  if (1 - d > 0.05 && B) {
    for (const u of G.units) if (u.type === "heart" && api.unitSeen(u)) want.push(unitPos(u));
    for (const t of G.map) if (t.tav && G.explored[t.r * B.cols + t.c]) { const p = hexWorld(t.c, t.r); want.push(new THREE.Vector3(p.x, 0, p.z)); }
    if (G.lc) for (const u of G.units) if (api.isFriend(u) && !api.isBld(u) && want.length < 6) want.push(unitPos(u));
  }
  lamps.forEach((l, i) => { const p = want[i]; l.visible = !!p && quality !== "low"; if (p) { l.position.set(p.x + 0.3, p.y + 1.2, p.z + 0.4); l.intensity = (1 - d) * (G.lc ? 2.6 : 3.2); l.distance = G.lc ? 4.5 : 6; } });
}

// ---------- frame loop ----------
let last = performance.now(), fpsT = 0, fpsN = 0, slow = 0, sigT = 0;
const FPS = { last: 0, hist: [] };
function frame(now) {
  requestAnimationFrame(frame);
  const on = api3.active();
  if (canvas) canvas.style.display = on ? "block" : "none";
  const b2 = $("#board"); if (b2) b2.style.visibility = on ? "hidden" : "";
  if (!on) { last = now; return; }
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const api = A(), G = api.G;
  if (now - sigT > 200 || !B) { sigT = now; if (!B || B.sig !== mapSig(G) || B.cols !== api.COLS) { for (const [, w] of U) w.dispose(); U.clear(); buildBoard(); } updateFog(); }
  WT.value += dt; MT.value += dt; clock.elapsedTime += dt;
  syncUnits(dt);
  for (const [, w] of U) { if (w.mixer && w.g.visible) w.mixer.update(dt); }
  updateHL(); updateLight(dt); updateCam(dt); tickFX(dt, now);
  const pp = quality !== "low";
  if (pp) composer.render(dt); else R.render(scene, camera);
  // frame-rate watch: step quality down, then offer Classic 2D
  fpsN++; fpsT += dt;
  if (fpsT >= 2) {
    const f = fpsN / fpsT; FPS.last = f; FPS.hist.push(Math.round(f)); if (FPS.hist.length > 30) FPS.hist.shift(); fpsN = 0; fpsT = 0;
    if (!document.hidden && !ls.get("onyx-gfx-lock")) {
      if (f < 24) slow++; else slow = 0;
      if (slow >= 2) { slow = 0; if (quality === "high") setQuality("med", true); else if (quality === "med") setQuality("low", true); else suggest2d(); }
    }
  }
}
let suggested = false;
function suggest2d() {
  if (suggested) return; suggested = true;
  const el = document.createElement("div"); el.className = "r3d-toast"; el.innerHTML = "3D is running slowly on this device.<span><button class='btn gold' data-r3='2d'>Use Classic 2D</button><button class='btn ghost' data-r3='keep'>Keep 3D</button></span>";
  document.body.appendChild(el);
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-r3]"); if (!b) return; if (b.dataset.r3 === "2d") setMode("2d"); el.remove(); });
}
function toast(msg) { const el = document.createElement("div"); el.className = "r3d-toast"; el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 4200); }

// ---------- HUD (3D only): whole board, find my hero, rotate ----------
function addHud() {
  const h = document.createElement("div"); h.id = "r3d-hud";
  h.innerHTML = '<button type="button" data-r3c="l" title="Rotate left" aria-label="Rotate left">⟲</button><button type="button" data-r3c="r" title="Rotate right" aria-label="Rotate right">⟳</button>';
  document.body.appendChild(h);
  h.addEventListener("click", (e) => { const b = e.target.closest("[data-r3c]"); if (!b) return; const k = b.dataset.r3c; if (k === "fit") { camGoal.yaw = 0; camFit(); } else if (k === "hero") findHero(); else camGoal.yaw += k === "l" ? 0.5 : -0.5; });
}

// ---------- settings ----------
function labels() {
  document.querySelectorAll(".gfx3d-label").forEach((x) => (x.textContent = "Graphics: " + (mode === "3d" ? "3D" : "Classic 2D")));
  document.querySelectorAll(".gfxq-label").forEach((x) => (x.textContent = "3D quality: " + (quality === "high" ? "High" : quality === "med" ? "Medium" : "Low")));
  document.querySelectorAll("[data-go=gfxq]").forEach((b) => (b.hidden = mode !== "3d"));
  document.body.classList.toggle("g3d", api3.active());
}
function setMode(m) {
  if (m === "3d" && !hasGL2) { toast("This device can't run the 3D board (no WebGL 2). Classic 2D stays on."); m = "2d"; }
  mode = m; ls.set(KM, m); failed = m === "3d" ? false : failed; suggested = false;
  if (m === "2d" && A()) A().redraw2d();
  labels();
}
function setQuality(q, auto) { quality = q; ls.set(KQ, q); applyQuality(); if (auto) toast("3D quality lowered to " + (q === "med" ? "Medium" : "Low") + " to keep things smooth."); }
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-go=gfx3d],[data-go=gfxq]"); if (!b) return;
  if (b.dataset.go === "gfx3d") setMode(mode === "3d" ? "2d" : "3d");
  else setQuality(quality === "high" ? "med" : quality === "med" ? "low" : "high");
});

const api3 = {
  active() {
    const api = A();
    const want = mode === "3d" && !failed && !!api && !!api.G && api.G.map && document.body.classList.contains("in-game");
    if (want && !ready && !loading) startLoad(!!api.G.lc);
    if (want && ready && api.G.lc && !lcKit && !loading) { ready = false; startLoad(true); }
    const on = !!(want && ready);
    if (document.body.classList.contains("g3d") !== on) document.body.classList.toggle("g3d", on);
    return on;
  },
  move, attack, float, ring, focus, setMode, setQuality,
  get mode() { return mode; }, get quality() { return quality; }, get fps() { return FPS; }, get ready() { return ready; },
  info() { return { units: U.size, calls: R ? R.info.render.calls : 0, tris: R ? R.info.render.triangles : 0, cam: Object.assign({}, camCur), fps: FPS.last, quality, mode }; },
  screenOf(c, r) { if (!B) return null; const p = hexWorld(c, r), v = new THREE.Vector3(p.x, hexY(c, r) + 0.3, p.z).project(camera); return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight }; },
  camFit, findHero, setCam(o) { Object.assign(camGoal, o); Object.assign(camCur, o); },
};
function startLoad(lc) {
  if (!R) initGL();
  loading = loadKit(lc).then(() => { ready = true; loading = null; labels(); }).catch((e) => { console.warn("3D board could not load", e); loading = null; failed = true; showLoad(1); toast("The 3D board couldn't load, so Classic 2D is showing."); });
}
window.OnyxR3D = api3;
labels();
requestAnimationFrame(frame);
