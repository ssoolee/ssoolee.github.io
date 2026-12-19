// 양평 마을 투어: 정문으로 들어가 타원형 순환 도로를 한 바퀴 돌며 프로젝트 집을 차례로 들른다.
// 정문 옆에는 서비스 목록이 흐르는 네온 전광판, 타원 안쪽엔 두물머리 호수, 마을엔 사람과 동물 친구들이 돌아다닌다.
import * as THREE from "three";
import { DATA, catColor, reduceMotion, darkQuery, hasWebGL, rng, badgeTexture, whenVisible } from "./scene-common.js";
import { makePerson, makePyeongani, makeRing, animatePerson, makeAnimal, animateAnimal, makeRider, animateRider } from "./characters.js";
import { makeFerry, FERRY } from "./ferry.js";
import { makeBannerPlanes } from "./planes.js";
import { makeAirshow } from "./airshow.js";
import { makeDroneShow } from "./drones.js";

const tour = document.getElementById("tour");
const canvas = document.getElementById("tour-canvas");
const P = DATA.projects;
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';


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
  scene.fog = new THREE.Fog(0xffffff, 120, 320);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 700);

  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.position.set(70, 95, 45);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 100, bottom: -100, near: 10, far: 300 });
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });
  const mats = {
    ground: M("#b9c98f"), bank: M("#d9cfae"), road: M("#d8c8a0"), hill: M("#93ad7c"), mount: M("#a9bfa9"),
    pine: M("#5d8c55"), round: M("#7aa35e"), trunk: M("#7a5a40"), cloud: M("#ffffff", { roughness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: "#5f9fc0", roughness: 0.3, metalness: 0.05 }),
    win: new THREE.MeshStandardMaterial({ color: "#40505f", emissive: "#ffc46b", emissiveIntensity: 0, roughness: 0.4 }),
    winOff: M("#5b5d60"), door: M("#6b4f3a"), post: M("#4d4a45"),
    bulb: new THREE.MeshStandardMaterial({ color: "#efe6cf", emissive: "#ffd48a", emissiveIntensity: 0 }),
    marker: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#2f6b4f", emissiveIntensity: 0.6, flatShading: true }),
  };
  const shade = (o, cast = true) => { o.castShadow = cast; o.receiveShadow = true; return o; };

  // ---------- 배치 기준: 타원 순환 도로 ----------
  const A = 80, B = 50, ROAD_W = 3.2;
  // 호수는 도로 바로 안쪽까지 넓다. 양평환경선이 그 안쪽 항로(PA×PB 타원)를 돈다.
  const LAKE_A = 75, LAKE_B = 45;
  const PA = LAKE_A - 5, PB = LAKE_B - 5;
  const ell = (x, z, a, b) => Math.hypot(x / a, z / b); // 1이면 타원 위
  const roadDist = (x, z) => { const e = ell(x, z, A, B) || 1e-6; return Math.abs(e - 1) * Math.hypot(x, z) / e; };
  const loopPt = (t) => new THREE.Vector2(A * Math.cos(t), B * Math.sin(t));
  const normalAt = (t) => { const nx = Math.cos(t) / A, nz = Math.sin(t) / B, l = Math.hypot(nx, nz); return new THREE.Vector2(nx / l, nz / l); };
  const LOOP_SEG = 256;
  const roadPts = [];
  for (let i = 0; i <= LOOP_SEG; i++) roadPts.push(loopPt((i / LOOP_SEG) * Math.PI * 2));

  function ribbon(pts, w, y, uScale = 16) {
    const pos = [], uv = [], idx = [];
    let len = 0;
    const closed = pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-6;
    pts.forEach((p, i) => {
      let a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      if (closed && i === 0) a = pts[pts.length - 2];
      if (closed && i === pts.length - 1) b = pts[1];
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
  const ellipseGeo = (a, b) => {
    const sh = new THREE.Shape();
    sh.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0);
    const g = new THREE.ShapeGeometry(sh, 72);
    g.rotateX(-Math.PI / 2);
    return g;
  };

  const ground = shade(new THREE.Mesh(new THREE.PlaneGeometry(600, 480), mats.ground), false);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // 순환 도로 + 정문 진입로
  const GATE_Z = 58;
  scene.add(shade(new THREE.Mesh(ribbon(roadPts, ROAD_W, 0.035), mats.road), false));
  scene.add(shade(new THREE.Mesh(ribbon([new THREE.Vector2(0, B), new THREE.Vector2(0, 100)], ROAD_W, 0.036), mats.road), false));
  // 정문 앞 작은 광장
  {
    const plaza = shade(new THREE.Mesh(new THREE.CircleGeometry(7, 28), mats.road), false);
    plaza.rotation.x = -Math.PI / 2;
    plaza.scale.set(1.5, 1, 1);
    plaza.position.set(4, 0.037, GATE_Z + 4.5);
    scene.add(plaza);
  }

  // ---------- 호수 (두물머리) ----------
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
  waterTex.repeat.set(1 / 18, 1 / 9);
  const water = mats.water;
  water.map = waterTex;
  scene.add(shade(new THREE.Mesh(ellipseGeo(LAKE_A + 3, LAKE_B + 3), mats.bank), false).translateY(0.02));
  scene.add(shade(new THREE.Mesh(ellipseGeo(LAKE_A, LAKE_B), water), false).translateY(0.06));

  // 언덕과 먼 산
  const hillGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 30; i++) {
    const far = i >= 14;
    const r = far ? 34 + rand() * 30 : 16 + rand() * 18;
    const th = rand() * Math.PI * 2;
    const rr = (far ? 1.95 : 1.42) + rand() * 0.25;
    const x = Math.cos(th) * 118 * rr, z = Math.sin(th) * 82 * rr;
    if (!far && z > 60 && Math.abs(x) < 70) continue; // 정문 앞 시야는 비움
    if (x > -15 && x < 115 && z < -90) continue; // 산 너머 큰 고양이 자리는 따로 만든 낮은 산만 둔다
    const h = shade(new THREE.Mesh(hillGeo, far ? mats.mount : mats.hill), !far);
    h.scale.set(r * (1.3 + rand() * 0.6), r * (far ? 0.6 : 0.45), r);
    h.position.set(x, -r * 0.18, z);
    h.rotation.y = rand() * 6;
    scene.add(h);
  }

  // ---------- 건물 ----------
  // 정문(t = π/2)은 비워 두고, 01번은 정문 오른쪽에서 시작해 한 바퀴 돌아 마지막 번호가 정문 왼쪽에 온다.
  const SET = 11;
  const spots = P.map((p, i) => {
    const t = Math.PI / 2 - (Math.PI * 2 * (i + 1)) / (N + 1);
    const c = loopPt(t), n = normalAt(t);
    return { t, n, x: c.x + n.x * SET, z: c.y + n.y * SET, rx: c.x, rz: c.y };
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
    g.rotation.y = Math.atan2(-sp.n.x, -sp.n.y) + (rand() - 0.5) * 0.2; // 문(+z)이 도로 쪽을 본다
    scene.add(g);
    // 문 앞에서 도로까지 오솔길
    const len = SET - front - ROAD_W / 2;
    if (len > 0.5) {
      const a = new THREE.Vector2(sp.rx + sp.n.x * (ROAD_W / 2 - 0.2), sp.rz + sp.n.y * (ROAD_W / 2 - 0.2));
      const b = new THREE.Vector2(sp.x - sp.n.x * front, sp.z - sp.n.y * front);
      scene.add(shade(new THREE.Mesh(ribbon([a, b], 1.2, 0.03), mats.road), false));
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(THREE, p.num, p.retired ? "#8d877b" : catColor(p.cat)), transparent: true }));
    sprite.position.set(sp.x, top + 1.9, sp.z);
    sprite.scale.setScalar(2.3);
    sprite.renderOrder = 2;
    scene.add(sprite);
    sprites.push(sprite);
    tops.push(top);
  });

  // 지금 들른 건물 위 표지
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mats.marker);
  marker.scale.y = 1.5;
  scene.add(marker);

  // 두물머리 느티나무: 호수 한가운데 작은 섬 (배 항로와 투어 시점 뒤쪽이라 가리지 않는다)
  const TREE_X = -6, TREE_Z = -4;
  {
    const isle = shade(new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mats.bank), false);
    isle.scale.set(8, 1, 6.5);
    isle.position.set(TREE_X, 0.08, TREE_Z);
    scene.add(isle);
    const grass = shade(new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mats.ground), false);
    grass.scale.set(6.6, 1, 5.2);
    grass.position.set(TREE_X, 0.1, TREE_Z);
    scene.add(grass);
    const t = new THREE.Group();
    const trunk = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 5, 7), mats.trunk));
    trunk.position.y = 2.5;
    t.add(trunk);
    for (const [x, y, z, r] of [[0, 7, 0, 4.2], [2.6, 6, 1, 3], [-2.4, 6.3, -0.8, 3.2], [0.5, 8.8, -0.5, 2.8]]) {
      const f = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats.round));
      f.position.set(x, y, z);
      t.add(f);
    }
    t.position.set(TREE_X, 0, TREE_Z);
    scene.add(t);
  }

  // ---------- 정문 (일주문) ----------
  const GATE_HALF = 3.4;
  const canvasTex = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  // 정문 간판: 무지개 빛이 흘러가는 네온 글씨
  const LOGO = "AI행정앱제작소마을";
  let signHue = 0;
  const drawPlaque = (g, w, h) => {
    g.fillStyle = "#120f1c"; g.fillRect(0, 0, w, h);
    const grad = (shift) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      for (let i = 0; i <= 12; i++) gr.addColorStop(i / 12, `hsl(${(i * 60 + shift) % 360}, 100%, 62%)`);
      return gr;
    };
    // 테두리 네온관
    g.save();
    g.shadowColor = `hsl(${signHue % 360}, 100%, 60%)`; g.shadowBlur = 18;
    g.strokeStyle = grad(signHue + 180); g.lineWidth = 7;
    g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 22); g.stroke();
    g.restore();
    // 글씨: 색 번짐 → 무지개 관 → 하얀 심
    g.font = `900 ${Math.round(h * 0.5)}px ${FONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    const x = w / 2, y = h / 2 + 4, mw = w - 90;
    g.save();
    g.shadowColor = `hsl(${(signHue + 90) % 360}, 100%, 60%)`; g.shadowBlur = 30;
    g.fillStyle = grad(signHue); g.fillText(LOGO, x, y, mw);
    g.shadowBlur = 12; g.fillText(LOGO, x, y, mw);
    g.restore();
    g.lineWidth = 2.2; g.strokeStyle = "rgba(255,255,255,.85)"; g.strokeText(LOGO, x, y, mw);
  };
  const plaqueMat = new THREE.MeshBasicMaterial({ map: canvasTex(900, 180, drawPlaque), toneMapped: false });
  let signAt = 0;
  const flowSign = (time) => { // 20fps로 다시 그려 빛을 흘린다
    if (reduceMotion || time - signAt < 0.05) return;
    signAt = time;
    signHue = (time * 90) % 360;
    const pc = plaqueMat.map.image;
    drawPlaque(pc.getContext("2d"), pc.width, pc.height);
    plaqueMat.map.needsUpdate = true;
  };
  {
    const gate = new THREE.Group();
    const red = M("#9e3b2c"), green = M("#3f7a64"), stone = M("#bdb4a2"), tile = M("#3c4049");
    for (const s of [-1, 1]) {
      gate.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6, 10), red)).translateX(s * GATE_HALF).translateY(3));
      gate.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.5, 10), stone)).translateX(s * GATE_HALF).translateY(0.25));
    }
    gate.add(shade(new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + 1.6, 0.5, 0.7), green)).translateY(5.7));
    gate.add(shade(new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + 0.6, 0.35, 0.55), red)).translateY(4.35));
    const roof = shade(new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4).rotateY(Math.PI / 4), tile));
    roof.scale.set(1.55, 1, 0.5);
    roof.position.y = 6.85;
    gate.add(roof);
    gate.add(shade(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 0.4), tile)).translateY(7.7));
    for (const s of [1, -1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.12), plaqueMat);
      pl.position.set(0, 5.02, s * 0.37);
      if (s < 0) pl.rotation.y = Math.PI;
      gate.add(pl);
    }
    gate.position.set(0, 0, GATE_Z);
    scene.add(gate);
  }

  // ---------- 네온 전광판 ----------
  const BOARD = { x: 12.5, z: GATE_Z + 2.5, rot: -0.28, w: 12, h: 2.6, y: 4.4 };
  const boardCos = Math.cos(BOARD.rot), boardSin = Math.sin(BOARD.rot);
  const boardPosts = [-1, 1].map((s) => [BOARD.x + s * (BOARD.w / 2 - 0.6) * boardCos, BOARD.z - s * (BOARD.w / 2 - 0.6) * boardSin]);
  const NEON_LIVE = "#6dff9a", NEON_OFF = "#8c8a96", NEON_SEP = "#ff5fd2";
  const neonColor = (p) => (p.retired ? NEON_OFF : { welfare: "#ff8a6b", yp: "#58f0b0", tool: "#ffd25a", etc: "#b9a2ff" }[p.cat] || "#7fe3ff");
  const marqueeSegs = () => {
    const segs = [{ t: `  ★ ${LOGO} · 프로젝트 ${N}개  `, c: "#7fe3ff" }];
    for (const p of P) {
      segs.push({ t: `✦  `, c: NEON_SEP }, { t: `${p.num} `, c: neonColor(p) }, { t: p.title, c: "#ffffff", glow: neonColor(p) });
      if (p.ko) segs.push({ t: `  ${p.ko}`, c: "#ffe7ad" });
      segs.push(p.retired ? { t: "  ○ 쉬는 중", c: NEON_OFF } : p.url ? { t: "  ● LIVE", c: NEON_LIVE } : { t: "  ◇ CODE", c: "#9fd8ff" }, { t: "    ", c: "#fff" });
    }
    return segs;
  };
  const marqueeCanvas = document.createElement("canvas");
  const marqueeTex = new THREE.CanvasTexture(marqueeCanvas);
  marqueeTex.colorSpace = THREE.SRGBColorSpace;
  marqueeTex.wrapS = THREE.RepeatWrapping;
  marqueeTex.anisotropy = 4;
  function drawMarquee() {
    const segs = marqueeSegs();
    const g = marqueeCanvas.getContext("2d");
    let fs = 68;
    g.font = `700 ${fs}px ${FONT}`;
    let total = segs.reduce((s, x) => s + g.measureText(x.t).width, 0);
    const scale = Math.min(1, 8000 / total);
    fs = Math.floor(fs * scale);
    const H = Math.round(128 * scale);
    g.font = `700 ${fs}px ${FONT}`;
    total = Math.ceil(segs.reduce((s, x) => s + g.measureText(x.t).width, 0));
    marqueeCanvas.width = total; marqueeCanvas.height = H;
    g.fillStyle = "#07060c"; g.fillRect(0, 0, total, H);
    g.font = `700 ${fs}px ${FONT}`;
    g.textBaseline = "middle";
    let x = 0;
    for (const s of segs) {
      g.shadowColor = s.glow || s.c;
      g.shadowBlur = H * 0.16;
      g.fillStyle = s.c;
      g.fillText(s.t, x, H / 2 + 2);
      g.shadowBlur = H * 0.05;
      g.fillText(s.t, x, H / 2 + 2);
      x += g.measureText(s.t).width;
    }
    // LED 알갱이 느낌
    g.shadowBlur = 0;
    g.fillStyle = "rgba(0,0,0,.38)";
    const step = Math.max(3, Math.round(H / 32));
    for (let yy = 0; yy < H; yy += step) g.fillRect(0, yy, total, 1);
    for (let xx = 0; xx < total; xx += step) g.fillRect(xx, 0, 1, H);
    marqueeTex.repeat.x = (BOARD.w / BOARD.h) / (total / H);
    marqueeTex.needsUpdate = true;
  }
  drawMarquee();
  const neonBulbs = [new THREE.MeshBasicMaterial({ color: "#ffe28a" }), new THREE.MeshBasicMaterial({ color: "#5a4a2a" })];
  const headerTex = canvasTex(512, 96, (g, w, h) => {
    g.font = `800 ${h * 0.58}px ${FONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "#ff4fd8"; g.shadowBlur = 22; g.fillStyle = "#ffd1f4";
    g.fillText("NOW SERVING", w / 2, h / 2);
    g.shadowBlur = 8; g.fillText("NOW SERVING", w / 2, h / 2);
  });
  const headerMat = new THREE.MeshBasicMaterial({ map: headerTex, transparent: true, toneMapped: false, depthWrite: false });
  const boardLight = new THREE.PointLight("#ff7ad9", 0, 26, 1.6);
  {
    const bd = new THREE.Group();
    const frameM = M("#1d1b24", { roughness: 0.5, metalness: 0.3 });
    for (const s of [-1, 1]) bd.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, BOARD.y, 8), mats.post)).translateX(s * (BOARD.w / 2 - 0.6)).translateY(BOARD.y / 2));
    bd.add(shade(new THREE.Mesh(new THREE.BoxGeometry(BOARD.w + 0.9, BOARD.h + 0.9, 0.5), frameM)).translateY(BOARD.y + BOARD.h / 2 - 0.2));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: marqueeTex, toneMapped: false }));
    screen.position.set(0, BOARD.y + BOARD.h / 2 - 0.2, 0.26);
    bd.add(screen);
    // 둘레 전구 (번갈아 켜짐)
    const bulbGeo = new THREE.SphereGeometry(0.12, 8, 6);
    const W2 = BOARD.w / 2 + 0.3, H2 = BOARD.h / 2 + 0.3, cy = BOARD.y + BOARD.h / 2 - 0.2;
    const per = [];
    for (let i = 0; i <= 22; i++) per.push([-W2 + (2 * W2 * i) / 22, cy + H2], [-W2 + (2 * W2 * i) / 22, cy - H2]);
    for (let i = 1; i < 6; i++) per.push([-W2, cy - H2 + (2 * H2 * i) / 6], [W2, cy - H2 + (2 * H2 * i) / 6]);
    const bulbs = [[], []];
    per.forEach(([x, y], i) => bulbs[i % 2].push([x, y]));
    bulbs.forEach((list, j) => {
      const m = new THREE.InstancedMesh(bulbGeo, neonBulbs[j], list.length);
      const o = new THREE.Object3D();
      list.forEach(([x, y], i) => { o.position.set(x, y, 0.28); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      bd.add(m);
    });
    const header = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), headerMat);
    header.position.set(0, cy + H2 + 0.85, 0.05);
    bd.add(header);
    boardLight.position.set(0, cy, 3);
    bd.add(boardLight);
    bd.position.set(BOARD.x, 0, BOARD.z);
    bd.rotation.y = BOARD.rot;
    scene.add(bd);
  }
  // 웹폰트가 늦게 오면 글자 텍스처를 다시 그림
  document.fonts?.ready.then(() => {
    sprites.forEach((s, i) => {
      s.material.map.dispose();
      s.material.map = badgeTexture(THREE, P[i].num, P[i].retired ? "#8d877b" : catColor(P[i].cat));
    });
    drawMarquee();
    const pc = plaqueMat.map.image;
    drawPlaque(pc.getContext("2d"), pc.width, pc.height);
    plaqueMat.map.needsUpdate = true;
  });

  // ---------- 나무 ----------
  const nearSpot = (x, z, d) => spots.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < d * d);
  const nearGate = (x, z, m = 0) => x > -9 - m && x < 22 + m && z > GATE_Z - 10 - m && z < GATE_Z + 14 + m;
  const treeSpots = [];
  for (let tries = 0; treeSpots.length < 440 && tries < 9000; tries++) {
    const x = -160 + rand() * 320, z = -125 + rand() * 245;
    const dr = roadDist(x, z);
    if (dr < 4.5 || ell(x, z, LAKE_A + 7, LAKE_B + 7) < 1 || nearSpot(x, z, 7) || nearGate(x, z, 3)) continue;
    if (Math.abs(x) < 6 && z > GATE_Z) continue; // 진입로
    if ((x - TREE_X) ** 2 + (z - TREE_Z) ** 2 < 49) continue;
    const inside = ell(x, z, A, B) < 1;
    if ((inside || dr < 22) && rand() < 0.6) continue; // 마을 안쪽은 성기게
    if (!inside && z > GATE_Z && Math.abs(x) < 34) continue; // 정문 앞 시야는 비움
    if (!inside && z > GATE_Z && Math.abs(x) < 60 && rand() < 0.7) continue;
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
  // 걷기 충돌용 나무 격자 (4×4 칸)
  const treeGrid = new Map();
  for (const [x, z, sc] of treeSpots) {
    const key = `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
    if (!treeGrid.has(key)) treeGrid.set(key, []);
    treeGrid.get(key).push([x, z, 0.45 * sc + 0.35]);
  }

  // 가로등: 순환 도로 바깥 가장자리
  const lamps = [];
  for (let i = 0; i < LOOP_SEG; i += 8) {
    const t = (i / LOOP_SEG) * Math.PI * 2, c = loopPt(t), n = normalAt(t);
    const x = c.x + n.x * (ROAD_W / 2 + 0.9), z = c.y + n.y * (ROAD_W / 2 + 0.9);
    if (Math.abs(x) < 6 && z > 0) continue;
    if (spots.some((sp) => (sp.rx - c.x) ** 2 + (sp.rz - c.y) ** 2 < 16)) continue; // 오솔길 입구는 비움
    lamps.push([x, z]);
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

  // ---------- 걷기 충돌 ----------
  function blocked(x, z) {
    if (ell(x, z, 115, 85) > 1) return true;
    if (ell(x, z, LAKE_A - 1, LAKE_B - 1) < 1) return true;
    for (let i = 0; i < N; i++) {
      const sp = spots[i], r = P[i].cat === "yp" ? 4.3 : P[i].cat === "tool" ? 3.7 : 3.3;
      if ((sp.x - x) ** 2 + (sp.z - z) ** 2 < r * r) return true;
    }
    if ((x - TREE_X) ** 2 + (z - TREE_Z) ** 2 < 2.4 ** 2) return true;
    for (const s of [-1, 1]) if ((x - s * GATE_HALF) ** 2 + (z - GATE_Z) ** 2 < 0.95 ** 2) return true;
    for (const [bx, bz] of boardPosts) if ((x - bx) ** 2 + (z - bz) ** 2 < 0.6 ** 2) return true;
    const gx = Math.floor(x / 4), gz = Math.floor(z / 4);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [tx, tz, r] of treeGrid.get(`${gx + a},${gz + b}`) || [])
          if ((tx - x) ** 2 + (tz - z) ** 2 < r * r) return true;
    return false;
  }
  // 막히면 조금씩 꺾은 방향으로 미끄러지듯 지나간다. 움직였으면 true.
  function tryMove(p, dx, dz, step) {
    const tries = [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3].map((ang) => {
      const c = Math.cos(ang), sn = Math.sin(ang);
      return [dx * c - dz * sn, dx * sn + dz * c, Math.max(c, 0.35)];
    });
    tries.push([-dz, dx, 0.35], [dz, -dx, 0.35]);
    for (const [mx, mz, k2] of tries) {
      const nx = p.x + mx * step * k2, nz = p.z + mz * step * k2;
      if (!blocked(nx, nz)) { p.x = nx; p.z = nz; return true; }
    }
    return false;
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
    b.add(shade(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 2.6), M("#8a5a3c"))));
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(0, 2.4); sh.lineTo(1.5, 0.2); sh.closePath();
    const sail = shade(new THREE.Mesh(new THREE.ShapeGeometry(sh), M("#fbf7ee", { side: THREE.DoubleSide })));
    sail.rotation.y = -Math.PI / 2;
    sail.position.set(0, 0.3, 0.4);
    b.add(sail);
    b.userData = { off: (i * Math.PI * 2) / 3, ra: 50 - i * 6, rb: 28 - i * 3, v: 0.04 + i * 0.012 };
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

  // ---------- 마을 사람 ----------
  const clamp = THREE.MathUtils.clamp;
  const lerpAngle = (a, b, t) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const LOOP_LEN = roadPts.length - 1;
  const roadPoint = (u) => {
    u = ((u % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
    const i = Math.floor(u), f = u - i;
    const a = roadPts[i], b = roadPts[i + 1];
    return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, Math.atan2(b.x - a.x, b.y - a.y)];
  };
  const SKIN = ["#f1c9a5", "#e8b48f", "#d9a07a", "#c68a63"];
  const HAIR = ["#2b2420", "#3d2c22", "#5a4030", "#1e1b18", "#8a6b4f", "#c9c3b6"];
  const SHIRT = ["#e07a5f", "#3f9b74", "#e6a93a", "#8f7ad6", "#5f8fc0", "#f4ede0", "#c96f8f", "#6d8f4a"];
  const PANTS = ["#3c4a5c", "#5b4a3c", "#2f3a33", "#6b6258", "#45405a"];
  const HATS = ["none", "straw", "cap", "beanie", "bun", "none", "straw"];
  const GENERIC = [
    "두물머리 느티나무는 꼭 보고 가세요.",
    "이 길은 한 바퀴 돌면 정문으로 돌아와요.",
    "정문 옆 전광판에 모든 집이 다 나와요.",
    "번호 배지가 달린 집이 하나하나 프로젝트예요.",
    "오늘 양평 날씨 참 좋네요!",
    "밤에 오면 창문마다 불이 켜져요.",
    "집 가까이 가면 안내판이 떠요.",
    "어, 평안이다! 오늘도 천천히 걸어요.",
    "자동 투어를 누르면 평안이가 양평환경선을 타고 집집마다 들러요.",
    "평안이는 호숫가에 오면 제일 신나 보여요.",
  ];
  const projLine = (p) => p.retired
    ? `「${p.title}」, 지금은 쉬고 있대요.`
    : pick([
        `「${p.title}」 써 보셨어요? ${p.ko}`.trim(),
        `${p.num}번 집에 가 보세요. 「${p.title}」 이야기가 있어요.`,
        p.url ? `「${p.title}」, 링크만 열면 바로 써요!` : `「${p.title}」 코드는 GitHub에 있어요.`,
      ]);
  const npcs = [];
  // 자전거·휠체어·킥보드를 탄 이웃
  const RIDES = [
    { kind: "bike", speed: 4.6, vehicle: "#d9483b", lines: ["따릉~ 호수 한 바퀴 자전거로 3분이면 돌아요!", "자전거길 따라 정문까지 쌩쌩!"] },
    { kind: "bike", speed: 4.0, vehicle: "#2f7fc1", lines: ["바구니에 귤 가득 싣고 가요.", "내리막에서는 천천히~"] },
    { kind: "chair", speed: 1.6, vehicle: "#3f9b74", lines: ["이 마을 길은 턱이 없어서 다니기 편해요.", "선착장도 경사로라 배 타기 쉬워요."] },
    { kind: "scooter", speed: 3.2, vehicle: "#e6a93a", lines: ["킥보드 타고 집집마다 구경 중!", "슝~ 01번 집부터 07번 집까지!"] },
  ];
  for (const rd of RIDES) {
    const g = makeRider(rd.kind, {
      shirt: pick(SHIRT), pants: pick(PANTS), skin: pick(SKIN), hairColor: pick(HAIR),
      hat: rd.kind === "bike" ? "cap" : pick(HATS), hatColor: pick(["#d9b56b", "#e07a5f", "#3f9b74", "#5f8fc0"]), vehicle: rd.vehicle,
    });
    g.scale.setScalar(0.72);
    const n = { u: rand() * LOOP_LEN, dir: rand() < 0.5 ? 1 : -1, speed: rd.speed, lane: (rand() - 0.5) * 1.2, pause: 0, line: pick(rd.lines), ride: true };
    const [x, z, a] = roadPoint(n.u);
    g.position.set(x + Math.cos(a) * n.lane, 0, z - Math.sin(a) * n.lane);
    g.rotation.y = n.dir > 0 ? a : a + Math.PI;
    g.userData.npc = n;
    g.userData.headY = 2.6;
    scene.add(g);
    npcs.push(g);
  }
  for (let i = 0; i < 8; i++) {
    const g = makePerson({
      shirt: pick(SHIRT), pants: pick(PANTS), skin: pick(SKIN), hairColor: pick(HAIR),
      hat: pick(HATS), hatColor: pick(["#d9b56b", "#e07a5f", "#3f9b74", "#5f8fc0", "#f4ede0"]),
    });
    g.scale.setScalar(0.72);
    const n = {
      u: rand() * LOOP_LEN, dir: rand() < 0.5 ? 1 : -1, speed: 1.6 + rand() * 1.6,
      lane: (rand() - 0.5) * 1.6, pause: 0, line: rand() < 0.65 ? projLine(P[Math.floor(rand() * N)]) : pick(GENERIC),
    };
    const [x, z, a] = roadPoint(n.u);
    g.position.set(x + Math.cos(a) * n.lane, 0, z - Math.sin(a) * n.lane);
    g.rotation.y = n.dir > 0 ? a : a + Math.PI;
    g.userData.npc = n;
    g.userData.headY = 2.35;
    scene.add(g);
    npcs.push(g);
  }

  // ---------- 동물 친구들 ----------
  const ANIMAL = {
    dog: { speed: 2.6, pause: [1, 3], snd: "멍멍! ", lines: ["멍! 정문 전광판에 집 번호가 다 나와요.", "꼬리가 멈추질 않아요. 오늘 손님 많다멍!"] },
    cat: { speed: 1.9, pause: [2, 6], snd: "냐옹… ", lines: ["냐옹… 호숫가 햇볕이 제일 따뜻해.", "냥. 밤에 오면 전광판이 더 예뻐."] },
    bear: { speed: 1.4, pause: [2, 5], snd: "곰곰… ", lines: ["곰돌이는 꿀보다 새 프로젝트가 좋아요.", "느티나무 그늘에서 낮잠 자기 딱이에요."] },
    rabbit: { speed: 3.2, pause: [0.6, 2.2], snd: "깡총! ", lines: ["깡총! 한 바퀴 돌면 정문으로 돌아와요.", "깡총깡총, 01번 집부터 차례로 가 봐요!"] },
    sheep: { speed: 1.2, pause: [2, 5], snd: "메에~ ", lines: ["메에~ 천천히 걸어도 다 볼 수 있어요.", "메에… 풀이 참 맛있는 마을이에요."] },
    capybara: { speed: 0.8, pause: [3, 8], snd: "(느긋) ", lines: ["귤 하나 먹을래? …아, 이건 내 모자야.", "호수 보면서 멍때리기 좋은 날이네."], shore: true },
  };
  const animals = [];
  const pickTarget = (a, from) => {
    const info = ANIMAL[a.kind];
    for (let i = 0; i < 30; i++) {
      let x, z;
      if (info.shore && rand() < 0.8) {
        const th = rand() * Math.PI * 2, r = 1.2 + rand() * 1.4; // 호수와 도로 사이 둑
        x = Math.cos(th) * (LAKE_A + r); z = Math.sin(th) * (LAKE_B + r);
      } else {
        const th = rand() * Math.PI * 2, d = 6 + rand() * 26;
        x = from.x + Math.cos(th) * d; z = from.z + Math.sin(th) * d;
      }
      if (ell(x, z, 108, 78) < 1 && !blocked(x, z)) return { x, z };
    }
    return { x: from.x, z: from.z };
  };
  const kinds = Object.keys(ANIMAL);
  for (let i = 0; i < kinds.length * 2; i++) {
    const kind = kinds[i % kinds.length];
    const g = makeAnimal(kind, Math.floor(i / kinds.length));
    g.scale.setScalar(0.78);
    let x = 0, z = 0;
    for (let tries = 0; tries < 80; tries++) {
      if (ANIMAL[kind].shore) { const th = rand() * Math.PI * 2; x = Math.cos(th) * (LAKE_A + 2); z = Math.sin(th) * (LAKE_B + 2); }
      else { x = -95 + rand() * 190; z = -65 + rand() * 120; }
      if (ell(x, z, 105, 75) < 1 && !blocked(x, z) && !nearGate(x, z)) break;
    }
    // 정문 옆에 한 마리쯤은 마중 나와 있게
    if (i === 0) { x = -6.5; z = GATE_Z + 5; }
    g.position.set(x, 0, z);
    g.rotation.y = rand() * Math.PI * 2;
    const info = ANIMAL[kind];
    const a = {
      kind, target: null, pause: rand() * 3, stuck: 0, speed: info.speed * (0.85 + rand() * 0.3), cur: 0,
      line: rand() < 0.5 ? info.snd + projLine(P[Math.floor(rand() * N)]) : pick(info.lines),
    };
    a.target = pickTarget(a, g.position);
    g.userData.npc = a;
    scene.add(g);
    animals.push(g);
  }

  // ---------- 고양이 마을: 여기저기 다양한 고양이 ----------
  const CAT_LINES = ["냐옹… 여기 햇볕 맛집이야.", "냥! 새 앱 나오면 제일 먼저 알려 줘.", "골골골… 이 마을은 고양이가 대장이야.", "냐… 저 산 너머 큰 고양이 봤어? 우리 할머니야.", "냥냥. 배 타고 한 바퀴 돌아 봐."];
  // 돌아다니는 고양이: 무늬·크기·체형이 제각각 (아기 고양이부터 뚱냥이까지)
  for (let i = 0; i < 10; i++) {
    const g = makeAnimal("cat", 2 + (i % 6) + (i >= 6 ? 0 : 0));
    const sz = [0.5, 0.62, 0.78, 0.95, 1.1][i % 5] * (0.9 + rand() * 0.2);
    const shape = [[1, 1], [1.3, 0.95], [0.85, 1.25], [1.15, 1.15], [0.9, 0.9]][(i * 3) % 5]; // 폭·길이
    g.scale.set(sz * shape[0], sz, sz * shape[1]);
    let x = 0, z = 0;
    for (let tries = 0; tries < 80; tries++) {
      x = -95 + rand() * 190; z = -65 + rand() * 120;
      if (ell(x, z, 105, 75) < 1 && ell(x, z, LAKE_A + 3, LAKE_B + 3) > 1 && !blocked(x, z)) break;
    }
    g.position.set(x, 0, z);
    g.rotation.y = rand() * Math.PI * 2;
    const a = { kind: "cat", target: null, pause: rand() * 4, stuck: 0, speed: ANIMAL.cat.speed * (0.6 + sz * 0.5), cur: 0, line: pick(CAT_LINES) };
    a.target = pickTarget(a, g.position);
    g.userData.npc = a;
    g.userData.headY *= sz;
    scene.add(g);
    animals.push(g);
  }
  // 식빵 굽는 고양이: 섬·정문 지붕·전광판 위·선착장에서 웅크리고 쉰다
  const loafCats = [];
  const loaf = (variant, size, x, y, z, ry) => {
    const w = new THREE.Group(), c = makeAnimal("cat", variant);
    c.position.y = -0.34; // 다리를 몸 아래로 숨긴다
    w.add(c);
    w.scale.setScalar(size);
    w.position.set(x, y, z);
    w.rotation.y = ry;
    scene.add(w);
    loafCats.push(c);
    return w;
  };
  loaf(3, 0.7, TREE_X + 3.6, 0.1, TREE_Z + 2.4, 0.6);
  loaf(6, 0.55, TREE_X - 3.2, 0.1, TREE_Z + 1.6, -0.9);
  loaf(0, 0.6, 1.6, 7.86, GATE_Z, 0.15);
  loaf(2, 0.62, BOARD.x - 3.5 * Math.cos(BOARD.rot), BOARD.y + BOARD.h + 0.25, BOARD.z + 3.5 * Math.sin(BOARD.rot), 0.3);

  // 산 너머에서 웅크리고 졸고 있는 아주 큰 고양이
  // ---------- 하늘: 축하 현수막을 끌고 뒷산(큰 고양이 앞 능선) 위를 오가는 노란·파란 경비행기 ----------
  // 둘은 같은 타원의 맞은편에서 날아 서로 반대쪽에서 다가와 가운데서 앞뒤로 엇갈린다. 고양이는 노란 비행기만 친다.
  const airship = makeBannerPlanes({ text: "축 AI경진대회 우수상", font: FONT });
  const airship2 = makeBannerPlanes({ text: "축 지식on연구동아리 최우수상!", font: FONT, body: "#2f6fd6", trim: "#f4f1e8", phase: 1.7 });
  for (const a of [airship, airship2]) {
    // 산은 멀어서 크게 키우고, 능선·고양이처럼 안개에 묻히지 않게 한다
    a.root.scale.setScalar(1.25);
    a.root.traverse((m) => { if (m.material) m.material.fog = false; });
    a.root.rotation.order = "YXZ"; // 진행 방향(y)을 먼저, 맞고 흔들리는 기울기(x·z)는 그 위에
    scene.add(a.root);
  }
  // 좌우로 길고 앞뒤로 얕은 타원: 정문 쪽에서 보면 산 위를 왔다갔다 하며 현수막 넓은 면이 늘 보인다.
  // 한 번 오가는 데 60초. 뒤쪽(고양이 쪽) 길로 고양이 앞발 앞을 지날 때마다 큰 고양이가 툭 친다 → 1분에 한 번.
  const AIR = { cx: -5, a: 58, b: 8, cz: -150, y: 16, period: 60 };
  const AIR_W = (Math.PI * 2) / AIR.period;
  const HIT_PHASE = Math.PI * 2 - 0.45; // 오른쪽 끝에 닿기 직전, 고양이 오른쪽 앞발 바로 앞
  const SWIPE = { pre: 2.6, post: 3.6 }; // 맞기 전: 눈 뜨고 앞발 드는 시간 / 맞은 뒤: 흔들리다 돌아오는 시간
  let airT = HIT_PHASE - AIR_W * 14; // 처음 열고 14초쯤 뒤에 첫 번째로 친다
  const wrap2Pi = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // 다음 타격까지 남은 초(toHit)와 지난 타격 뒤 흐른 초(since)
  const swipeClock = () => ({ toHit: wrap2Pi(HIT_PHASE - airT) / AIR_W, since: wrap2Pi(airT - HIT_PHASE) / AIR_W });
  const peak = (t, at) => (t / at) * Math.exp(1 - t / at); // at초에 1로 솟았다가 잦아든다
  function updateAirship(dt) {
    airT += (reduceMotion ? 0 : dt) * AIR_W;
    const narrow = camera.aspect < 1; // 세로 화면은 좁게 오가야 화면 안에 머문다
    const A = narrow ? 30 : AIR.a, B = AIR.b, cx = narrow ? 25 : AIR.cx;
    const x = cx + Math.cos(airT) * A, z = AIR.cz + Math.sin(airT) * B;
    const y = AIR.y + Math.sin(airT * 2) * 1.5;
    airship.root.position.set(x, y, z);
    // 진행 방향(반시계)으로 머리를 돌린다
    const tx = -Math.sin(airT) * A, tz = Math.cos(airT) * B;
    let heading = Math.atan2(tx, tz), wx = 0, wz = 0;
    // 고양이 앞발에 윗등을 맞으면: 아래·앞으로 휘청 밀려나 뒤뚱뒤뚱 흔들리다 제 길로 돌아온다
    const { since } = swipeClock();
    if (!reduceMotion && since < SWIPE.post) {
      const p = peak(since, 0.55), damp = Math.exp(-since * 1.4);
      airship.root.position.y -= 4 * p;
      airship.root.position.x -= 3 * p;
      airship.root.position.z += 7 * p;
      wz = 0.5 * damp * Math.sin(since * 9);
      wx = 0.22 * damp * Math.sin(since * 7 + 1);
      heading += 0.45 * damp * Math.sin(since * 4);
    }
    airship.root.rotation.set(wx, heading, wz);
    const curv = (A * B) / Math.pow(tx * tx + tz * tz, 1.5) * 40; // 굽을수록 더 기운다
    airship.update(time, dt, Math.min(1, curv));
    // 파란 비행기: 타원 맞은편(반 바퀴 앞)에서 같은 쪽으로 돈다 → 화면에서는 늘 반대쪽에서 다가와 엇갈린다.
    // 엇갈릴 때 현수막끼리 덜 가리게 조금 높이 난다.
    const t2 = airT + Math.PI;
    airship2.root.position.set(cx + Math.cos(t2) * A, AIR.y + 4 + Math.sin(t2 * 2 + 1) * 1.5, AIR.cz + Math.sin(t2) * B);
    const tx2 = -Math.sin(t2) * A, tz2 = Math.cos(t2) * B;
    airship2.root.rotation.set(0, Math.atan2(tx2, tz2), 0);
    const curv2 = (A * B) / Math.pow(tx2 * tx2 + tz2 * tz2, 1.5) * 40;
    airship2.update(time, dt, Math.min(1, curv2));
  }
  // ---------- 에어쇼: 90초마다 곡예 비행기 세 대가 색 연기로 루프·배럴 롤·하트·큐피드 화살을 그린다 ----------
  const airshow = makeAirshow();
  airshow.root.traverse((m) => { if (m.material) m.material.fog = false; });
  scene.add(airshow.root);
  // 밤에는 비행기 대신 같은 하늘에서 드론 50대가 빛 커튼·하트·별·무지개 고리를 만든다
  const drones = makeDroneShow();
  scene.add(drones.root);
  let night = false;
  function updateAirshow(dt) {
    const narrow = camera.aspect < 1; // 세로 화면은 제목 위 하늘로
    for (const r of [airshow.root, drones.root]) {
      r.position.set(narrow ? 8 : -26, narrow ? 52 : 16, -110);
      r.scale.setScalar(narrow ? 0.6 : 0.7);
    }
    airshow.root.visible = !night;
    if (!night) airshow.update(reduceMotion ? 0 : dt);
    drones.update(reduceMotion ? 0 : dt, night);
  }
  const ridgeMats = [];
  const giant = (() => {
    const w = new THREE.Group(), c = makeAnimal("cat", 8);
    c.position.y = -0.36;
    w.add(c);
    c.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      m.material.fog = false; // 멀어도 뿌옇게 사라지지 않게
      m.castShadow = false;
      const hex = m.material.color.getHexString();
      if (hex === "1d1c18") m.scale.y *= 0.22; // 눈을 감고 존다
      if (hex === "ffffff" && m.scale.x < 0.03) m.visible = false; // 눈동자 반짝임 숨김
    });
    w.scale.set(44, 29, 34); // 통통하게 웅크린 몸
    w.position.set(40, -5, -212);
    w.rotation.y = -0.25;
    scene.add(w);
    // 고양이 앞을 가리는 산
    const ridgeM = mats.mount.clone();
    ridgeM.fog = false; // 고양이와 같은 거리감으로 또렷하게
    ridgeMats.push(ridgeM);
    for (const [x, z, r, sy] of [[12, -176, 44, 0.34], [74, -182, 40, 0.32], [44, -168, 30, 0.28]]) {
      const h = shade(new THREE.Mesh(hillGeo, ridgeM), false);
      h.scale.set(r * 1.6, r * sy, r);
      h.position.set(x, -r * 0.18, z);
      scene.add(h);
    }
    return c;
  })();
  // 큰 고양이의 툭: 눈을 뜨고 고개를 들며 산 위로 살짝 올라와 → 앞발을 비행선 위로 들었다가 → 지나가는 비행선을 툭 → 거둬들이고 다시 존다
  const giantRig = giant.userData.rig;
  const paw = giantRig.legs[1]; // 오른쪽 앞발 (비행선이 지나가는 쪽)
  const [pawLeg, pawBall] = paw.children; // 다리 원기둥(위 0 → 아래 -0.42)과 발끝 공(-0.42)
  pawBall.material.color.set("#f4efe6"); // 흰 양말 앞발: 회색 몸과 섞이지 않고 멀리서도 앞발로 보인다
  const giantEyes = [];
  giant.traverse((m) => { if (m.isMesh && m.material.color.getHexString() === "1d1c18") giantEyes.push([m, m.scale.y]); });
  const giantBaseY = giant.parent.position.y;
  const DOWN = new THREE.Vector3(0, -1, 0);
  const pawRest = paw.position.clone().add(new THREE.Vector3(0, -0.54, 0));
  const pawUp = new THREE.Vector3(), pawHit = new THREE.Vector3(), pawAim = new THREE.Vector3(), pawDir = new THREE.Vector3();
  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  function giantSwipe() {
    const { toHit, since } = swipeClock();
    let awake = 0, reach = 0; // reach: 0 쉼 → 1 비행선 위로 들어 올림 → 2 비행선에 닿음
    if (toHit < SWIPE.pre) {
      const t = SWIPE.pre - toHit;
      awake = smooth(t / 0.6);
      reach = t < 2.3 ? smooth((t - 0.6) / 1.7) : 1 + smooth((t - 2.3) / 0.3); // 천천히 들고, 마지막 0.3초에 툭
    } else if (since < SWIPE.post) {
      awake = 1 - smooth((since - 2.4) / 1.2);
      reach = 2 - 2 * smooth((since - 0.2) / 1.6);
    }
    if (awake <= 0 && reach <= 0) { // 평소: 웅크리고 존다
      paw.quaternion.identity(); pawLeg.scale.y = 1; pawBall.position.y = 0; pawBall.scale.setScalar(1);
      for (const [m, y] of giantEyes) m.scale.y = y;
      giant.parent.position.y = giantBaseY;
      return;
    }
    giant.parent.position.y = giantBaseY + 4 * awake;
    for (const [m, y] of giantEyes) m.scale.y = y * (1 + 2.2 * awake); // 눈을 반쯤 번쩍
    giantRig.head.rotation.x = -0.4 * awake;
    giantRig.head.rotation.y *= 1 - awake;
    // 비행선 윗등(맞는 곳)과 고양이 머리 오른쪽 위(들어 올린 곳)를 앞발이 붙은 몸 기준 좌표로
    const body = paw.parent;
    body.updateWorldMatrix(true, false);
    const s = airship.root.position;
    body.worldToLocal(pawHit.set(s.x + 5, s.y + 3, s.z - 2)); // 노란 비행기 윗날개를 위에서 툭 (앞발이 동체에 가리지 않게)
    body.worldToLocal(pawUp.set(s.x + 28, s.y + 12, s.z - 22)); // 머리 오른쪽 옆으로 들어야 머리에 가리지 않는다
    if (reach <= 1) pawAim.lerpVectors(pawRest, pawUp, reach);
    else pawAim.lerpVectors(pawUp, pawHit, reach - 1);
    pawDir.subVectors(pawAim, paw.position);
    const len = pawDir.length();
    paw.quaternion.setFromUnitVectors(DOWN, pawDir.normalize());
    const k = Math.max(1, (len - 0.12) / 0.42); // 만화처럼 앞발이 쭉 늘어난다
    pawLeg.scale.y = k;
    const big = 1 + 0.8 * Math.min(1, reach); // 멀리서도 앞발로 보이게 발끝을 키운다
    pawBall.scale.setScalar(big);
    pawBall.position.y = 0.42 * (big - k); // 발끝 공(도형이 -0.42에 있음)을 늘어난 다리 끝에 맞춘다
  }
  function updateCats(dt) {
    for (const c of loafCats) animateAnimal(c, 0, dt, time);
    animateAnimal(giant, 0, dt, time * 0.35); // 큰 고양이는 아주 느긋하게 숨 쉰다
    giantRig.head.rotation.y *= 0.4;
    if (!reduceMotion) giantSwipe();
  }

  // 주인공: 평안이 (늘 정문 앞에 서 있다)
  const HOME = { x: 0, z: GATE_Z + 4 };
  const player = makePyeongani();
  player.scale.setScalar(0.72);
  const ring = makeRing("#8DD3F0");
  ring.visible = false;
  player.add(ring);
  const goHome = () => { player.position.set(HOME.x, 0, HOME.z); player.rotation.y = 0; };
  goHome();
  scene.add(player);

  // ---------- 양평환경선과 선착장 ----------
  const ferry = makeFerry();
  scene.add(ferry.root);
  const pathPt = (t, v = new THREE.Vector3()) => v.set(PA * Math.cos(t), 0, PB * Math.sin(t));
  const pathN = (t) => { const x = Math.cos(t) / PA, z = Math.sin(t) / PB, l = Math.hypot(x, z); return new THREE.Vector3(x / l, 0, z / l); };
  const pathSpeed = (t) => Math.hypot(PA * Math.sin(t), PB * Math.cos(t)); // |dP/dt|
  const wrapPi = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
  const T_IDLE = -1.1; // 평소 자리: 호수 건너편 (첫 화면에서 전광판·제목에 가리지 않는다)
  // 집마다: 배 옆문이 닿는 곳(dock), 평안이가 서는 곳(stand: 도로 바깥 가장자리, 오솔길 입구)
  const docks = spots.map((sp) => {
    const n = pathN(sp.t), d = pathPt(sp.t);
    const q = shade(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.42, 3.0), mats.door));
    q.position.copy(d).addScaledVector(n, FERRY.hullX + FERRY.gangOut + 1.2).setY(FERRY.quayY - 0.21);
    q.rotation.y = Math.atan2(n.x, n.z);
    scene.add(q);
    for (const s of [-1, 1]) {
      const b = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6), mats.post));
      b.position.copy(q.position).addScaledVector(new THREE.Vector3(n.z, 0, -n.x), s * 1.6).addScaledVector(n, -1.2).setY(0.6);
      scene.add(b);
    }
    const stand = new THREE.Vector3(sp.rx + sp.n.x * (ROAD_W / 2 + 0.7), 0, sp.rz + sp.n.y * (ROAD_W / 2 + 0.7));
    return { t: sp.t, n, stand, quay: q.position.clone().setY(0) };
  });

  // ---------- 낮/밤 ----------
  const THEMES = {
    day: { sky: "#cfe0e3", fog: "#dde6df", ground: "#b8c98f", bank: "#dacfae", water: "#5f9fc0", road: "#d8c8a0", hill: "#93ad7c", mount: "#a8bea6",
      pine: "#5b8a53", round: "#7aa35e", hemi: ["#ffffff", "#b5a585", 1.2], sun: ["#fff1d6", 2.4], win: "#40505f", winI: 0, bulbI: 0, cloud: "#ffffff", stars: false, exp: 1.0, neon: 0 },
    night: { sky: "#0c1322", fog: "#0f1828", ground: "#2c3d30", bank: "#45443b", water: "#24476b", road: "#57503f", hill: "#25362b", mount: "#18222f",
      pine: "#1e3a28", round: "#29472f", hemi: ["#8a9ce0", "#2b2a22", 1.35], sun: ["#b8c6ff", 1.4], win: "#ffd27e", winI: 2.4, bulbI: 3, cloud: "#36405a", stars: true, exp: 1.25, neon: 40 },
  };
  function applyTheme(dark) {
    night = dark;
    const t = dark ? THEMES.night : THEMES.day;
    scene.background.set(t.sky);
    scene.fog.color.set(t.fog);
    for (const k of ["ground", "bank", "road", "hill", "mount", "pine", "round", "cloud"]) mats[k].color.set(t[k]);
    for (const m of ridgeMats) m.color.set(t.mount).lerp(new THREE.Color(t.fog), 0.35);
    water.color.set(t.water);
    hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2];
    sun.color.set(t.sun[0]); sun.intensity = t.sun[1];
    mats.win.color.set(t.win); mats.win.emissiveIntensity = t.winI;
    mats.bulb.emissiveIntensity = t.bulbI;
    boardLight.intensity = t.neon;
    stars.visible = t.stars;
    ferry.setNight(dark);
    airship.setNight(dark);
    airship2.setNight(dark);
    airshow.setNight(dark);
    renderer.toneMappingExposure = t.exp;
  }
  // 야간 모드: 위쪽 🌙/☀️ 단추로 고른 값(html data-theme)이 있으면 그것, 없으면 시스템 설정
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : darkQuery.matches; };
  applyTheme(isDark());
  darkQuery.addEventListener("change", () => applyTheme(isDark()));
  addEventListener("themechange", () => applyTheme(isDark()));

  // ---------- 카메라 경로: 정문 → 타원 한 바퀴 ----------
  // 집마다 호수 위에서 선착장·평안이·집을 함께 내려다본다 (배 투어와 스크롤 투어가 같은 시점)
  const stopCam = (i) => {
    const d = docks[i], sp = spots[i];
    const tx = -Math.sin(sp.t), tz = Math.cos(sp.t); // 진행 방향(시계 반대) 접선
    const mid = pathPt(d.t).addScaledVector(d.n, FERRY.hullX).add(d.stand).multiplyScalar(0.5);
    return {
      pos: new THREE.Vector3(mid.x - d.n.x * 34 + tx * 8, 23, mid.z - d.n.z * 34 + tz * 8),
      look: new THREE.Vector3(mid.x + d.n.x * 3, 2, mid.z + d.n.z * 3),
    };
  };
  const stops = [{ pos: new THREE.Vector3(10, 26, 112), look: new THREE.Vector3(6, 3, 34) }];
  spots.forEach((sp, i) => stops.push(stopCam(i)));

  const progress = () => {
    const total = tour.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -tour.getBoundingClientRect().top / Math.max(1, total)));
  };
  // 건물 앞에서 잠시 머물도록: 구간 가운데에서만 움직임
  const ease = (f) => { const a = Math.min(1, Math.max(0, (f - 0.2) / 0.6)); return a * a * (3 - 2 * a); };

  // ---------- 안내 카드 ----------
  // 휴대폰과 배를 모는 중에는 제목만 먼저 보이고, 제목을 누르면 설명이 펼쳐진다
  const narrowQ = matchMedia("(max-width: 760px)");
  let shown = -1;
  function showCard(k) {
    if (k === shown) return;
    shown = k;
    if (k < 1) { card.classList.remove("on"); return; }
    const p = P[k - 1];
    const fold = (D.on && !D.auto) || narrowQ.matches;
    card.style.setProperty("--c", p.retired ? "#8d877b" : catColor(p.cat));
    card.classList.toggle("folded", fold);
    card.innerHTML = `
      <div class="tc-top"><span class="tc-num">${p.num}</span><span class="tc-tag">${esc([p.label, p.catLabel, p.lang, p.retired ? "운영 중지" : p.url ? "Live" : ""].filter(Boolean).join(" · "))}</span></div>
      <h3><button class="tc-toggle" type="button" aria-expanded="${!fold}"><span class="tc-title">${esc(p.title)}</span>${p.ko ? `<small>${esc(p.ko)}</small>` : ""}</button></h3>
      <div class="tc-body">
        <p>${esc(p.desc)}</p>
        <div class="tc-links">
          ${p.url ? `<a class="cta" href="${esc(p.url)}" target="_blank" rel="noopener">열기 ↗</a>` : ""}
          <a class="cta ghost" href="#${esc(p.repo)}">자세히 보기</a>
        </div>
      </div>`;
    card.classList.remove("on");
    void card.offsetWidth;
    card.classList.add("on");
  }

  // ---------- 자동 투어: 양평환경선을 타고 집에서 집으로 ----------
  // 단계: sail(배 이동) → open(발판 내림) → off(내려서 걷기) → stand(집 앞) → on(다시 타기) → close(발판 올림) → sail …
  // Page Down / Page Up(또는 다음·이전 단추)을 눌러야 다음 집으로 간다.
  const html = document.documentElement;
  const ferryUi = tour.querySelector(".ferry-ui");
  const F = {
    on: false, phase: "idle", goal: 0, dest: 0,
    t: T_IDLE, h: 0, sail: null, walk: null, gang: 0, gangWant: 0, side: 1, speed: 0, startY: 0,
  };
  {
    const dir = Math.sign(wrapPi(docks[0].t - T_IDLE)) || 1; // 01번 집 쪽을 보고 떠 있다
    F.h = Math.atan2(-PA * Math.sin(T_IDLE) * dir, PB * Math.cos(T_IDLE) * dir);
  }
  F.off = new THREE.Vector3(); // 직접 몰다 내린 자리에서 항로로 돌아가는 차이 (점점 줄어든다)
  // 걷기 중 배 몰기: call(배 부르기) → open → board(타기) → cast(발판 올림) → drive → park(대기) → land → off(내리기)
  const D = { on: false, auto: false, viewOff: 0, hold: 0, phase: "", dock: -1, ref: 0, near: -1, canBoard: -1, parkedAt: -1, v: 0, free: false, pos: new THREE.Vector3(), park: null, walk: null };
  const ferryPos = new THREE.Vector3(), lastFerryPos = new THREE.Vector3();
  pathPt(F.t, lastFerryPos);

  function sailToT(target, slow = false) {
    const from = F.t, diff = target - from;
    D.parkedAt = -1;
    const arc = Math.abs(diff) * pathSpeed(from + diff / 2);
    F.sail = { from, to: target, u: 0, dur: reduceMotion ? 0 : slow ? 1.5 + arc / 9 : 0.8 + arc / 34 };
  }
  // 옆문(배 뒤쪽)이 선착장에 닿도록, 배 가운데는 진행 방향으로 standZ만큼 더 간다
  function sailToDock(i) {
    const td = docks[i].t, diff = wrapPi(td - F.t), sgn = diff < 0 ? -1 : 1;
    sailToT(F.t + diff + (sgn * -FERRY.standZ) / pathSpeed(td));
    F.dest = i;
    F.phase = "sail";
  }
  const local = (x, y, z) => ferry.root.localToWorld(new THREE.Vector3(x, y, z));
  function deckPath(i) { // 갑판 → 옆문 → 발판 끝 → 집 앞
    ferry.root.updateMatrixWorld(true);
    const s = F.side, z = FERRY.standZ;
    return [
      local(0, FERRY.deckY, z),
      local(s * FERRY.gateX, FERRY.deckY, z),
      local(s * (FERRY.hullX + FERRY.gangOut), FERRY.quayY, z),
      docks[i].stand.clone(),
    ];
  }
  const walkOf = (pts) => {
    const segs = [];
    let len = 0;
    for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); segs.push(l); len += l; }
    return { pts, segs, len, d: 0 };
  };
  function walkAt(w) {
    let d = w.d;
    for (let i = 0; i < w.segs.length; i++) {
      if (d <= w.segs[i] || i === w.segs.length - 1) {
        const f = w.segs[i] ? Math.min(1, d / w.segs[i]) : 1;
        return { p: w.pts[i].clone().lerp(w.pts[i + 1], f), a: w.pts[i], b: w.pts[i + 1], i };
      }
      d -= w.segs[i];
    }
  }
  // 걷던 길을 거꾸로 (내리다가 / 타다가 마음을 바꿨을 때)
  function reverseWalk(w) {
    const at = walkAt(w);
    return walkOf([at.p, ...w.pts.slice(0, at.i + 1).reverse()]);
  }
  const onDeck = () => {
    ferry.root.updateMatrixWorld(true);
    player.position.copy(local(0, FERRY.deckY, FERRY.standZ));
    player.rotation.y = F.h;
  };

  function startFerry() {
    if (walking) exitWalk();
    F.on = true;
    F.goal = 0;
    F.startY = scrollY;
    html.classList.add("ferrying");
    autoBtn?.setAttribute("aria-pressed", "true");
    F.gangWant = 0;
    F.gang = 0;
    F.walk = null;
    ring.visible = false;
    shown = -1;
    onDeck();
    sailToDock(0);
    ferryUi?.querySelector(".fr-next")?.focus({ preventScroll: true });
  }
  function exitFerry(syncScroll = true) {
    if (!F.on) return;
    F.on = false;
    html.classList.remove("ferrying");
    autoBtn?.setAttribute("aria-pressed", "false");
    goHome();
    F.walk = null;
    F.gangWant = 0;
    F.phase = "idle";
    F.sail = null;
    const k = F.dest + 1;
    if (syncScroll) {
      const total = tour.offsetHeight - innerHeight;
      scrollTo({ top: tour.offsetTop + (total * k) / N, behavior: "instant" });
    }
    cur = k;
    shown = -1;
    blend = 0;
  }
  const stepFerry = (d) => { if (F.on) F.goal = clamp(F.goal + d, 0, N - 1); };
  autoBtn?.addEventListener("click", (e) => { e.stopPropagation(); F.on ? exitFerry() : startFerry(); });
  ferryUi?.querySelector(".fr-next")?.addEventListener("click", () => stepFerry(1));
  ferryUi?.querySelector(".fr-prev")?.addEventListener("click", () => stepFerry(-1));
  ferryUi?.querySelector(".fr-exit")?.addEventListener("click", () => exitFerry());
  addEventListener("keydown", (e) => {
    if (!F.on || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "PageDown") { e.preventDefault(); stepFerry(1); }
    else if (e.code === "PageUp") { e.preventDefault(); stepFerry(-1); }
    else if (e.code === "Escape") exitFerry();
  });
  // 투어 중에 사용자가 직접 스크롤하면 투어를 끝내고 스크롤을 따른다
  addEventListener("scroll", () => { if (F.on && Math.abs(scrollY - F.startY) > 60) exitFerry(false); }, { passive: true });

  // 배와 평안이 움직이기. 지금 보여 줄 카드 번호(0이면 없음)를 돌려준다.
  function updateFerry(dt) {
    // 배
    if (D.free) {
      ferryPos.copy(D.pos);
    } else {
    if (F.sail) {
      const s = F.sail;
      s.u = s.dur ? Math.min(1, s.u + dt / s.dur) : 1;
      const e = s.u * s.u * (3 - 2 * s.u);
      F.t = s.from + (s.to - s.from) * e;
      const dir = Math.sign(s.to - s.from) || 1;
      const want = Math.atan2(-PA * Math.sin(F.t) * dir, PB * Math.cos(F.t) * dir);
      F.h = reduceMotion ? want : lerpAngle(F.h, want, Math.min(1, dt * 5));
      if (s.u >= 1) F.sail = null;
    } else if (!F.on && !walking && F.gang < 0.02 && Math.abs(wrapPi(T_IDLE - F.t)) > 0.002) {
      sailToT(F.t + wrapPi(T_IDLE - F.t), true); // 투어·걷기가 끝나면 천천히 제자리로
    }
    pathPt(F.t, ferryPos).add(F.off);
    F.off.multiplyScalar(Math.exp(-dt * 0.9));
    }
    F.speed = dt > 0 ? ferryPos.distanceTo(lastFerryPos) / dt : 0;
    lastFerryPos.copy(ferryPos);
    ferry.root.position.copy(ferryPos);
    ferry.root.rotation.y = F.h;
    ferry.update(time, F.speed);
    F.gang += (F.gangWant - F.gang) * (reduceMotion ? 1 : Math.min(1, dt * 7));
    if (Math.abs(F.gangWant - F.gang) < 0.01) F.gang = F.gangWant;
    ferry.setGang(F.side, F.gang);
    if (!F.on) return 0;

    // 평안이
    const hurry = F.goal !== F.dest ? 2.2 : 1;
    let pSpd = 0;
    const walkStep = () => {
      const v = (F.phase === "off" ? 7 : 9) * hurry;
      F.walk.d = reduceMotion ? F.walk.len : Math.min(F.walk.len, F.walk.d + v * dt);
      const at = walkAt(F.walk);
      player.position.copy(at.p);
      const dx = at.b.x - at.a.x, dz = at.b.z - at.a.z;
      if (dx * dx + dz * dz > 1e-4) player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
      pSpd = v;
      return F.walk.d >= F.walk.len;
    };
    switch (F.phase) {
      case "sail":
        onDeck();
        if (F.goal !== F.dest) sailToDock(F.goal); // 가는 중에 목적지가 바뀜
        else if (!F.sail) {
          // 선착장 쪽 옆문을 고른다
          const n = docks[F.dest].n;
          F.side = Math.cos(F.h) * n.x - Math.sin(F.h) * n.z >= 0 ? 1 : -1;
          F.gangWant = 1;
          F.phase = "open";
        }
        break;
      case "open":
        onDeck();
        if (F.gang > 0.97) { F.walk = walkOf(deckPath(F.dest)); F.phase = "off"; }
        break;
      case "off":
        if (F.goal !== F.dest && F.walk.d < F.walk.len * 0.5) { F.walk = reverseWalk(F.walk); F.phase = "on"; break; }
        if (walkStep()) { F.walk = null; F.phase = "stand"; }
        break;
      case "stand": {
        // 집 앞에서 카메라 쪽으로 돌아선다
        const a = Math.atan2(camera.position.x - player.position.x, camera.position.z - player.position.z);
        player.rotation.y = lerpAngle(player.rotation.y, a, Math.min(1, dt * 4));
        if (F.goal !== F.dest) { F.walk = walkOf(deckPath(F.dest).reverse()); F.phase = "on"; }
        break;
      }
      case "on":
        if (F.goal === F.dest && F.walk.d < F.walk.len * 0.5) { F.walk = reverseWalk(F.walk); F.phase = "off"; break; }
        if (walkStep()) { F.walk = null; F.gangWant = 0; F.phase = "close"; }
        break;
      case "close":
        onDeck();
        if (F.goal === F.dest) { F.gangWant = 1; F.phase = "open"; } // 마음을 바꿔 다시 내림
        else if (F.gang < 0.03) sailToDock(F.goal);
        break;
    }
    animatePerson(player, pSpd, dt, time);
    return F.phase === "off" || F.phase === "stand" ? F.dest + 1 : 0;
  }
  // 투어 중 카메라: 배가 가는 동안엔 배를 따라가고, 닿으면 그 집 시점으로
  function ferryCamera() {
    if (F.phase === "sail" || F.phase === "close") {
      const n = pathN(F.t);
      pos.copy(ferryPos).addScaledVector(n, -40).setY(27);
      look.copy(ferryPos).addScaledVector(n, 7).setY(1.5);
    } else {
      const c = stops[F.dest + 1];
      pos.copy(c.pos);
      look.copy(c.look);
    }
  }

  // ---------- 직접 걷기 ----------
  const walkExit = tour.querySelector(".walk-exit");
  const joy = tour.querySelector(".joy");
  const joyKnob = joy?.querySelector("i");
  const bubble = tour.querySelector(".npc-bubble");
  const touchQ = matchMedia("(pointer: coarse), (max-width: 760px)");
  let walking = false, yaw = 0, pitch = 0.42, camDist = 15, pSpeed = 0, blend = 1, talking = null;
  const keys = new Set();
  const joyV = { x: 0, y: 0 };
  const pv = new THREE.Vector3(0, 0, 1);

  function enterWalk() {
    if (walking) return;
    exitFerry(false);
    walking = true;
    html.classList.add("walking");
    // 늘 정문에서 출발: 평안이 등 뒤에서 마을 안쪽(-z)을 바라본다
    goHome();
    player.rotation.y = Math.PI;
    yaw = 0;
    pitch = 0.42; pSpeed = 0;
    ring.visible = true;
    shown = -1;
    shift = 0;
    walkExit?.focus({ preventScroll: true });
  }
  function exitWalk() {
    if (!walking) return;
    if (D.on) {
      if (D.free) { // 호수 한가운데서 끝내면 가까운 항로로 천천히 돌아간다
        F.t = Math.atan2(D.pos.z / PB, D.pos.x / PA);
        F.off.copy(D.pos).sub(pathPt(F.t));
        D.free = false;
      }
      endDrive();
      F.gangWant = 0;
    }
    walking = false;
    html.classList.remove("walking");
    keys.clear();
    joyV.x = joyV.y = 0;
    if (joyKnob) joyKnob.style.transform = "";
    ring.visible = false;
    goHome();
    bubble?.classList.remove("on");
    talking = null;
    shown = -1;
    blend = 0;
  }
  tour.querySelectorAll(".walk-btn").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); enterWalk(); }));
  walkExit?.addEventListener("click", exitWalk);
  // 걷는 중 카드의 "자세히 보기"는 걷기를 끝내고 목록으로
  card.addEventListener("click", (e) => {
    const tg = e.target.closest(".tc-toggle");
    if (tg) {
      const folded = card.classList.toggle("folded");
      tg.setAttribute("aria-expanded", String(!folded));
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (!a || !(walking || F.on)) return;
    e.preventDefault();
    if (walking) exitWalk(); else exitFerry(false);
    const repo = decodeURIComponent(a.getAttribute("href").slice(1));
    requestAnimationFrame(() => { if (!window.openProject?.(repo)) location.hash = repo; });
  });

  const MOVE = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space"]);
  addEventListener("keydown", (e) => {
    if (!walking) return;
    if (e.code === "Escape") return exitWalk();
    if (e.code === "KeyE" && !e.repeat) { boardOrLand(); e.preventDefault(); return; }
    if (MOVE.has(e.code)) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());

  // 양평환경선을 누르면 운항 예정 안내를 3초 보여 준다
  const ferryToast = document.createElement("div");
  ferryToast.className = "ferry-toast";
  ferryToast.setAttribute("role", "status");
  (tour.querySelector(".tour-stage") || tour).append(ferryToast);
  let toastTimer = 0;
  function showFerryToast() {
    ferryToast.textContent = "‘양평 환경교육선’은 2027년 말 시범 운영을 거쳐 2028년 3월 정식 운항(개통)할 예정입니다";
    ferryToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ferryToast.classList.remove("show"), 3000);
  }
  const ray = new THREE.Raycaster(), rayP = new THREE.Vector2();
  function hitFerry(e) {
    const r = canvas.getBoundingClientRect();
    rayP.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(rayP, camera);
    return ray.intersectObject(ferry.root, true).length > 0;
  }
  let press = null, hoverAt = 0;
  canvas.addEventListener("pointerdown", (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener("pointerup", (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 600 && hitFerry(e)) showFerryToast();
    press = null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || performance.now() - hoverAt < 120) return;
    hoverAt = performance.now();
    canvas.style.cursor = hitFerry(e) ? "pointer" : "";
  });

  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (!walking) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    yaw -= (e.clientX - drag.x) * 0.006;
    pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, 0.12, 1.25);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const endDrag = () => (drag = null);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("wheel", (e) => {
    if (!walking) return;
    e.preventDefault();
    camDist = clamp(camDist + e.deltaY * 0.012, 7, 32);
  }, { passive: false });

  if (joy && joyKnob) {
    let jid = null;
    const R = 46;
    const setJoy = (e) => {
      const r = joy.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      joyV.x = dx / R; joyV.y = dy / R;
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    joy.addEventListener("pointerdown", (e) => { jid = e.pointerId; try { joy.setPointerCapture(jid); } catch {} setJoy(e); e.stopPropagation(); });
    joy.addEventListener("pointermove", (e) => { if (e.pointerId === jid) setJoy(e); });
    const end = () => { jid = null; joyV.x = joyV.y = 0; joyKnob.style.transform = ""; };
    joy.addEventListener("pointerup", end);
    joy.addEventListener("pointercancel", end);
  }

  // 플레이어 이동·카메라. 가장 가까운 건물 번호(k, 없으면 0)를 돌려준다.
  function updatePlayer(dt) {
    let ix = joyV.x, iy = -joyV.y;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    const l = Math.hypot(ix, iy);
    if (l > 1) { ix /= l; iy /= l; }
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight") || Math.hypot(joyV.x, joyV.y) > 0.95;
    const want = Math.min(1, Math.hypot(ix, iy)) * (run ? 14 : 7.5);
    pSpeed += (want - pSpeed) * Math.min(1, dt * 10);
    if (want > 0.05) {
      const mx = -Math.sin(yaw) * iy + Math.cos(yaw) * ix;
      const mz = -Math.cos(yaw) * iy - Math.sin(yaw) * ix;
      const ml = Math.hypot(mx, mz) || 1;
      pv.set(mx / ml, 0, mz / ml);
      player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(pv.x, pv.z), Math.min(1, dt * 12));
    }
    const p = player.position, step = pSpeed * dt;
    if (step > 0.0001 && !tryMove(p, pv.x, pv.z, step)) pSpeed *= 0.4;
    animatePerson(player, pSpeed, dt, time);

    const hd = Math.cos(pitch) * camDist, vd = Math.sin(pitch) * camDist + 1.2;
    pos.set(p.x + Math.sin(yaw) * hd, p.y + vd, p.z + Math.cos(yaw) * hd);
    look.set(p.x, p.y + 1.7, p.z);
    camera.position.lerp(pos, Math.min(1, dt * 7));
    lookCur.lerp(look, Math.min(1, dt * 10));
    camera.lookAt(lookCur);

    // 선착장 앞이면 「배 타기」
    let bq = -1, bb = 6 * 6;
    docks.forEach((d, i) => { const dd = (d.quay.x - p.x) ** 2 + (d.quay.z - p.z) ** 2; if (dd < bb) { bb = dd; bq = i; } });
    D.canBoard = bq;
    boardBtn?.classList.toggle("show", bq >= 0);

    let best = -1, bd = 11 * 11;
    spots.forEach((sp, i) => {
      const d = (sp.x - p.x) ** 2 + (sp.z - p.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best + 1;
  }

  // ---------- 걷다가 배 타고 몰기 ----------
  const boardBtn = tour.querySelector(".board-btn");
  const landBtn = tour.querySelector(".land-btn");
  const landTxt = landBtn?.querySelector("span");
  let landNear = null;
  // 조이스틱 둘레 방향 표시: 마지막에 들른(탄) 선착장 기준 이전·다음 저장소가 화면에서 어느 쪽인지
  const dirHint = tour.querySelector(".dir-hint");
  const dhEls = dirHint ? [
    { tri: dirHint.querySelector(".dh-prev"), lab: dirHint.querySelector(".dhl-prev"), step: -1, word: "이전", key: -2, w: 0 },
    { tri: dirHint.querySelector(".dh-next"), lab: dirHint.querySelector(".dhl-next"), step: 1, word: "다음", key: -2, w: 0 },
  ] : [];
  function updateDirHint(on) {
    if (!dirHint) return;
    dirHint.classList.toggle("show", on);
    if (!on) return;
    const camF = Math.atan2(lookCur.x - camera.position.x, lookCur.z - camera.position.z); // 화면 위쪽이 가리키는 방향
    dhEls.forEach((h) => {
      const j = D.ref + h.step;
      const off = j < 0 || j >= docks.length;
      h.tri.hidden = h.lab.hidden = off;
      if (off) return;
      if (h.key !== j) {
        h.key = j;
        const c = P[j].retired ? "#8d877b" : catColor(P[j].cat);
        h.tri.style.setProperty("--c", c);
        h.lab.style.setProperty("--c", c);
        h.lab.innerHTML = `<i class="tri"></i>${h.word} ${esc(P[j].num)} ${esc(P[j].title)}`;
      }
      const q = pathPt(docks[j].t);
      const a = -wrapPi(Math.atan2(q.x - ferryPos.x, q.z - ferryPos.z) - camF); // 화면에서 시계 방향 각도
      h.tri.style.setProperty("--a", `${(a * 180) / Math.PI}deg`);
    });
  }
  function startBoard(i) {
    D.on = true;
    D.dock = i;
    D.ref = i;
    D.v = 0;
    D.walk = null;
    html.classList.add("driving");
    boardBtn?.classList.remove("show");
    pSpeed = 0;
    shown = -1;
    if (D.parkedAt === i && !F.sail) { F.gangWant = 1; D.phase = "open"; } // 배가 이미 여기 서 있다
    else { sailToDock(i); D.phase = "call"; }
  }
  function startPark(i) {
    const d = docks[i];
    const T = new THREE.Vector3(-PA * Math.sin(d.t), 0, PB * Math.cos(d.t)).normalize();
    const sgn = Math.sin(F.h) * T.x + Math.cos(F.h) * T.z >= 0 ? 1 : -1; // 지금 바라보는 쪽으로 대기
    const t = d.t + (sgn * -FERRY.standZ) / pathSpeed(d.t);
    const p1 = pathPt(t);
    D.park = { auto: D.auto, p0: D.pos.clone(), p1, h0: F.h, h1: Math.atan2(T.x * sgn, T.z * sgn), t, u: 0, dur: reduceMotion ? 0 : 0.6 + D.pos.distanceTo(p1) / 12 };
    D.v = 0;
    D.dock = i;
    D.phase = "park";
    landBtn?.classList.remove("show");
  }
  function endDrive() {
    D.on = false;
    D.free = false;
    D.phase = "";
    D.walk = null;
    html.classList.remove("driving");
    setAuto(false);
    updateDirHint(false);
    landBtn?.classList.remove("show");
    shown = -1;
  }
  // 내리기: 선착장 옆이면 바로 대고, 호수 한가운데면 가장 가까운 선착장까지 저절로 가서 내린다
  const dockGate = (i) => pathPt(docks[i].t).addScaledVector(docks[i].n, FERRY.hullX);
  function boardOrLand() {
    if (!walking) return;
    if (!D.on && D.canBoard >= 0) startBoard(D.canBoard);
    else if (D.on && D.phase === "hold") { setAuto(false); D.free = false; F.gangWant = 1; D.phase = "land"; }
    else if (D.on && D.phase === "drive") {
      if (D.near >= 0) { startPark(D.near); return; }
      let best = 0, bd = Infinity;
      docks.forEach((_, i) => { const q = dockGate(i), dd = (q.x - D.pos.x) ** 2 + (q.z - D.pos.z) ** 2; if (dd < bd) { bd = dd; best = i; } });
      D.dock = best;
      D.phase = "cruise";
      landBtn?.classList.remove("show");
    }
  }
  // 자동 주행: (안 탔으면 가까운 선착장에서 타는 것부터) 다음 집으로 곧장 가서 3초 보여 주고, 끝 집 다음엔 처음으로 돈다
  const pilotBtn = tour.querySelector(".auto-btn");
  function setAuto(on) {
    D.auto = on;
    D.viewOff = 0;
    html.classList.toggle("autopilot", on);
    if (pilotBtn) { pilotBtn.setAttribute("aria-pressed", String(on)); pilotBtn.textContent = on ? "■ 자동 주행 멈추기" : "🧭 자동 주행"; }
    if (!on && D.phase === "cruise") D.phase = "drive";
    if (!on && D.phase === "hold") { D.free = true; D.pos.copy(ferryPos); D.v = 0; D.phase = "drive"; }
    shown = -1;
  }
  function autoNext() {
    D.dock = (D.dock + 1) % docks.length;
    D.free = true; D.pos.copy(ferryPos); D.v = 0;
    D.phase = "cruise";
    shown = -1;
  }
  function toggleAuto() {
    if (!walking) return;
    if (D.auto) { setAuto(false); return; }
    setAuto(true);
    if (D.on) {
      if (D.phase === "drive") { D.dock = D.near >= 0 ? D.near : D.ref; autoNext(); }
      return; // 타는 중(call·open·board·cast)이면 다 탄 뒤에 출발한다
    }
    // 걷는 중: 가장 가까운 선착장 앞에서 배를 타는 것부터 시작
    let best = D.canBoard;
    if (best < 0) {
      let bd = Infinity;
      docks.forEach((d, i) => { const dd = (d.stand.x - player.position.x) ** 2 + (d.stand.z - player.position.z) ** 2; if (dd < bd) { bd = dd; best = i; } });
      player.position.set(docks[best].stand.x, 0, docks[best].stand.z);
    }
    startBoard(best);
  }
  pilotBtn?.addEventListener("click", toggleAuto);
  function cruiseBoat(dt) {
    // 「가서 내리기」로 가는 중에 조종하면 다시 직접 몬다 (자동 주행 중에는 조종 입력이 시점만 돌린다)
    if (!D.auto && (Math.hypot(joyV.x, joyV.y) > 0.25 || ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].some((k) => keys.has(k)))) { D.phase = "drive"; return; }
    const q = dockGate(D.dock);
    let tx = q.x, tz = q.z;
    // 섬이 가로막으면 섬 옆을 돌아가는 점을 먼저 겨눈다
    const ax = tx - D.pos.x, az = tz - D.pos.z, L = Math.hypot(ax, az) || 1;
    const cx = TREE_X - D.pos.x, cz = TREE_Z - D.pos.z, along = (cx * ax + cz * az) / L;
    const side = (ax * cz - az * cx) / L; // 섬 가운데가 항로에서 떨어진 거리(부호 포함)
    if (along > 0 && along < L && Math.abs(side) < 16) {
      const s = side >= 0 ? -1 : 1, px = -az / L, pz = ax / L;
      tx = TREE_X + px * s * 20; tz = TREE_Z + pz * s * 20;
    }
    const want = Math.atan2(tx - D.pos.x, tz - D.pos.z);
    F.h += clamp(wrapPi(want - F.h), -dt * 1.4, dt * 1.4);
    const goal = reduceMotion ? 40 : Math.abs(wrapPi(want - F.h)) > 1.2 ? 6 : 22;
    D.v += (goal - D.v) * Math.min(1, dt * 1.2);
    D.pos.x += Math.sin(F.h) * D.v * dt;
    D.pos.z += Math.cos(F.h) * D.v * dt;
    if (pushOut(D.pos, F.h)) D.v *= Math.exp(-dt * 2.5);
    if ((q.x - D.pos.x) ** 2 + (q.z - D.pos.z) ** 2 < 15 * 15) startPark(D.dock);
  }
  boardBtn?.addEventListener("click", boardOrLand);
  landBtn?.addEventListener("click", boardOrLand);
  const sideToward = (n) => (Math.cos(F.h) * n.x - Math.sin(F.h) * n.z >= 0 ? 1 : -1);

  // 배 모서리(앞·뒤·옆)가 물가를 넘거나 섬에 닿으면 안쪽으로 밀어낸다. 닿았으면 true.
  const HULL_PTS = [[9.4, 0], [-9, 0], [0, 3.4], [0, -3.4], [6, 3.3], [6, -3.3], [-8.5, 3.3], [-8.5, -3.3]];
  const SA = LAKE_A + 0.3, SB = LAKE_B + 0.3;
  function pushOut(p, h) {
    let hit = false;
    for (let it = 0; it < 4; it++) {
      const fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
      let px0 = 0, pz0 = 0, any = false;
      for (const [a, b] of HULL_PTS) {
        const x = p.x + fx * a + rx * b, z = p.z + fz * a + rz * b;
        const e = ell(x, z, SA, SB);
        if (e > 1) { // 물가 밖: 그 점에서 안쪽(법선 반대)으로
          const nx = x / (SA * SA), nz = z / (SB * SB), l = Math.hypot(nx, nz);
          const d = (e - 1) * Math.hypot(x, z) / e + 0.02;
          px0 = Math.abs(nx / l * d) > Math.abs(px0) ? -nx / l * d : px0;
          pz0 = Math.abs(nz / l * d) > Math.abs(pz0) ? -nz / l * d : pz0;
          any = true;
        }
        const dx = x - TREE_X, dz = z - TREE_Z, ei = ell(dx, dz, 9, 7.5);
        if (ei < 1) { // 섬 안: 섬 가운데에서 바깥으로
          const l = Math.hypot(dx, dz) || 1, d = (1 - ei) * l + 0.02;
          px0 += (dx / l) * d; pz0 += (dz / l) * d;
          any = true;
        }
      }
      if (!any) break;
      p.x += px0; p.z += pz0;
      hit = true;
    }
    return hit;
  }
  function driveBoat(dt) {
    let ix = joyV.x, iy = -joyV.y;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    ix = clamp(ix, -1, 1); iy = clamp(iy, -1, 1);
    const fast = keys.has("ShiftLeft") || keys.has("ShiftRight") || Math.hypot(joyV.x, joyV.y) > 0.95;
    const want = iy >= 0 ? iy * (fast ? 30 : 18) : iy * 7;
    D.v += (want - D.v) * Math.min(1, dt * (Math.abs(want) > Math.abs(D.v) ? 0.8 : 1.5));
    F.h -= ix * dt * (0.35 + 0.75 * Math.min(1, Math.abs(D.v) / 10)) * (D.v < -0.3 ? -1 : 1);
    D.pos.x += Math.sin(F.h) * D.v * dt;
    D.pos.z += Math.cos(F.h) * D.v * dt;
    if (pushOut(D.pos, F.h)) D.v *= Math.exp(-dt * 2.5); // 물가·섬을 따라 미끄러지며 느려진다
  }
  // 배 움직이기 (updateFerry 앞에)
  function driveStep(dt) {
    if (D.phase === "drive") driveBoat(dt);
    else if (D.phase === "cruise") cruiseBoat(dt);
    else if (D.phase === "park") {
      const a = D.park;
      a.u = a.dur ? Math.min(1, a.u + dt / a.dur) : 1;
      const e = a.u * a.u * (3 - 2 * a.u);
      D.pos.lerpVectors(a.p0, a.p1, e);
      F.h = a.h0 + wrapPi(a.h1 - a.h0) * e;
      if (a.u >= 1) {
        D.free = false;
        F.t = a.t; F.off.set(0, 0, 0); F.sail = null;
        F.side = sideToward(docks[D.dock].n);
        if (D.auto) { D.phase = "hold"; D.hold = reduceMotion ? 1.5 : 3; shown = -1; } // 3초 동안 그 집을 보여 준다
        else if (a.auto) { D.free = true; D.v = 0; D.phase = "drive"; } // 대는 중에 자동 주행을 멈췄으면 내리지 않고 직접 몬다
        else { F.gangWant = 1; D.phase = "land"; }
      }
    } else if (D.phase === "hold") {
      D.hold -= dt;
      if (D.hold <= 0) autoNext();
    } else if (D.phase === "call" && !F.sail) {
      F.side = sideToward(docks[D.dock].n);
      F.gangWant = 1;
      D.phase = "open";
    }
  }
  function walkAlong(w, v, dt) {
    w.d = reduceMotion ? w.len : Math.min(w.len, w.d + v * dt);
    const at = walkAt(w);
    player.position.copy(at.p);
    const dx = at.b.x - at.a.x, dz = at.b.z - at.a.z;
    if (dx * dx + dz * dz > 1e-4) player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
    return w.d >= w.len;
  }
  // 평안이·카메라·카드 (updateFerry 뒤에). 보여 줄 카드 번호를 돌려준다.
  function drivePost(dt) {
    const p = player.position;
    let pSpd = 0;
    switch (D.phase) {
      case "call": case "open":
        faceTo(player, ferryPos.x, ferryPos.z, Math.min(1, dt * 5));
        if (D.phase === "open" && F.gang > 0.97) {
          const dp = deckPath(D.dock);
          D.walk = walkOf([p.clone(), dp[2], dp[1], dp[0]]);
          D.phase = "board";
        }
        break;
      case "board":
        pSpd = 8;
        if (walkAlong(D.walk, pSpd, dt)) { D.walk = null; F.gangWant = 0; D.phase = "cast"; }
        break;
      case "cast":
        onDeck();
        if (F.gang < 0.03) { D.free = true; D.pos.copy(ferryPos); D.v = 0; D.phase = "drive"; shown = -1; if (D.auto) autoNext(); }
        break;
      case "drive": case "cruise": case "park": case "hold":
        onDeck();
        break;
      case "land":
        onDeck();
        if (F.gang > 0.97) { D.walk = walkOf(deckPath(D.dock)); D.phase = "off"; }
        break;
      case "off":
        pSpd = 7;
        if (walkAlong(D.walk, pSpd, dt)) { D.parkedAt = D.dock; F.gangWant = 0; endDrive(); }
        break;
    }
    animatePerson(player, pSpd, dt, time);

    // 카메라: 배 위에서는 배 뒤에서 따라가고(끌면 돌려 볼 수 있다), 걸을 때는 평안이를 따라간다
    const onBoat = D.phase === "cast" || D.phase === "drive" || D.phase === "cruise" || D.phase === "hold" || D.phase === "park" || D.phase === "land";
    // 휴대폰은 하늘에서 비스듬히 내려다본다: 호수가 넓게 보여 물가·선착장을 보며 몰기 쉽다
    const sky = onBoat && touchQ.matches;
    const tgt = onBoat ? ferryPos : p;
    const dist = sky ? clamp(camDist * 4, 48, 90) * (camera.aspect < 1 ? 1.9 : 1) : onBoat ? clamp(camDist * 2.4, 22, 70) : camDist;
    const pit = sky ? Math.max(pitch, 0.98) : pitch;
    if (D.auto) {
      // 자동 주행 중: 끌기·좌우 키·조이스틱으로 시점을 돌려도 배는 그대로 가고, 돌린 각도를 유지한다
      let ix = joyV.x;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
      D.viewOff = wrapPi(D.viewOff - clamp(ix, -1, 1) * dt * 1.6);
      let iy = -joyV.y;
      if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
      pitch = clamp(pitch + clamp(iy, -1, 1) * dt * 0.8, 0.12, 1.25);
      if (drag) D.viewOff = wrapPi(yaw - F.h - Math.PI);
      else yaw = lerpAngle(yaw, F.h + Math.PI + D.viewOff, Math.min(1, dt * (sky ? 1.1 : 1.6)));
    } else if (onBoat && !drag) yaw = lerpAngle(yaw, F.h + Math.PI, Math.min(1, dt * (sky ? 1.1 : 1.6)));
    const hd = Math.cos(pit) * dist, vd = Math.sin(pit) * dist + 1.2;
    const ahead = sky ? 16 : 0; // 배 앞쪽 물길이 화면에 더 들어오게
    pos.set(tgt.x + Math.sin(yaw) * hd, tgt.y + vd, tgt.z + Math.cos(yaw) * hd);
    look.set(tgt.x + Math.sin(F.h) * ahead * (onBoat ? 1 : 0), tgt.y + (onBoat ? 3 : 1.7), tgt.z + Math.cos(F.h) * ahead * (onBoat ? 1 : 0));
    camera.position.lerp(pos, Math.min(1, dt * 5));
    lookCur.lerp(look, Math.min(1, dt * 8));
    camera.lookAt(lookCur);

    // 몰고 다니다 선착장 가까이 오면 그 집 카드(제목만)와 「여기서 내리기」
    let near = -1;
    if (D.phase === "drive") {
      let bd = 16 * 16;
      docks.forEach((d, i) => {
        const q = pathPt(d.t).addScaledVector(d.n, FERRY.hullX);
        const dd = (q.x - ferryPos.x) ** 2 + (q.z - ferryPos.z) ** 2;
        if (dd < bd) { bd = dd; near = i; }
      });
    }
    D.near = near;
    landBtn?.classList.toggle("show", D.phase === "drive");
    if (landTxt && landNear !== near >= 0) { landNear = near >= 0; landTxt.textContent = landNear ? "⚓ 여기서 내리기" : touchQ.matches ? "⚓ 가서 내리기" : "⚓ 가까운 선착장에서 내리기"; }
    if (near >= 0) D.ref = near;
    updateDirHint(D.phase === "drive" || D.phase === "cruise" || D.phase === "hold" || (D.phase === "park" && D.auto));
    if (D.phase === "hold") D.ref = D.dock;
    return D.phase === "drive" ? near + 1 : D.dock + 1;
  }

  const headV = new THREE.Vector3();
  const faceTo = (g, x, z, k) => (g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(x - g.position.x, z - g.position.z), k));
  function updateNpcs(dt) {
    let talk = null, td = 4.5 * 4.5;
    if (walking) for (const g of npcs.concat(animals)) {
      const d = (g.position.x - player.position.x) ** 2 + (g.position.z - player.position.z) ** 2;
      if (d < td) { td = d; talk = g; }
    }
    const move = !reduceMotion || walking;
    for (const g of npcs) {
      const n = g.userData.npc;
      let speed = 0;
      if (g === talk) {
        faceTo(g, player.position.x, player.position.z, Math.min(1, dt * 6));
      } else if (n.pause > 0) {
        n.pause -= dt;
      } else if (move) {
        n.u += (n.dir * n.speed * dt) / 1.6;
        if (Math.random() < dt * (n.ride ? 0.015 : 0.04)) n.pause = 1 + Math.random() * 3;
        if (Math.random() < dt * 0.01) n.dir *= -1;
        speed = n.speed;
        const [x, z, a] = roadPoint(n.u);
        g.position.set(x + Math.cos(a) * n.lane, 0, z - Math.sin(a) * n.lane);
        g.rotation.y = lerpAngle(g.rotation.y, n.dir > 0 ? a : a + Math.PI, Math.min(1, dt * 8));
      }
      if (n.ride) animateRider(g, speed, dt, time);
      else animatePerson(g, speed, dt, time);
    }
    for (const g of animals) {
      const a = g.userData.npc, p = g.position;
      let want = 0;
      if (g === talk) {
        faceTo(g, player.position.x, player.position.z, Math.min(1, dt * 5));
      } else if (a.pause > 0) {
        a.pause -= dt;
      } else if (move) {
        const dx = a.target.x - p.x, dz = a.target.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.6) {
          const [lo, hi] = ANIMAL[a.kind].pause;
          a.pause = lo + Math.random() * (hi - lo);
          a.target = pickTarget(a, p);
        } else {
          want = a.speed;
          const ux = dx / d, uz = dz / d;
          faceTo(g, a.target.x, a.target.z, Math.min(1, dt * 5));
          if (tryMove(p, ux, uz, a.cur * dt)) a.stuck = 0;
          else if ((a.stuck += dt) > 0.8) { a.stuck = 0; a.target = pickTarget(a, p); }
        }
      }
      a.cur += (want - a.cur) * Math.min(1, dt * 6);
      animateAnimal(g, a.cur, dt, time);
    }
    if (!bubble) return;
    if (talk !== talking) {
      talking = talk;
      if (talk) bubble.textContent = talk.userData.npc.line;
      bubble.classList.toggle("on", !!talk);
    }
    if (talk) {
      headV.set(talk.position.x, talk.userData.headY * talk.scale.y, talk.position.z).project(camera);
      bubble.style.left = `${((headV.x + 1) / 2) * W}px`;
      bubble.style.top = `${((1 - headV.y) / 2) * H}px`;
    }
  }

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
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), lookCur = new THREE.Vector3();

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    time += reduceMotion ? 0 : dt;

    let k;
    if (walking && D.on) {
      driveStep(dt);
      updateFerry(dt);
      k = drivePost(dt);
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    } else if (walking) {
      updateFerry(dt);
      k = updatePlayer(dt);
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    } else if (F.on) {
      k = updateFerry(dt);
      ferryCamera();
      const far = camera.aspect < 0.8 ? 1.75 : camera.aspect < 1.2 ? 1.3 : 1;
      if (far !== 1) pos.sub(look).multiplyScalar(far).add(look);
      const a = reduceMotion ? 1 : 1 - Math.exp(-dt * 2.4);
      camera.position.lerp(pos, a);
      lookCur.lerp(look, reduceMotion ? 1 : 1 - Math.exp(-dt * 3));
      camera.lookAt(lookCur);
      const wantShift = W > 900 ? 0.17 : 0;
      shift += (wantShift - shift) * Math.min(1, dt * 6);
      if (shift > 0.001) camera.setViewOffset(W, H, -W * shift, 0, W, H);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      scrim.style.opacity = "0.45";
      tpLabel.textContent = `${P[F.dest].num} / ${String(N).padStart(2, "0")}`;
      tpBar.style.transform = `scaleX(${(F.dest + 1) / N})`;
    } else {
      // 평안이는 정문 앞에서 제자리 숨쉬기
      animatePerson(player, 0, dt, time);
      updateFerry(dt);
      const target = progress() * N;
      cur = reduceMotion ? target : cur + (target - cur) * Math.min(1, dt * 4.5);
      const i0 = Math.max(0, Math.min(Math.floor(cur), N - 1));
      const f = ease(Math.min(1, Math.max(0, cur - i0)));
      const a = stops[i0], b = stops[i0 + 1];
      pos.lerpVectors(a.pos, b.pos, f);
      look.lerpVectors(a.look, b.look, f);
      pos.y += Math.sin(Math.PI * f) * (i0 === 0 ? 10 : 6);
      const far = camera.aspect < 0.8 ? 1.75 : camera.aspect < 1.2 ? 1.3 : 1;
      if (far !== 1) pos.sub(look).multiplyScalar(far).add(look);
      pos.x += Math.sin(time * 0.25) * 0.8;
      pos.y += Math.sin(time * 0.33) * 0.3;
      // 걷기를 끝낸 직후에는 투어 시점으로 부드럽게 돌아온다
      blend = Math.min(1, blend + dt * 1.2);
      if (blend < 1) {
        camera.position.lerp(pos, Math.min(1, dt * 5));
        lookCur.lerp(look, Math.min(1, dt * 5));
      } else {
        camera.position.copy(pos);
        lookCur.copy(look);
      }
      camera.lookAt(lookCur);

      // 글이 왼쪽에 있으니 큰 화면에서는 장면을 오른쪽으로 민다
      // 세로 화면 첫 장면: 정문이 글과 버튼 아래로 오도록 장면을 아래로 민다
      const wantShift = W > 900 ? 0.17 : 0;
      shift += (wantShift - shift) * Math.min(1, dt * 6);
      const down = camera.aspect < 0.8 ? 0.2 * Math.max(0, 1 - cur) : 0;
      if (shift > 0.001 || down > 0.001) camera.setViewOffset(W, H, -W * shift, -H * down, W, H);
      else { camera.clearViewOffset(); }
      camera.updateProjectionMatrix();

      k = Math.round(cur);
      const heroK = Math.min(1, cur * 2.2);
      hero.style.opacity = String(1 - heroK);
      hero.style.transform = `translateY(${-heroK * 40}px)`;
      hero.style.visibility = heroK > 0.98 ? "hidden" : "visible";
      scrim.style.opacity = String(1 - Math.min(1, cur) * 0.55);
      hint.classList.toggle("off", cur > 0.12);
      tpLabel.textContent = k < 1 ? "정문" : `${P[k - 1].num} / ${String(N).padStart(2, "0")}`;
      tpBar.style.transform = `scaleX(${cur / N})`;
    }
    showCard(k);
    updateNpcs(dt);
    flowSign(time);
    updateAirship(dt);
    updateAirshow(dt);
    updateCats(dt);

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

    // 전광판: 글자가 흐르고 둘레 전구가 번갈아 깜빡인다
    if (!reduceMotion) {
      marqueeTex.offset.x = (marqueeTex.offset.x + dt * (2.4 / BOARD.w) * marqueeTex.repeat.x) % 1;
      const on = Math.floor(time * 4) % 2;
      neonBulbs[on].color.set("#ffe28a");
      neonBulbs[1 - on].color.set("#5a4a2a");
      headerMat.opacity = 0.88 + Math.sin(time * 9) * 0.06 + (Math.random() < 0.01 ? -0.4 : 0);
    }

    waterTex.offset.x += dt * 0.004;
    flags.forEach((fl, i) => (fl.rotation.y = Math.sin(time * 2.2 + i) * 0.35));
    clouds.forEach((c) => { c.position.x += dt * c.userData.v; if (c.position.x > 190) c.position.x = -190; });
    boats.forEach((bt) => {
      const u = bt.userData, th = u.off + time * u.v;
      bt.position.set(Math.cos(th) * u.ra, 0.3, Math.sin(th) * u.rb);
      bt.rotation.y = Math.atan2(-Math.sin(th) * u.ra, Math.cos(th) * u.rb);
    });

    renderer.render(scene, camera);
  }

  whenVisible(stage, (vis) => {
    if (vis && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!vis) running = false;
  });
  tour.classList.add("gl-ready");
}
