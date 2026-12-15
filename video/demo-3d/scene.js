import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildStage } from "./stage.js";

const W = 1920;
const H = 1080;
const C = {
  teacher: new THREE.Color(0x5ee6ff),
  amber: new THREE.Color(0xffb04a),
  grey: new THREE.Color(0x6d7894),
  s5: new THREE.Color(0xff7d66),
  s2: new THREE.Color(0x5ef2a6),
  s9: new THREE.Color(0xb38cff),
};

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("gl"),
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101a36);
scene.fog = new THREE.Fog(0x101a36, 22, 40);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.25;
const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 80);
const overlayScene = new THREE.Scene();

scene.add(new THREE.HemisphereLight(0xa9c1ff, 0x3a2a3a, 0.55));
const key = new THREE.DirectionalLight(0xffd29a, 2.6);
key.position.set(-9, 7.5, 3);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.radius = 6;
key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 30 });
scene.add(key);
const fill = new THREE.DirectionalLight(0x7fa2ff, 0.7);
fill.position.set(8, 6, 8);
scene.add(fill);
[[-2.5, -1], [2.5, -1], [-2.5, 3], [2.5, 3]].forEach(([x, z]) => {
  const p = new THREE.PointLight(0xffd7a8, 5.5, 7.5, 1.8);
  p.position.set(x, 3.75, z);
  scene.add(p);
});

