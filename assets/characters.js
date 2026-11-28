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
// 그림체에 맞춰 카툰 셰이딩(3단 음영)과 네이비 외곽선으로 그린다.
const PY = { blue: "#8DD3F0", mint: "#A8DCD2", ivory: "#FCF3E3", pink: "#F5B3C3", navy: "#16344F", teal: "#2C5F5C" };
// 몸 전체가 하나의 물방울: 아래는 둥글고 위로 갈수록 매끄럽게 뾰족해지며, 끝이 그대로 물결 머리로 이어진다.
// 물방울 곡선 r = sin t · sin(t/2)^m, y = (1 + cos t) / 2  (m이 작을수록 가장 넓은 곳이 위로 올라간다)
const BODY_H = 2.95, BODY_W = 1.12, NECK_R = 0.2;
let TIP_Y = BODY_H;

function dropletProfile() {
  const m = 0.62, N = 72, raw = [];
  for (let i = 0; i <= N; i++) {
    const t = Math.PI - (i / N) * Math.PI; // 바닥 → 끝
    raw.push([Math.sin(t) * Math.sin(t / 2) ** m, (1 + Math.cos(t)) / 2]);
  }
  const maxR = Math.max(...raw.map((q) => q[0]));
  const pts = [];
  for (const [r, y] of raw) {
    const R = (r / maxR) * BODY_W, Y = y * BODY_H;
    if (pts.length > 4 && Y > BODY_H * 0.6 && R <= NECK_R) { pts.push(new THREE.Vector2(NECK_R, Y)); break; }
    pts.push(new THREE.Vector2(Math.max(0.001, R), Y));
  }
  TIP_Y = pts.at(-1).y;
  pts.push(new THREE.Vector2(0.001, TIP_Y + 0.01));
  return pts;
}
// 높이 y에서 몸의 반지름 (팔·연꽃을 몸 표면에 붙일 때 쓴다)
// 윗부분 기울기: LEAN_Y 위로 올라갈수록 +x(보는 사람 기준 오른쪽)로 휘어 끝이 비스듬히 말린다
const LEAN_Y = 1.9, LEAN = 0.15; // 아주 살짝만: 끝이 거의 가운데에 있다
const leanAt = (y) => (y <= LEAN_Y ? 0 : LEAN * ((y - LEAN_Y) / (TIP_Y - LEAN_Y)) ** 2);
const leanSlope = (y) => (y <= LEAN_Y ? 0 : (2 * LEAN * (y - LEAN_Y)) / (TIP_Y - LEAN_Y) ** 2);
function leanGeometry(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + leanAt(pos.getY(i)));
  geo.computeVertexNormals();
  return geo;
}
function radiusAt(pts, y) {
  for (let i = 1; i < pts.length; i++) if (pts[i].y >= y) {
    const f = (y - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
    return pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f;
  }
  return NECK_R;
}

function pyeonganiTexture(pts) {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const n = pts.length - 1;
  const at = (y) => {
    for (let i = 1; i <= n; i++) if (pts[i].y >= y) {
      const f = (y - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
      return { v: (i - 1 + f) / n, r: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f };
    }
    return { v: 1, r: 0.17 };
  };
  const Y = (y) => (1 - at(y).v) * H;
  const X = (dx, y) => W / 2 + (dx / (2 * Math.PI * at(y).r)) * W;
  const dX = (dx, y) => X(dx, y) - W / 2;

  g.fillStyle = PY.blue;
  g.fillRect(0, 0, W, H);
  // 위쪽 반짝임 (그림의 하이라이트)
  g.fillStyle = "rgba(255,255,255,.38)";
  g.beginPath();
  g.ellipse(X(-0.36, 2.02), Y(2.02), dX(0.1, 2.02), (Y(1.88) - Y(2.16)) / 2, -0.2, 0, Math.PI * 2);
  g.fill();

  // 이중 물결: 아랫배 민트 + 흰 물결 두 줄 (정수 주기라 이음매 없음)
  const wave = (y0, amp, k, ph) => (x) => Y(y0) + Math.sin((x / W) * Math.PI * 2 * k + ph) * amp;
  const top = wave(0.74, 9, 4, 0.9);
  g.fillStyle = PY.mint;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, top(x));
  g.lineTo(W, H);
  g.closePath();
  g.fill();
  g.strokeStyle = "#ffffff";
  g.lineCap = "round";
  for (const [y0, w, ph] of [[0.68, 12, 0.9], [0.42, 11, 2.2]]) {
    const f = wave(y0, 10, 4, ph);
    g.lineWidth = w;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) (x ? g.lineTo(x, f(x)) : g.moveTo(x, f(x)));
    g.stroke();
  }

  // 얼굴: 크고 둥근 아이보리 (몸 앞면 대부분을 차지)
  // 원본 시트처럼 얼굴이 몸 앞면을 크게 차지한다 (가로:세로 ≈ 1.5:1, 아래는 물결 바로 위까지)
  const fy = 1.56;
  const fw = dX(1.02, fy), fh = (Y(fy - 0.72) - Y(fy + 0.72)) / 2;
  // 찐빵 모양: 위는 넓고 둥글게 꽉 차고, 아래는 거의 평평. 위로 갈수록 몸이 좁아져 3D에서 오므라지므로 윗모서리를 더 벌린다
  const cx0 = W / 2, cy0 = Y(fy);
  // 위쪽만 전체 높이의 15%만큼 더 올린다 (아래 끝은 그대로)
  const fhUp = cy0 - Y(fy + 0.72 + 1.44 * 0.15);
  // 눈·입·볼은 얼굴 한가운데보다 살짝 위에 둔다 (위로 늘린 얼굴에 맞춰 올림)
  const ey = fy + 0.15;
  const bun = () => {
    g.beginPath();
    g.moveTo(cx0 - fw * 0.8, cy0 + fh * 0.8);
    g.quadraticCurveTo(cx0, cy0 + fh * 1.0, cx0 + fw * 0.8, cy0 + fh * 0.8);        // 아래: 살짝만 둥근 바닥
    g.bezierCurveTo(cx0 + fw * 1.04, cy0 + fh * 0.66, cx0 + fw * 1.1, cy0 + fh * 0.08, cx0 + fw * 1.0, cy0 - fhUp * 0.36); // 볼록한 옆
    g.bezierCurveTo(cx0 + fw * 0.86, cy0 - fhUp * 1.2, cx0 - fw * 0.86, cy0 - fhUp * 1.2, cx0 - fw * 1.0, cy0 - fhUp * 0.36); // 넓고 둥근 돔
    g.bezierCurveTo(cx0 - fw * 1.1, cy0 + fh * 0.08, cx0 - fw * 1.04, cy0 + fh * 0.66, cx0 - fw * 0.8, cy0 + fh * 0.8);
    g.closePath();
  };
  bun();
  g.fillStyle = PY.ivory;
  g.fill();
  // 말랑하게 부푼 느낌: 아래쪽 가장자리에 아주 옅은 그늘, 위쪽은 밝게
  g.save();
  bun();
  g.clip();
  const sh = g.createLinearGradient(0, cy0 - fhUp, 0, cy0 + fh);
  sh.addColorStop(0, 'rgba(255,255,255,.55)');
  sh.addColorStop(0.45, 'rgba(255,255,255,0)');
  sh.addColorStop(0.82, 'rgba(232,212,180,0)');
  sh.addColorStop(1, 'rgba(232,212,180,.55)');
  g.fillStyle = sh;
  g.fillRect(cx0 - fw * 1.2, cy0 - fhUp * 1.2, fw * 2.4, fhUp * 1.2 + fh * 1.1);
  g.restore();
  // 볼터치: 가장자리가 번지는 분홍
  for (const s of [-1, 1]) {
    const bx = X(s * 0.58, ey - 0.25), by = Y(ey - 0.25);
    const grd = g.createRadialGradient(bx, by, 0, bx, by, 36);
    grd.addColorStop(0, "rgba(245,150,170,.95)");
    grd.addColorStop(0.6, "rgba(245,170,190,.6)");
    grd.addColorStop(1, "rgba(245,179,195,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(bx, by, 36, 25, 0, 0, Math.PI * 2);
    g.fill();
  }
  // 감은 눈: 굵고 짧은 곡선 + 바깥쪽 작은 속눈썹
  g.strokeStyle = PY.navy;
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    const cx = X(s * 0.38, ey + 0.09), cy = Y(ey + 0.09);
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(cx - 23, cy - 2);
    g.quadraticCurveTo(cx, cy + 9, cx + 23, cy - 2);
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(cx + s * 23, cy - 2);
    g.lineTo(cx + s * 32, cy - 10);
    g.stroke();
  }
  // ω 입
  g.lineWidth = 8;
  const mx = W / 2, my = Y(ey - 0.11);
  g.beginPath();
  g.arc(mx - 12, my, 12, 0.05 * Math.PI, 0.95 * Math.PI);
  g.moveTo(mx + 24, my);
  g.arc(mx + 12, my, 12, 0.05 * Math.PI, 0.95 * Math.PI);
  g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// 물결 머리: 물방울 끝과 같은 굵기로 시작해 가늘어지며 안쪽으로 말린다
function curlGeometry() {
  // 꼬리처럼 감기지 않고, 물방울 끝이 바람에 살짝 날린 정도로 짧게 휜다
  const cx = 0.24, cy = 0.1;
  const pts = [new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(0, 0.0, 0)];
  for (let i = 1; i <= 24; i++) {
    const p = i / 24, th = Math.PI - p * 0.72 * Math.PI, R = 0.24 * (1 - 0.15 * p);
    pts.push(new THREE.Vector3(cx + R * Math.cos(th), cy + R * Math.sin(th), 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const TS = 72, RS = 14;
  const geo = new THREE.TubeGeometry(curve, TS, 1, RS, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS;
    curve.getPointAt(t, c);
    const r = 0.2 * (1 - t) ** 1.1 + 0.03 * t; // 끝으로 갈수록 뾰족하게
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const end = curve.getPointAt(1);
  return mergeGeos([geo, new THREE.SphereGeometry(0.03, 10, 8).translate(end.x, end.y, end.z)]);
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
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setIndex(idx);
  return m;
}

// 외곽선: 법선 방향으로 조금 부풀린 뒷면을 네이비로 칠한다
function outlineMaterial(thickness) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(PY.navy) }, thickness: { value: thickness } },
    vertexShader: "uniform float thickness; void main(){ vec3 p = position + normal * thickness; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: "uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0);\n#include <colorspace_fragment>\n}",
    side: THREE.BackSide,
  });
}

