// 에어쇼: 빨강·노랑·파랑 연기를 뿜는 곡예 비행기 세 대.
// 세 대가 나란히 들어와 함께 공중제비(루프)를 돌고 옆으로 한 바퀴 구른 뒤(배럴 롤),
// 두 대는 위로 솟구쳐 양쪽으로 갈라지며 하늘에 빨간 하트를 그리고, 남은 한 대가 하트를 꿰뚫는 파란 큐피드 화살을 긋는다.
// 쇼 좌표: x 오른쪽, y 위, z 화면 앞(카메라 쪽). 하트 가운데가 원점. root를 장면에 놓고 키운다.
// makeAirshow()가 돌려주는 update(dt)를 매 프레임 부른다(dt가 0이면 멈춘다).
import * as THREE from "three";
import { makePlane } from "./planes.js";

const RED = "#ff3d5e", YEL = "#ffc53a", BLU = "#2f7bff";
const CYCLE = 90; // 쇼는 90초마다 한 번
const FIRST = 7; // 처음 열고 7초 뒤 첫 쇼
const LIFE = 16; // 연기가 남아 있는 초
const GAP = 0.9; // 연기 알갱이 간격(쇼 단위)
const PLANE_SCALE = 0.55; // 비행기 길이 약 6.6
const TAIL = 6 * PLANE_SCALE;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 길 조각 ----------
const line = (a, b, step = 3) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step));
  return Array.from({ length: n + 1 }, (_, i) => a.map((v, k) => v + (b[k] - v) * (i / n)));
};
// (cx, cy) 중심 반지름 r 원호, 각도 a0 → a1, 깊이 z
const arc = (cx, cy, r, a0, a1, z = 0) => {
  const n = Math.ceil(Math.abs(a1 - a0) * r / 2) + 2;
  return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * (i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; });
};
// 하트 오른쪽 반쪽: 아래 뾰족한 끝(t=π) → 위 오목한 곳(t=0). side=-1이면 왼쪽 반쪽
const HS = 0.9, HY = 4.8;
const heartPt = (t, side) => [side * HS * 16 * Math.sin(t) ** 3, HS * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + HY, 0];
const heartHalf = (side) => Array.from({ length: 61 }, (_, i) => heartPt(Math.PI * (1 - i / 60), side));
const TIP = heartPt(Math.PI, 1), NOTCH = heartPt(0, 1);

const barrel = (turns = 1) => (f) => Math.PI * 2 * turns * smooth(0.1, 0.9, f);

/**
 * 셋이 함께 나는 앞부분: 들어오기 → 루프 → 배럴 롤 → (pull이면) 위로 솟구쳐 하트 아래 끝으로.
 * dy·dz는 대형 안에서의 자리. 솟구치는 동안 0으로 모여 하트 끝에서 만난다.
 */
function formation(dy, dz, color, pull) {
  const L = 14; // 대형이 나는 높이 (y = -L). 하늘이 좁아 하트 아래 끝 바로 밑을 난다
  const off = (pts) => pts.map(([x, y, z]) => [x, y + dy, z + dz]);
  const segs = [
    { pts: off(line([-170, -L, 0], [-55, -L, 0])), smoke: color },
    { pts: off(arc(-55, -L + 10, 10, -Math.PI / 2, Math.PI * 1.5)), smoke: color },
    { pts: off(line([-55, -L, 0], [-6, -L, 0])), smoke: color, roll: barrel(1) },
  ];
  if (pull) {
    // 하트 아래 끝으로 고개를 들며, 대형 자리에서 조금씩 모인다
    const r = TIP[1] + L, up = arc(TIP[0] - r, TIP[1], r, -Math.PI / 2, 0);
    up.unshift([-6, -L, 0]);
    segs.push({ pts: up.map(([x, y, z], i) => { const k = 1 - smooth(0, 1, i / (up.length - 1)); return [x, y + dy * k, z + dz * k]; }), smoke: color });
  }
  return segs;
}