const matCache = new Map();
function mat(color, rough = 0.72, metal = 0, extra = {}) {
  const k = `${color}-${rough}-${metal}-${Object.keys(extra).join(",")}-${extra.map ? extra.map.uuid : ""}`;
  if (!matCache.has(k)) {
    matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
  }
  return matCache.get(k);
}
function glowMat(color, strength = 2.2, opacity = 1) {
  const m = new THREE.MeshBasicMaterial({
    color: color.clone().multiplyScalar(strength),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  m.userData.strength = strength;
  return m;
}
function add(parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));
const cyl = (rt, rb, h, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sph = (r, w = 32, h = 20) => new THREE.SphereGeometry(r, w, h);

function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const woodTex = canvasTex(1024, 1024, (g, w, h) => {
  const plank = 128;
  for (let y = 0; y < h; y += plank) {
    const off = (y / plank) % 2 ? 256 : 0;
    for (let x = -512; x < w + 512; x += 512) {
      const tone = 150 + seeded(x + y * 3) * 26;
      g.fillStyle = `rgb(${tone + 40},${tone - 2},${tone - 52})`;
      g.fillRect(x + off, y, 512, plank);
      for (let i = 0; i < 18; i++) {
        g.strokeStyle = `rgba(90,55,30,${0.05 + seeded(i + x + y) * 0.06})`;
        g.beginPath();
        const yy = y + seeded(i * 7 + x + y) * plank;
        g.moveTo(x + off, yy);
        g.bezierCurveTo(x + off + 170, yy + 6, x + off + 340, yy - 6, x + off + 512, yy);
        g.stroke();
      }
      g.fillStyle = "rgba(60,35,20,0.35)";
      g.fillRect(x + off, y, 2, plank);
    }
    g.fillStyle = "rgba(60,35,20,0.4)";
    g.fillRect(0, y, w, 2);
  }
}, [4, 4]);

const room = new THREE.Group();
scene.add(room);
add(room, new THREE.PlaneGeometry(18, 16), mat(0xffffff, 0.62, 0, { map: woodTex }), [0, 0, 1], [-Math.PI / 2, 0, 0]);
const wallMat = mat(0x3c4d78, 0.9);
const trimMat = mat(0xe9e2d4, 0.6);
const walls = [];
add(room, new THREE.BoxGeometry(18, 4.6, 0.2), wallMat, [0, 2.3, -5.7]);
add(room, new THREE.BoxGeometry(18, 0.18, 0.06), trimMat, [0, 0.09, -5.58], [0, 0, 0], false);
add(room, new THREE.BoxGeometry(0.2, 4.6, 16), wallMat, [-8.1, 2.3, 1]);
walls.push({ mesh: add(room, new THREE.BoxGeometry(0.2, 4.6, 16), wallMat, [8.1, 2.3, 1]), out: (p) => p.x > 8.0 });
walls.push({ mesh: add(room, new THREE.BoxGeometry(18, 4.6, 0.2), wallMat, [0, 2.3, 8.6]), out: (p) => p.z > 8.5 });
const ceiling = add(room, new THREE.BoxGeometry(18, 0.1, 16), mat(0x2b385c, 0.9), [0, 4.6, 1], [0, 0, 0], false);
walls.push({ mesh: ceiling, out: (p) => p.y > 4.5 });

const skyTex = canvasTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#1b2f6e");
  gr.addColorStop(0.55, "#5a5fb0");
  gr.addColorStop(0.85, "#f39a6b");
  gr.addColorStop(1, "#ffd08a");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + seeded(i) * 0.6})`;
    g.fillRect(seeded(i * 3) * w, seeded(i * 5) * h * 0.45, 2, 2);
  }
});
const shaftTex = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, "rgba(255,210,150,0.55)");
  gr.addColorStop(1, "rgba(255,210,150,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
});
[-3.6, 0.6, 4.8].forEach((z) => {
  const win = new THREE.Group();
  add(win, new THREE.PlaneGeometry(2.4, 2.3), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }),
    [0.11, 0, 0], [0, Math.PI / 2, 0], false);
  add(win, new THREE.BoxGeometry(0.14, 2.5, 0.12), trimMat, [0.12, 0, -1.25]);
  add(win, new THREE.BoxGeometry(0.14, 2.5, 0.12), trimMat, [0.12, 0, 1.25]);
  add(win, new THREE.BoxGeometry(0.14, 0.12, 2.6), trimMat, [0.12, 1.2, 0]);
  add(win, new THREE.BoxGeometry(0.3, 0.1, 2.7), trimMat, [0.2, -1.2, 0]);
  add(win, new THREE.BoxGeometry(0.1, 2.3, 0.05), trimMat, [0.13, 0, 0]);
  add(win, new THREE.BoxGeometry(0.1, 0.05, 2.4), trimMat, [0.13, 0.35, 0]);
  win.position.set(-8.0, 2.55, z);
  room.add(win);
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 2.3),
    new THREE.MeshBasicMaterial({
      map: shaftTex, transparent: true, opacity: 0.2, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }),
  );
  shaft.position.set(-5.4, 1.5, z);
  shaft.rotation.set(-Math.PI / 2 + 0.35, 0, 0);
  room.add(shaft);
});

const boardTex = canvasTex(2048, 1024, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * 0.7);
  gr.addColorStop(0, "#2f5a4a");
  gr.addColorStop(1, "#1d3b32");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(255,255,255,${0.015 + seeded(i) * 0.03})`;
    g.fillRect(seeded(i * 2) * w, seeded(i * 9) * h, 40 + seeded(i * 4) * 160, 3 + seeded(i * 6) * 10);
  }
  g.fillStyle = "rgba(250,250,240,0.93)";
  g.font = "bold 120px 'Microsoft YaHei'";
  g.fillText("分数的初步认识", 120, 210);
  g.strokeStyle = "rgba(250,250,240,0.9)";
  g.lineWidth = 10;
  g.lineJoin = "round";
  g.strokeRect(160, 360, 1080, 470);
  [700, 970, 1105].forEach((x) => {
    g.beginPath();
    g.moveTo(x, 360);
    g.lineTo(x, 830);
    g.stroke();
  });
  const fills = [
    "rgba(126,200,255,0.25)", "rgba(126,255,180,0.22)",
    "rgba(255,190,120,0.25)", "rgba(200,160,255,0.25)",
  ];
  [[160, 540], [700, 270], [970, 135], [1105, 135]].forEach(([x, wd], i) => {
    g.fillStyle = fills[i];
    g.fillRect(x + 6, 366, wd - 12, 458);
  });
  g.fillStyle = "rgba(250,250,240,0.95)";
  g.font = "bold 96px 'Microsoft YaHei'";
  ["甲", "乙", "丙", "丁"].forEach((s, i) => g.fillText(s, [380, 785, 990, 1125][i], 630));
  g.font = "bold 110px 'Microsoft YaHei'";
  g.fillStyle = "#ffe08a";
  g.fillText("每块都是", 1340, 560);
  g.fillText("1/4 吗？", 1360, 700);
});
const boardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, map: boardTex });
add(room, rbox(6.6, 3.35, 0.12, 0.05), mat(0x8a5b3b, 0.55), [0, 2.45, -5.56]);
add(room, new THREE.PlaneGeometry(6.3, 3.05), boardMat, [0, 2.45, -5.49], [0, 0, 0], false);
add(room, rbox(6.4, 0.06, 0.18, 0.02), mat(0x8a5b3b, 0.55), [0, 0.88, -5.45]);
[[-2, 0xffffff], [-1.7, 0xffd7e6], [1.8, 0xfff2a8]].forEach(([x, c]) => {
  add(room, cyl(0.025, 0.025, 0.16, 10), mat(c, 0.8), [x, 0.93, -5.42], [0, 0, Math.PI / 2]);
});

