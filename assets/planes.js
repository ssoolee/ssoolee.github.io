// 뒷산 위를 오가는 노란색·빨간색 경비행기 두 대와, 두 비행기 뒤에 하나씩 매달려 펄럭이며 따라오는 축하 현수막.
// +z가 앞. root의 원점은 현수막을 끄는 노란 비행기, 빨간 비행기는 오른쪽 위 앞에서 나란히 난다.
// makeBannerPlanes()가 돌려주는 update(time, dt, turn)를 매 프레임 부른다.
import * as THREE from "three";

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, flatShading: true, ...o });

/** 날개가 위에 붙은 작은 프로펠러 비행기 한 대. 길이 약 12(코 +6.5 ~ 꼬리 -6). */
export function makePlane({ body, trim }) {
  const g = new THREE.Group();
  const shade = (m) => { m.castShadow = true; return m; };
  const bodyM = M(body), trimM = M(trim), dark = M("#2b2e33");
  const glass = new THREE.MeshStandardMaterial({ color: "#20303f", emissive: "#ffd27a", emissiveIntensity: 0, roughness: 0.2, metalness: 0.4 });

  // 동체: 앞이 굵고 꼬리로 가늘어진다 (원통의 +y를 +z로)
  const fus = shade(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.32, 10, 12).rotateX(Math.PI / 2), bodyM));
  fus.position.z = -0.6;
  g.add(fus);
  const cowl = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 1.6, 12).rotateX(Math.PI / 2), trimM));
  cowl.position.z = 5.2;
  g.add(cowl);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 10).rotateX(Math.PI / 2), M("#e9e9e4"));
  spinner.position.z = 6.4;
  g.add(spinner);
  const prop = new THREE.Group();
  prop.position.z = 6.15;
  for (const a of [0, Math.PI]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.08).translate(0, 1.05, 0), dark);
    b.rotation.z = a;
    prop.add(b);
  }
  g.add(prop);
  // 옆구리 줄무늬
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 7.5), trimM);
    st.position.set(s * 0.98, -0.15, 0.2);
    st.rotation.y = -s * 0.07;
    g.add(st);
  }
  // 조종석 유리창 (앞유리 + 옆창)
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.12), glass);
  wind.position.set(0, 1.0, 2.9);
  wind.rotation.x = -0.6;
  g.add(wind);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), glass);
    w.position.set(s * 1.08, 0.62, 1.6);
    w.rotation.y = s * Math.PI / 2;
    g.add(w);
  }
  // 위 날개, 끝은 다른 색
  const wing = shade(new THREE.Mesh(new THREE.BoxGeometry(15, 0.24, 2.3), bodyM));
  wing.position.set(0, 1.35, 1.6);
  g.add(wing);
  const lights = [];
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 2.32), trimM);
    tip.position.set(s * 6.9, 1.35, 1.6);
    g.add(tip);
    // 날개 끝 항법등: 왼쪽 빨강, 오른쪽 초록 (+x가 왼쪽 날개)
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshStandardMaterial({ color: s > 0 ? "#ff3b30" : "#34c759", emissive: s > 0 ? "#ff3b30" : "#34c759", emissiveIntensity: 0.3 }));
    nav.position.set(s * 7.75, 1.35, 1.6);
    g.add(nav);
    lights.push(nav.material);
    // 날개 버팀대
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 5), dark); // 동체 아래 옆에서 날개 밑으로
    strut.position.set(s * 2.35, 0.38, 1.6);
    strut.rotation.z = -s * 1.03;
    g.add(strut);
  }
  // 꼬리: 수평 꼬리날개와 수직 꼬리날개
  const stab = shade(new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 1.4), bodyM));
  stab.position.set(0, 0.15, -5.3);
  g.add(stab);
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0); finShape.lineTo(-2.2, 0); finShape.lineTo(-2.4, 2.4); finShape.lineTo(-1.2, 2.4); finShape.closePath();
  const fin = shade(new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08), trimM));
  fin.rotation.y = -Math.PI / 2; // 모양의 -x(뒤)를 -z로
  fin.position.set(0, 0.2, -3.8);
  g.add(fin);
  // 바퀴
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 5), dark);
    leg.position.set(s * 0.8, -1.3, 2.2);
    leg.rotation.z = -s * 0.5;
    g.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10).rotateZ(Math.PI / 2), dark);
    wheel.position.set(s * 1.2, -1.95, 2.2);
    g.add(wheel);
  }
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8).rotateZ(Math.PI / 2), dark);
  tw.position.set(0, -0.5, -5.2);
  g.add(tw);
  return { group: g, prop, glass, lights };
}

