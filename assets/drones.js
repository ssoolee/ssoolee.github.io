// 드론쇼: 불빛 드론 50대가 밤하늘에 떠올라 빛 커튼 → 하트 → 별 → 무지개 고리를 차례로 만들고 내려앉는다.
// 쇼 좌표는 에어쇼와 같다(x 오른쪽, y 위, 하트 가운데가 원점). root를 장면에 놓고 키운다.
// makeDroneShow()가 돌려주는 update(dt)를 매 프레임 부른다(dt가 0이면 멈춘다).
import * as THREE from "three";

export const DRONES = 50;
const CYCLE = 75; // 75초마다 한 번
const FIRST = 3; // 밤이 되고 3초 뒤 첫 쇼

const N = DRONES;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// 닫힌 꺾은선을 둘레 길이로 N등분한 점들 (위쪽 가운데에서 시계 방향으로)
function sampleLoop(pts) {
  const acc = [0];
  for (let i = 1; i <= pts.length; i++) acc.push(acc[i - 1] + pts[i - 1].distanceTo(pts[i % pts.length]));
  const L = acc[pts.length], out = [];
  for (let k = 0, j = 0; k < N; k++) {
    const d = (k / N) * L;
    while (acc[j + 1] < d) j++;
    const f = (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]);
    out.push(pts[j].clone().lerp(pts[(j + 1) % pts.length], f));
  }
  return out;
}

// 하트: 에어쇼 하트와 같은 식. 위 오목한 곳(t=0)에서 오른쪽 → 아래 끝 → 왼쪽으로
const heart = sampleLoop(Array.from({ length: 400 }, (_, i) => {
  const t = (i / 400) * Math.PI * 2;
  return new THREE.Vector3(0.95 * 16 * Math.sin(t) ** 3, 0.95 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 3, 0);
}));
// 다섯 꼭짓점 별: 맨 위 꼭짓점에서 시계 방향
const star = sampleLoop(Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 - (i * Math.PI) / 5, r = i % 2 ? 6.6 : 16.5;
  return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a) + 1, 0);
}));
// 이륙 자리(산 뒤 땅)와 빛 커튼(10 × 5)
const pad = Array.from({ length: N }, (_, i) => new THREE.Vector3(((i % 10) - 4.5) * 3.2, -40, (Math.floor(i / 10) - 2) * 3));
const curtain = Array.from({ length: N }, (_, i) => new THREE.Vector3(((i % 10) - 4.5) * 4.4, Math.floor(i / 10) * 4 - 6, 0));

const C = (h) => new THREE.Color(h);
const WHITE = C("#e8f0ff"), PINK = C("#ff3d6e"), GOLD = C("#ffd34d");
const hsl = new THREE.Color();

/**
 * 모양마다 (i, t, out위치, out색). 움직이는 모양은 t(쇼 안의 초)를 쓴다.
 */
const SHAPES = {
  pad: (i, t, p, c) => { p.copy(pad[i]); c.copy(WHITE); },
  curtain: (i, t, p, c) => {
    p.copy(curtain[i]);
    p.z += Math.sin(t * 2.2 + (i % 10) * 0.6) * 1.6; // 물결
    c.copy(WHITE).lerp(C("#7fb8ff"), 0.5 + 0.5 * Math.sin(t * 3 + i * 0.4));
  },
  heart: (i, t, p, c) => {
    const beat = Math.max(0, Math.sin(t * 5.2)) ** 6; // 두근두근
    p.copy(heart[i]).multiplyScalar(1 + 0.09 * beat);
    c.copy(PINK).lerp(C("#ffd0dc"), beat * 0.6);
  },
  star: (i, t, p, c) => {
    const a = (t - 21) * 0.55; // 세로축으로 천천히 돈다
    p.set(star[i].x * Math.cos(a), star[i].y, star[i].x * Math.sin(a));
    c.copy(GOLD).lerp(WHITE, Math.max(0, Math.sin(t * 9 + i * 1.7)) ** 8); // 반짝
  },
  ring: (i, t, p, c) => {
    const a = Math.PI / 2 - (i / N) * Math.PI * 2;
    const r = 15 + Math.sin(t * 3 + i * 0.5) * 0.8;
    p.set(r * Math.cos(a), r * Math.sin(a) + 2, 0);
    c.copy(hsl.setHSL(((i / N) + t * 0.35) % 1, 0.9, 0.6)); // 무지개가 빙글빙글
  },
};
// [모양, 이 모양으로 옮겨 가기 시작하는 초, 옮겨 가는 데 걸리는 초]
const STEPS = [
  ["pad", 0, 0],
  ["curtain", 0, 6],
  ["heart", 8, 3.2],
  ["star", 18, 3.2],
  ["ring", 28, 3.2],
  ["pad", 36, 6],
];
const END = 42.5;

export function makeDroneShow() {
  const root = new THREE.Group();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const uniforms = { uSize: { value: 2.6 }, uPx: { value: 400 }, uGlow: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      uniform float uSize, uPx;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(3.0, uSize * uPx / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float core = smoothstep(0.28, 0.0, d);       // 하얗게 빛나는 가운데
        float halo = exp(-d * d * 5.0) * 0.75;       // 둘레로 번지는 빛
        vec3 c = vColor * halo + mix(vColor, vec3(1.0), 0.6) * core;
        gl_FragColor = vec4(c * uGlow, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  const px = new THREE.Vector2(), ws = new THREE.Vector3();
  points.onBeforeRender = (renderer, _s, camera) => {
    renderer.getDrawingBufferSize(px);
    uniforms.uPx.value = ((px.y * camera.projectionMatrix.elements[5]) / 2) * root.getWorldScale(ws).x;
  };
  root.add(points);
  root.visible = false;

  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color();
  let clock = 0;
  function frame(t) {
    // 지금 옮겨 가는 중이거나 머무는 모양
    let k = 0;
    while (k + 1 < STEPS.length && t >= STEPS[k + 1][1]) k++;
    const [to, start, dur] = STEPS[k];
    const from = STEPS[Math.max(0, k - 1)][0];
    for (let i = 0; i < N; i++) {
      // 한 대씩 조금씩 늦게 출발해 줄지어 흘러간다
      const lag = dur ? (i / N) * Math.min(1.2, dur * 0.35) : 0;
      const f = dur ? ease((t - start - lag) / (dur - Math.min(1.2, dur * 0.35))) : 1;
      SHAPES[from](i, t, pA, cA);
      SHAPES[to](i, t, pB, cB);
      pA.lerp(pB, f);
      // 옮겨 가는 동안은 살짝 위로 부풀며 난다
      pA.y += Math.sin(Math.PI * f) * (dur ? 3 : 0);
      cA.lerp(cB, f);
      pos[i * 3] = pA.x; pos[i * 3 + 1] = pA.y; pos[i * 3 + 2] = pA.z;
      col[i * 3] = cA.r; col[i * 3 + 1] = cA.g; col[i * 3 + 2] = cA.b;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aColor.needsUpdate = true;
    // 이륙하며 불이 켜지고, 내려앉으며 꺼진다
    uniforms.uGlow.value = Math.min(clamp01(t / 1.5), clamp01((END - t) / 2));
  }

  return {
    root,
    /** 밤이 아니면 쉬고, 밤이 되면 처음부터 시작한다 */
    update(dt, night) {
      if (!night) { root.visible = false; clock = 0; return; }
      clock += dt;
      const t = (clock - FIRST) % CYCLE;
      root.visible = clock >= FIRST && t < END;
      if (root.visible) frame(t);
    },
  };
}