const noticeTex = canvasTex(1024, 640, (g, w, h) => {
  g.fillStyle = "#c79b6b";
  g.fillRect(0, 0, w, h);
  const papers = [["#ffe8a3", 40, 40, 280, 200], ["#bfe3ff", 360, 60, 300, 240], ["#ffc9d6", 700, 40, 280, 190],
    ["#d6f5c8", 60, 300, 260, 280], ["#ffffff", 380, 340, 280, 250], ["#ffd9b0", 710, 280, 260, 300]];
  papers.forEach(([c, x, y, pw, ph], i) => {
    g.save();
    g.translate(x + pw / 2, y + ph / 2);
    g.rotate((seeded(i) - 0.5) * 0.12);
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.fillRect(-pw / 2 + 6, -ph / 2 + 8, pw, ph);
    g.fillStyle = c;
    g.fillRect(-pw / 2, -ph / 2, pw, ph);
    g.fillStyle = "rgba(60,70,100,0.35)";
    for (let k = 0; k < 4; k++) g.fillRect(-pw / 2 + 24, -ph / 2 + 40 + k * 36, pw * (0.5 + seeded(i + k) * 0.35), 10);
    g.fillStyle = "#e05555";
    g.beginPath();
    g.arc(0, -ph / 2 + 14, 9, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });
});
const noticeMat = mat(0xffffff, 0.85, 0, { map: noticeTex });
add(room, rbox(3.2, 2.0, 0.06, 0.03), noticeMat, [7.98, 2.5, 0.6], [0, -Math.PI / 2, 0]);
const wallClock = new THREE.Group();
add(wallClock, cyl(0.32, 0.32, 0.06, 40), mat(0xf6f1e6, 0.5), [0, 0, 0], [Math.PI / 2, 0, 0]);
add(wallClock, new THREE.TorusGeometry(0.32, 0.03, 12, 40), mat(0xd8d2c4, 0.3, 0.6));
add(wallClock, new THREE.BoxGeometry(0.02, 0.2, 0.01), mat(0x222222), [0.05, 0.08, 0.04], [0, 0, -0.6]);
add(wallClock, new THREE.BoxGeometry(0.02, 0.14, 0.01), mat(0x222222), [-0.04, 0.05, 0.045], [0, 0, 0.9]);
wallClock.position.set(4.6, 3.6, -5.58);
room.add(wallClock);

function plant(x, z) {
  const g = new THREE.Group();
  add(g, cyl(0.28, 0.22, 0.5, 24), mat(0xe8dccb, 0.6), [0, 0.25, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const pos = [Math.cos(a) * 0.18, 0.8 + seeded(i) * 0.4, Math.sin(a) * 0.18];
    const leaf = add(g, sph(0.22, 16, 12), mat(i % 2 ? 0x4f9a6a : 0x6dbb7e, 0.7), pos);
    leaf.scale.set(0.55, 1.5, 0.3);
    leaf.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.5);
  }
  g.position.set(x, 0, z);
  room.add(g);
}
plant(-7.3, -5.0);
plant(7.3, 6.8);

function shelf(x, z) {
  const g = new THREE.Group();
  add(g, rbox(2.6, 1.5, 0.45, 0.03), mat(0xd9b48a, 0.6), [0, 0.75, 0]);
  const colors = [0xe46c5a, 0x5a8fe4, 0xf0c35a, 0x6cc49a, 0xb58ae4, 0xf2f0ea];
  [0.42, 0.95].forEach((y) => {
    let px = -1.15;
    for (let i = 0; px < 1.1; i++) {
      const bw = 0.07 + seeded(i + y * 10) * 0.07;
      const bh = 0.3 + seeded(i * 3 + y) * 0.12;
      add(g, rbox(bw, bh, 0.3, 0.01), mat(colors[i % colors.length], 0.6), [px + bw / 2, y + bh / 2 - 0.12, -0.05]);
      px += bw + 0.012;
    }
  });
  g.position.set(x, 0, z);
  room.add(g);
}
shelf(3.6, 8.25);

[[-2.5, -1], [2.5, -1], [-2.5, 3], [2.5, 3]].forEach(([x, z]) => {
  const fixture = new THREE.Group();
  room.add(fixture);
  walls.push({ mesh: fixture, out: (p) => p.y > 4.5 });
  add(fixture, rbox(2.2, 0.08, 0.36, 0.03), mat(0xf2f2f2, 0.4), [x, 4.22, z], [0, 0, 0], false);
  add(fixture, rbox(2.0, 0.03, 0.26, 0.012), glowMat(new THREE.Color(0xfff0d6), 1.6), [x, 4.17, z], [0, 0, 0], false);
  [-0.9, 0.9].forEach((dx) => {
    add(fixture, cyl(0.006, 0.006, 0.4, 6), mat(0x999999), [x + dx, 4.4, z], [0, 0, 0], false);
  });
});

const skin = [0xffdcc2, 0xf6cfb0, 0xffe3cf, 0xeec3a0];
const hairs = [0x2a1d17, 0x3a2618, 0x1c1a24, 0x5a3420, 0x2b2330];
const uniforms = [0x2f4d8f, 0x2f4d8f, 0x3d5ea6];
const people = [];
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1c2a, roughness: 0.3 });
const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8f9a, transparent: true, opacity: 0.45, depthWrite: false });

function face(head, r, glasses) {
  [-1, 1].forEach((s) => {
    const eye = add(head, sph(r * 0.15, 16, 12), eyeMat, [s * r * 0.36, -r * 0.02, -r * 0.9], [0, 0, 0], false);
    eye.scale.set(0.85, 1.15, 0.55);
    add(head, sph(r * 0.05, 8, 8), shineMat, [s * r * 0.36 + r * 0.04, r * 0.05, -r * 0.97], [0, 0, 0], false);
    const blush = add(head, new THREE.CircleGeometry(r * 0.15, 20), blushMat, [s * r * 0.58, -r * 0.3, -r * 0.83],
      [0, 0, 0], false);
    blush.rotation.y = Math.PI + s * 0.62;
  });
  const mouth = add(head, new THREE.TorusGeometry(r * 0.1, r * 0.022, 8, 16, Math.PI), mat(0x8a3b3b, 0.5),
    [0, -r * 0.36, -r * 0.94], [0, 0, Math.PI], false);
  mouth.scale.set(1, 0.8, 1);
  if (!glasses) return;
  const frame = mat(0x2b2b33, 0.3, 0.5);
  [-1, 1].forEach((s) => {
    const lensGeo = new THREE.TorusGeometry(r * 0.2, r * 0.025, 8, 24);
    add(head, lensGeo, frame, [s * r * 0.36, -r * 0.02, -r * 1.0], [0, 0, 0], false);
  });
  add(head, new THREE.BoxGeometry(r * 0.32, r * 0.03, r * 0.03), frame, [0, 0, -r * 1.0], [0, 0, 0], false);
}