// 비행기 뒤에 매달려 펄럭이는 현수막 하나. parent 안에서 ship(같은 parent의 비행기) 꼬리에 줄로 잇는다.
function makeBanner({ text, font, parent, ship, BW = 30, BH = 5.6, at = [0, -2.2, -15] }) {
  const SEG = Math.round(BW * 1.5);
  const c = document.createElement("canvas");
  c.width = Math.round(BW * 46.7); c.height = 226;
  const g = c.getContext("2d");
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = "#d4a537"; g.lineWidth = 14; g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.strokeStyle = "#c8463a"; g.lineWidth = 5; g.strokeRect(30, 30, c.width - 60, c.height - 60);
  g.fillStyle = "#c8251f";
  g.font = `900 ${Math.round(c.height * 0.52)}px ${font}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const texBack = tex.clone(); // 뒷면에서도 글씨가 바로 읽히게 좌우를 뒤집는다
  texBack.wrapS = THREE.RepeatWrapping; texBack.repeat.x = -1;
  texBack.needsUpdate = true;
  // 폭(BW)이 비행기 뒤쪽(-z)으로 뻗는 세로 천: 로컬 x = 뒤로 간 거리(0 = 막대), y = 높이
  const bannerGeo = new THREE.PlaneGeometry(BW, BH, SEG, 2).translate(BW / 2, 0, 0);
  const base = bannerGeo.attributes.position.array.slice();
  const banner = new THREE.Group();
  banner.rotation.y = Math.PI / 2; // 로컬 +x → -z (뒤쪽)
  banner.position.set(...at);
  const front = new THREE.Mesh(bannerGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.FrontSide }));
  const back = new THREE.Mesh(bannerGeo, new THREE.MeshStandardMaterial({ map: texBack, roughness: 0.9, side: THREE.BackSide }));
  front.castShadow = back.castShadow = true;
  banner.add(front, back);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, BH + 0.6, 6), M("#6b5236"));
  banner.add(pole);
  parent.add(banner);
  // 비행기 꼬리와 현수막 막대 위·아래를 잇는 줄
  const rope = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#555a60" }));
  rope.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  parent.add(rope);
  const tail = new THREE.Vector3(0, -0.3, -5.6);

  function flutter(time, phase) {
    const pos = bannerGeo.attributes.position;
    const tm = time + phase;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const d = x / BW; // 0 앞 막대 → 1 끝
      const amp = 0.25 + d * 1.6;
      const wave = Math.sin(x * 0.55 + tm * 7) * amp + Math.sin(x * 0.23 - tm * 3.1 + y * 0.4) * amp * 0.45;
      pos.setXYZ(i, x + Math.sin(tm * 5 + x) * 0.05 * d, y - d * d * 0.8 + Math.sin(x * 0.4 + tm * 4) * 0.12 * d, wave);
    }
    pos.needsUpdate = true;
    bannerGeo.computeVertexNormals();
  }

  const top = new THREE.Vector3(), bot = new THREE.Vector3(), t = new THREE.Vector3();
  function updateRope() {
    const a = rope.geometry.attributes.position;
    top.set(0, BH / 2 + 0.3, 0); bot.set(0, -BH / 2 - 0.3, 0);
    banner.localToWorld(top); banner.localToWorld(bot);
    parent.worldToLocal(top); parent.worldToLocal(bot);
    t.copy(tail).applyMatrix4(ship.matrix);
    a.setXYZ(0, t.x, t.y, t.z); a.setXYZ(1, top.x, top.y, top.z);
    a.setXYZ(2, t.x, t.y, t.z); a.setXYZ(3, bot.x, bot.y, bot.z);
    a.needsUpdate = true;
  }

  return {
    update(time, turn, phase = 0) {
      // 현수막은 도는 반대쪽으로 늦게 따라오며 흔들린다
      banner.rotation.y = Math.PI / 2 + turn * 0.5 + Math.sin(time * 0.9 + phase) * 0.04;
      flutter(time, phase);
      ship.updateMatrix();
      parent.updateMatrixWorld();
      updateRope();
    },
  };
}

/**
 * @param {object} o
 * @param {string} o.text 노란 비행기 현수막 글씨
 * @param {string} [o.text2] 빨간 비행기 현수막 글씨
 * @param {string} o.font 캔버스 글꼴 이름들
 */
export function makeBannerPlanes({ text, text2, font }) {
  const root = new THREE.Group();
  const yellow = makePlane({ body: "#f5c518", trim: "#c8302a" });
  const red = makePlane({ body: "#d8342b", trim: "#f4f1e8" });
  const ship = yellow.group; // 현수막을 끄는 비행기
  root.add(ship);
  const wing = new THREE.Group(); // 빨간 비행기는 오른쪽(-x) 위 앞에서 나란히
  wing.position.set(-8, 4.5, 7);
  wing.add(red.group);
  root.add(wing);
  const planes = [yellow, red];

  // ---------- 현수막 ----------
  // 노란 비행기 현수막은 아래로, 빨간 비행기 현수막은 꼬리 높이로 끌어 두 장이 위아래로 겹치지 않는다.
  const banners = [makeBanner({ text, font, parent: root, ship })];
  if (text2) banners.push(makeBanner({ text: text2, font, parent: wing, ship: red.group, BW: 36, at: [0, 0.8, -14] }));

  return {
    root,
    setNight(on) {
      for (const p of planes) {
        p.glass.emissiveIntensity = on ? 1.2 : 0;
        for (const l of p.lights) l.emissiveIntensity = on ? 2.5 : 0.3;
      }
    },
    update(time, dt, turn = 0) {
      for (const p of planes) p.prop.rotation.z += dt * 38;
      // 선회할 때 날개를 기울이고, 두 대가 조금씩 다르게 오르내린다
      ship.rotation.z = -turn * 0.45 + Math.sin(time * 1.1) * 0.04;
      ship.position.y = Math.sin(time * 0.9) * 0.35;
      wing.rotation.z = -turn * 0.45 + Math.sin(time * 1.3 + 1) * 0.05;
      wing.position.y = 4.5 + Math.sin(time * 0.8 + 2) * 0.6;
      wing.position.z = 7 + Math.sin(time * 0.37) * 1.2;
      banners.forEach((b, i) => b.update(time, turn, i * 1.7));
    },
  };
}
