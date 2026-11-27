// 양평 마을 투어: 두 강이 만나는 마을에 프로젝트마다 건물을 하나씩 세우고, 스크롤에 따라 카메라가 차례로 들른다.
import * as THREE from "three";
import { DATA, catColor, reduceMotion, darkQuery, hasWebGL, rng, badgeTexture, whenVisible } from "./scene-common.js";

const tour = document.getElementById("tour");
const canvas = document.getElementById("tour-canvas");
const P = DATA.projects;

if (!tour || !canvas || !P.length || !hasWebGL()) {
  document.documentElement.classList.add("no-gl");
} else {
  try {
    init();
  } catch (e) {
    console.error(e);
    document.documentElement.classList.add("no-gl");
  }
}

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function init() {
  const stage = tour.querySelector(".tour-stage");
  const card = tour.querySelector(".tour-card");
  const hero = tour.querySelector(".hero");
  const scrim = tour.querySelector(".tour-scrim");
  const hint = tour.querySelector(".tour-hint");
  const tpLabel = tour.querySelector(".tp-label");
  const tpBar = tour.querySelector(".tp-bar i");
  const autoBtn = tour.querySelector(".tour-auto");
  const rand = rng(20261127);
  const N = P.length;

  // ---------- 렌더러·장면 ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 110, 300);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 700);

  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.position.set(70, 95, 45);
  sun.target.position.set(10, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 90, bottom: -90, near: 10, far: 300 });
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });
  const mats = {
    ground: M("#b9c98f"), bank: M("#d9cfae"), road: M("#d8c8a0"), hill: M("#93ad7c"), mount: M("#a9bfa9"),
    pine: M("#5d8c55"), round: M("#7aa35e"), trunk: M("#7a5a40"), cloud: M("#ffffff", { roughness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: "#5f9fc0", roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide }),
    win: new THREE.MeshStandardMaterial({ color: "#40505f", emissive: "#ffc46b", emissiveIntensity: 0, roughness: 0.4 }),
    winOff: M("#5b5d60"), door: M("#6b4f3a"), post: M("#4d4a45"),
    bulb: new THREE.MeshStandardMaterial({ color: "#efe6cf", emissive: "#ffd48a", emissiveIntensity: 0 }),
    marker: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#2f6b4f", emissiveIntensity: 0.6, flatShading: true }),
  };
  const shade = (o, cast = true) => { o.castShadow = cast; o.receiveShadow = true; return o; };

  // ---------- 땅과 강 (두물머리) ----------
  const riverZ = (x) => 7 * Math.sin(x / 22) + 3 * Math.sin(x / 9 + 1);
  const CONF_X = -72;
  const mainPts = [];
  for (let x = -170; x <= 190; x += 2) mainPts.push(new THREE.Vector2(x, riverZ(x)));
  const tribPts = [];
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    tribPts.push(new THREE.Vector2(CONF_X - 46 * (1 - t) + 9 * Math.sin(t * 6) * (1 - t), -170 * (1 - t) + riverZ(CONF_X) * t));
  }

  function offsetPts(pts, d) {
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const tx = b.x - a.x, tz = b.y - a.y, l = Math.hypot(tx, tz) || 1;
      return new THREE.Vector2(p.x - (tz / l) * d, p.y + (tx / l) * d);
    });
  }
  function ribbon(pts, w, y, uScale = 16) {
    const pos = [], uv = [], idx = [];
    let len = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const tx = b.x - a.x, tz = b.y - a.y, l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l, nz = tx / l;
      if (i) len += p.distanceTo(pts[i - 1]);
      pos.push(p.x + (nx * w) / 2, y, p.y + (nz * w) / 2, p.x - (nx * w) / 2, y, p.y - (nz * w) / 2);
      uv.push(len / uScale, 0, len / uScale, 1);
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  const ground = shade(new THREE.Mesh(new THREE.PlaneGeometry(600, 480), mats.ground), false);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // 물결 텍스처
  const wc = document.createElement("canvas");
  wc.width = 256; wc.height = 64;
  const wg = wc.getContext("2d");
  wg.fillStyle = "rgb(205,218,228)";
  wg.fillRect(0, 0, 256, 64);
  wg.strokeStyle = "rgba(255,255,255,.9)";
  wg.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = rand() * 256, y = 6 + rand() * 52, l = 10 + rand() * 30;
    wg.lineWidth = 1 + rand() * 2;
    wg.beginPath(); wg.moveTo(x, y); wg.lineTo(x + l, y); wg.stroke();
    wg.beginPath(); wg.moveTo(x - 256, y); wg.lineTo(x - 256 + l, y); wg.stroke();
  }
  const waterTex = new THREE.CanvasTexture(wc);
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.colorSpace = THREE.SRGBColorSpace;
  const tribTex = waterTex.clone();
  tribTex.needsUpdate = true;
  const waterMain = mats.water;
  waterMain.map = waterTex;
  const waterTrib = waterMain.clone();
  waterTrib.map = tribTex;

  scene.add(shade(new THREE.Mesh(ribbon(mainPts, 13, 0.02), mats.bank), false));
  scene.add(shade(new THREE.Mesh(ribbon(tribPts, 11, 0.025), mats.bank), false));
  scene.add(shade(new THREE.Mesh(ribbon(mainPts, 8, 0.06), waterMain), false));
  scene.add(shade(new THREE.Mesh(ribbon(tribPts, 6.5, 0.05), waterTrib), false));

  // 강변길
  const southRoad = offsetPts(mainPts, 7.6);
  const northRoad = offsetPts(mainPts, -7.6).filter((p) => p.x > CONF_X + 7);
  scene.add(shade(new THREE.Mesh(ribbon(southRoad, 2.2, 0.035), mats.road), false));
  scene.add(shade(new THREE.Mesh(ribbon(northRoad, 2.2, 0.035), mats.road), false));

  // 다리
  for (const bx of [-28, 22, 70, 120]) {
    const dz = (riverZ(bx + 0.5) - riverZ(bx - 0.5));
    const b = new THREE.Group();
    b.add(shade(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 15), M("#b9ad98"))));
    for (const s of [-1, 1]) {
      const rail = shade(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 15), M("#8f8373")));
      rail.position.set(s * 1.2, 0.5, 0);
      b.add(rail);
    }
    b.position.set(bx, 0.7, riverZ(bx));
    b.rotation.y = -Math.atan(dz);
    scene.add(b);
  }

  // 언덕과 먼 산
  const hillGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 26; i++) {
    const north = i % 2 === 0, far = i >= 14;
    const r = far ? 34 + rand() * 30 : 16 + rand() * 20;
    const h = shade(new THREE.Mesh(hillGeo, far ? mats.mount : mats.hill), !far);
    h.scale.set(r * (1.3 + rand() * 0.6), r * (far ? 0.6 : 0.45), r);
    h.position.set(-180 + rand() * 380, -r * 0.18, (north ? -1 : 1) * ((far ? 195 : 95) + rand() * 30));
    h.rotation.y = rand() * 6;
    scene.add(h);
  }

  // ---------- 건물 ----------
  const X0 = -50, X1 = 95;
  const spots = P.map((p, i) => {
    const x = X0 + (X1 - X0) * (N === 1 ? 0.5 : i / (N - 1));
    const s = i % 2 ? 1 : -1;
    return { x, z: riverZ(x) + s * (13.5 + (i % 3) * 1.6), s };
  });

  const winGeo = new THREE.PlaneGeometry(0.7, 0.85);
  const doorGeo = new THREE.PlaneGeometry(0.95, 1.55);
  const WALL = { welfare: "#f6efe3", yp: "#efe5cf", tool: "#ebe3d3", etc: "#eee8f5" };
  const flags = [];

  function makeBuilding(p) {
    const g = new THREE.Group();
    const h = 2.6 + THREE.MathUtils.clamp(Math.log10(Math.max(p.bytes, 1000)) - 3, 0, 4) * 0.95 + (p.featured ? 1 : 0);
    const roofC = p.retired ? "#9a948a" : catColor(p.cat);
    const wall = M(p.retired ? "#c9c3b6" : WALL[p.cat] || "#eeeae0");
    const roof = M(roofC);
    const add = (geo, m, x = 0, y = 0, z = 0, cast = true) => {
      const o = shade(new THREE.Mesh(geo, m), cast);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
    let top, front, base = 0, bodyH = h, cols = [-1.1, 1.1], w = 4.4;
    if (p.cat === "yp") { // 한옥: 기단 + 낮은 몸채 + 넓은 기와지붕
      w = 6; bodyH = h * 0.7; base = 0.5; cols = [-1.8, 1.8];
      add(new THREE.BoxGeometry(7, 0.5, 4.8), M("#cfc4ad"), 0, 0.25, 0);
      add(new THREE.BoxGeometry(6, bodyH, 4), wall, 0, base + bodyH / 2, 0);
      add(new THREE.BoxGeometry(6.06, 0.28, 4.06), roof, 0, base + bodyH - 0.14, 0);
      const r = add(new THREE.ConeGeometry(4.9, 2, 4), M(p.retired ? "#77736b" : "#4b4f58"), 0, base + bodyH + 1, 0);
      r.rotation.y = Math.PI / 4;
      r.scale.set(1.45, 1, 0.98);
      top = base + bodyH + 2; front = 2.02;
    } else if (p.cat === "tool") { // 작업장: 박공지붕 + 굴뚝
      w = 5.2;
      add(new THREE.BoxGeometry(5.2, h, 4.4), wall, 0, h / 2, 0);
      const sh = new THREE.Shape();
      sh.moveTo(-2.95, 0); sh.lineTo(2.95, 0); sh.lineTo(0, 2.2); sh.closePath();
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 4.9, bevelEnabled: false });
      eg.translate(0, 0, -2.45);
      add(eg, roof, 0, h, 0);
      add(new THREE.CylinderGeometry(0.35, 0.42, 2.6, 8), M("#8a7f72"), 1.4, h + 1.6, -1.1);
      top = h + 2.7; front = 2.22;
    } else if (p.cat === "etc") { // 탑
      w = 3.6; cols = [0];
      const body = add(new THREE.CylinderGeometry(1.7, 1.9, h + 1.5, 8), wall, 0, (h + 1.5) / 2, 0);
      body.rotation.y = Math.PI / 8;
      const cone = add(new THREE.ConeGeometry(2.35, 2.7, 8), roof, 0, h + 1.5 + 1.35, 0);
      cone.rotation.y = Math.PI / 8;
      bodyH = h + 1.5; top = h + 4.2; front = 1.78;
    } else { // 복지: 사각뿔 지붕 집
      add(new THREE.BoxGeometry(4.4, h, 4.2), wall, 0, h / 2, 0);
      const r = add(new THREE.ConeGeometry(3.75, 2.3, 4), roof, 0, h + 1.15, 0);
      r.rotation.y = Math.PI / 4;
      top = h + 2.3; front = 2.12;
    }
    // 앞면(+z): 문과 창
    add(doorGeo, mats.door, 0, base + 0.78, front, false);
    const floors = Math.max(1, Math.round((bodyH - 2) / 2));
    for (let f = 0; f < floors; f++)
      for (const x of cols) {
        const y = base + 2.1 + ((bodyH - 2.5) * (f + 0.5)) / floors;
        add(winGeo, p.retired ? mats.winOff : mats.win, x, y, front, false);
      }
    if (cols.length > 1) for (const x of cols) add(winGeo, p.retired ? mats.winOff : mats.win, x, base + 1.05, front, false);
    // 대표 프로젝트 깃발
    if (p.featured) {
      add(new THREE.CylinderGeometry(0.07, 0.07, top + 1.6, 6), mats.post, w / 2 + 0.9, (top + 1.6) / 2, 0.8);
      const flag = add(new THREE.PlaneGeometry(1.6, 0.95), new THREE.MeshStandardMaterial({ color: catColor(p.cat), side: THREE.DoubleSide }), w / 2 + 1.7, top + 1.1, 0.8);
      flags.push(flag);
    }
    return { g, top, front };
  }

  const sprites = [];
  const tops = [];
  spots.forEach((sp, i) => {
    const p = P[i];
    const { g, top, front } = makeBuilding(p);
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = (sp.s > 0 ? Math.PI : 0) + (rand() - 0.5) * 0.25;
    scene.add(g);
    // 문 앞에서 강변길까지 오솔길
    const len = Math.abs(sp.z - riverZ(sp.x)) - 7.6 - front;
    if (len > 0.5) {
      const path = shade(new THREE.Mesh(new THREE.PlaneGeometry(1.2, len), mats.road), false);
      path.rotation.x = -Math.PI / 2;
      path.position.set(sp.x, 0.03, sp.z - sp.s * (front + len / 2));
      scene.add(path);
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(THREE, p.num, p.retired ? "#8d877b" : catColor(p.cat)), transparent: true }));
    sprite.position.set(sp.x, top + 1.9, sp.z);
    sprite.scale.setScalar(2.3);
    sprite.renderOrder = 2;
    scene.add(sprite);
    sprites.push(sprite);
    tops.push(top);
  });
  // 웹폰트가 늦게 오면 번호 배지를 다시 그림
  document.fonts?.ready.then(() => sprites.forEach((s, i) => {
    s.material.map.dispose();
    s.material.map = badgeTexture(THREE, P[i].num, P[i].retired ? "#8d877b" : catColor(P[i].cat));
  }));

  // 지금 들른 건물 위 표지
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mats.marker);
  marker.scale.y = 1.5;
  scene.add(marker);

  // 두물머리 느티나무
  {
    const tx = CONF_X + 7, tz = riverZ(CONF_X + 7) - 10;
    const t = new THREE.Group();
    const trunk = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 5, 7), mats.trunk));
    trunk.position.y = 2.5;
    t.add(trunk);
    for (const [x, y, z, r] of [[0, 7, 0, 4.2], [2.6, 6, 1, 3], [-2.4, 6.3, -0.8, 3.2], [0.5, 8.8, -0.5, 2.8]]) {
      const f = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats.round));
      f.position.set(x, y, z);
      t.add(f);
    }
    t.position.set(tx, 0, tz);
    scene.add(t);
  }

  // ---------- 나무 ----------
  const nearTrib = (x, z, d) => tribPts.some((p) => (p.x - x) ** 2 + (p.y - z) ** 2 < d * d);
  const nearSpot = (x, z, d) => spots.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < d * d);
  const treeSpots = [];
  for (let tries = 0; treeSpots.length < 420 && tries < 8000; tries++) {
    const x = -150 + rand() * 320, z = -120 + rand() * 230;
    const dr = Math.abs(z - riverZ(x));
    if (dr < 10 || nearTrib(x, z, 7.5) || nearSpot(x, z, 6.5)) continue;
    if (Math.abs(x - (CONF_X + 7)) < 7 && Math.abs(z - (riverZ(CONF_X + 7) - 10)) < 7) continue;
    if (dr < 24 && rand() < 0.55) continue; // 강가 쪽은 성기게
    treeSpots.push([x, z, 0.75 + rand() * 0.7, rand() < 0.55]);
  }
  const pineGeo = new THREE.ConeGeometry(1.3, 3.4, 7).translate(0, 2.9, 0);
  const roundGeo = new THREE.IcosahedronGeometry(1.5, 0).translate(0, 2.8, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.28, 1.4, 6).translate(0, 0.7, 0);
  const pines = treeSpots.filter((t) => t[3]), rounds = treeSpots.filter((t) => !t[3]);
  const inst = (geo, mat, list) => {
    const m = shade(new THREE.InstancedMesh(geo, mat, list.length));
    const o = new THREE.Object3D();
    list.forEach(([x, z, s], i) => {
      o.position.set(x, 0, z);
      o.scale.set(s, s * (0.9 + ((i * 37) % 10) / 25), s);
      o.rotation.y = i;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    scene.add(m);
  };
  inst(pineGeo, mats.pine, pines);
  inst(roundGeo, mats.round, rounds);
  inst(trunkGeo, mats.trunk, treeSpots);

  // 가로등
  const lamps = [];
  for (const [road, d] of [[southRoad, 1.6], [northRoad, -1.6]])
    for (let i = 0; i < road.length; i += 7) {
      const p = road[i];
      if (p.x < -110 || p.x > 150) continue;
      lamps.push([p.x, p.y + (d > 0 ? 1.4 : -1.4)]);
    }
  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.8, 5).translate(0, 1.4, 0);
  const bulbGeo = new THREE.SphereGeometry(0.28, 8, 6).translate(0, 2.95, 0);
  inst(postGeo, mats.post, lamps.map(([x, z]) => [x, z, 1]));
  {
    const m = new THREE.InstancedMesh(bulbGeo, mats.bulb, lamps.length);
    const o = new THREE.Object3D();
    lamps.forEach(([x, z], i) => { o.position.set(x, 0, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    scene.add(m);
  }

  // ---------- 구름·배·별 ----------
  const clouds = [];
  const puff = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 11; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(rand() * 3);
    for (let j = 0; j < n; j++) {
      const m = new THREE.Mesh(puff, mats.cloud);
      const r = 2.5 + rand() * 2.5;
      m.scale.set(r * 1.3, r * 0.8, r);
      m.position.set(j * 3 - n * 1.5, rand() * 1.2, rand() * 2);
      m.castShadow = true;
      c.add(m);
    }
    c.position.set(-170 + rand() * 340, 34 + rand() * 14, -90 + rand() * 160);
    c.userData.v = 1 + rand() * 1.5;
    scene.add(c);
    clouds.push(c);
  }

  const boats = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    b.add(shade(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.1), M("#8a5a3c"))));
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(0, 2.4); sh.lineTo(1.5, 0.2); sh.closePath();
    const sail = shade(new THREE.Mesh(new THREE.ShapeGeometry(sh), M("#fbf7ee", { side: THREE.DoubleSide })));
    sail.position.set(-0.4, 0.3, 0);
    b.add(sail);
    b.userData = { off: i * 120, lane: (i - 1) * 1.6, v: 3 + i };
    scene.add(b);
    boats.push(b);
  }

  const starGeo = new THREE.BufferGeometry();
  {
    const a = [];
    for (let i = 0; i < 1100; i++) {
      const th = rand() * Math.PI * 2, ph = rand() * 1.2;
      a.push(Math.cos(th) * Math.sin(ph) * 400, 40 + Math.cos(ph) * 300, Math.sin(th) * Math.sin(ph) * 400);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
  }
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#dfe6ff", size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
  scene.add(stars);

  // ---------- 낮/밤 ----------
  const THEMES = {
    day: { sky: "#cfe0e3", fog: "#dde6df", ground: "#b8c98f", bank: "#dacfae", water: "#5f9fc0", road: "#d8c8a0", hill: "#93ad7c", mount: "#a8bea6",
      pine: "#5b8a53", round: "#7aa35e", hemi: ["#ffffff", "#b5a585", 1.2], sun: ["#fff1d6", 2.4], win: "#40505f", winI: 0, bulbI: 0, cloud: "#ffffff", stars: false, exp: 1.0 },
    night: { sky: "#0c1322", fog: "#0f1828", ground: "#2c3d30", bank: "#45443b", water: "#24476b", road: "#57503f", hill: "#25362b", mount: "#18222f",
      pine: "#1e3a28", round: "#29472f", hemi: ["#8a9ce0", "#2b2a22", 1.35], sun: ["#b8c6ff", 1.4], win: "#ffd27e", winI: 2.4, bulbI: 3, cloud: "#36405a", stars: true, exp: 1.25 },
  };
  function applyTheme(dark) {
    const t = dark ? THEMES.night : THEMES.day;
    scene.background.set(t.sky);
    scene.fog.color.set(t.fog);
    for (const k of ["ground", "bank", "road", "hill", "mount", "pine", "round", "cloud"]) mats[k].color.set(t[k]);
    waterMain.color.set(t.water);
    waterTrib.color.set(t.water);
    hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2];
    sun.color.set(t.sun[0]); sun.intensity = t.sun[1];
    mats.win.color.set(t.win); mats.win.emissiveIntensity = t.winI;
    mats.bulb.emissiveIntensity = t.bulbI;
    stars.visible = t.stars;
    renderer.toneMappingExposure = t.exp;
  }
  applyTheme(darkQuery.matches);
  darkQuery.addEventListener("change", (e) => applyTheme(e.matches));

  // ---------- 카메라 경로 ----------
  const stops = [{ pos: new THREE.Vector3(-8, 64, 104), look: new THREE.Vector3(8, 0, -6) }];
  spots.forEach((sp) => stops.push({ pos: new THREE.Vector3(sp.x - 30, 19, riverZ(sp.x - 30) - sp.s * 5), look: new THREE.Vector3(sp.x + 2, 2.5, sp.z) }));

  const progress = () => {
    const total = tour.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -tour.getBoundingClientRect().top / Math.max(1, total)));
  };
  // 건물 앞에서 잠시 머물도록: 구간 가운데에서만 움직임
  const ease = (f) => { const a = Math.min(1, Math.max(0, (f - 0.2) / 0.6)); return a * a * (3 - 2 * a); };

  // ---------- 안내 카드 ----------
  let shown = -1;
  function showCard(k) {
    if (k === shown) return;
    shown = k;
    if (k < 1) { card.classList.remove("on"); return; }
    const p = P[k - 1];
    card.style.setProperty("--c", p.retired ? "#8d877b" : catColor(p.cat));
    card.innerHTML = `
      <div class="tc-top"><span class="tc-num">${p.num}</span><span class="tc-tag">${esc([p.label, p.catLabel, p.lang, p.retired ? "운영 중지" : p.url ? "Live" : ""].filter(Boolean).join(" · "))}</span></div>
      <h3>${esc(p.title)}${p.ko ? `<small>${esc(p.ko)}</small>` : ""}</h3>
      <p>${esc(p.desc)}</p>
      <div class="tc-links">
        ${p.url ? `<a class="cta" href="${esc(p.url)}" target="_blank" rel="noopener">열기 ↗</a>` : ""}
        <a class="cta ghost" href="#${esc(p.repo)}">자세히 보기</a>
      </div>`;
    card.classList.remove("on");
    void card.offsetWidth;
    card.classList.add("on");
  }

  // ---------- 자동 투어 ----------
  let autoTimer = null;
  const stopAuto = () => {
    if (!autoTimer) return;
    clearInterval(autoTimer);
    autoTimer = null;
    autoBtn.setAttribute("aria-pressed", "false");
    autoBtn.textContent = "▶ 자동 투어";
  };
  const scrollToStop = (k) => {
    const total = tour.offsetHeight - innerHeight;
    scrollTo({ top: tour.offsetTop + (total * k) / N, behavior: reduceMotion ? "auto" : "smooth" });
  };
  autoBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (autoTimer) return stopAuto();
    autoBtn.setAttribute("aria-pressed", "true");
    autoBtn.textContent = "■ 투어 멈추기";
    let k = Math.min(N, Math.round(progress() * N) + 1);
    scrollToStop(k);
    autoTimer = setInterval(() => {
      if (++k > N) return stopAuto();
      scrollToStop(k);
    }, 3800);
  });
  for (const ev of ["wheel", "touchstart", "pointerdown", "keydown"])
    addEventListener(ev, (e) => { if (e.target !== autoBtn) stopAuto(); }, { passive: true });

  // ---------- 크기·루프 ----------
  let W = 1, H = 1;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  let cur = 0, shift = 0, running = false, last = performance.now(), time = 0;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    time += reduceMotion ? 0 : dt;

    const target = progress() * N;
    cur = reduceMotion ? target : cur + (target - cur) * Math.min(1, dt * 4.5);
    const i0 = Math.max(0, Math.min(Math.floor(cur), N - 1));
    const f = ease(Math.min(1, Math.max(0, cur - i0)));
    const a = stops[i0], b = stops[i0 + 1];
    pos.lerpVectors(a.pos, b.pos, f);
    look.lerpVectors(a.look, b.look, f);
    pos.y += Math.sin(Math.PI * f) * (i0 === 0 ? 0 : 6);
    const far = camera.aspect < 0.8 ? 1.75 : camera.aspect < 1.2 ? 1.3 : 1;
    if (far !== 1) pos.sub(look).multiplyScalar(far).add(look);
    pos.x += Math.sin(time * 0.25) * 0.8;
    pos.y += Math.sin(time * 0.33) * 0.3;
    camera.position.copy(pos);
    camera.lookAt(look);

    // 글이 왼쪽에 있으니 큰 화면에서는 장면을 오른쪽으로 민다
    const wantShift = W > 900 ? 0.17 : 0;
    shift += (wantShift - shift) * Math.min(1, dt * 6);
    if (shift > 0.001) camera.setViewOffset(W, H, -W * shift, 0, W, H);
    else { camera.clearViewOffset(); }
    camera.updateProjectionMatrix();

    const k = Math.round(cur);
    showCard(k);
    const heroK = Math.min(1, cur * 2.2);
    hero.style.opacity = String(1 - heroK);
    hero.style.transform = `translateY(${-heroK * 40}px)`;
    hero.style.visibility = heroK > 0.98 ? "hidden" : "visible";
    scrim.style.opacity = String(1 - Math.min(1, cur) * 0.55);
    hint.classList.toggle("off", cur > 0.12);
    tpLabel.textContent = k < 1 ? "마을 입구" : `${P[k - 1].num} / ${String(N).padStart(2, "0")}`;
    tpBar.style.transform = `scaleX(${cur / N})`;

    sprites.forEach((s, i) => {
      const want = i === k - 1 ? 2.9 : 2.2;
      s.scale.setScalar(s.scale.x + (want - s.scale.x) * Math.min(1, dt * 8));
    });
    marker.visible = k >= 1;
    if (k >= 1) {
      const sp = spots[k - 1];
      marker.position.set(sp.x, tops[k - 1] + 4.6 + Math.sin(time * 2.4) * 0.35, sp.z);
      marker.rotation.y = time * 1.6;
      marker.material.emissive.set(catColor(P[k - 1].cat));
    }

    waterTex.offset.x += dt * 0.05;
    tribTex.offset.x -= dt * 0.07;
    flags.forEach((fl, i) => (fl.rotation.y = Math.sin(time * 2.2 + i) * 0.35));
    clouds.forEach((c) => { c.position.x += dt * c.userData.v; if (c.position.x > 190) c.position.x = -190; });
    boats.forEach((bt) => {
      const u = bt.userData;
      const x = 170 - ((time * u.v + u.off) % 340);
      bt.position.set(x, 0.3, riverZ(x) + u.lane);
      bt.rotation.y = Math.PI - Math.atan(riverZ(x + 0.5) - riverZ(x - 0.5));
    });

    renderer.render(scene, camera);
  }

  whenVisible(stage, (vis) => {
    if (vis && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!vis) running = false;
  });
  tour.classList.add("gl-ready");
}