function hairDo(head, r, color, style) {
  const hm = mat(color, 0.55);
  const capGeo = new THREE.SphereGeometry(r * 1.07, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const cap = add(head, capGeo, hm, [0, r * 0.06, r * 0.04]);
  cap.rotation.x = -0.3;
  const bang = add(head, sph(r * 0.62, 24, 16), hm, [0, r * 0.62, -r * 0.6]);
  bang.scale.set(1.45, 0.45, 0.7);
  if (style === 1) {
    [-1, 1].forEach((s) => {
      const side = add(head, sph(r * 0.5, 20, 14), hm, [s * r * 0.82, -r * 0.2, r * 0.1]);
      side.scale.set(0.5, 1.2, 0.9);
    });
  }
  if (style === 2) add(head, sph(r * 0.38, 20, 14), hm, [0, r * 0.55, r * 0.95]);
  if (style === 3) {
    const tail = add(head, sph(r * 0.3, 20, 14), hm, [0, -r * 0.1, r * 1.15]);
    tail.scale.set(0.8, 1.6, 0.8);
  }
}

function kid(x, z, i) {
  const g = new THREE.Group();
  const r = 0.25;
  const u = mat(uniforms[i % uniforms.length], 0.75);
  const sk = mat(skin[i % 4], 0.6);
  const torso = add(g, new THREE.CapsuleGeometry(0.2, 0.26, 8, 24), u, [0, 0.66, 0]);
  torso.scale.set(1.08, 1, 0.82);
  add(g, new THREE.TorusGeometry(0.115, 0.035, 10, 24), mat(0xf7f4ee, 0.6), [0, 0.9, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.BoxGeometry(0.04, 0.1, 0.02), mat(0xd94a4a, 0.5), [0, 0.83, -0.17]);
  [-1, 1].forEach((s) => {
    add(g, new THREE.CapsuleGeometry(0.065, 0.26, 6, 12), u, [s * 0.2, 0.68, -0.16], [-1.15, 0, s * 0.18]);
    add(g, sph(0.065, 14, 10), sk, [s * 0.17, 0.74, -0.37]);
  });
  add(g, cyl(0.06, 0.07, 0.08, 14), sk, [0, 0.95, 0]);
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0);
  g.add(head);
  add(head, sph(r, 40, 28), sk);
  [-1, 1].forEach((s) => add(head, sph(r * 0.18, 12, 10), sk, [s * r * 0.98, -r * 0.05, 0]));
  face(head, r, false);
  hairDo(head, r, hairs[i % hairs.length], i % 4);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, head, headY: 1.18, phase: seeded(i) * 6, x, z };
}

function teacherFigure() {
  const g = new THREE.Group();
  const coat = mat(0xd6d2c8, 0.75);
  const sk = mat(skin[0], 0.6);
  add(g, cyl(0.2, 0.3, 0.75, 28), mat(0x3b4a6b, 0.7), [0, 0.42, 0]);
  const torso = add(g, new THREE.CapsuleGeometry(0.24, 0.42, 8, 24), coat, [0, 1.12, 0]);
  torso.scale.set(1.05, 1, 0.8);
  add(g, new THREE.BoxGeometry(0.16, 0.36, 0.02), mat(0x6e8fd6, 0.6), [0, 1.18, -0.2]);
  add(g, new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), coat, [-0.3, 1.05, 0], [0, 0, 0.2]);
  add(g, new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), coat, [0.32, 1.18, -0.12], [-0.9, 0, -0.5]);
  add(g, sph(0.075, 14, 10), sk, [0.42, 1.3, -0.33]);
  add(g, cyl(0.01, 0.01, 0.7, 8), mat(0xc9a46a, 0.5), [0.5, 1.5, -0.55], [-0.8, 0, -0.4]);
  add(g, cyl(0.07, 0.08, 0.1, 14), sk, [0, 1.48, 0]);
  const head = new THREE.Group();
  head.position.set(0, 1.74, 0);
  g.add(head);
  const r = 0.27;
  add(head, sph(r, 40, 28), sk);
  face(head, r, true);
  hairDo(head, r, 0x241a1f, 2);
  g.position.set(-0.4, 0, -4.2);
  g.rotation.y = Math.PI;
  scene.add(g);
  return { group: g, head, headY: 1.74, phase: 0.3, x: -0.4, z: -4.2 };
}

