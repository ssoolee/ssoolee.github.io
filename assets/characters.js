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

// ---------- 평안이 (ypcs.web.app 캐릭터 시트를 3D로 옮김) ----------
// 바뀌지 않는 네 가지: 말려 올라간 물결 머리 · 오른쪽 머리의 연꽃 · 모서리 없는 둥근 체형 · 몸을 가로지르는 이중 물결
// 비율은 시트 정면도를 실측한 값이다. 단위 Hb = 몸 바닥에서 물결 머리 꼭대기까지 (발 제외).
//   몸: 가장 넓은 곳 h≈0.26 (폭 0.85Hb) — 아래가 넓고 둥근 서양배형 물방울
//   얼굴: h 0.27–0.68, 그 높이 몸폭의 85% · 눈 h 0.48 ±0.16 · 입 h 0.43 · 볼 h 0.40 ±0.21
//   물결 머리: 지름 ≈ 몸폭의 30%, 중심 h 0.87 · 오른쪽 +0.15, 시계 방향으로 한 바퀴 넘게 말림
//   팔: h 0.31에서 바깥 아래로 55° · 발: ±0.125, 보이는 높이 0.12 · 물결 띠 h 0.17 / 0.075 · 연꽃 h 0.72 오른쪽 윤곽
// 그림체에 맞춰 카툰 셰이딩(3단 음영)과 네이비 외곽선으로 그린다.
const PY = { blue: "#8DD3F0", mint: "#A8DCD2", ivory: "#FCF3E3", pink: "#F5B3C3", navy: "#16344F", teal: "#2C5F5C" };
const HB = 2.95; // 몸 높이 (물결 머리 꼭대기까지)
const DEPTH = 1.0; // 옆에서 본 두께 / 정면 폭 (시트 측면도는 정면만큼 통통하다)
const LEG_UP = 0.36; // 몸 바닥이 땅에서 뜬 높이 (그만큼 발이 보인다)
// 실측 윤곽 (h, 반지름) — Hb 기준
const PROFILE = [[0, 0], [0.004, 0.13], [0.015, 0.2], [0.04, 0.26], [0.08, 0.315], [0.13, 0.37], [0.19, 0.405], [0.26, 0.425],
  [0.33, 0.417], [0.4, 0.4], [0.47, 0.375], [0.54, 0.34], [0.61, 0.297], [0.68, 0.248], [0.75, 0.19], [0.82, 0.125],
  [0.88, 0.062], [0.915, 0.02], [0.925, 0]];
// 윗부분이 물결 머리 쪽(+x)으로 살짝 기운다
const leanAt = (y) => { const h = y / HB; return h <= 0.45 ? 0 : 0.095 * HB * ((h - 0.45) / 0.475) ** 2; };

function bodyProfile() {
  const curve = new THREE.SplineCurve(PROFILE.map(([h, r]) => new THREE.Vector2(r * HB * 0.94, h * HB)));
  return curve.getSpacedPoints(110).map((p, i, a) => new THREE.Vector2(i === 0 || i === a.length - 1 ? 0.001 : Math.max(0.001, p.x), p.y));
}
// 높이 y(단위)에서 몸 반지름과 텍스처 v
function sampler(pts) {
  const n = pts.length - 1;
  return (y) => {
    if (y <= pts[0].y) return { r: pts[1].x, v: 0 };
    for (let i = 1; i <= n; i++) if (pts[i].y >= y) {
      const f = (y - pts[i - 1].y) / (pts[i].y - pts[i - 1].y || 1);
      return { r: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, v: (i - 1 + f) / n };
    }
    return { r: 0.001, v: 1 };
  };
}