// ---------- 한 번의 비행 ----------
function flight(start, v, segs) {
  const pts = [], marks = [];
  let d = 0, prev = null;
  for (const seg of segs) {
    const from = d;
    for (const p of seg.pts) {
      const q = new THREE.Vector3(...p);
      if (prev) { const s = prev.distanceTo(q); if (s < 1e-3) continue; d += s; }
      pts.push(q);
      prev = q;
    }
    marks.push({ from, to: d, seg });
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  curve.arcLengthDivisions = pts.length * 6;
  const L = curve.getLength(), k = L / d; // 꺾은선 길이 → 곡선 길이
  for (const m of marks) { m.from *= k; m.to *= k; }
  return { start, v, curve, L, marks, dur: L / v, end: start + L / v };
}
const segAt = (f, d) => f.marks.find((m) => d <= m.to) || f.marks[f.marks.length - 1];

export function makeAirshow() {
  const root = new THREE.Group();

  // ---------- 연기: 알갱이마다 태어난 시각을 적어 두고 셰이더에서 커지며 옅어지게 ----------
  const MAX = 2400;
  const geo = new THREE.BufferGeometry();
  const aPos = new Float32Array(MAX * 3), aCol = new Float32Array(MAX * 3), aBirth = new Float32Array(MAX).fill(-1e6);
  geo.setAttribute("position", new THREE.BufferAttribute(aPos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aColor", new THREE.BufferAttribute(aCol, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("birth", new THREE.BufferAttribute(aBirth, 1).setUsage(THREE.DynamicDrawUsage));
  const uniforms = { uTime: { value: 0 }, uLife: { value: LIFE }, uSize: { value: 1.7 }, uPx: { value: 400 } };
  const smokeMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float birth;
      uniform float uTime, uLife, uSize, uPx;
      varying vec3 vColor; varying float vA;
      void main() {
        float age = uTime - birth;
        vColor = aColor;
        if (age < 0.0 || age > uLife) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
        vec3 p = position + vec3(0.55, 0.3, 0.0) * age; // 바람에 천천히 밀려난다
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (1.0 + sqrt(age) * 0.85) * uPx / -mv.z;
        float k = age / uLife;
        vA = 0.85 * (1.0 - smoothstep(0.45, 1.0, k)) * min(1.0, 0.35 + age * 6.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, vA * smoothstep(0.5, 0.12, d));
        #include <colorspace_fragment>
      }`,
  });
  const smoke = new THREE.Points(geo, smokeMat);
  smoke.frustumCulled = false;
  smoke.renderOrder = 2;
  const px = new THREE.Vector2();
  smoke.onBeforeRender = (renderer, _s, camera) => {
    renderer.getDrawingBufferSize(px);
    uniforms.uPx.value = (px.y * camera.projectionMatrix.elements[5]) / 2 * root.getWorldScale(tmpS).x;
  };
  const tmpS = new THREE.Vector3();
  root.add(smoke);
  let ring = 0;
  const col = new THREE.Color();
  function puff(p, color, birth) {
    col.set(color);
    aPos.set([p.x, p.y, p.z], ring * 3);
    aCol.set([col.r, col.g, col.b], ring * 3);
    aBirth[ring] = birth;
    ring = (ring + 1) % MAX;
  }

  // ---------- 비행기 세 대와 순서 ----------
  const team = [
    { body: "#e8323f", trim: "#f6f3ea" },
    { body: "#f3f1ea", trim: "#e8323f" },
    { body: "#2a62d4", trim: "#f6f3ea" },
  ].map((c) => {
    const p = makePlane(c);
    p.group.scale.setScalar(PLANE_SCALE);
    p.group.visible = false;
    p.group.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    root.add(p.group);
    return { ...p, flights: [], fresh: true, lastD: 0, cur: null };
  });
  const [A, B, C] = team;
  const V = 19;
  // 빨강(A): 대형 가운데 → 하트 오른쪽 반쪽 → 카메라 쪽으로 빠져나간다
  A.flights.push(flight(0, V, [
    ...formation(0, 0, RED, true),
    { pts: heartHalf(1), smoke: RED },
    { pts: [NOTCH, [5, 3, 14], [14, -10, 45], [26, -26, 85]], smoke: null },
  ]));
  // 하양(B): 대형 앞줄 → 하트 왼쪽 반쪽 (뒤집어 날며 하트 안쪽을 본다)
  const flip = (f) => Math.PI * smooth(0, 0.3, f);
  B.flights.push(flight(0, V, [
    ...formation(-3, 9, YEL, true),
    { pts: heartHalf(-1), smoke: RED, roll: flip },
    { pts: [NOTCH, [-5, 3, 14], [-14, -10, 45], [-26, -26, 85]], smoke: null, roll: () => Math.PI },
  ]));
  // 파랑(C): 대형 뒷줄 → 하트 밑으로 지나가 오른쪽으로 빠졌다가, 하트가 다 그려지면 대각선으로 꿰뚫는 화살
  C.flights.push(flight(0.35, V, [
    ...formation(3, -9, BLU, false),
    { pts: [[-6, -11, -9], [40, -18, -9], [190, -34, -9]], smoke: null },
  ]));
  const heartDone = A.flights[0].start + A.flights[0].marks[4].to / V;
  C.flights.push(flight(heartDone + 0.8, 42, [
    { pts: line([-160, -50, 2], [-34, -10, 2], 6), smoke: null },
    { pts: line([-34, -10, 2], [36, 13, 2], 3), smoke: BLU, roll: barrel(2) },
    { pts: line([36, 13, 2], [170, 56, 2], 6), smoke: null },
  ]));

  // ---------- 매 프레임 ----------
  const f = new THREE.Vector3(), Lref = new THREE.Vector3(0, 0, -1), left = new THREE.Vector3(), up = new THREE.Vector3();
  const l2 = new THREE.Vector3(), u2 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  function pose(pl, fl, d, dt) {
    fl.curve.getPointAt(d / fl.L, pl.group.position);
    fl.curve.getTangentAt(d / fl.L, f).normalize();
    left.copy(Lref).addScaledVector(f, -f.dot(Lref));
    if (left.lengthSq() < 1e-4) left.set(1, 0, 0);
    left.normalize();
    up.crossVectors(f, left);
    const m = segAt(fl, d), roll = m.seg.roll ? m.seg.roll((d - m.from) / Math.max(1e-6, m.to - m.from)) : 0;
    const c = Math.cos(roll), s = Math.sin(roll);
    l2.copy(left).multiplyScalar(c).addScaledVector(up, s);
    u2.copy(up).multiplyScalar(c).addScaledVector(left, -s);
    m4.makeBasis(l2, u2, f);
    q.setFromRotationMatrix(m4);
    if (pl.fresh) { pl.group.quaternion.copy(q); pl.fresh = false; }
    else pl.group.quaternion.slerp(q, 1 - Math.exp(-dt * 14));
  }

  let clock = 0, prevTs = -1;
  return {
    root,
    setNight(on) {
      for (const pl of team) {
        pl.glass.emissiveIntensity = on ? 1.2 : 0;
        for (const l of pl.lights) l.emissiveIntensity = on ? 2.5 : 0.3;
      }
    },
    update(dt) {
      clock += dt;
      if (clock < FIRST) return;
      const ts = (clock - FIRST) % CYCLE;
      if (ts < prevTs) { aBirth.fill(-1e6); geo.attributes.birth.needsUpdate = true; } // 새 쇼: 지난 연기를 지운다
      prevTs = ts;
      uniforms.uTime.value = ts;
      let emitted = false;
      for (const pl of team) {
        const fl = pl.flights.find((x) => ts >= x.start && ts <= x.end);
        if (fl !== pl.cur) { pl.cur = fl; pl.fresh = true; pl.lastD = 0; }
        pl.group.visible = !!fl;
        if (!fl) continue;
        const d = (ts - fl.start) * fl.v;
        pose(pl, fl, d, dt);
        pl.prop.rotation.z += dt * 40;
        // 지나온 길을 따라 GAP마다 꼬리에서 연기를 남긴다 (화면 빠르기와 무관하게 같은 간격)
        while (pl.lastD + GAP <= d) {
          pl.lastD += GAP;
          const m = segAt(fl, pl.lastD);
          if (!m.seg.smoke) continue;
          fl.curve.getPointAt(pl.lastD / fl.L, p);
          fl.curve.getTangentAt(pl.lastD / fl.L, t);
          p.addScaledVector(t, -TAIL);
          puff(p, m.seg.smoke, fl.start + pl.lastD / fl.v);
          emitted = true;
        }
      }
      if (emitted) for (const k of ["position", "aColor", "birth"]) geo.attributes[k].needsUpdate = true;
    },
  };
}