function deskSet(x, z, i) {
  const g = new THREE.Group();
  const wood = mat(0xe2c39a, 0.55);
  const metal = mat(0xd5d9e0, 0.35, 0.6);
  add(g, rbox(1.2, 0.06, 0.62, 0.025), wood, [0, 0.74, -0.55]);
  add(g, rbox(1.1, 0.16, 0.5, 0.02), mat(0xcfd6e2, 0.5), [0, 0.62, -0.55]);
  [[-0.54, -0.8], [0.54, -0.8], [-0.54, -0.3], [0.54, -0.3]].forEach(([lx, lz]) => {
    add(g, cyl(0.022, 0.022, 0.72, 10), metal, [lx, 0.36, lz]);
  });
  add(g, rbox(0.5, 0.05, 0.44, 0.02), mat(0x7fa6d9, 0.55), [0, 0.44, 0.12]);
  add(g, rbox(0.5, 0.34, 0.04, 0.02), mat(0x7fa6d9, 0.55), [0, 0.68, 0.34], [0.08, 0, 0]);
  [[-0.22, -0.08], [0.22, -0.08], [-0.22, 0.32], [0.22, 0.32]].forEach(([lx, lz]) => {
    add(g, cyl(0.018, 0.018, 0.44, 8), metal, [lx, 0.22, lz]);
  });
  const bookColors = [0xe46c5a, 0x5a8fe4, 0xf0c35a, 0x6cc49a, 0xb58ae4];
  add(g, rbox(0.34, 0.03, 0.26, 0.008), mat(bookColors[i % 5], 0.6), [-0.3 + seeded(i) * 0.1, 0.785, -0.6],
    [0, (seeded(i * 2) - 0.5) * 0.5, 0]);
  add(g, new THREE.PlaneGeometry(0.4, 0.28), mat(0xfbfaf5, 0.9), [0.2, 0.773, -0.52], [-Math.PI / 2, 0, 0.1], false);
  add(g, cyl(0.008, 0.008, 0.18, 6), mat(0xf2c14e, 0.5), [0.25, 0.785, -0.42], [0, 0.6, Math.PI / 2]);
  g.position.set(x, 0, z);
  scene.add(g);
}

const seats = [];
[-1, 1.1, 3.2].forEach((z) => [-3.3, -1.1, 1.1, 3.3].forEach((x) => seats.push({ x, z })));
seats.forEach((s, i) => {
  deskSet(s.x, s.z, i);
  people.push(kid(s.x, s.z, i));
});
const teacher = teacherFigure();

const tdesk = new THREE.Group();
add(tdesk, rbox(2.0, 0.08, 0.95, 0.03), mat(0xc79363, 0.5), [0, 0.92, 0]);
add(tdesk, rbox(1.9, 0.86, 0.85, 0.03), mat(0xb07e52, 0.6), [0, 0.45, 0.02]);
add(tdesk, rbox(0.5, 0.025, 0.36, 0.01), mat(0xb9bec8, 0.3, 0.7), [-0.5, 0.975, 0.05]);
add(tdesk, rbox(0.5, 0.34, 0.02, 0.01), mat(0xb9bec8, 0.3, 0.7), [-0.5, 1.14, 0.22], [-0.25, 0, 0]);
add(tdesk, new THREE.PlaneGeometry(0.44, 0.28), glowMat(new THREE.Color(0x9fc4ff), 0.9),
  [-0.5, 1.14, 0.205], [-0.25 + Math.PI, 0, 0], false);
add(tdesk, cyl(0.06, 0.05, 0.13, 20), mat(0xf4f1ea, 0.4), [0.75, 1.03, -0.2]);
add(tdesk, rbox(0.4, 0.06, 0.3, 0.01), mat(0x5a8fe4, 0.6), [0.65, 0.99, 0.2]);
tdesk.position.set(1.9, 0, -3.45);
scene.add(tdesk);

const micBoard = new THREE.Group();
add(micBoard, rbox(0.44, 0.022, 0.14, 0.008), mat(0x1d5e4a, 0.45, 0.1), [0, 0, 0]);
[[-0.05, 0.03], [0.04, -0.03], [0.1, 0.035]].forEach(([x, z]) => {
  add(micBoard, rbox(0.05, 0.012, 0.04, 0.003), mat(0x15161a, 0.4), [x, 0.016, z]);
});
const ledMat = glowMat(new THREE.Color(0x5ee6ff), 3);
const led = add(micBoard, sph(0.008, 8, 8), ledMat, [0.18, 0.018, 0.05], [0, 0, 0], false);
const micGlows = [-0.15, 0.15].map((x) => {
  add(micBoard, cyl(0.03, 0.033, 0.07, 28), mat(0xd9dde4, 0.25, 0.9), [x, 0.045, 0]);
  add(micBoard, cyl(0.026, 0.026, 0.005, 28), mat(0x2a2d35, 0.6, 0.2), [x, 0.082, 0]);
  return add(micBoard, new THREE.TorusGeometry(0.045, 0.004, 8, 40), glowMat(C.teacher, 3, 0),
    [x, 0.02, 0], [Math.PI / 2, 0, 0], false);
});
micBoard.position.set(1.9, 0.975, -3.25);
scene.add(micBoard);
const micPos = new THREE.Vector3(1.9, 1.06, -3.25);

