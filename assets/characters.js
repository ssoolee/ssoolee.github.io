// 로우폴리 마을 사람: 다리·팔이 엉덩이·어깨를 축으로 흔들리며 걷는다.
import * as THREE from "three";

const cache = new Map();
const mat = (color) => {
  if (!cache.has(color)) cache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true }));
  return cache.get(color);
};

const G = {
  leg: new THREE.BoxGeometry(0.3, 0.9, 0.32).translate(0, -0.45, 0),
  shoe: new THREE.BoxGeometry(0.32, 0.18, 0.44).translate(0, -0.9, 0.06),
  torso: new THREE.CylinderGeometry(0.42, 0.52, 1.05, 8),
  arm: new THREE.BoxGeometry(0.2, 0.82, 0.22).translate(0, -0.41, 0),
  hand: new THREE.SphereGeometry(0.13, 6, 5).translate(0, -0.86, 0),
  head: new THREE.SphereGeometry(0.44, 14, 10),
  hair: new THREE.SphereGeometry(0.47, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.1),
  bun: new THREE.SphereGeometry(0.2, 8, 6),
  eye: new THREE.SphereGeometry(0.055, 6, 4),
  cheek: new THREE.SphereGeometry(0.07, 6, 4),
  strawHat: new THREE.CylinderGeometry(0.85, 0.85, 0.06, 16),
  strawTop: new THREE.CylinderGeometry(0.38, 0.44, 0.32, 12),
  cap: new THREE.SphereGeometry(0.48, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.BoxGeometry(0.5, 0.06, 0.4),
  beanie: new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
  pom: new THREE.SphereGeometry(0.14, 8, 6),
  pack: new THREE.BoxGeometry(0.62, 0.72, 0.32),
  scarf: new THREE.TorusGeometry(0.4, 0.09, 6, 14),
  ring: new THREE.RingGeometry(0.75, 0.95, 32),
};

/**
 * @param {object} o
 * @param {string} o.shirt 윗옷 색
 * @param {string} o.pants 바지 색
 * @param {string} o.skin 피부 색
 * @param {string} o.hairColor 머리 색
 * @param {"none"|"straw"|"cap"|"beanie"|"bun"} [o.hat]
 * @param {string} [o.hatColor]
 * @param {boolean} [o.pack] 배낭
 * @param {string} [o.scarf] 목도리 색
 */
export function makePerson(o) {
  const g = new THREE.Group();
  const body = new THREE.Group(); // 걸을 때 위아래로 들썩이는 부분
  g.add(body);
  const add = (parent, geo, color, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.17, 0.98, 0);
  legR.position.set(0.17, 0.98, 0);
  for (const l of [legL, legR]) { add(l, G.leg, o.pants); add(l, G.shoe, "#3b3530"); body.add(l); }

  add(body, G.torso, o.shirt, 0, 1.5, 0);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.6, 1.95, 0);
  armR.position.set(0.6, 1.95, 0);
  for (const a of [armL, armR]) { add(a, G.arm, o.shirt); add(a, G.hand, o.skin); body.add(a); }
  armL.rotation.z = 0.08;
  armR.rotation.z = -0.08;

  const head = new THREE.Group();
  head.position.y = 2.48;
  body.add(head);
  add(head, G.head, o.skin);
  add(head, G.hair, o.hairColor, 0, 0.04, -0.02);
  add(head, G.eye, "#1d1c18", -0.15, 0.02, 0.4);
  add(head, G.eye, "#1d1c18", 0.15, 0.02, 0.4);
  add(head, G.cheek, "#f2a08a", -0.25, -0.1, 0.33);
  add(head, G.cheek, "#f2a08a", 0.25, -0.1, 0.33);
  const hc = o.hatColor || "#d9b56b";
  if (o.hat === "straw") { add(head, G.strawHat, hc, 0, 0.36, 0); add(head, G.strawTop, hc, 0, 0.52, 0); }
  else if (o.hat === "cap") { add(head, G.cap, hc, 0, 0.12, 0); add(head, G.brim, hc, 0, 0.16, 0.42); }
  else if (o.hat === "beanie") { add(head, G.beanie, hc, 0, 0.12, 0); add(head, G.pom, "#f5f1e8", 0, 0.6, 0); }
  else if (o.hat === "bun") add(head, G.bun, o.hairColor, 0, 0.42, -0.22);
  if (o.pack) add(body, G.pack, o.packColor || "#2f6b4f", 0, 1.55, -0.5);
  if (o.scarf) { const s = add(body, G.scarf, o.scarf, 0, 2.05, 0); s.rotation.x = Math.PI / 2; }

  g.userData.rig = { body, legL, legR, armL, armR, head, phase: Math.random() * 6 };
  return g;
}