function pyeonganiTexture(pts) {
  const W = 2048, H = 1024;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const at = sampler(pts);
  // 정면에서 보이는 좌표 (x: 가운데로부터 가로 거리, y: 높이) → 캔버스 좌표
  const P = (x, y) => {
    const { r, v } = at(y);
    return [W / 2 + (Math.asin(Math.max(-1, Math.min(1, x / r))) / (2 * Math.PI)) * W, (1 - v) * H];
  };
  // (x, y) 둘레를 정면에서 본 비율 그대로 그리도록 국소 좌표계를 건다 (단위 1 = 몸 1단위, y는 위로)
  const local = (x, y, fn) => {
    const e = 0.01, [px, py] = P(x, y), [px2] = P(x + e, y), [, py2] = P(x, y + e);
    g.save();
    g.setTransform((px2 - px) / e, 0, 0, (py2 - py) / e, px, py);
    fn();
    g.restore();
  };

  g.fillStyle = PY.blue;
  g.fillRect(0, 0, W, H);

  // 이중 물결: 위 물결 아래로는 민트빛, 흰 물결 두 줄 (둘레에 정수 주기라 이음매 없음)
  const rowY = (y) => (1 - at(y).v) * H;
  const wave = (yc, amp, k, ph) => (x) => rowY(yc + Math.sin((x / W) * Math.PI * 2 * k + ph) * amp);
  const upper = wave(0.255 * HB, 0.034 * HB, 3, 1.2), lower = wave(0.165 * HB, 0.03 * HB, 3, 2.4);
  g.fillStyle = "#c2eaf4";
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, upper(x));
  g.lineTo(W, H);
  g.closePath();
  g.fill();
  g.fillStyle = "#b4e3e6";
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, lower(x));
  g.lineTo(W, H);
  g.closePath();
  g.fill();
  g.strokeStyle = "#ffffff";
  g.lineCap = "round";
  for (const [f, w] of [[upper, 30], [lower, 26]]) {
    g.lineWidth = w;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) (x ? g.lineTo(x, f(x)) : g.moveTo(x, f(x)));
    g.stroke();
  }

  // 왼쪽 위 반짝임
  local(-0.5, 0.74 * HB, () => {
    g.rotate(-0.5);
    g.fillStyle = "rgba(255,255,255,.45)";
    g.beginPath();
    g.ellipse(0, 0, 0.09, 0.26, 0, 0, Math.PI * 2);
    g.fill();
  });

  // 얼굴: 정면에서 봤을 때 위는 넓은 돔, 아래는 납작한 아이보리 타원 (몸폭의 85%)
  const FY0 = 0.27 * HB, FY1 = 0.68 * HB, FYC = 0.43 * HB, FW = 0.92;
  const faceW = (y) => {
    const top = y >= FYC, t = Math.min(1, Math.abs(y - FYC) / (top ? FY1 - FYC : FYC - FY0)), n = top ? 2.3 : 3.6;
    return FW * (1 - t ** n) ** (1 / n);
  };
  const face = () => {
    g.beginPath();
    const N = 80, L = [], R = [];
    for (let i = 0; i <= N; i++) {
      const y = FY0 + ((FY1 - FY0) * i) / N, w = faceW(y);
      R.push(P(w, y));
      L.push(P(-w, y));
    }
    R.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    L.reverse().forEach(([x, y]) => g.lineTo(x, y));
    g.closePath();
  };
  face();
  g.fillStyle = PY.ivory;
  g.fill();
  g.save();
  face();
  g.clip();
  const [, fTop] = P(0, FY1), [, fBot] = P(0, FY0);
  const sh = g.createLinearGradient(0, fTop, 0, fBot);
  sh.addColorStop(0, "rgba(255,255,255,.5)");
  sh.addColorStop(0.4, "rgba(255,255,255,0)");
  sh.addColorStop(0.85, "rgba(232,212,180,0)");
  sh.addColorStop(1, "rgba(232,212,180,.45)");
  g.fillStyle = sh;
  g.fillRect(0, fTop, W, fBot - fTop);
  g.restore();

  // 볼터치: 눈보다 조금 아래·바깥, 가장자리가 번지는 분홍
  for (const s of [-1, 1]) local(s * 0.62, 0.4 * HB, () => {
    g.scale(1, 0.64);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, 0.17);
    grd.addColorStop(0, "rgba(245,160,180,.95)");
    grd.addColorStop(0.65, "rgba(245,179,195,.75)");
    grd.addColorStop(1, "rgba(245,179,195,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.arc(0, 0, 0.17, 0, Math.PI * 2);
    g.fill();
  });
  // 눈: 기본 표정은 곧고 굵은 막대 (끝이 둥근)
  g.strokeStyle = PY.navy;
  g.lineCap = "round";
  for (const s of [-1, 1]) local(s * 0.47, 0.48 * HB, () => {
    g.lineWidth = 0.1;
    g.beginPath();
    g.moveTo(-0.15, 0);
    g.lineTo(0.15, 0);
    g.stroke();
  });
  // ω 입
  local(0, 0.432 * HB, () => {
    g.lineWidth = 0.05;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(-0.17, 0.02);
    g.quadraticCurveTo(-0.085, -0.1, 0, 0.02);
    g.quadraticCurveTo(0.085, -0.1, 0.17, 0.02);
    g.stroke();
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// 물결 머리: 몸 끝에서 이어져 위로 솟았다가 오른쪽으로 넘어가며 시계 방향으로 한 바퀴 넘게 말린다
const CURL_C = new THREE.Vector2(0.175 * HB, 0.845 * HB);
function curlGeometry() {
  const pts = [new THREE.Vector3(0.03 * HB, 0.74 * HB, 0), new THREE.Vector3(0.07 * HB, 0.85 * HB, 0)];
  const A0 = (150 / 180) * Math.PI, SWEEP = (385 / 180) * Math.PI, R0 = 0.15 * HB, R1 = 0.036 * HB;
  for (let i = 0; i <= 40; i++) {
    const p = i / 40, th = A0 - p * SWEEP, R = R0 + (R1 - R0) * p ** 0.85;
    pts.push(new THREE.Vector3(CURL_C.x + R * Math.cos(th), CURL_C.y + R * Math.sin(th), 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const TS = 140, RS = 16;
  const geo = new THREE.TubeGeometry(curve, TS, 1, RS, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS;
    curve.getPointAt(t, c);
    const r = (0.022 + 0.078 * (1 - t) ** 1.05) * HB; // 몸 끝만큼 굵게 시작해 끝으로 갈수록 가늘게
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r);
      v.z *= 0.85;
      v.add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const end = curve.getPointAt(1);
  return mergeGeos([geo, new THREE.SphereGeometry(0.012 * HB, 10, 8).translate(end.x, end.y, end.z)]);
}
// 연꽃잎: 밑동이 원점, 끝이 뾰족한 잎
function petalGeometry() {
  const geo = new THREE.SphereGeometry(1, 14, 10).translate(0, 1, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = 1 - 0.55 * Math.max(0, y - 1);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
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
  const pts = bodyProfile();
  const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  const tex = pyeonganiTexture(pts);
  const bodyGeo = new THREE.LatheGeometry(pts, 64, Math.PI); // 이음매를 뒤로 → 얼굴(u=0.5)이 +z(앞)
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) { pos.setX(i, pos.getX(i) + leanAt(pos.getY(i))); pos.setZ(i, pos.getZ(i) * DEPTH); }
  bodyGeo.computeVertexNormals();
  pyCache = {
    pts,
    at: sampler(pts),
    bodyGeo,
    bodyMat: toon({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18 }),
    blueMat: toon({ color: PY.blue, emissive: PY.blue, emissiveIntensity: 0.18 }),
    pinkMat: toon({ color: PY.pink, emissive: PY.pink, emissiveIntensity: 0.25 }),
    pinkDeep: toon({ color: "#ef9db2", emissive: "#ef9db2", emissiveIntensity: 0.25 }),
    tealMat: toon({ color: PY.teal, emissive: PY.teal, emissiveIntensity: 0.15 }),
    line: outlineMaterial(0.045),
    lineThin: outlineMaterial(0.022),
    curl: curlGeometry(),
    // 지느러미 같은 짧은 팔 (어깨가 원점, 아래로 뻗음)
    arm: new THREE.CapsuleGeometry(0.2, 0.22, 8, 16).translate(0, -0.26, 0).scale(1, 1, 0.82),
    // 짧고 굵은 기둥 발 (위가 원점)
    leg: new THREE.CapsuleGeometry(0.19, 0.3, 8, 16).translate(0, -0.34, 0).scale(1.05, 1, 1.18),
    petal: petalGeometry(),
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
  blob.position.y = LEG_UP;
  body.add(blob);
  blob.add(part(C.bodyGeo, C.bodyMat));

  // 물결 머리: 몸 끝 안쪽에서 시작하므로 그 지점을 축으로 흔든다
  const head = new THREE.Group();
  const base = new THREE.Vector3(0.04 * HB, 0.76 * HB, 0);
  head.position.copy(base);
  head.rotation.y = 0.45; // 컬 면을 뒤로 돌려 옆에서 봐도 뒤로 말린 갈고리가 보이게
  blob.add(head);
  const curl = part(C.curl, C.blueMat);
  curl.position.copy(base).multiplyScalar(-1);
  head.add(curl);

  // 연꽃: 오른쪽 머리 윤곽에 부채꼴로 고정 (머리가 흔들려도 그대로). 바깥 5장 + 안쪽 3장
  const lotus = new THREE.Group();
  const ly = 0.64 * HB, lr = C.at(ly).r, phi = 1.25; // 정면에서 오른쪽으로 64° 돈 자리
  lotus.position.set(lr * Math.sin(phi) + leanAt(ly), ly, lr * Math.cos(phi) * DEPTH);
  lotus.rotation.order = "YXZ";
  lotus.rotation.set(0.15, phi * 0.55, -0.8);
  for (const [cnt, spread, size, m, z] of [[5, 0.62, 1, C.pinkMat, -0.02], [3, 0.5, 0.72, C.pinkDeep, 0.05]]) {
    for (let i = 0; i < cnt; i++) {
      const a = (i - (cnt - 1) / 2) * spread;
      const pet = part(C.petal, m, C.lineThin);
      pet.position.z = z;
      pet.rotation.z = -a;
      pet.rotation.x = 0.25 * (1 - Math.abs(a));
      const s = size * (1 - Math.abs(a) * 0.18);
      pet.scale.set(0.14 * s, 0.28 * s, 0.08 * s);
      lotus.add(pet);
    }
  }
  blob.add(lotus);

  // 팔: 몸 옆 h 0.31에서 바깥 아래로 뻗는다
  const armL = new THREE.Group(), armR = new THREE.Group();
  const ay = 0.31 * HB, ar = C.at(ay).r - 0.12;
  armL.position.set(-ar, ay, 0.06);
  armR.position.set(ar, ay, 0.06);
  armL.rotation.z = -0.88;
  armR.rotation.z = 0.88;
  for (const a of [armL, armR]) { a.add(part(C.arm, C.blueMat)); blob.add(a); }

  // 발: 몸 바닥 아래로 짧게 보이는 기둥 두 개
  const legL = new THREE.Group(), legR = new THREE.Group();
  const lx = 0.125 * HB;
  legL.position.set(-lx, LEG_UP + 0.34, 0);
  legR.position.set(lx, LEG_UP + 0.34, 0);
  for (const l of [legL, legR]) { l.add(part(C.leg, C.tealMat)); body.add(l); }

  g.userData.rig = { body, legL, legR, armL, armR, head, blob, headBase: 0, phase: 0, wobble: true };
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

// ---------- 동물 친구들: 강아지·고양이·곰돌이·토끼·양·카피바라 ----------
// 2등신 치비 비율. +z가 앞. 네 발 동물은 대각선 다리가 짝지어 걷고, 토끼는 깡충, 곰돌이는 두 발로 뒤뚱.
const UNIT = new THREE.SphereGeometry(1, 14, 10);
const AG = {
  leg: new THREE.CylinderGeometry(0.11, 0.1, 0.42, 7).translate(0, -0.21, 0),
  paw: new THREE.SphereGeometry(0.12, 7, 5).translate(0, -0.42, 0.02),
  cone: new THREE.ConeGeometry(0.17, 0.34, 6),
  tailRod: new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6).translate(0, 0.21, 0),
  catTail: new THREE.TorusGeometry(0.32, 0.065, 6, 14, Math.PI * 1.1),
  whisker: new THREE.BoxGeometry(0.26, 0.012, 0.012),
  leaf: new THREE.ConeGeometry(0.06, 0.16, 4),
};
const ANIMALS = {
  dog: [{ fur: "#f2d7a4", ear: "#c99a5e", muzzle: "#fff4e0" }, { fur: "#b98352", ear: "#7a5232", muzzle: "#f3dcc0" }],
  cat: [
    { fur: "#f3a85c", ear: "#f3a85c", muzzle: "#fff1e0" }, // 치즈
    { fur: "#a3a9b3", ear: "#a3a9b3", muzzle: "#eef0f4" }, // 회색
    { fur: "#2e2b30", ear: "#2e2b30", muzzle: "#f4f1ec", eye: "#e8c84a" }, // 턱시도
    { fur: "#fbf6ee", ear: "#fbf6ee", muzzle: "#ffffff", spots: ["#e2913f", "#3b3230"] }, // 삼색
    { fur: "#e9d6b3", ear: "#8a6a52", muzzle: "#fff6e8" }, // 크림
    { fur: "#8b7a6a", ear: "#8b7a6a", muzzle: "#efe4d6", spots: ["#5b4c41"] }, // 고등어
    { fur: "#fdfbf7", ear: "#fdfbf7", muzzle: "#ffffff", eye: "#6fb3d8" }, // 흰
    { fur: "#2b2a2e", ear: "#2b2a2e", muzzle: "#3b393e", eye: "#9fd36a" }, // 검은
    { fur: "#7a7e87", ear: "#7a7e87", muzzle: "#d4d6dc" }, // 진회색 (산 너머 큰 고양이)
  ],
  bear: [{ fur: "#a8754a", ear: "#8c5f3a", muzzle: "#ecd1aa" }],
  rabbit: [{ fur: "#fbf8f2", ear: "#fbf8f2", muzzle: "#ffffff" }],
  sheep: [{ fur: "#fbf7ee", ear: "#4a403a", muzzle: "#4a403a" }],
  capybara: [{ fur: "#a87a52", ear: "#8a6040", muzzle: "#7d5638" }],
};
export const ANIMAL_KINDS = Object.keys(ANIMALS);

/** @param {"dog"|"cat"|"bear"|"rabbit"|"sheep"|"capybara"} kind @param {number} [variant] */
export function makeAnimal(kind, variant = 0) {
  const pal = ANIMALS[kind][variant % ANIMALS[kind].length];
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const add = (parent, geo, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const grp = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const legs = [], ears = [], arms = [];
  let tail = null, headY = 1.75;
  const biped = kind === "bear";

  // 몸통과 다리
  if (biped) {
    add(body, UNIT, pal.fur, 0, 0.82, 0, 0.56, 0.6, 0.5);
    add(body, UNIT, pal.muzzle, 0, 0.78, 0.25, 0.34, 0.38, 0.28);
    for (const s of [-1, 1]) {
      const l = grp(body, s * 0.24, 0.42, 0);
      add(l, AG.leg, pal.fur, 0, 0, 0, 1.5, 0.9, 1.5);
      add(l, AG.paw, pal.fur, 0, 0.04, 0, 1.4, 1, 1.4);
      legs.push(l);
      const a = grp(body, s * 0.5, 1.12, 0.05);
      add(a, AG.leg, pal.fur, 0, 0, 0, 1.2, 1.05, 1.2);
      a.rotation.z = s * 0.35;
      arms.push(a);
    }
  } else {
    const long = kind === "capybara" ? 1.45 : kind === "sheep" ? 1.1 : 1;
    const by = kind === "rabbit" ? 0.56 : 0.68;
    add(body, UNIT, pal.fur, 0, by, 0, 0.48, 0.42, 0.56 * long);
    const lz = 0.3 * long, lh = kind === "rabbit" ? 0.36 : 0.46;
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = grp(body, sx * 0.22, lh, sz * lz);
      const legC = kind === "sheep" ? "#4a403a" : pal.fur;
      add(l, AG.leg, legC, 0, 0, 0, 1, kind === "rabbit" ? 0.8 : 1, 1);
      add(l, AG.paw, legC, 0, kind === "rabbit" ? 0.08 : 0, 0);
      legs.push(l);
    }
    if (kind === "sheep") // 몽글몽글 털
      for (const [x, y, z, r] of [[0, 0.95, 0, 0.36], [-0.3, 0.78, 0.25, 0.3], [0.3, 0.78, 0.25, 0.3], [-0.3, 0.78, -0.28, 0.3], [0.3, 0.78, -0.28, 0.3],
        [0, 0.9, 0.38, 0.3], [0, 0.9, -0.42, 0.3], [-0.38, 0.6, 0, 0.28], [0.38, 0.6, 0, 0.28], [0, 0.55, 0.45, 0.24], [0, 0.55, -0.48, 0.24]])
        add(body, UNIT, pal.fur, x, y, z, r);
    headY = kind === "rabbit" ? 1.12 : kind === "capybara" ? 1.0 : 1.18;
  }

  // 무늬 (삼색·고등어 고양이)
  if (pal.spots) for (const [i, [x, y, z, r]] of [[0.24, 0.86, 0.12, 0.2], [-0.2, 0.84, -0.22, 0.22], [0.05, 0.98, -0.05, 0.18], [-0.26, 0.7, 0.2, 0.14]].entries())
    add(body, UNIT, pal.spots[i % pal.spots.length], x, y, z, r, r * 0.6, r * 1.1);

  // 머리
  const hz = biped ? 0.05 : kind === "capybara" ? 0.82 : kind === "sheep" ? 0.62 : 0.5;
  const head = grp(body, 0, biped ? 1.62 : headY, hz);
  const headC = kind === "sheep" ? pal.muzzle : pal.fur;
  if (kind === "capybara") add(head, UNIT, headC, 0, 0, 0.05, 0.42, 0.4, 0.55);
  else add(head, UNIT, headC, 0, 0, 0, kind === "sheep" ? 0.4 : 0.52, kind === "sheep" ? 0.42 : 0.48, kind === "sheep" ? 0.42 : 0.48);
  const fz = kind === "capybara" ? 0.55 : kind === "sheep" ? 0.4 : 0.45;
  const eyeY = kind === "capybara" ? 0.17 : 0.06, eyeX = kind === "capybara" ? 0.17 : kind === "sheep" ? 0.15 : 0.19;
  // 눈·볼
  for (const s of [-1, 1]) {
    if (kind === "sheep") add(head, UNIT, "#ffffff", s * eyeX, eyeY, fz - 0.06, 0.075);
    const ez = kind === "capybara" ? 0.47 : fz - 0.02;
    add(head, UNIT, pal.eye || "#1d1c18", s * eyeX, eyeY, ez, kind === "capybara" ? 0.055 : 0.06);
    add(head, UNIT, "#ffffff", s * eyeX + 0.02, eyeY + 0.025, ez + 0.045, 0.018);
    if (kind !== "capybara" && kind !== "sheep") add(head, UNIT, "#f5a3a3", s * 0.3, -0.1, fz - 0.12, 0.08, 0.05, 0.04);
  }
  // 주둥이·코
  if (kind === "dog" || kind === "bear") {
    add(head, UNIT, pal.muzzle, 0, -0.12, fz - 0.06, 0.2, 0.15, 0.14);
    add(head, UNIT, "#2a2320", 0, -0.06, fz + 0.06, 0.07, 0.05, 0.05);
  } else if (kind === "cat" || kind === "rabbit") {
    add(head, UNIT, pal.muzzle, -0.07, -0.13, fz - 0.06, 0.1, 0.08, 0.07);
    add(head, UNIT, pal.muzzle, 0.07, -0.13, fz - 0.06, 0.1, 0.08, 0.07);
    add(head, UNIT, "#f08a9a", 0, -0.07, fz - 0.01, 0.045, 0.035, 0.035);
    if (kind === "cat") for (const s of [-1, 1]) for (const a of [-0.12, 0.12]) {
      const w = add(head, AG.whisker, "#5d5a50", s * 0.3, -0.12 + a * 0.3, fz - 0.1);
      w.rotation.z = s * a;
    }
  } else if (kind === "capybara") {
    add(head, UNIT, pal.muzzle, 0, -0.06, 0.48, 0.3, 0.26, 0.16);
    for (const s of [-1, 1]) add(head, UNIT, "#2a2320", s * 0.08, -0.02, 0.62, 0.03);
  }
  // 귀
  const ear = (x, y, z) => { const e = grp(head, x, y, z); ears.push(e); return e; };
  if (kind === "dog") for (const s of [-1, 1]) {
    const e = ear(s * 0.42, 0.12, -0.02);
    add(e, UNIT, pal.ear, 0, -0.2, 0, 0.13, 0.28, 0.2);
    e.rotation.z = s * 0.25;
  } else if (kind === "cat") for (const s of [-1, 1]) {
    const e = ear(s * 0.27, 0.4, -0.02);
    add(e, AG.cone, pal.ear, 0, 0, 0);
    add(e, AG.cone, "#f5b8b8", 0, -0.03, 0.05, 0.6, 0.7, 0.4);
    e.rotation.z = -s * 0.3;
  } else if (kind === "bear") for (const s of [-1, 1]) {
    const e = ear(s * 0.36, 0.38, -0.04);
    add(e, UNIT, pal.ear, 0, 0, 0, 0.17, 0.17, 0.1);
    add(e, UNIT, pal.muzzle, 0, 0, 0.06, 0.09, 0.09, 0.05);
  } else if (kind === "rabbit") for (const s of [-1, 1]) {
    const e = ear(s * 0.17, 0.36, -0.06);
    add(e, UNIT, pal.ear, 0, 0.36, 0, 0.11, 0.4, 0.07);
    add(e, UNIT, "#f6c1c8", 0, 0.36, 0.04, 0.06, 0.3, 0.04);
    e.rotation.z = -s * 0.18;
  } else if (kind === "sheep") {
    for (const s of [-1, 1]) {
      const e = ear(s * 0.38, 0.06, -0.02);
      add(e, UNIT, pal.ear, s * 0.08, 0, 0, 0.16, 0.07, 0.1);
      e.rotation.z = -s * 0.3;
    }
    add(head, UNIT, pal.fur, 0, 0.36, -0.02, 0.26, 0.17, 0.24); // 앞머리 털
  } else if (kind === "capybara") {
    for (const s of [-1, 1]) { const e = ear(s * 0.3, 0.32, -0.18); add(e, UNIT, pal.ear, 0, 0, 0, 0.08, 0.07, 0.05); }
    add(head, UNIT, "#f39a2b", 0, 0.5, -0.05, 0.17, 0.15, 0.17); // 머리 위 귤
    const lf = add(head, AG.leaf, "#4f9a4a", 0.05, 0.68, -0.05);
    lf.rotation.z = -0.6;
  }
  // 꼬리
  if (kind === "dog") { tail = grp(body, 0, 0.85, -0.52); add(tail, AG.tailRod, pal.fur); tail.rotation.x = -0.7; }
  else if (kind === "cat") { tail = grp(body, 0, 0.75, -0.55); const t = add(tail, AG.catTail, pal.fur, 0, 0.32, 0); t.rotation.y = Math.PI / 2; t.rotation.z = -Math.PI / 2; }
  else if (kind === "rabbit") { tail = grp(body, 0, 0.62, -0.55); add(tail, UNIT, "#ffffff", 0, 0, 0, 0.14); }
  else if (kind === "bear") { tail = grp(body, 0, 0.55, -0.45); add(tail, UNIT, pal.fur, 0, 0, 0, 0.1); }
  else if (kind === "sheep") { tail = grp(body, 0, 0.8, -0.72); add(tail, UNIT, pal.fur, 0, 0, 0, 0.12); }

  g.userData.rig = { kind, body, head, legs, arms, ears, tail, phase: Math.random() * 6, hop: 0 };
  g.userData.headY = biped ? 2.4 : headY + 0.75;
  return g;
}

/** speed: 초당 이동 거리. 0이면 제자리에서 숨 쉬고 두리번거린다. */
export function animateAnimal(g, speed, dt, time) {
  const r = g.userData.rig;
  const k = Math.min(1, speed / 2.2);
  r.phase += dt * (4 + speed * 2.4);
  const s = Math.sin(r.phase);
  const idle = 1 - k;
  if (r.kind === "bear") {
    r.legs[0].rotation.x = s * 0.6 * k;
    r.legs[1].rotation.x = -s * 0.6 * k;
    r.arms[0].rotation.x = -s * 0.5 * k;
    r.arms[1].rotation.x = s * 0.5 * k;
    r.body.rotation.z = s * 0.1 * k + Math.sin(time * 1.3) * 0.03 * idle;
    r.body.position.y = Math.abs(Math.cos(r.phase)) * 0.06 * k;
  } else if (r.kind === "rabbit") {
    const hop = Math.abs(Math.sin(r.phase * 0.7));
    r.body.position.y = hop * 0.42 * k;
    r.body.rotation.x = Math.cos(r.phase * 0.7) * 0.18 * k;
    for (const [i, l] of r.legs.entries()) l.rotation.x = (i < 2 ? -1 : 1) * hop * 0.6 * k;
  } else {
    const amp = r.kind === "capybara" ? 0.45 : 0.7;
    r.legs[0].rotation.x = s * amp * k; r.legs[3].rotation.x = s * amp * k;
    r.legs[1].rotation.x = -s * amp * k; r.legs[2].rotation.x = -s * amp * k;
    r.body.position.y = Math.abs(Math.cos(r.phase)) * 0.05 * k;
  }
  // 숨쉬기·두리번
  const br = 1 + Math.sin(time * 2.2 + r.phase * 0.1) * 0.025 * idle;
  r.body.scale.set(1, br, 1);
  r.head.rotation.y = Math.sin(time * 0.6 + r.phase * 0.3) * 0.45 * idle;
  r.head.rotation.x = Math.sin(r.phase * 2) * 0.05 * k;
  // 꼬리·귀
  if (r.tail) {
    if (r.kind === "dog") r.tail.rotation.z = Math.sin(time * (10 + 6 * k)) * 0.6;
    else if (r.kind === "cat") r.tail.rotation.z = Math.sin(time * 1.4 + r.phase * 0.2) * 0.35;
    else r.tail.rotation.z = Math.sin(time * 6) * 0.15;
  }
  r.ears.forEach((e, i) => { e.rotation.x = Math.sin(time * 3 + i * 1.7 + r.phase * 0.3) * (r.kind === "rabbit" ? 0.12 : 0.08) + s * 0.08 * k; });
}

// ---------- 탈것을 탄 마을 사람: 자전거 · 휠체어 · 킥보드 ----------
// makePerson으로 만든 사람을 탈것 위에 앉히거나 세우고, animateRider로 페달·바퀴·발차기를 움직인다. +z가 앞.
const RG = {
  tire: new THREE.TorusGeometry(1, 0.11, 6, 20),
  spoke: new THREE.BoxGeometry(0.05, 1.9, 0.05),
  hub: new THREE.CylinderGeometry(0.12, 0.12, 0.22, 8).rotateZ(Math.PI / 2),
  bar: new THREE.CylinderGeometry(0.05, 0.05, 1, 6),
  box: new THREE.BoxGeometry(1, 1, 1),
};
function wheel(parent, r, color, x, y, z) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  const t = new THREE.Mesh(RG.tire, mat("#2a2829"));
  t.rotation.y = Math.PI / 2;
  t.scale.set(r, r, r);
  w.add(t);
  for (const a of [0, Math.PI / 3, -Math.PI / 3]) {
    const s = new THREE.Mesh(RG.spoke, mat(color));
    s.scale.set(1, r, 1);
    s.rotation.x = a;
    w.add(s);
  }
  w.add(new THREE.Mesh(RG.hub, mat(color)));
  w.children.forEach((m) => (m.castShadow = true));
  parent.add(w);
  return w;
}
// 두 점을 잇는 막대
function rod(parent, color, a, b, thick = 1) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = new THREE.Mesh(RG.bar, mat(color));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.scale.set(thick, A.distanceTo(B), thick);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true;
  parent.add(m);
  return m;
}
function slab(parent, color, sx, sy, sz, x, y, z) {
  const m = new THREE.Mesh(RG.box, mat(color));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** @param {"bike"|"chair"|"scooter"} kind @param {object} o makePerson 옵션 + o.vehicle(탈것 색) */
export function makeRider(kind, o) {
  const g = new THREE.Group();
  const person = makePerson(o);
  const r = person.userData.rig;
  const c = o.vehicle || "#d9483b";
  const wheels = [];
  g.add(person);
  if (kind === "bike") {
    wheels.push(wheel(g, 0.55, "#c9c6bf", 0, 0.55, 0.85), wheel(g, 0.55, "#c9c6bf", 0, 0.55, -0.75));
    rod(g, c, [0, 0.55, -0.75], [0, 1.2, -0.25], 1.3); // 뒷바퀴 → 안장
    rod(g, c, [0, 1.2, -0.25], [0, 1.25, 0.55], 1.3); // 윗대
    rod(g, c, [0, 0.62, 0.05], [0, 1.25, 0.55], 1.3); // 아랫대
    rod(g, c, [0, 0.55, -0.75], [0, 0.62, 0.05], 1.3);
    rod(g, c, [0, 0.55, 0.85], [0, 1.55, 0.62], 1.3); // 앞 포크
    rod(g, "#3b3530", [-0.42, 1.58, 0.6], [0.42, 1.58, 0.6], 1); // 핸들
    slab(g, "#3b3530", 0.26, 0.08, 0.42, 0, 1.28, -0.28); // 안장
    slab(g, "#e8d9b8", 0.42, 0.26, 0.32, 0, 1.38, 0.98); // 앞 바구니
    person.position.set(0, 0.32, -0.3);
    r.body.rotation.x = 0.28; // 몸을 앞으로 숙인다
    r.armL.rotation.x = r.armR.rotation.x = -1.05;
  } else if (kind === "chair") {
    for (const s of [-1, 1]) {
      wheels.push(wheel(g, 0.62, "#b9bcc2", s * 0.62, 0.62, -0.15));
      wheels.push(wheel(g, 0.17, "#55585e", s * 0.45, 0.17, 0.62));
      rod(g, "#55585e", [s * 0.45, 0.32, 0.62], [s * 0.45, 0.8, 0.35]);
      rod(g, "#55585e", [s * 0.48, 0.8, -0.45], [s * 0.48, 1.85, -0.52]); // 등받이 기둥 · 손잡이
      rod(g, "#55585e", [s * 0.48, 1.85, -0.52], [s * 0.48, 1.85, -0.78]);
    }
    slab(g, c, 0.95, 0.12, 0.85, 0, 0.82, -0.05); // 앉는 자리
    slab(g, c, 0.95, 0.85, 0.08, 0, 1.35, -0.5); // 등받이
    slab(g, "#55585e", 0.8, 0.05, 0.3, 0, 0.12, 0.92); // 발판
    person.position.set(0, -0.1, -0.05);
    r.legL.rotation.x = r.legR.rotation.x = -1.35; // 앉은 다리
    r.armL.rotation.z = 0.35; r.armR.rotation.z = -0.35;
  } else {
    wheels.push(wheel(g, 0.17, "#55585e", 0, 0.17, 0.62), wheel(g, 0.17, "#55585e", 0, 0.17, -0.55));
    slab(g, c, 0.36, 0.08, 1.15, 0, 0.24, 0.02); // 발판
    rod(g, "#9aa0a8", [0, 0.24, 0.62], [0, 1.95, 0.5], 1.2); // 손잡이 기둥
    rod(g, "#3b3530", [-0.4, 1.95, 0.5], [0.4, 1.95, 0.5], 1);
    person.position.set(0, 0.3, -0.15);
    r.armL.rotation.x = r.armR.rotation.x = -0.85;
    r.armL.rotation.z = 0.25; r.armR.rotation.z = -0.25;
  }
  g.userData.rig = r;
  g.userData.ride = { kind, wheels, person, roll: 0, kick: 0 };
  return g;
}

/** speed: 초당 이동 거리 */
export function animateRider(g, speed, dt, time) {
  const v = g.userData.ride, r = g.userData.rig;
  const k = Math.min(1, speed / 3);
  for (const w of v.wheels) {
    const rad = w.children[0].scale.x;
    w.rotation.x += (speed * dt) / rad;
  }
  r.head.rotation.y = Math.sin(time * 0.7 + r.phase) * 0.25;
  if (v.kind === "bike") { // 페달 밟기
    v.roll += speed * dt * 1.6;
    r.legL.rotation.x = -1.15 + Math.sin(v.roll) * 0.45;
    r.legR.rotation.x = -1.15 - Math.sin(v.roll) * 0.45;
    r.body.position.y = Math.abs(Math.sin(v.roll)) * 0.04 * k;
  } else if (v.kind === "chair") { // 바퀴 밀기
    v.roll += dt * (1.5 + speed * 1.2);
    const p = Math.sin(v.roll) * 0.45 * k;
    r.armL.rotation.x = r.armR.rotation.x = -0.25 + p;
    r.body.position.y = Math.sin(time * 2 + r.phase) * 0.015;
  } else { // 한 발로 땅 차기
    v.kick += dt * (2 + speed * 1.1);
    const s = Math.sin(v.kick);
    r.legL.rotation.x = 0;
    r.legR.rotation.x = k > 0.05 ? (s > 0 ? -s * 0.15 : -s * 0.85) : 0.05;
    r.body.position.y = Math.abs(s) * 0.03 * k;
  }
}