const recCam = new THREE.Group();
add(recCam, rbox(0.46, 0.3, 0.38, 0.06), mat(0x2b2f3a, 0.45, 0.3));
add(recCam, cyl(0.11, 0.13, 0.16, 32), mat(0x14161c, 0.3, 0.5), [0, 0, -0.25], [Math.PI / 2, 0, 0]);
add(recCam, cyl(0.085, 0.085, 0.01, 32), mat(0x3a5a9a, 0.05, 0.9), [0, 0, -0.335], [Math.PI / 2, 0, 0]);
const recMat = glowMat(new THREE.Color(0xff3344), 3);
const recDot = add(recCam, sph(0.025, 10, 10), recMat, [0.16, 0.1, -0.19], [0, 0, 0], false);
add(recCam, cyl(0.03, 0.03, 0.4, 10), mat(0x9aa0aa, 0.4, 0.6), [0, 0.32, 0.1]);
recCam.position.set(-4.9, 3.2, 5.6);
recCam.lookAt(-0.4, 1.7, -4.2);
scene.add(recCam);

function label(text, color, w = 1.1) {
  const t = canvasTex(640, 200, (g) => {
    g.fillStyle = "rgba(12,20,44,0.88)";
    g.beginPath();
    g.roundRect(10, 10, 620, 180, 90);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = color;
    g.font = "bold 92px 'Microsoft YaHei'";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 320, 106);
  });
  const spMat = new THREE.SpriteMaterial({
    map: t, transparent: true, depthWrite: false, toneMapped: false, depthTest: false,
  });
  const sp = new THREE.Sprite(spMat);
  sp.scale.set(w, w * 0.3125, 1);
  overlayScene.add(sp);
  return sp;
}
const recLabel = label("● 录播", "#ff6470", 0.8);
recLabel.position.set(-4.9, 3.78, 5.6);
const micLabel = label("双麦克风阵列", "#5ee6ff", 0.3);
micLabel.position.set(2.05, 1.16, -3.2);

const teacherHead = new THREE.Vector3(-0.4, 1.74, -4.2);
const beamDir = teacherHead.clone().sub(recCam.position);
const beamGeo = new THREE.CylinderGeometry(0.62, 0.05, 1, 40, 1, true);
beamGeo.translate(0, 0.5, 0);
const beam = new THREE.Mesh(beamGeo, glowMat(C.teacher, 0.6, 0));
beam.material.side = THREE.DoubleSide;
beam.position.copy(recCam.position);
beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().normalize());
beam.scale.set(1, beamDir.length(), 1);
scene.add(beam);

const ringGeo = new THREE.TorusGeometry(1, 0.012, 8, 96);
function ringSet(n) {
  return Array.from({ length: n }, () => {
    const r = new THREE.Mesh(ringGeo, glowMat(C.amber, 2.4, 0));
    r.rotation.x = -Math.PI / 2;
    scene.add(r);
    return r;
  });
}
function bubble(text, color) {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = "rgba(255,255,255,0.96)";
    g.beginPath();
    g.arc(128, 118, 96, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(100, 200);
    g.lineTo(128, 250);
    g.lineTo(150, 200);
    g.fill();
    g.fillStyle = color;
    g.font = "bold 140px 'Microsoft YaHei'";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
  s.scale.setScalar(0.42);
  overlayScene.add(s);
  return s;
}

const speakers = [
  { who: teacher, color: C.teacher, span: [0.3, 3.4] },
  { who: people[5], color: C.amber, span: [3.3, 5.6], q: true },
  { who: people[2], color: C.amber, span: [3.6, 5.4], q: true },
  { who: people[9], color: C.amber, span: [3.9, 5.7], q: true },
  { who: people[7], color: C.amber, span: [4.1, 5.5], q: true },
  { who: people[5], color: C.s5, span: [10.8, 14.2], track: true, lane: 4.1 },
  { who: people[2], color: C.s2, span: [11.2, 14.4], track: true, lane: 3.45 },
  { who: people[9], color: C.s9, span: [11.6, 14.6], track: true, lane: 2.8 },
];
const finaleColors = [0x5ee6ff, 0xffb04a, 0xff7d66, 0x5ef2a6, 0xb38cff, 0xffd36e];
people.forEach((p, i) => {
  const color = new THREE.Color(finaleColors[i % finaleColors.length]);
  speakers.push({ who: p, color, span: [52.4 + seeded(i) * 1.2, 57.5], finale: true });
});
speakers.forEach((s) => {
  s.rings = ringSet(5);
  if (s.finale) {
    s.halo = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 8, 80), glowMat(s.color, 2.6, 0));
    s.halo.rotation.x = -Math.PI / 2;
    s.halo.position.set(s.who.x, 0.03, s.who.z - 0.2);
    scene.add(s.halo);
  }
  if (s.q) s.bubble = bubble("?", "#ff9a2e");
});

const dotGeo = sph(0.035, 12, 10);
const barGeo = new RoundedBoxGeometry(0.06, 1, 0.06, 2, 0.02);
speakers.filter((s) => s.track).forEach((s) => {
  const head = new THREE.Vector3(s.who.x, s.who.headY, s.who.z);
  const dir = head.clone().sub(micPos);
  const geo = new THREE.CylinderGeometry(0.012, 0.012, 1, 10);
  geo.translate(0, 0.5, 0);
  s.beam = new THREE.Mesh(geo, glowMat(s.color, 2.2, 0.95));
  s.beam.position.copy(micPos);
  s.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  s.beamLen = dir.length();
  scene.add(s.beam);
  s.dir = dir;
  s.dots = Array.from({ length: 3 }, () => {
    const d = new THREE.Mesh(dotGeo, glowMat(s.color, 3.5, 1));
    scene.add(d);
    return d;
  });
  s.halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.018, 8, 80), glowMat(s.color, 2.6, 0));
  s.halo.rotation.x = -Math.PI / 2;
  s.halo.position.set(s.who.x, 0.03, s.who.z - 0.2);
  scene.add(s.halo);
  s.bars = new THREE.InstancedMesh(barGeo, glowMat(s.color, 1.8, 0.95), 16);
  scene.add(s.bars);
  s.stream = new THREE.InstancedMesh(barGeo, glowMat(s.color, 1.8, 0.95), 34);
  scene.add(s.stream);
});