let pyCache = null;
function pyAssets() {
  if (pyCache) return pyCache;
  const pts = dropletProfile();
  const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const tex = pyeonganiTexture(pts);
  pyCache = {
    pts,
    bodyGeo: leanGeometry(new THREE.LatheGeometry(pts, 56, Math.PI)), // 이음매를 뒤로 → 얼굴(u=0.5)이 +z(앞)
    bodyMat: toon({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18 }),
    blueMat: toon({ color: PY.blue, emissive: PY.blue, emissiveIntensity: 0.18 }),
    pinkMat: toon({ color: PY.pink, emissive: PY.pink, emissiveIntensity: 0.25 }),
    pinkDeep: toon({ color: "#ef9db2", emissive: "#ef9db2", emissiveIntensity: 0.25 }),
    tealMat: toon({ color: PY.teal, emissive: PY.teal, emissiveIntensity: 0.15 }),
    line: outlineMaterial(0.045),
    lineThin: outlineMaterial(0.025),
    curl: curlGeometry(),
    arm: new THREE.CapsuleGeometry(0.2, 0.26, 6, 14).translate(0, -0.26, 0),
    foot: new THREE.SphereGeometry(0.27, 16, 12).scale(1, 0.62, 1.2).translate(0, -0.13, 0.06),
    petal: new THREE.SphereGeometry(1, 12, 8).translate(0, 1, 0), // 밑동이 원점
  };
  for (const m of [pyCache.bodyMat, pyCache.blueMat, pyCache.pinkMat, pyCache.pinkDeep, pyCache.tealMat]) m.toneMapped = false;
  return pyCache;
}

