const W = 1920;
const H = 1080;
const C = {
  teacher: 0x5ee6ff,
  amber: 0xffad42,
  grey: 0x56607a,
  s5: 0xff8a65,
  s2: 0x6ee7a8,
  s9: 0xb48cff,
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
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1430);
scene.fog = new THREE.Fog(0x0b1430, 14, 30);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 80);

scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x2a1d3a, 0.9));
const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
sun.position.set(-6, 10, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
scene.add(sun);
const lamp = new THREE.PointLight(0xffc27a, 18, 14, 1.6);
lamp.position.set(0, 3.6, -2.5);
scene.add(lamp);

const gradient = (() => {
  const d = new Uint8Array([90, 170, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0a0f1f, side: THREE.BackSide });

function solid(geo, color, pos, outline = true) {
  const m = new THREE.Mesh(geo, toon(color));
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, outlineMat);
    o.scale.setScalar(1.06);
    m.add(o);
  }
  scene.add(m);
  return m;
}

function roundedBox(w, h, d) {
  return new THREE.BoxGeometry(w, h, d, 2, 2, 2);
}

const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), toon(0x2c3d6b));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(16, 16, 0x3e5590, 0x33477a);
grid.position.y = 0.002;
scene.add(grid);
solid(new THREE.BoxGeometry(16, 4.5, 0.2), 0x1a2850, [0, 2.25, -5.6], false);
solid(new THREE.BoxGeometry(0.2, 4.5, 14), 0x16224a, [-8, 2.25, 1], false);

function chalkTexture() {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 512;
  const g = cv.getContext("2d");
  g.fillStyle = "#1f4a3c";
  g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.font = "bold 64px 'Microsoft YaHei'";
  g.fillText("分数的初步认识", 60, 110);
  g.lineWidth = 6;
  g.strokeRect(80, 180, 560, 240);
  [360, 500, 570].forEach((x) => {
    g.beginPath();
    g.moveTo(x, 180);
    g.lineTo(x, 420);
    g.stroke();
  });
  g.font = "52px 'Microsoft YaHei'";
  ["甲", "乙", "丙", "丁"].forEach((s, i) => g.fillText(s, [190, 400, 505, 575][i], 320));
  g.font = "bold 60px 'Microsoft YaHei'";
  g.fillText("每块都是 1/4 吗？", 680, 320);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: chalkTexture() }));
board.position.set(0, 2.4, -5.48);
scene.add(board);
solid(new THREE.BoxGeometry(6.3, 3.3, 0.08), 0x8a5a3c, [0, 2.4, -5.53], false);

[-4.5, 0.5, 4.5].forEach((z) => {
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2), new THREE.MeshBasicMaterial({ color: 0x3a64c8 }));
  win.position.set(-7.88, 2.6, z);
  win.rotation.y = Math.PI / 2;
  scene.add(win);
});

const seats = [];
[-1, 1, 3].forEach((z) => [-3, -1, 1, 3].forEach((x) => seats.push({ x, z })));
const palette = [0xffd36e, 0x8fd3ff, 0xffa3b8, 0xa8e6a1, 0xc9b6ff, 0xffc48a];
const people = [];

function person(x, z, color, standing, hair) {
  const g = new THREE.Group();
  const bodyGeo = new THREE.CapsuleGeometry(standing ? 0.26 : 0.22, standing ? 0.7 : 0.38, 6, 16);
  const body = new THREE.Mesh(bodyGeo, toon(color));
  body.position.y = standing ? 0.75 : 0.62;
  body.castShadow = true;
  const bo = new THREE.Mesh(bodyGeo, outlineMat);
  bo.scale.setScalar(1.07);
  body.add(bo);
  const headGeo = new THREE.SphereGeometry(standing ? 0.27 : 0.25, 24, 16);
  const head = new THREE.Mesh(headGeo, toon(0xffe2c6));
  head.position.y = standing ? 1.55 : 1.18;
  head.castShadow = true;
  const ho = new THREE.Mesh(headGeo, outlineMat);
  ho.scale.setScalar(1.06);
  head.add(ho);
  const hairGeo = new THREE.SphereGeometry(standing ? 0.285 : 0.265, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hairMesh = new THREE.Mesh(hairGeo, toon(hair));
  hairMesh.rotation.x = -0.25;
  head.add(hairMesh);
  const eyeGeo = new THREE.SphereGeometry(0.03, 8, 8);
  [-0.08, 0.08].forEach((ex) => {
    const e = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: 0x1a1a2a }));
    e.position.set(ex, 0.02, -(standing ? 0.25 : 0.23));
    head.add(e);
  });
  g.add(body, head);
  g.position.set(x, 0, z);
  if (standing) g.rotation.y = Math.PI;
  scene.add(g);
  return { group: g, head, headY: head.position.y };
}

