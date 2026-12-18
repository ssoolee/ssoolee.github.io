// 양평환경선: 양평군 수상 셔틀(쌍동선)을 원본 그림의 특징만 살려 로우폴리로 만든다.
// 흰 선체 두 개 + 남색 바닥, 자홍·초록 띠와 「맑은행복 양평」 표지, 큰 유리 객실,
// 검은 지붕 위 2층 조타실과 태양광 패널 차양. 뒤쪽은 난간 두른 열린 갑판이고, 양옆에 발판이 나온다.
// 좌표: +z가 뱃머리, x가 좌우, y = 0이 물높이. 길이 약 18.7, 폭 약 6.7.
import * as THREE from "three";

const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const PINK = "#d9246f", GREEN = "#1f8a57", NAVY = "#1d2b45";

/** 배 안에서 쓰는 자리(배 기준 좌표) */
export const FERRY = {
  deckY: 1.26,   // 뒤 갑판 바닥 높이
  standZ: -7.3,  // 평안이가 서는 자리 = 옆문 위치
  gateX: 3.1,    // 옆문 안쪽
  hullX: 3.35,   // 선체 바깥 면
  gangOut: 2.2,  // 발판이 뻗는 길이(수평)
  quayY: 0.45,   // 선착장 바닥 높이
};

const HULL = [[-9, -0.5], [-9, 1.2], [9.6, 1.2], [8.6, -0.15], [8.0, -0.6, 6.5, -0.6], [-8.6, -0.6]]; // 옆에서 본 선체
const CABIN = [[-3.6, 1.2], [-3.6, 3.9], [6.0, 3.9], [8.0, 2.0], [8.4, 1.2]]; // 옆에서 본 1층 객실

function shapeOf(pts) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    if (i === 0) s.moveTo(p[0], p[1]);
    else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else s.lineTo(p[0], p[1]);
  });
  s.closePath();
  return s;
}
// 옆모양(z, y)을 폭 w만큼 x 방향으로 밀어 낸 입체 (가운데 정렬)
function sideExtrude(pts, w) {
  const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: w, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); // 모양 x → 배 z, 밀어 낸 방향 → -x
  g.translate(w / 2, 0, 0);
  return g;
}