// ---------- 평안이 (ypcs 저장소의 캐릭터 시트를 3D로 옮김) ----------
// 바뀌지 않는 네 가지: 말려 올라간 물결 머리 · 오른쪽 머리의 연꽃 · 모서리 없는 둥근 체형 · 몸을 가로지르는 이중 물결
const PY = { blue: "#8DD3F0", mint: "#A8DCD2", ivory: "#FCF3E3", pink: "#F5B3C3", navy: "#16344F", teal: "#2C5F5C" };

function dropletProfile() {
  const pts = [];
  const R = 1.15, cy = 1.15;
  for (let i = 0; i <= 24; i++) { // 아래쪽 둥근 부분
    const a = -Math.PI / 2 + (i / 24) * (Math.PI / 2 + 0.55);
    pts.push(new THREE.Vector2(Math.max(0.001, R * Math.cos(a)), cy + R * Math.sin(a)));
  }
  const [r1, y1] = [pts.at(-1).x, pts.at(-1).y];
  for (let i = 1; i <= 18; i++) { // 위로 갈수록 가늘어지는 물방울 끝
    const s = i / 18;
    pts.push(new THREE.Vector2(Math.max(0.1, r1 * Math.pow(1 - s, 1.25)), y1 + (3.0 - y1) * s));
  }
  pts.push(new THREE.Vector2(0.001, 3.02));
  return pts;
}

function pyeonganiTexture(pts) {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const n = pts.length - 1;
  // 높이 y → 텍스처 v, 그 높이의 반지름
  const at = (y) => {
    for (let i = 1; i <= n; i++) if (pts[i].y >= y) {
      const f = (y - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
      return { v: (i - 1 + f) / n, r: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f };
    }
    return { v: 1, r: 0.1 };
  };
  const Y = (y) => (1 - at(y).v) * H;            // 캔버스 세로 위치
  const X = (dx, y) => W / 2 + (dx / (2 * Math.PI * at(y).r)) * W; // 앞면(u=0.5) 기준 가로 위치

  g.fillStyle = PY.blue;
  g.fillRect(0, 0, W, H);
  // 이중 물결: 아랫배는 민트, 흰 물결 두 줄 (가로로 이어지도록 정수 주기)
  const wave = (y0, amp, k = 5, ph = 0) => (x) => Y(y0) + Math.sin((x / W) * Math.PI * 2 * k + ph) * amp;
  const top = wave(1.02, 7, 5, 0.4);
  g.fillStyle = PY.mint;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, top(x));
  g.lineTo(W, H);
  g.closePath();
  g.fill();
  g.strokeStyle = "#ffffff";
  g.lineCap = "round";
  for (const [y0, w, ph] of [[0.92, 10, 0.4], [0.62, 9, 1.6]]) {
    const f = wave(y0, 8, 5, ph);
    g.lineWidth = w;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) (x ? g.lineTo(x, f(x)) : g.moveTo(x, f(x)));
    g.stroke();
  }
  // 얼굴: 아이보리 타원
  const fy = 1.72;
  g.fillStyle = PY.ivory;
  g.beginPath();
  g.ellipse(W / 2, Y(fy), X(0.62, fy) - W / 2, (Y(fy - 0.42) - Y(fy + 0.42)) / 2, 0, 0, Math.PI * 2);
  g.fill();
  // 볼터치
  g.fillStyle = PY.pink;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(X(s * 0.4, fy - 0.12), Y(fy - 0.12), 16, 11, 0, 0, Math.PI * 2);
    g.fill();
  }
  // 감은 눈 (살짝 휜 선)
  g.strokeStyle = PY.navy;
  g.lineWidth = 7;
  for (const s of [-1, 1]) {
    const cx = X(s * 0.27, fy + 0.07), cyy = Y(fy + 0.07);
    g.beginPath();
    g.moveTo(cx - 15, cyy);
    g.quadraticCurveTo(cx, cyy + 3, cx + 15, cyy);
    g.stroke();
  }
  // ω 입
  g.lineWidth = 5;
  const mx = W / 2, my = Y(fy - 0.08);
  g.beginPath();
  g.arc(mx - 7, my, 7, 0.1 * Math.PI, 0.9 * Math.PI);
  g.moveTo(mx + 14, my);
  g.arc(mx + 7, my, 7, 0.1 * Math.PI, 0.9 * Math.PI);
  g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 물결 머리: 끝으로 갈수록 가늘어지며 안쪽으로 말리는 관