seats.forEach((s, i) => {
  solid(roundedBox(1.2, 0.08, 0.7), 0xd9a46c, [s.x, 0.72, s.z - 0.55]);
  solid(new THREE.BoxGeometry(1.1, 0.7, 0.05), 0xb07d4f, [s.x, 0.36, s.z - 0.85], false);
  const hair = [0x3b2a20, 0x1f1a2e, 0x6b3e1f][i % 3];
  people.push(person(s.x, s.z, palette[i % palette.length], false, hair));
});
const teacher = person(0, -3.9, 0x4f7cff, true, 0x2b2238);
teacher.group.rotation.y = 0;
solid(roundedBox(1.8, 0.1, 0.9), 0xc48a55, [1.9, 0.85, -3.4]);
solid(new THREE.BoxGeometry(1.7, 0.8, 0.8), 0x9a6a42, [1.9, 0.4, -3.4], false);

const micBoard = new THREE.Group();
micBoard.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.12), toon(0x15233f)));
const micHeads = [-0.12, 0.12].map((x) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20), toon(0xc9d4e8));
  m.position.set(x, 0.05, 0);
  micBoard.add(m);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 16),
    new THREE.MeshBasicMaterial({ color: C.teacher, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(x, 0.1, 0);
  micBoard.add(glow);
  return glow;
});
micBoard.position.set(1.9, 0.92, -3.25);
scene.add(micBoard);
const micPos = new THREE.Vector3(1.9, 1.0, -3.25);

const recCam = new THREE.Group();
recCam.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.4), toon(0x2a2f3d)));
const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 20), toon(0x101420));
lens.rotation.x = Math.PI / 2;
lens.position.z = -0.28;
recCam.add(lens);
const recDot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff3344 }));
recDot.position.set(0.17, 0.1, -0.2);
recCam.add(recDot);
recCam.position.set(-4.9, 3.2, 5.6);
recCam.lookAt(0, 1.5, -3.9);
scene.add(recCam);
function label(text, color) {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 160;
  const g = cv.getContext("2d");
  g.fillStyle = "rgba(10,16,36,0.85)";
  g.beginPath();
  g.roundRect(8, 8, 496, 144, 40);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = color;
  g.font = "bold 76px 'Microsoft YaHei'";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 86);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set(1.2, 0.375, 1);
  scene.add(sp);
  return sp;
}
const recLabel = label("● 录播", "#ff5a66");
recLabel.scale.set(0.8, 0.25, 1);
recLabel.position.set(-4.9, 3.7, 5.6);
const micLabel = label("双麦克风", "#5ee6ff");
micLabel.scale.set(0.5, 0.156, 1);
micLabel.position.set(1.9, 1.22, -3.25);
const teacherHead = new THREE.Vector3(0, 1.55, -3.9);
const beamDir = teacherHead.clone().sub(recCam.position);
const beamGeo = new THREE.CylinderGeometry(0.75, 0.06, 1, 32, 1, true);
beamGeo.translate(0, 0.5, 0);
const beam = new THREE.Mesh(
  beamGeo,
  new THREE.MeshBasicMaterial({
    color: C.teacher, transparent: true, opacity: 0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }),
);
beam.position.copy(recCam.position);
beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().normalize());
beam.scale.set(1, beamDir.length(), 1);
scene.add(beam);