// 옆판 그림: 배 옆면(z0~z1, y0~y1)에 붙는 투명 캔버스. bowLeft이면 캔버스 왼쪽이 뱃머리.
function sideCanvas(z0, z1, y0, y1, ppu, bowLeft, outline, draw) {
  const c = document.createElement("canvas");
  c.width = Math.ceil((z1 - z0) * ppu);
  c.height = Math.ceil((y1 - y0) * ppu);
  const g = c.getContext("2d");
  const X = (z) => (bowLeft ? (z1 - z) : (z - z0)) * ppu;
  const Y = (y) => (y1 - y) * ppu;
  const path = (pts) => {
    g.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) g.moveTo(X(p[0]), Y(p[1]));
      else if (p.length === 4) g.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]));
      else g.lineTo(X(p[0]), Y(p[1]));
    });
    g.closePath();
  };
  g.save();
  path(outline);
  g.clip();
  draw(g, { X, Y, path, ppu, w: c.width, h: c.height });
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function drawHullSide(g, { X, Y, path, ppu }) {
  // 자홍 물결: 가운데쯤에서 가늘게 시작해 뱃머리로 갈수록 넓어진다
  g.fillStyle = PINK;
  path([[-2.6, 1.3], [9.9, 1.3], [9.9, 0.18], [5.5, 0.26, 2.0, 0.62], [-0.5, 1.0, -2.6, 1.3]]);
  g.fill();
  // 그 아래 초록 띠
  g.strokeStyle = GREEN;
  g.lineWidth = 0.15 * ppu;
  g.beginPath();
  g.moveTo(X(-6.5), Y(1.24));
  g.quadraticCurveTo(X(0.5), Y(0.55), X(9.9), Y(0.06));
  g.stroke();
  // 「맑은행복 양평」 표지
  const cx = X(7.0), cy = Y(0.78), r = 0.36 * ppu;
  g.strokeStyle = "#ffffff";
  g.fillStyle = "#ffffff";
  g.lineWidth = 0.07 * ppu;
  g.beginPath();
  g.arc(cx, cy, r, Math.PI * 1.05, Math.PI * 1.95);
  g.stroke();
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.15 + i * 0.175);
    star(g, cx + Math.cos(a) * r * 1.32, cy + Math.sin(a) * r * 1.32, 0.06 * ppu);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 ${Math.round(0.1 * ppu)}px ${FONT}`;
  g.fillText("맑은행복", cx, cy - r * 0.25);
  g.font = `800 ${Math.round(0.3 * ppu)}px ${FONT}`;
  g.fillText("양평", cx, cy + r * 0.55);
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

const GLASS = [[-3.3, 1.6], [-3.3, 3.45], [5.95, 3.45], [7.5, 1.95], [7.6, 1.6]];
function drawCabinSide(g, { X, Y, path, ppu }) {
  // 큰 유리창 + 창틀 + 가운데 문
  const grd = g.createLinearGradient(0, Y(3.45), 0, Y(1.6));
  grd.addColorStop(0, "#3d5466");
  grd.addColorStop(1, "#1f2c38");
  g.fillStyle = grd;
  path(GLASS);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.18)"; // 비친 하늘
  path([[-3.3, 3.45], [0.5, 3.45], [-1.5, 1.6], [-3.3, 1.6]]);
  g.fill();
  g.fillStyle = "#59656f"; // 안쪽 좌석
  for (let z = -2.8; z < 6.5; z += 0.95) g.fillRect(X(z) - 0.16 * ppu, Y(2.05), 0.32 * ppu, 0.32 * ppu);
  g.strokeStyle = "#f1f1ee";
  g.lineWidth = 0.08 * ppu;
  for (const z of [-1.3, 0.7, 3.0, 5.0]) { g.beginPath(); g.moveTo(X(z), Y(3.45)); g.lineTo(X(z), Y(1.6)); g.stroke(); }
  g.strokeStyle = "#cfd5d8";
  g.strokeRect(Math.min(X(1.55), X(2.35)), Y(3.4), 0.8 * ppu, 1.75 * ppu);
  // 위쪽 자홍 물결과 아래 초록 띠
  g.fillStyle = PINK;
  path([[0.4, 4.0], [8.6, 4.0], [8.6, 2.2], [6.6, 3.45], [3.0, 3.55]]);
  g.fill();
  path([[-3.7, 4.0], [-1.6, 4.0], [-3.7, 3.55]]);
  g.fill();
  g.fillStyle = GREEN;
  path([[-3.7, 1.42], [8.6, 1.3], [8.6, 1.12], [-3.7, 1.2]]);
  g.fill();
}
function drawCabinGlow(g, { path, X, Y, ppu }) {
  g.fillStyle = "#ffd08a";
  path(GLASS);
  g.fill();
  g.fillStyle = "#2a2420";
  for (const z of [-1.3, 0.7, 3.0, 5.0]) g.fillRect(X(z) - 0.04 * ppu, Y(3.45), 0.08 * ppu, 1.85 * ppu);
}

function roofTexture() {
  const W = 6.8, L = 9.8, ppu = 48;
  const c = document.createElement("canvas");
  c.width = W * ppu; c.height = L * ppu;
  const g = c.getContext("2d");
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  rr(0, 0, c.width, c.height, 1.4 * ppu);
  g.fillStyle = "#24272c";
  g.fill();
  g.save();
  g.clip();
  // 태양광 패널
  g.fillStyle = "#1c3350";
  const cell = 0.55 * ppu;
  for (let y = 0.6 * ppu; y < c.height - 0.6 * ppu; y += cell)
    for (let x = 0.5 * ppu; x < c.width - 0.5 * ppu; x += cell) g.fillRect(x + 1, y + 1, cell - 3, cell - 3);
  // 자홍·흰·초록 사선 띠 (뒤쪽 = 캔버스 위)
  const band = (x0, x1, col, w) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x0 * ppu, 0); g.lineTo((x0 + w) * ppu, 0);
    g.lineTo((x1 + w) * ppu, c.height); g.lineTo(x1 * ppu, c.height);
    g.closePath(); g.fill();
  };
  band(4.6, 1.6, PINK, 0.55);
  band(5.15, 2.15, "#f4f2ee", 0.3);
  band(5.45, 2.45, GREEN, 0.4);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function wakeTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d");
  for (let i = 0; i < 60; i++) {
    const y = Math.random() * 256, a = 0.25 + (1 - y / 256) * 0.6;
    g.fillStyle = `rgba(255,255,255,${a * Math.random()})`;
    g.fillRect(10 + Math.random() * 44, y, 2 + Math.random() * 8, 2 + Math.random() * 10);
  }
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "rgba(255,255,255,.85)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "source-over";
  const h = c.getContext("2d");
  h.globalCompositeOperation = "destination-in";
  const side = h.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, "rgba(0,0,0,0)"); side.addColorStop(0.5, "rgba(0,0,0,1)"); side.addColorStop(1, "rgba(0,0,0,0)");
  h.fillStyle = side;
  h.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

export function makeFerry() {
  const root = new THREE.Group();   // 위치·방향 (호수 위)
  const g = new THREE.Group();      // 흔들림
  root.add(g);
  root.rotation.order = "YXZ";
  const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true, ...extra });
  const white = M("#f4f3ef"), navy = M(NAVY), dark = M("#2a2d33", { roughness: 0.7 }), wood = M("#b98d5f", { roughness: 0.85 });
  const metal = M("#d4d8dc", { roughness: 0.35, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: "#33485a", roughness: 0.15, metalness: 0.35, emissive: "#ffd08a", emissiveIntensity: 0 });
  const add = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // 쌍동선 선체 두 개 + 남색 바닥
  const navyHull = [[-9.02, -0.62], [-9.02, 0.1], [8.8, 0.1], [8.6, -0.15], [8.0, -0.62, 6.5, -0.62], [-8.6, -0.62]];
  for (const s of [-1, 1]) {
    add(sideExtrude(HULL, 1.5), white, s * 2.6);
    add(sideExtrude(navyHull, 1.54), navy, s * 2.6, 0, 0, false);
  }
  // 두 선체를 잇는 갑판, 뒤 갑판 나무 바닥
  add(new THREE.BoxGeometry(6.7, 0.5, 17.4), white, 0, 0.95, -0.3);
  add(new THREE.BoxGeometry(6.56, 0.06, 5.3), wood, 0, FERRY.deckY - 0.03, -6.3, false);

  // 1층 객실 + 앞 유리
  add(sideExtrude(CABIN, 6.4), white);
  const wind = add(new THREE.PlaneGeometry(6.0, 2.62), glass, 0, 2.95, 7.02, false);
  wind.rotation.x = -Math.atan2(2.0, 1.85);
  // 뒷벽 유리문
  const door = add(new THREE.PlaneGeometry(2.4, 2.2), glass, 0, 2.35, -3.62, false);
  door.rotation.y = Math.PI;

  // 옆판 그림 (선체·객실). +x 쪽은 캔버스 왼쪽이 뱃머리
  const hullOutline = HULL;
  const cabinOutline = CABIN;
  const glowMats = [];
  for (const s of [-1, 1]) {
    const bowLeft = s > 0;
    const rotY = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    const hullTex = sideCanvas(-9.1, 9.7, -0.65, 1.3, 64, bowLeft, hullOutline, drawHullSide);
    const hp = add(new THREE.PlaneGeometry(18.8, 1.95), new THREE.MeshStandardMaterial({ map: hullTex, alphaTest: 0.4, roughness: 0.5 }), s * (FERRY.hullX + 0.012), 0.325, 0.3, false);
    hp.rotation.y = rotY;
    const cabTex = sideCanvas(-3.7, 8.5, 1.1, 4.0, 64, bowLeft, cabinOutline, drawCabinSide);
    const glowTex = sideCanvas(-3.7, 8.5, 1.1, 4.0, 32, bowLeft, cabinOutline, drawCabinGlow);
    const cm = new THREE.MeshStandardMaterial({ map: cabTex, alphaTest: 0.4, roughness: 0.3, metalness: 0.1, emissive: "#ffffff", emissiveMap: glowTex, emissiveIntensity: 0 });
    glowMats.push(cm);
    const cp = add(new THREE.PlaneGeometry(12.2, 2.9), cm, s * 3.212, 2.55, 2.4, false);
    cp.rotation.y = rotY;
  }

  // 2층: 검은 지붕, 유리 조타실, 태양광 차양
  add(new THREE.BoxGeometry(6.6, 0.16, 12.6), dark, 0, 3.98, 0.2);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), metal, s * 3.0, FERRY.deckY + 1.35, -5.9);
  add(new THREE.BoxGeometry(5.2, 0.12, 6.4), white, 0, 4.12, 1.6);
  add(new THREE.BoxGeometry(5.0, 1.15, 6.2), glass, 0, 4.75, 1.6);
  const canopyShape = new THREE.Shape();
  const cw = 6.8, cl = 9.8, cr = 1.4;
  canopyShape.moveTo(-cw / 2 + cr, -cl / 2);
  canopyShape.lineTo(cw / 2 - cr, -cl / 2); canopyShape.quadraticCurveTo(cw / 2, -cl / 2, cw / 2, -cl / 2 + cr);
  canopyShape.lineTo(cw / 2, cl / 2 - cr); canopyShape.quadraticCurveTo(cw / 2, cl / 2, cw / 2 - cr, cl / 2);
  canopyShape.lineTo(-cw / 2 + cr, cl / 2); canopyShape.quadraticCurveTo(-cw / 2, cl / 2, -cw / 2, cl / 2 - cr);
  canopyShape.lineTo(-cw / 2, -cl / 2 + cr); canopyShape.quadraticCurveTo(-cw / 2, -cl / 2, -cw / 2 + cr, -cl / 2);
  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, { depth: 0.22, bevelEnabled: false, curveSegments: 6 });
  canopyGeo.rotateX(Math.PI / 2); // 모양 y → 배 z, 두께는 아래로
  add(canopyGeo, dark, 0, 5.6, 1.6);
  const top = add(new THREE.PlaneGeometry(cw, cl), new THREE.MeshStandardMaterial({ map: roofTexture(), alphaTest: 0.4, roughness: 0.35, metalness: 0.2 }), 0, 5.605, 1.6, false);
  top.rotation.x = -Math.PI / 2;
  // 레이더·안테나
  add(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 10), white, 0, 5.75, 5.4);
  const radar = add(new THREE.BoxGeometry(1.0, 0.1, 0.16), white, 0, 5.95, 5.4);
  add(new THREE.CylinderGeometry(0.035, 0.05, 1.7, 5), metal, 2.7, 6.45, -2.4);

  // 난간: 뒤 갑판(옆문 자리는 비움), 2층 둘레
  const posts = [];
  const rails = [];
  const railLine = (a, b, y, h, gap = 0.9) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i++) posts.push([a[0] + ((b[0] - a[0]) * i) / n, y, a[1] + ((b[1] - a[1]) * i) / n, h]);
    rails.push([a, b, y + h]);
  };
  const DY = FERRY.deckY, X = 3.25, gz = FERRY.standZ;
  for (const s of [-1, 1]) {
    railLine([s * X, -8.95], [s * X, gz - 0.85], DY, 1.0);
    railLine([s * X, gz + 0.85], [s * X, -3.7], DY, 1.0);
  }
  railLine([-X, -8.95], [X, -8.95], DY, 1.0);
  for (const s of [-1, 1]) railLine([s * 3.2, -5.9], [s * 3.2, 6.3], 4.06, 0.8, 1.2);
  railLine([-3.2, -5.9], [3.2, -5.9], 4.06, 0.8, 1.2);
  {
    const geo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, 0.5, 0);
    const m = new THREE.InstancedMesh(geo, metal, posts.length);
    const o = new THREE.Object3D();
    posts.forEach(([x, y, z, h], i) => { o.position.set(x, y, z); o.scale.set(1, h, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    g.add(m);
    for (const [a, b, y] of rails) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const r = add(new THREE.CylinderGeometry(0.045, 0.045, len, 5), metal, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, false);
      r.rotation.set(Math.PI / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), 0, "YXZ");
    }
  }
  // 구명환, 긴 의자
  const buoy = M("#f07a2a", { flatShading: false });
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.3, 0.08, 8, 16), buoy, s * 1.9, DY + 0.55, -9.0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.6, 0.45, 0.55), M("#6d7a86"), s * 1.7, DY + 0.22, -4.3);

  // 발판(양쪽). 바깥 끝이 선착장 높이로 내려가도록 기울인다
  const gangs = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * FERRY.hullX, DY + 0.02, gz);
    p.rotation.order = "YXZ";
    p.rotation.y = s > 0 ? 0 : Math.PI;
    const drop = DY - FERRY.quayY;
    p.rotation.z = -Math.atan2(drop, FERRY.gangOut);
    const len = Math.hypot(drop, FERRY.gangOut);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1.1).translate(0.5, 0, 0), M("#9aa3ab", { roughness: 0.5, metalness: 0.3 }));
    plank.castShadow = true;
    p.add(plank);
    for (const zz of [-0.55, 0.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05).translate(0.5, 0.75, zz), metal);
      p.add(rail);
    }
    p.userData.len = len;
    p.scale.set(0.001, 1, 1);
    p.visible = false;
    g.add(p);
    return p;
  });

  // 물살: 두 선체 뒤로 끌리는 하얀 자국
  const wakeMat = new THREE.MeshBasicMaterial({ map: wakeTexture(), transparent: true, opacity: 0, depthWrite: false });
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 14), wakeMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(s * 2.6, 0.1, -15.5);
    root.add(w);
  }
  const bowMat = wakeMat.clone();
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.5), bowMat);
    w.rotation.set(-Math.PI / 2, 0, s * 0.5);
    w.position.set(s * 3.4, 0.11, 7.0);
    root.add(w);
  }

  return {
    root,
    radar,
    setNight(on) {
      glass.emissiveIntensity = on ? 0.9 : 0;
      for (const m of glowMats) m.emissiveIntensity = on ? 1.1 : 0;
    },
    /** side: 1(+x) 또는 -1, ext: 0~1 */
    setGang(side, ext) {
      gangs.forEach((p, i) => {
        const on = (i === 0 ? -1 : 1) === side ? ext : 0;
        p.visible = on > 0.01;
        p.scale.x = Math.max(0.001, on) * p.userData.len;
      });
    },
    update(time, speed) {
      const k = Math.min(1, speed / 25);
      g.position.y = Math.sin(time * 1.3) * 0.06 + k * 0.15;
      g.rotation.x = -k * 0.035 + Math.sin(time * 0.8) * 0.01;
      g.rotation.z = Math.sin(time * 0.9) * 0.018;
      radar.rotation.y = time * 1.8;
      wakeMat.opacity = k * 0.85;
      bowMat.opacity = k * 0.7;
    },
  };
}