function curlGeometry() {
  const cx = 0.32, cy = 0.1;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const p = i / 40, th = Math.PI - p * 1.8 * Math.PI, R = 0.32 * (1 - 0.6 * p);
    pts.push(new THREE.Vector3(cx + R * Math.cos(th), cy + R * Math.sin(th), 0));
  }
  pts.unshift(new THREE.Vector3(0, -0.12, 0)); // 몸에서 매끈하게 이어지도록 조금 아래에서 시작
  const curve = new THREE.CatmullRomCurve3(pts);
  const TS = 64, RS = 12;
  const geo = new THREE.TubeGeometry(curve, TS, 1, RS, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS;
    curve.getPointAt(t, c);
    const r = 0.15 * (1 - t) + 0.035 * t; // 굵기: 0.15 → 0.035
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  // 끝을 둥글게 막는 작은 공
  const capPt = curve.getPointAt(1);
  const cap = new THREE.SphereGeometry(0.035, 10, 8).translate(capPt.x, capPt.y, capPt.z);
  return mergeGeos([geo, cap]);
}
function mergeGeos(list) {
  const pos = [], nor = [], idx = [];
  let off = 0;
  for (const g of list) {
    const gi = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()];
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    for (const i of gi) idx.push(i + off);
    off += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  m.setIndex(idx);
  return m;
}