const ringGeo = new THREE.RingGeometry(0.92, 1, 64);
function ringSet(n) {
  return Array.from({ length: n }, () => {
    const r = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        transparent: true, opacity: 0, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    r.rotation.x = -Math.PI / 2;
    scene.add(r);
    return r;
  });
}

function badge(text, color) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  g.fillStyle = color;
  g.beginPath();
  g.arc(128, 128, 110, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#0b1430";
  g.font = "bold 150px 'Microsoft YaHei'";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 138);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
  s.scale.setScalar(0.42);
  scene.add(s);
  return s;
}

const speakers = [
  { who: teacher, color: C.teacher, spans: [[0.3, 3.4]] },
  { who: people[5], color: C.amber, spans: [[3.3, 5.6]], q: true },
  { who: people[2], color: C.amber, spans: [[3.6, 5.4]], q: true },
  { who: people[9], color: C.amber, spans: [[3.9, 5.7]], q: true },
  { who: people[7], color: C.amber, spans: [[4.1, 5.5]], q: true },
  { who: people[5], color: C.s5, spans: [[10.8, 14.2]], track: true },
  { who: people[2], color: C.s2, spans: [[11.2, 14.4]], track: true },
  { who: people[9], color: C.s9, spans: [[11.6, 14.6]], track: true },
];
speakers.forEach((s) => {
  s.rings = ringSet(5);
  if (s.q) s.badge = badge("?", "#ffad42");
});

const tracked = speakers.filter((s) => s.track);
tracked.forEach((s) => {
  const head = new THREE.Vector3(s.who.group.position.x, s.who.headY, s.who.group.position.z);
  const dir = head.clone().sub(micPos);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(0.03, 0.03, 1, 8);
  geo.translate(0, 0.5, 0);
  s.beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.95 }));
  s.beam.position.copy(micPos);
  s.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  s.beamLen = len;
  s.beam.scale.set(1, 0.0001, 1);
  scene.add(s.beam);
  s.halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 48),
    new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0, side: THREE.DoubleSide }),
  );
  s.halo.rotation.x = -Math.PI / 2;
  s.halo.position.set(s.who.group.position.x, 0.02, s.who.group.position.z);
  scene.add(s.halo);
  s.bars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, 1, 0.05),
    new THREE.MeshBasicMaterial({ color: s.color }),
    18,
  );
  scene.add(s.bars);
  s.stream = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.09, 1, 0.09),
    new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.95 }),
    28,
  );
  scene.add(s.stream);
});

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);
const ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));

const keys = [
  [0, [-6.8, 4.9, 9.6], [-0.6, 1.3, -2.6]],
  [3.2, [-3.6, 4.6, 6.6], [0, 1.1, -1.8]],
  [6.4, [4.4, 3.8, 5.6], [-0.5, 1, -0.2]],
  [8.6, [3.4, 3.0, -1.0], [1.9, 0.95, -3.3]],
  [10.4, [2.55, 1.45, -2.45], [1.9, 0.95, -3.3]],
  [11.4, [2.8, 4.4, -4.6], [1.0, 0.8, -1.0]],
  [13.6, [1.2, 7.2, -5.0], [0, 0.4, 0.9]],
  [15.4, [0, 5.4, 8.6], [0, 2.4, -0.5]],
  [17.5, [0, 4.6, 6.8], [0, 3.0, -1.0]],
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
  const target = tmpA.fromArray(g0).lerp(tmpB.fromArray(g1), k);
  camera.lookAt(target);
}