const dust = new THREE.InstancedMesh(sph(0.012, 6, 6), glowMat(new THREE.Color(0xffe2b0), 1.2, 0.5), 140);
scene.add(dust);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);
const ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));
function setGlow(m, opacity, color) {
  if (color) m.material.color.copy(color).multiplyScalar(m.material.userData.strength);
  m.material.opacity = opacity;
  m.visible = opacity > 0.002;
}

const keys = [
  [0, [-6.7, 4.7, 9.3], [-0.4, 1.3, -2.6]],
  [3.2, [-3.8, 4.2, 6.9], [0, 1.1, -1.8]],
  [6.4, [4.6, 3.6, 5.9], [-0.4, 1.0, -0.4]],
  [8.6, [3.5, 2.9, -0.9], [1.9, 1.0, -3.3]],
  [10.4, [2.45, 1.5, -2.5], [1.9, 1.0, -3.3]],
  [11.4, [2.9, 4.2, -4.4], [1.0, 0.9, -1.0]],
  [13.6, [1.2, 7.0, -5.0], [0, 0.5, 0.9]],
  [15.4, [0, 5.2, 8.0], [0, 2.6, -0.8]],
  [17.5, [0, 4.6, 6.6], [0, 3.0, -1.2]],
  [19.2, [0, 8.2, 8.4], [0, 7.5, 0]],
  [21.6, [0.6, 7.7, 4.9], [0.5, 7.25, 0.4]],
  [24.3, [1.8, 7.8, 5.0], [1.3, 7.5, 0.3]],
  [27.4, [0, 8.2, 8.4], [0, 7.6, 0]],
  [29.6, [-0.7, 9.0, 9.2], [0.2, 8.6, 0]],
  [33.6, [0.9, 8.8, 8.6], [0.2, 8.6, 0]],
  [36.2, [0, 8.1, 8.6], [0, 7.6, 0.6]],
  [40.8, [0.4, 8.2, 8.4], [0, 7.5, 0.5]],
  [44.6, [-0.4, 8.0, 8.6], [-0.2, 7.5, 0.2]],
  [47.4, [2.3, 7.7, 4.3], [1.9, 7.2, 0.0]],
  [50.2, [1.0, 8.1, 7.8], [0.4, 7.5, 0.2]],
  [53.4, [0, 8.4, 14.6], [0, 2.2, 0]],
  [57.5, [0, 7.6, 13.2], [0, 2.4, 0]],
];
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
function placeCamera(t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, p0, g0] = keys[i];
  const [t1, p1, g1] = keys[i + 1];
  const k = smooth(clamp((t - t0) / (t1 - t0)));
  camera.position.copy(tmpA.fromArray(p0).lerp(tmpB.fromArray(p1), k));
  camera.lookAt(tmpA.fromArray(g0).lerp(tmpB.fromArray(g1), k));
}

const dummy = new THREE.Object3D();
function updateRings(s, t) {
  const [a, b] = s.span;
  const lost = s.q && t > 5.4;
  s.rings.forEach((r, k) => {
    const cycle = 1.8;
    const age = t - a - k * 0.36;
    const local = age >= 0 ? age % cycle : 0;
    const on = age >= 0 && t - local <= b && t < b + cycle;
    if (!on) {
      r.visible = false;
      return;
    }
    r.scale.setScalar(0.28 + local * (s.q ? 0.95 : 1.4));
    r.position.set(s.who.x, s.who.headY + 0.08, s.who.z);
    setGlow(r, (1 - local / cycle) * (lost ? 0.35 : 1), lost ? C.grey : s.color);
  });
}