let pyCache = null;
export function makePyeongani() {
  if (!pyCache) {
    const pts = dropletProfile();
    pyCache = {
      bodyGeo: new THREE.LatheGeometry(pts, 48, Math.PI), // 이음매를 뒤로 → 얼굴(u=0.5)이 +z(앞)
      bodyMat: null,
      blueMat: new THREE.MeshPhysicalMaterial({ color: PY.blue, emissive: PY.blue, emissiveIntensity: 0.22, toneMapped: false, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      pinkMat: new THREE.MeshStandardMaterial({ color: PY.pink, emissive: PY.pink, emissiveIntensity: 0.3, roughness: 0.6, toneMapped: false }),
      pinkDeep: new THREE.MeshStandardMaterial({ color: "#f09cb1", emissive: "#f09cb1", emissiveIntensity: 0.3, roughness: 0.6, toneMapped: false }),
      tealMat: new THREE.MeshStandardMaterial({ color: PY.teal, roughness: 0.7 }),
      ball: new THREE.SphereGeometry(1, 16, 12),
      arm: new THREE.CapsuleGeometry(0.17, 0.42, 4, 10).translate(0, -0.3, 0),
      foot: new THREE.CapsuleGeometry(0.2, 0.16, 4, 10).rotateX(Math.PI / 2).translate(0, -0.18, 0.05),
      petal: new THREE.SphereGeometry(1, 10, 8).translate(0, 1, 0), // 밑동이 원점: 피어나는 각도로 돌리기 쉽게
      curl: curlGeometry(),
    };
    // 톤매핑에 색이 탁해지지 않도록 같은 그림을 살짝 스스로 빛나게 한다
    const tex = pyeonganiTexture(pts);
    pyCache.bodyMat = new THREE.MeshPhysicalMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    pyCache.bodyMat.toneMapped = false; // 캐릭터 시트 색을 그대로
  }
  const C = pyCache;
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const shadowed = (m) => { m.castShadow = true; return m; };

  const blob = new THREE.Group(); // 걸을 때 출렁이는 물방울 몸
  body.add(blob);
  blob.add(shadowed(new THREE.Mesh(C.bodyGeo, C.bodyMat)));
  blob.position.y = 0.32;

  // 말려 올라간 물결 머리: 끝에서 위로 올라가 오른쪽(보는 사람 기준)으로 말려 내려온다
  const head = new THREE.Group();
  head.position.set(0, 3.0, 0);
  blob.add(head);
  head.add(shadowed(new THREE.Mesh(C.curl, C.blueMat)));
  // 연꽃: 오른쪽 머리에 고정 (머리가 흔들려도 그대로 있도록 몸에 붙인다). 바깥 꽃잎 5장 + 안쪽 3장
  const lotus = new THREE.Group();
  lotus.position.set(0.48, 2.4, 0.2);
  lotus.rotation.set(0.25, 0, -0.75);
  for (const [n, tilt, size, m, off] of [[5, 0.85, 1, C.pinkMat, 0], [3, 0.35, 0.8, C.pinkDeep, 0.6]]) {
    for (let i = 0; i < n; i++) {
      const pet = new THREE.Mesh(C.petal, m);
      pet.rotation.order = 'YXZ';
      pet.rotation.y = (i / n) * Math.PI * 2 + off;
      pet.rotation.x = tilt;
      pet.scale.set(0.11 * size, 0.25 * size, 0.06 * size);
      lotus.add(pet);
    }
  }
  blob.add(lotus);

  // 뭉툭한 팔
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-1.0, 1.25, 0.05);
  armR.position.set(1.0, 1.25, 0.05);
  armL.rotation.z = -0.55;
  armR.rotation.z = 0.55;
  for (const a of [armL, armR]) { a.add(shadowed(new THREE.Mesh(C.arm, C.blueMat))); blob.add(a); }
  // 짧은 발
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.38, 0.38, 0);
  legR.position.set(0.38, 0.38, 0);
  for (const l of [legL, legR]) { l.add(shadowed(new THREE.Mesh(C.foot, C.tealMat))); body.add(l); }

  g.userData.rig = { body, legL, legR, armL, armR, head, blob, phase: 0, wobble: true };
  return g;
}

// 발밑 표시 고리 (내 캐릭터용)
export function makeRing(color) {
  const m = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  return m;
}

/** speed: 초당 이동 거리. 0이면 제자리에서 숨쉬기만 한다. */
export function animatePerson(g, speed, dt, time) {
  const r = g.userData.rig;
  const k = Math.min(1, speed / 3.5);
  r.phase += dt * (3 + speed * 1.6);
  const s = Math.sin(r.phase);
  r.legL.rotation.x = s * 0.75 * k;
  r.legR.rotation.x = -s * 0.75 * k;
  r.armL.rotation.x = -s * 0.65 * k;
  r.armR.rotation.x = s * 0.65 * k;
  r.body.position.y = Math.abs(Math.cos(r.phase)) * 0.09 * k + Math.sin(time * 2 + r.phase) * 0.02 * (1 - k);
  r.head.rotation.z = Math.sin(r.phase * 0.5) * 0.04 * k;
  if (r.wobble) { // 물방울이라 걸을 때 말랑하게 출렁이고, 서 있으면 천천히 숨 쉰다
    const sq = Math.sin(r.phase * 2) * 0.05 * k + Math.sin(time * 1.6) * 0.015 * (1 - k);
    r.blob.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    r.head.rotation.z = Math.sin(r.phase) * 0.12 * k + Math.sin(time * 1.2) * 0.04;
  }
}