const dummy = new THREE.Object3D();
function updateSpeaker(s, t) {
  const [a, b] = s.spans[0];
  const pos = s.who.group.position;
  const y = s.who.headY + 0.05;
  const lost = s.q && t > 5.4;
  s.rings.forEach((r, k) => {
    const age = t - a - k * 0.36;
    const cycle = 1.8;
    const live = age >= 0 && t < b + cycle;
    const local = live ? age % cycle : 0;
    const born = t - local;
    const visible = live && born <= b;
    r.visible = visible;
    if (!visible) return;
    const rad = 0.25 + local * (s.q ? 1.1 : 1.6);
    r.scale.setScalar(rad);
    r.position.set(pos.x, y, pos.z);
    r.material.color.setHex(lost ? C.grey : s.color);
    r.material.opacity = (1 - local / cycle) * (lost ? 0.35 : 0.9);
  });
  if (s.badge) {
    const v = ramp(t, 5.8, 6.3) * (1 - ramp(t, 8.0, 8.4));
    s.badge.material.opacity = v;
    s.badge.position.set(pos.x, y + 0.55 + Math.sin(t * 2.4 + pos.x) * 0.05, pos.z);
  }
  if (s.track) {
    const grow = ramp(t, a + 0.2, a + 1.1);
    s.beam.scale.set(1, Math.max(0.0001, s.beamLen * grow), 1);
    s.beam.visible = t < 15.4;
    s.beam.material.opacity = 0.95 * (1 - ramp(t, 14.6, 15.4));
    s.halo.material.opacity = ramp(t, a + 1.0, a + 1.4) * 0.9;
    const barsOn = ramp(t, 12.0, 12.5) * (1 - ramp(t, 14.4, 14.9));
    for (let i = 0; i < 18; i++) {
      const hgt = barsOn * (0.08 + 0.34 * Math.abs(Math.sin(i * 0.9 + t * 7 + pos.x)) * Math.sin((i / 17) * Math.PI));
      dummy.position.set(pos.x - 0.36 + i * 0.042, y + 0.45 + hgt / 2, pos.z);
      dummy.scale.set(1, Math.max(0.0001, hgt), 1);
      dummy.updateMatrix();
      s.bars.setMatrixAt(i, dummy.matrix);
    }
    s.bars.instanceMatrix.needsUpdate = true;
    const lane = { [C.s5]: 4.1, [C.s2]: 3.4, [C.s9]: 2.7 }[s.color];
    const rise = ramp(t, 14.4, 15.6);
    for (let i = 0; i < 28; i++) {
      const u = i / 27;
      const spread = ramp(t, 15.0 + u * 0.6, 16.4 + u * 0.6);
      const px = micPos.x + (-4.6 + u * 5.4 - micPos.x) * spread;
      const py = micPos.y + (lane - micPos.y) * rise;
      const pz = micPos.z + (0.6 - micPos.z) * rise;
      const amp = spread * (0.05 + 0.26 * Math.abs(Math.sin(i * 0.8 + t * 6 + lane * 3)) * Math.sin(u * Math.PI));
      dummy.position.set(px, py, pz);
      dummy.scale.set(1, Math.max(0.0001, amp + 0.02 * rise), 1);
      dummy.updateMatrix();
      s.stream.setMatrixAt(i, dummy.matrix);
    }
    s.stream.instanceMatrix.needsUpdate = true;
    s.stream.visible = rise > 0.001;
  }
}

function renderAt(t) {
  placeCamera(t);
  beam.material.opacity = 0.2 * ramp(t, 0.4, 1.2) * (1 - ramp(t, 7.6, 8.6));
  recDot.visible = Math.sin(t * 6) > -0.2 && t < 8.6;
  recLabel.material.opacity = 1 - ramp(t, 7.8, 8.4);
  board.material.color.setScalar(1 - 0.7 * ramp(t, 14.6, 15.6));
  micLabel.material.opacity = ramp(t, 9.8, 10.3) * (1 - ramp(t, 11.2, 11.6));
  speakers.forEach((s) => updateSpeaker(s, t));
  const micOn = ramp(t, 9.6, 10.2);
  micHeads.forEach((g, i) => {
    g.material.opacity = micOn * (0.55 + 0.35 * Math.abs(Math.sin(t * 5 + i)));
  });
  renderer.render(scene, camera);
}

window.renderAt = renderAt;
