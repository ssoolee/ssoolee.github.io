// 뒷산 위를 오가는 아이보리색 비행선(경식 비행선 모양)과, 뒤에 매달려 펄럭이며 따라오는 축하 현수막.
// +z가 앞. makeAirship()이 돌려주는 update(time, dt)를 매 프레임 부른다.
import * as THREE from "three";

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25, flatShading: true, ...o });

/**
 * @param {object} o
 * @param {string} o.text 현수막 글씨
 * @param {string} o.font 캔버스 글꼴 이름들
 */
export function makeAirship({ text, font }) {
  const root = new THREE.Group();
  const ship = new THREE.Group();
  root.add(ship);
  const shade = (m) => { m.castShadow = true; return m; };

  // 선체: 앞이 둥글고 꼬리로 갈수록 가늘어지는 시가 모양
  const L = 44, R = 6;
  const prof = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24; // 0 꼬리 → 1 코
    const r = u < 0.62 ? Math.pow(Math.sin((u / 0.62) * Math.PI / 2), 0.75) : Math.pow(Math.cos(((u - 0.62) / 0.38) * Math.PI / 2), 0.55);
    prof.push(new THREE.Vector2(Math.max(0.02, r * R), (u - 0.5) * L));
  }
  const hullGeo = new THREE.LatheGeometry(prof, 28).rotateX(Math.PI / 2); // 길이 방향을 z로
  const silver = M("#f3ead3", { metalness: 0.08, roughness: 0.6 }); // 아이보리 선체
  ship.add(shade(new THREE.Mesh(hullGeo, silver)));
  // 뼈대 고리 (경식 비행선의 마디)
  const ringM = M("#d6c9a6", { metalness: 0.15 });
  for (let i = 1; i < 12; i++) {
    const u = i / 12, z = (u - 0.5) * L;
    const p = prof.reduce((a, b) => (Math.abs(b.y - z) < Math.abs(a.y - z) ? b : a));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.x + 0.03, 0.07, 4, 28), ringM);
    ring.position.z = z;
    ship.add(ring);
  }
  // 옆구리 띠
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.003, R * 1.003, 3.2, 28, 1, true).rotateX(Math.PI / 2), M("#2f5d8a", { side: THREE.DoubleSide }));
  band.position.z = 4;
  ship.add(band);

  // 꼬리 날개 (위·아래·좌·우)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0); finShape.lineTo(-7.5, 0); finShape.lineTo(-8.5, 4.6); finShape.lineTo(-4.2, 4.6); finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.25, bevelEnabled: false }).translate(0, 0, -0.125);
  const finM = M("#ebe0c2", { metalness: 0.1 });
  const stripeM = M("#c8463a");
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group();
    const fin = shade(new THREE.Mesh(finGeo, finM));
    fin.rotation.y = -Math.PI / 2; // 모양의 -x(뒤)를 -z로
    fin.position.set(0, 1.6, -L * 0.3);
    f.add(fin);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 3.6), stripeM);
    st.position.set(0, 5.4, -L * 0.3 - 6.1);
    f.add(st);
    f.rotation.z = (k * Math.PI) / 2;
    ship.add(f);
  }

  // 곤돌라(조종실)와 창문
  const gond = new THREE.Group();
  gond.position.set(0, -R - 0.9, 9);
  ship.add(gond);
  gond.add(shade(new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 6.5, 4, 10).rotateX(Math.PI / 2), M("#e9e3d6", { metalness: 0.1 }))));
  const winM = new THREE.MeshStandardMaterial({ color: "#2c3e52", emissive: "#ffd27a", emissiveIntensity: 0, roughness: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), winM);
    w.position.set(s * 1.16, 0.2, -2.6 + i * 1.05);
    w.rotation.y = s * Math.PI / 2;
    gond.add(w);
  }
  for (const s of [-1, 1]) { // 곤돌라를 매다는 버팀대
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 5), ringM);
    strut.position.set(s * 0.7, 1.1, 0);
    gond.add(strut);
  }

  // 엔진 4개와 돌아가는 프로펠러
  const props = [];
  const engM = M("#c9bc98", { metalness: 0.2 });
  for (const [x, y, z] of [[-4.6, -4.4, 2], [4.6, -4.4, 2], [-4.2, -4.0, -8], [4.2, -4.0, -8]]) {
    const e = new THREE.Group();
    e.position.set(x, y, z);
    e.add(shade(new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 3, 8).rotateX(Math.PI / 2), engM)));
    const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x) * 0.5, 0.15, 0.4), ringM);
    arm.position.x = -Math.sign(x) * Math.abs(x) * 0.25;
    arm.position.y = 0.5;
    e.add(arm);
    const p = new THREE.Group();
    p.position.z = -1.45;
    for (const a of [0, Math.PI / 2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.06), M("#3b3d42"));
      b.rotation.z = a;
      p.add(b);
    }
    e.add(p);
    props.push(p);
    ship.add(e);
  }

  // ---------- 현수막 ----------
  const BW = 30, BH = 5.6, SEG = 44;
  const c = document.createElement("canvas");
  c.width = 1400; c.height = 226;
  const g = c.getContext("2d");
  const draw = () => {
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#d4a537"; g.lineWidth = 14; g.strokeRect(10, 10, c.width - 20, c.height - 20);
    g.strokeStyle = "#c8463a"; g.lineWidth = 5; g.strokeRect(30, 30, c.width - 60, c.height - 60);
    g.fillStyle = "#c8251f";
    g.font = `900 ${Math.round(c.height * 0.52)}px ${font}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 140);
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const texBack = tex.clone(); // 뒷면에서도 글씨가 바로 읽히게 좌우를 뒤집는다
  texBack.wrapS = THREE.RepeatWrapping; texBack.repeat.x = -1;
  texBack.needsUpdate = true;
  // 폭(BW)이 비행선 뒤쪽(-z)으로 뻗는 세로 천: 로컬 x = 뒤로 간 거리(0 = 막대), y = 높이
  const bannerGeo = new THREE.PlaneGeometry(BW, BH, SEG, 2).translate(BW / 2, 0, 0);
  const base = bannerGeo.attributes.position.array.slice();
  const banner = new THREE.Group();
  banner.rotation.y = Math.PI / 2; // 로컬 +x → -z (뒤쪽)
  banner.position.set(0, -2.5, -L / 2 - 7);
  const front = new THREE.Mesh(bannerGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.FrontSide }));
  const back = new THREE.Mesh(bannerGeo, new THREE.MeshStandardMaterial({ map: texBack, roughness: 0.9, side: THREE.BackSide }));
  front.castShadow = back.castShadow = true;
  banner.add(front, back);
  // 앞쪽 막대와 비행선 꼬리를 잇는 줄
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, BH + 0.6, 6), M("#6b5236"));
  banner.add(pole);
  root.add(banner);
  const ropeM = new THREE.LineBasicMaterial({ color: "#555a60" });
  const ropeGeo = new THREE.BufferGeometry();
  ropeGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  const rope = new THREE.LineSegments(ropeGeo, ropeM);
  root.add(rope);
  const tail = new THREE.Vector3(0, -0.5, -L / 2 + 0.6);

  function flutter(time) {
    const pos = bannerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const d = x / BW; // 0 앞 막대 → 1 끝
      const amp = 0.25 + d * 1.6;
      const wave = Math.sin(x * 0.55 + time * 7) * amp + Math.sin(x * 0.23 - time * 3.1 + y * 0.4) * amp * 0.45;
      pos.setXYZ(i, x + Math.sin(time * 5 + x) * 0.05 * d, y - d * d * 0.8 + Math.sin(x * 0.4 + time * 4) * 0.12 * d, wave);
    }
    pos.needsUpdate = true;
    bannerGeo.computeVertexNormals();
  }

  function updateRope() {
    const a = rope.geometry.attributes.position;
    const top = new THREE.Vector3(0, BH / 2 + 0.3, 0), bot = new THREE.Vector3(0, -BH / 2 - 0.3, 0);
    banner.localToWorld(top); banner.localToWorld(bot);
    root.worldToLocal(top); root.worldToLocal(bot);
    const t = tail.clone().applyMatrix4(ship.matrix);
    a.setXYZ(0, t.x, t.y, t.z); a.setXYZ(1, top.x, top.y, top.z);
    a.setXYZ(2, t.x, t.y - 0.6, t.z); a.setXYZ(3, bot.x, bot.y, bot.z);
    a.needsUpdate = true;
  }

  return {
    root,
    setNight(on) { winM.emissiveIntensity = on ? 1.4 : 0; },
    update(time, dt, turn = 0) {
      for (const [i, p] of props.entries()) p.rotation.z += dt * (14 + i);
      ship.rotation.z = -turn * 0.35 + Math.sin(time * 0.7) * 0.02; // 선회할 때 살짝 기운다
      ship.position.y = Math.sin(time * 0.5) * 0.4;
      // 현수막은 비행선이 도는 반대쪽으로 늦게 따라오며 흔들린다
      banner.rotation.y = Math.PI / 2 + turn * 0.5 + Math.sin(time * 0.9) * 0.04;
      flutter(time);
      ship.updateMatrix();
      banner.updateMatrixWorld();
      updateRope();
    },
  };
}