function updateTrack(s, t) {
  const [a] = s.span;
  const y = s.who.headY + 0.08;
  const grow = ramp(t, a + 0.2, a + 1.1);
  const fade = 1 - ramp(t, 14.6, 15.4);
  s.beam.scale.set(1, Math.max(0.0001, s.beamLen * grow), 1);
  setGlow(s.beam, 0.9 * fade * (grow > 0 ? 1 : 0));
  s.dots.forEach((d, k) => {
    d.position.copy(micPos).addScaledVector(s.dir, ((t * 0.9 + k / 3) % 1) * grow);
    setGlow(d, fade * (grow > 0.05 ? 1 : 0));
  });
  s.halo.scale.setScalar(1 + 0.05 * Math.sin(t * 4));
  setGlow(s.halo, ramp(t, a + 1.0, a + 1.4) * (1 - ramp(t, 15.6, 16.4)));
  const barsOn = ramp(t, 12.0, 12.5) * (1 - ramp(t, 14.4, 14.9));
  for (let i = 0; i < 16; i++) {
    const env = Math.sin(((i + 0.5) / 16) * Math.PI);
    const hgt = barsOn * (0.05 + 0.32 * env * Math.abs(Math.sin(i * 0.9 + t * 7 + s.who.x)));
    dummy.position.set(s.who.x - 0.4 + i * 0.053, y + 0.5 + hgt / 2, s.who.z);
    dummy.scale.set(1, Math.max(0.0001, hgt), 1);
    dummy.updateMatrix();
    s.bars.setMatrixAt(i, dummy.matrix);
  }
  s.bars.instanceMatrix.needsUpdate = true;
  s.bars.visible = barsOn > 0.001;
  const rise = ramp(t, 14.4, 15.6);
  const merge = ramp(t, 17.6, 18.9);
  for (let i = 0; i < 34; i++) {
    const u = i / 33;
    const spread = ramp(t, 15.0 + u * 0.6, 16.4 + u * 0.6);
    const px = micPos.x + (-4.7 + u * 5.6 - micPos.x) * spread;
    const py = micPos.y + (s.lane - micPos.y) * rise;
    const pz = micPos.z + (0.4 - micPos.z) * rise;
    const amp = spread * (0.05 + 0.26 * Math.abs(Math.sin(i * 0.8 + t * 6 + s.lane * 3)) * Math.sin(u * Math.PI));
    dummy.position.set(px * (1 - merge), py + (7.6 - py) * merge, pz * (1 - merge));
    dummy.scale.set(1, Math.max(0.0001, (amp + 0.03 * rise) * (1 - merge)), 1);
    dummy.updateMatrix();
    s.stream.setMatrixAt(i, dummy.matrix);
  }
  s.stream.instanceMatrix.needsUpdate = true;
  s.stream.visible = rise > 0.001 && merge < 0.999;
}

function updateSpeaker(s, t) {
  const [a, b] = s.span;
  if (t > a && t < b) s.who.head.rotation.x = Math.sin(t * 9 + s.who.phase) * 0.06;
  updateRings(s, t);
  if (s.bubble) {
    const v = ramp(t, 5.8, 6.3) * (1 - ramp(t, 8.0, 8.4));
    s.bubble.material.opacity = v;
    s.bubble.scale.setScalar(0.32 + 0.1 * ramp(t, 5.8, 6.1));
    s.bubble.position.set(s.who.x + 0.15, s.who.headY + 0.58 + Math.sin(t * 2.4 + s.who.x) * 0.04, s.who.z);
  }
  if (s.track) updateTrack(s, t);
  if (s.finale) setGlow(s.halo, ramp(t, s.span[0] + 0.3, s.span[0] + 0.8));
}

function updateDust(t) {
  for (let i = 0; i < 140; i++) {
    const z = -4.5 + seeded(i) * 11;
    const x = -7.6 + seeded(i * 3) * 4.5 + Math.sin(t * 0.3 + i) * 0.15;
    const yy = 0.6 + ((seeded(i * 7) * 3.2 + t * 0.06 * (0.5 + seeded(i * 11))) % 3.2);
    dummy.position.set(x, yy, z);
    dummy.scale.setScalar(0.6 + seeded(i * 13));
    dummy.updateMatrix();
    dust.setMatrixAt(i, dummy.matrix);
  }
  dust.instanceMatrix.needsUpdate = true;
}

const target = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.0 });
gtao.blendIntensity = 1.0;
composer.addPass(gtao);
const overlayPass = new RenderPass(overlayScene, camera);
overlayPass.clear = false;
composer.addPass(overlayPass);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.35, 1.05));
composer.addPass(new OutputPass());

function renderAt(t) {
  placeCamera(t);
  walls.forEach((w) => {
    w.mesh.visible = !w.out(camera.position);
  });
  setGlow(beam, 0.16 * ramp(t, 0.4, 1.2) * (1 - ramp(t, 7.6, 8.6)));
  recDot.visible = Math.sin(t * 6) > -0.3 && t < 8.6;
  recLabel.material.opacity = 1 - ramp(t, 7.8, 8.4);
  micLabel.material.opacity = ramp(t, 9.8, 10.3) * (1 - ramp(t, 11.2, 11.6));
  led.visible = t > 9.6;
  const micOn = ramp(t, 9.6, 10.2);
  micGlows.forEach((g, i) => {
    g.scale.setScalar(1 + 0.25 * Math.abs(Math.sin(t * 4 + i)));
    setGlow(g, micOn);
  });
  people.forEach((p) => {
    p.group.position.y = Math.sin(t * 1.6 + p.phase) * 0.006;
    p.head.rotation.x = 0;
  });
  teacher.head.rotation.x = 0;
  boardMat.color.setScalar(1 - 0.7 * ramp(t, 14.6, 15.6) * (1 - ramp(t, 50.5, 51.5)) - 0.75 * ramp(t, 51.6, 52.6));
  updateDust(t);
  speakers.forEach((s) => updateSpeaker(s, t));
  stageUpdate(t, camera);
  composer.render();
}

const stageUpdate = await buildStage({
  THREE, scene, overlayScene, add, rbox, glowMat, canvasTex, ramp, setGlow, seeded,
});
window.renderAt = renderAt;
renderAt(0);
