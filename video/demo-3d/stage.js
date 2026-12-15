export async function buildStage(ctx) {
  const { THREE, scene, overlayScene, add, rbox, glowMat, canvasTex, ramp, setGlow, seeded } = ctx;
  const loader = new THREE.TextureLoader();
  const load = async (url) => {
    const t = await loader.loadAsync(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const [workTex, analysisTex, rolesTex] = await Promise.all([
    load("assets/workbench.png"),
    load("assets/analysis.png"),
    load("assets/roles.png"),
  ]);

  const font = "'Microsoft YaHei'";
  const bezel = new THREE.MeshStandardMaterial({ color: 0x1b2236, roughness: 0.35, metalness: 0.4 });
  const ease = (t, a, b) => ramp(t, a, b);

  function screen(w, h, tex, crop) {
    const g = new THREE.Group();
    add(g, rbox(w + 0.16, h + 0.16, 0.08, 0.08), bezel, [0, 0, -0.045]);
    let map = tex;
    if (crop) {
      map = tex.clone();
      map.needsUpdate = true;
      const [x, y, cw, ch] = crop;
      map.repeat.set(cw / 1586, ch / 992);
      map.offset.set(x / 1586, 1 - (y + ch) / 992);
    }
    add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), [0, 0, 0.001],
      [0, 0, 0], false);
    const edgeMat = glowMat(new THREE.Color(0x5ee6ff), 0.5, 0.5);
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.5, h + 0.5), edgeMat);
    edge.position.z = -0.1;
    edge.material.map = canvasTex(256, 256, (cg, cw, ch) => {
      const gr = cg.createRadialGradient(cw / 2, ch / 2, cw * 0.3, cw / 2, ch / 2, cw * 0.5);
      gr.addColorStop(0, "rgba(255,255,255,0.9)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      cg.fillStyle = gr;
      cg.fillRect(0, 0, cw, ch);
    });
    g.add(edge);
    g.userData.size = [w, h];
    g.scale.setScalar(0.001);
    scene.add(g);
    return g;
  }

  function frame(w, h, color) {
    const tex = canvasTex(512, Math.round((512 * h) / w), (g, cw, ch) => {
      g.strokeStyle = "#ffffff";
      g.lineWidth = 10;
      g.beginPath();
      g.roundRect(8, 8, cw - 16, ch - 16, 24);
      g.stroke();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat(new THREE.Color(color), 2.6, 0));
    m.material.map = tex;
    return m;
  }

  function place(parentScreen, px, py, pw, ph, imgW, imgH, mesh) {
    const [w, h] = parentScreen.userData.size;
    mesh.position.set(((px + pw / 2) / imgW - 0.5) * w, (0.5 - (py + ph / 2) / imgH) * h, 0.02);
    parentScreen.add(mesh);
    return mesh;
  }

  function card(w, h, draw) {
    const tex = canvasTex(Math.round(w * 400), Math.round(h * 400), draw);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }),
    );
    scene.add(m);
    return m;
  }

  function roundCard(g, cw, ch, fill) {
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.roundRect(14, 22, cw - 24, ch - 28, 40);
    g.fill();
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(6, 6, cw - 24, ch - 28, 40);
    g.fill();
  }

  function chip(g, x, y, text, bg, fg) {
    g.font = `bold 44px ${font}`;
    const tw = g.measureText(text).width + 56;
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(x, y, tw, 72, 36);
    g.fill();
    g.fillStyle = fg;
    g.textBaseline = "middle";
    g.fillText(text, x + 28, y + 38);
    return tw;
  }

  function sprite(text, color, w) {
    const t = canvasTex(720, 200, (g) => {
      g.fillStyle = "rgba(12,20,44,0.9)";
      g.beginPath();
      g.roundRect(10, 10, 700, 180, 90);
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 8;
      g.stroke();
      g.fillStyle = "#f2f6ff";
      g.font = `bold 80px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 360, 106);
    });
    const spMat = new THREE.SpriteMaterial({
      map: t, transparent: true, opacity: 0, toneMapped: false, depthTest: false,
    });
    const sp = new THREE.Sprite(spMat);
    sp.scale.set(w, w * 0.2778, 1);
    overlayScene.add(sp);
    return sp;
  }

  const starMat = glowMat(new THREE.Color(0xbcd4ff), 1.4, 0.8);
  const stars = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 6, 6), starMat, 260);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 260; i++) {
    const a = seeded(i) * Math.PI * 2;
    const r = 6 + seeded(i * 3) * 10;
    dummy.position.set(Math.cos(a) * r, 5.4 + seeded(i * 5) * 7, Math.sin(a) * r - 3);
    dummy.scale.setScalar(0.5 + seeded(i * 7) * 1.5);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  scene.add(stars);
  const disc = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.24, 128), glowMat(new THREE.Color(0x5ee6ff), 1.6, 0));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(0, 5.6, 0);
  scene.add(disc);
  const disc2 = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.62, 128), glowMat(new THREE.Color(0x5ee6ff), 1.2, 0));
  disc2.rotation.x = -Math.PI / 2;
  disc2.position.set(0, 5.6, 0);
  scene.add(disc2);

  const work = screen(4.8, 3.0, workTex);
  work.position.set(0, 7.6, 0);
  const rowHl = place(work, 526, 430, 590, 90, 1586, 992, frame(1.85, 0.34, 0xffb04a));
  const evHl = place(work, 1152, 362, 410, 460, 1586, 992, frame(1.3, 1.45, 0x5ef2a6));

  const quotePending = card(3.4, 1.0, (g, cw, ch) => {
    roundCard(g, cw, ch, "#ffffff");
    g.fillStyle = "#ffb04a";
    g.fillRect(6, 6, 18, ch - 28);
    g.fillStyle = "#1c2440";
    g.font = `bold 54px ${font}`;
    g.textBaseline = "alphabetic";
    g.fillText("“分成了四块，所以我觉得每一块都是四分之一。”", 60, 130);
    chip(g, 60, 200, "▶ 00:12 – 00:18  学生甲", "#e8eefc", "#2f4d8f");
    chip(g, 760, 200, "待老师核验", "#fff1dc", "#c26a00");
  });
  const quoteOk = card(3.4, 1.0, (g, cw, ch) => {
    roundCard(g, cw, ch, "#ffffff");
    g.fillStyle = "#2fbf71";
    g.fillRect(6, 6, 18, ch - 28);
    g.fillStyle = "#1c2440";
    g.font = `bold 54px ${font}`;
    g.textBaseline = "alphabetic";
    g.fillText("“分成了四块，所以我觉得每一块都是四分之一。”", 60, 130);
    chip(g, 60, 200, "▶ 00:12 – 00:18  学生甲", "#e8eefc", "#2f4d8f");
    chip(g, 760, 200, "✓ 老师已确认", "#dcf7e8", "#1d8a4f");
  });
  const checkMark = card(0.7, 0.7, (g, cw, ch) => {
    g.fillStyle = "#2fbf71";
    g.beginPath();
    g.arc(cw / 2, ch / 2, cw / 2 - 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 26;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(cw * 0.28, ch * 0.52);
    g.lineTo(cw * 0.44, ch * 0.68);
    g.lineTo(cw * 0.74, ch * 0.34);
    g.stroke();
  });

  const lanes = [
    { name: "教师发言", color: 0x5ee6ff, seed: 1, density: 0.55 },
    { name: "学生发言", color: 0xffb04a, seed: 2, density: 0.42 },
    { name: "重叠发言", color: 0xb38cff, seed: 3, density: 0.22 },
    { name: "待核验", color: 0xff7d66, seed: 4, density: 0.12 },
  ];
  const laneGroup = new THREE.Group();
  laneGroup.position.set(0.55, 8.7, -0.4);
  scene.add(laneGroup);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fb8ff, roughness: 0.2, transparent: true, opacity: 0.3 });
  const blockGeo = rbox(1, 0.22, 1, 0.04);
  const blocks = [];
  lanes.forEach((l, i) => {
    const y = 0.75 - i * 0.5;
    const rail = add(laneGroup, rbox(6.8, 0.3, 0.06, 0.03), glass, [0, y, -0.06], [0, 0, 0], false);
    rail.userData.y = y;
    l.label = sprite(l.name, `#${l.color.toString(16).padStart(6, "0")}`, 1.05);
    l.label.userData.y = y;
    let x = -3.3;
    let k = 0;
    while (x < 3.2) {
      const gap = 0.08 + seeded(l.seed * 31 + k) * (1.2 - l.density);
      const len = 0.1 + seeded(l.seed * 17 + k * 3) * l.density * 0.8;
      x += gap;
      if (x + len > 3.3) break;
      const m = new THREE.Mesh(blockGeo, glowMat(new THREE.Color(l.color), 1.35, 0.95));
      m.position.set(x + len / 2, y, 0);
      m.userData = { x: x + len / 2, len };
      m.scale.set(len, 1, 0.001);
      laneGroup.add(m);
      blocks.push(m);
      x += len;
      k++;
    }
  });
  const headMat = glowMat(new THREE.Color(0xffffff), 2, 1);
  const playhead = add(laneGroup, rbox(0.03, 2.3, 0.03, 0.01), headMat, [-3.6, 0, 0.05], [0, 0, 0], false);

  const questions = [
    ["为什么一定要平均分？", "理解", "#3f7cf2", "02:59"],
    ["正方形平均分成四份，一份怎样表示？", "应用", "#2fbf71", "05:36"],
    ["分数线表示什么？", "记忆", "#f29a2e", "07:11"],
  ];
  const qCards = questions.map(([q, level, color, time]) =>
    card(2.25, 1.0, (g, cw, ch) => {
      roundCard(g, cw, ch, "#ffffff");
      g.fillStyle = "#1c2440";
      g.font = `bold 50px ${font}`;
      g.textBaseline = "alphabetic";
      const lines = q.length > 11 ? [q.slice(0, 11), q.slice(11)] : [q];
      lines.forEach((s, i) => g.fillText(s, 50, 100 + i * 64));
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(cw - 230, 40, 180, 84, 42);
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = `bold 50px ${font}`;
      g.textBaseline = "middle";
      g.fillText(level, cw - 190, 84);
      g.fillStyle = "#7a86a6";
      g.font = `38px ${font}`;
      g.fillText(`${time} · 待教师核验`, 50, ch - 80);
    }),
  );

  const student = screen(0.98, 2.35, rolesTex, [25, 85, 365, 875]);
  student.position.set(-2.7, 7.45, 0.2);
  student.rotation.y = 0.32;
  const parent = screen(0.98, 2.35, rolesTex, [418, 85, 355, 875]);
  parent.position.set(-0.85, 7.45, 0.55);
  parent.rotation.y = 0.12;
  const admin = screen(2.15, 2.45, rolesTex, [798, 85, 768, 875]);
  admin.position.set(1.85, 7.5, 0.15);
  admin.rotation.y = -0.22;
  const privacyHl = place(admin, 1010 - 798, 704 - 85, 530, 132, 768, 875, frame(1.5, 0.4, 0xffb04a));
  const deviceLabels = [
    [student, sprite("学生 · 练习", "#5ef2a6", 1.0)],
    [parent, sprite("家长 · 家庭活动", "#ffb04a", 1.15)],
    [admin, sprite("管理者 · 汇总", "#b38cff", 1.1)],
  ];
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), glowMat(new THREE.Color(0xffffff), 3, 0));
  scene.add(orb);
  const sparks = [0x5ef2a6, 0xffb04a, 0xb38cff].map((c) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), glowMat(new THREE.Color(c), 3, 0));
    scene.add(m);
    return m;
  });
  const trails = sparks.map((s) => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), s.material, 14);
    scene.add(m);
    return m;
  });

  const v = new THREE.Vector3();
  function arc(from, to, u, lift) {
    v.copy(from).lerp(to, u);
    v.y += Math.sin(u * Math.PI) * lift;
    return v;
  }

  function scaleIn(obj, t, a, b, out0, out1) {
    const s = ease(t, a, b) * (out0 === undefined ? 1 : 1 - ease(t, out0, out1));
    obj.scale.setScalar(Math.max(0.001, s));
    obj.visible = s > 0.002;
    return s;
  }

  function fadeCard(m, op, pos) {
    m.material.opacity = op;
    m.visible = op > 0.002;
    if (pos) m.position.copy(pos);
  }

  return function update(t, camera) {
    const stageOn = ease(t, 17.6, 18.8) * (1 - ease(t, 51.0, 52.4));
    setGlow(disc, stageOn * 0.8);
    setGlow(disc2, stageOn * 0.5);
    stars.material.opacity = stageOn * 0.8;
    stars.visible = stageOn > 0.01;
    disc.rotation.z = t * 0.1;

    const ws = scaleIn(work, t, 18.2, 19.3, 28.6, 29.6);
    work.rotation.y = -0.6 * (1 - ease(t, 18.2, 19.6)) + 1.2 * ease(t, 28.6, 29.6);
    setGlow(rowHl, ease(t, 20.2, 20.6) * (1 - ease(t, 23.0, 23.4)) * (0.7 + 0.3 * Math.sin(t * 6)));
    setGlow(evHl, ease(t, 24.6, 25.0) * (1 - ease(t, 27.6, 28.0)) * (0.7 + 0.3 * Math.sin(t * 6)));
    const qOut = ease(t, 20.8, 21.6);
    const qPos = new THREE.Vector3(0.2, 7.55 - 0.75 * qOut, 0.1 + 1.1 * qOut);
    const qGone = 1 - ease(t, 27.4, 28.2);
    fadeCard(quotePending, qOut * (1 - ease(t, 23.2, 23.6)) * qGone * (ws > 0.5 ? 1 : 0), qPos);
    fadeCard(quoteOk, ease(t, 23.2, 23.6) * qGone, qPos);
    const ck = ease(t, 23.1, 23.5) * qGone;
    fadeCard(checkMark, ck, new THREE.Vector3(2.25, 7.25 + 0.06 * Math.sin(t * 3), 1.3));
    checkMark.scale.setScalar(0.6 + 0.4 * ease(t, 23.1, 23.45));

    const lanesOn = ease(t, 29.4, 30.2) * (1 - ease(t, 40.8, 41.6));
    laneGroup.scale.setScalar(Math.max(0.001, lanesOn));
    laneGroup.visible = lanesOn > 0.002;
    const sweep = -3.6 + 7.2 * ease(t, 30.0, 33.8);
    playhead.position.x = sweep;
    playhead.visible = t > 30 && t < 34.4;
    blocks.forEach((b) => {
      const grow = ease(t, 30.0 + ((b.userData.x + 3.6) / 7.2) * 3.8, 30.4 + ((b.userData.x + 3.6) / 7.2) * 3.8);
      b.scale.set(b.userData.len, 1, Math.max(0.001, grow * 0.35));
      b.position.z = grow * 0.17;
    });
    lanes.forEach((l, i) => {
      const op = lanesOn * ease(t, 30.0 + i * 0.3, 30.5 + i * 0.3);
      l.label.material.opacity = op;
      l.label.position.set(laneGroup.position.x - 4.05 * lanesOn, laneGroup.position.y + l.label.userData.y * lanesOn,
        laneGroup.position.z + 0.1);
      const hi = ease(t, 34.4 + i * 0.25, 34.7 + i * 0.25) * (1 - ease(t, 35.4 + i * 0.25, 35.7 + i * 0.25));
      l.label.scale.set(1.05 * (1 + hi * 0.15), 1.05 * 0.2778 * (1 + hi * 0.15), 1);
    });
    qCards.forEach((c, i) => {
      const inT = ease(t, 35.6 + i * 0.45, 36.4 + i * 0.45);
      const out = 1 - ease(t, 40.6, 41.4);
      const p = new THREE.Vector3(-2.5 + i * 2.5, 5.9 + 0.95 * inT, 1.2);
      fadeCard(c, inT * out, p);
      c.rotation.x = -0.6 * (1 - inT);
      c.lookAt(camera.position.x * 0.2 + p.x * 0.8, camera.position.y, camera.position.z);
    });

    const center = new THREE.Vector3(0, 6.2, 2.2);
    const orbOn = ease(t, 41.6, 42.2) * (1 - ease(t, 43.0, 43.3));
    orb.position.copy(center);
    orb.scale.setScalar(0.6 + 0.6 * orbOn + 0.1 * Math.sin(t * 10));
    setGlow(orb, orbOn);
    const devices = [student, parent, admin];
    sparks.forEach((s, i) => {
      const u = ease(t, 42.8 + i * 0.25, 43.9 + i * 0.25);
      const live = u > 0 && u < 1 ? 1 : 0;
      s.position.copy(arc(center, devices[i].position, u, 0.9));
      setGlow(s, live);
      for (let k = 0; k < 14; k++) {
        const uk = Math.max(0, u - k * 0.025);
        dummy.position.copy(arc(center, devices[i].position, uk, 0.9));
        dummy.scale.setScalar(live * (1 - k / 14));
        dummy.updateMatrix();
        trails[i].setMatrixAt(k, dummy.matrix);
      }
      trails[i].instanceMatrix.needsUpdate = true;
      trails[i].visible = live > 0;
      scaleIn(devices[i], t, 43.7 + i * 0.25, 44.5 + i * 0.25, 50.6, 51.4);
    });
    deviceLabels.forEach(([d, sp], i) => {
      sp.material.opacity = ease(t, 44.3 + i * 0.25, 44.8 + i * 0.25) * (1 - ease(t, 46.0, 46.5)) +
        ease(t, 48.8, 49.2) * (1 - ease(t, 50.4, 50.8));
      sp.position.set(d.position.x, d.position.y + 1.55 * d.scale.y, d.position.z + 0.1);
    });
    setGlow(privacyHl, ease(t, 46.7, 47.1) * (1 - ease(t, 49.4, 49.8)) * (0.7 + 0.3 * Math.sin(t * 6)));
  };
}