export function makePyeongani() {
  const C = pyAssets();
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const part = (geo, mat, line = C.line) => {
    const grp = new THREE.Group();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    grp.add(m, new THREE.Mesh(geo, line));
    return grp;
  };

  const blob = new THREE.Group(); // 걸을 때 출렁이는 물방울 몸
  blob.position.y = 0.2;
  body.add(blob);
  blob.add(part(C.bodyGeo, C.bodyMat));

  const head = new THREE.Group(); // 물결 머리 (흔들림)
  head.position.set(leanAt(TIP_Y - 0.05), TIP_Y - 0.05, 0);
  const headBase = -Math.atan(leanSlope(TIP_Y));
  head.rotation.z = headBase;
  blob.add(head);
  head.add(part(C.curl, C.blueMat));

  // 연꽃: 오른쪽 머리에 고정 (머리가 흔들려도 그대로). 바깥 5장 + 안쪽 3장
  const lotus = new THREE.Group();
  const ly = TIP_Y * 0.74, lr = radiusAt(C.pts, ly);
  lotus.position.set(lr * 0.88 + leanAt(ly), ly, lr * 0.42);
  lotus.rotation.set(0.3, 0, -0.85);
  for (const [cnt, tilt, size, m, off] of [[5, 0.95, 1, C.pinkMat, 0], [3, 0.4, 0.78, C.pinkDeep, 0.6]]) {
    for (let i = 0; i < cnt; i++) {
      const pet = part(C.petal, m, C.lineThin);
      pet.rotation.order = "YXZ";
      pet.rotation.y = (i / cnt) * Math.PI * 2 + off;
      pet.rotation.x = tilt;
      pet.scale.set(0.12 * size, 0.24 * size, 0.07 * size);
      lotus.add(pet);
    }
  }
  blob.add(lotus);

  // 뭉툭한 팔: 몸 옆에 살짝 벌려 붙인다
  const armL = new THREE.Group(), armR = new THREE.Group();
  const ar = radiusAt(C.pts, 1.05) - 0.04;
  armL.position.set(-ar, 1.05, 0.08);
  armR.position.set(ar, 1.05, 0.08);
  armL.rotation.z = -0.62;
  armR.rotation.z = 0.62;
  for (const a of [armL, armR]) { a.add(part(C.arm, C.blueMat)); blob.add(a); }

  // 짧고 통통한 발
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.42, 0.24, 0);
  legR.position.set(0.42, 0.24, 0);
  for (const l of [legL, legR]) { l.add(part(C.foot, C.tealMat)); body.add(l); }

  g.userData.rig = { body, legL, legR, armL, armR, head, blob, headBase, phase: 0, wobble: true };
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
  r.head.rotation.z = (r.headBase || 0) + Math.sin(r.phase * 0.5) * 0.04 * k;
  if (r.wobble) { // 물방울이라 걸을 때 말랑하게 출렁이고, 서 있으면 천천히 숨 쉰다
    const sq = Math.sin(r.phase * 2) * 0.05 * k + Math.sin(time * 1.6) * 0.015 * (1 - k);
    r.blob.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    r.head.rotation.z = r.headBase + Math.sin(r.phase) * 0.12 * k + Math.sin(time * 1.2) * 0.04;
  }
}
