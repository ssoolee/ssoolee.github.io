// 프로젝트 은하: 분류마다 나선팔 하나, 프로젝트는 행성(크기 = 코드 양), 같은 기술을 쓰면 선으로 잇는다.
import * as THREE from "three";
import { DATA, catColor, reduceMotion, hasWebGL, rng, glowTexture, whenVisible } from "./scene-common.js";

const sec = document.getElementById("galaxy");
const canvas = document.getElementById("galaxy-canvas");

if (sec && canvas && DATA.projects.length && hasWebGL()) {
  try {
    init();
  } catch (e) {
    console.error(e);
    sec.classList.add("gx-off");
  }
} else {
  sec?.classList.add("gx-off");
}

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function init() {
  const stage = sec.querySelector(".galaxy-stage");
  const labelsEl = sec.querySelector(".gx-labels");
  const tip = sec.querySelector(".gx-tip");
  const legend = [...sec.querySelectorAll(".gx-legend button")];
  const P = DATA.projects;
  const cats = DATA.categories.map((c) => c.key);
  const rand = rng(42);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x07090f);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1500);
  const CAM_END = new THREE.Vector3(0, 30, 66);
  camera.position.copy(reduceMotion ? CAM_END : new THREE.Vector3(0, 70, 150));
  camera.lookAt(0, 0, 0);

  const world = new THREE.Group();
  let tilt = 0.18;
  world.rotation.x = tilt;
  scene.add(world);
  const galaxy = new THREE.Group();
  world.add(galaxy);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  galaxy.add(new THREE.PointLight(0xfff0d0, 1400, 0, 2));

  const glow = glowTexture(THREE);
  const dot = glowTexture(THREE);

  // 배경 별
  {
    const a = [], c = [];
    const col = new THREE.Color();
    for (let i = 0; i < 2600; i++) {
      const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(300 + rand() * 400);
      a.push(v.x, v.y, v.z);
      col.setHSL(0.58 + rand() * 0.12, 0.4, 0.6 + rand() * 0.4);
      c.push(col.r, col.g, col.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.8 })));
  }

  // 중심별
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe9c4, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.set(18, 18, 1);
  galaxy.add(core);
  galaxy.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff7e8 })));

  // 나선팔
  const TWIST = 0.075, R0 = 5, R1 = 46;
  const armAngle = (k) => (k / cats.length) * Math.PI * 2 + 0.4;
  const armXZ = (k, r) => { const a = armAngle(k) + r * TWIST; return [Math.cos(a) * r, Math.sin(a) * r]; };
  {
    const a = [], c = [];
    const col = new THREE.Color(), white = new THREE.Color("#fff6e6");
    for (let i = 0; i < 14000; i++) {
      let x, y, z;
      if (i % 5 === 0) { // 가운데 팽대부
        const r = Math.abs(gauss()) * 9;
        const th = rand() * Math.PI * 2;
        x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 1.6 * (1 - r / 12);
        col.copy(white).lerp(new THREE.Color("#ffcf8a"), rand() * 0.6);
      } else {
        const k = i % cats.length;
        const r = R0 + Math.pow(rand(), 0.8) * (R1 - R0);
        const spread = 0.8 + r * 0.07;
        [x, z] = armXZ(k, r);
        x += gauss() * spread; z += gauss() * spread; y = gauss() * 0.7;
        col.set(catColor(cats[k])).lerp(white, rand() * 0.55);
      }
      a.push(x, y, z);
      c.push(col.r, col.g, col.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    galaxy.add(new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.75, map: dot, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
    })));
  }

  // 행성
  const planets = [];
  const sphere = new THREE.SphereGeometry(1, 32, 16);
  cats.forEach((cat, k) => {
    const list = P.filter((p) => p.cat === cat);
    list.forEach((p, j) => {
      const r = 12 + ((j + 0.5) / list.length) * 27;
      const [x, z] = armXZ(k, r);
      const size = THREE.MathUtils.clamp(0.6 + (Math.log10(Math.max(p.bytes, 1000)) - 3) * 0.45, 0.65, 2.2);
      const color = new THREE.Color(p.retired ? "#7c7a76" : catColor(cat));
      const g = new THREE.Group();
      g.position.set(x, gauss() * 1.2, z);
      const mesh = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: p.retired ? 0.08 : 0.3, roughness: 0.55, transparent: true, opacity: p.retired ? 0.75 : 1,
      }));
      mesh.scale.setScalar(size);
      mesh.userData.i = planets.length;
      g.add(mesh);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: p.retired ? 0.15 : 0.5 }));
      halo.scale.setScalar(size * 5);
      g.add(halo);
      if (p.featured) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.5, size * 1.72, 64), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
        ring.rotation.x = Math.PI / 2.3;
        g.add(ring);
      }
      galaxy.add(g);
      const label = document.createElement("span");
      label.className = "gx-label";
      label.style.setProperty("--c", color.getStyle());
      label.innerHTML = `<b>${esc(p.num)}</b>${esc(p.title)}`;
      labelsEl.appendChild(label);
      planets.push({ p, g, mesh, halo, label, size, spin: 0.2 + rand() * 0.4 });
    });
  });

  // 같은 기술을 쓰는 프로젝트 잇기
  const edges = [];
  for (let i = 0; i < planets.length; i++)
    for (let j = i + 1; j < planets.length; j++) {
      const shared = planets[i].p.stack.filter((t) => planets[j].p.stack.includes(t));
      if (!shared.length) continue;
      const a = planets[i].g.position, b = planets[j].g.position;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y += 3 + a.distanceTo(b) * 0.12;
      const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(24);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0.05 + Math.min(shared.length, 3) * 0.035, depthWrite: false }));
      galaxy.add(line);
      edges.push({ a: i, b: j, line, base: line.material.opacity, shared });
    }

  // ---------- 상호작용 ----------
  let W = 1, H = 1;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const far = camera.aspect < 0.9 ? 1.6 : 1;
    CAM_END.set(0, 30 * far, 66 * far);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hover = -1, focus = null, dragging = false, moved = 0, lx = 0, ly = 0, vel = 0;

  function setHover(i, ev) {
    if (i === hover) { if (i >= 0 && ev) placeTip(ev); return; }
    hover = i;
    canvas.style.cursor = i >= 0 ? "pointer" : "grab";
    edges.forEach((e) => {
      const on = i >= 0 && (e.a === i || e.b === i);
      e.line.material.opacity = i < 0 ? e.base : on ? 0.85 : 0.04;
      e.line.material.color.set(on ? planets[i].mesh.material.color : 0xbfd0ff);
    });
    planets.forEach((pl, j) => pl.label.classList.toggle("hot", j === i));
    if (i < 0) { tip.classList.remove("on"); return; }
    const { p } = planets[i];
    const links = edges.filter((e) => e.a === i || e.b === i).length;
    tip.innerHTML = `<span class="tt-tag">${esc(p.num)} · ${esc(p.catLabel)}${p.retired ? " · 운영 중지" : ""}</span>
      <b>${esc(p.title)}</b>${p.ko ? `<span class="tt-ko">${esc(p.ko)}</span>` : ""}
      <span class="tt-stack">${esc(p.stack.join(" · ") || p.lang || "")}</span>
      <span class="tt-foot">연결 ${links}개 · 눌러서 보기</span>`;
    tip.style.setProperty("--c", planets[i].mesh.material.color.getStyle());
    tip.classList.add("on");
    if (ev) placeTip(ev);
  }
  function placeTip(ev) {
    const r = stage.getBoundingClientRect();
    let x = ev.clientX - r.left + 16, y = ev.clientY - r.top + 16;
    if (x + 240 > W) x -= 260;
    if (y + 130 > H) y -= 150;
    tip.style.transform = `translate(${x}px, ${y}px)`;
  }
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(planets.map((pl) => pl.mesh))[0];
    return hit ? hit.object.userData.i : -1;
  }

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener("pointermove", (e) => {
    if (dragging) {
      const dx = e.clientX - lx, dy = e.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX; ly = e.clientY;
      vel = dx * 0.006;
      galaxy.rotation.y += vel;
      tilt = THREE.MathUtils.clamp(tilt + dy * 0.004, -0.15, 1.1);
      if (moved > 6) setHover(-1);
      return;
    }
    if (e.pointerType === "mouse") setHover(pick(e), e);
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    if (moved < 6) {
      const i = pick(e);
      if (i >= 0) {
        if (e.pointerType !== "mouse" && hover !== i) { setHover(i, e); return; } // 터치: 첫 탭은 정보, 두 번째 탭에 이동
        const repo = planets[i].p.repo;
        if (!window.openProject?.(repo)) location.hash = repo;
      } else setHover(-1);
    }
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", () => (dragging = false));
  canvas.addEventListener("pointerleave", () => { if (!dragging) setHover(-1); });

  legend.forEach((b) => b.addEventListener("click", () => {
    focus = focus === b.dataset.cat ? null : b.dataset.cat;
    legend.forEach((x) => x.classList.toggle("on", x.dataset.cat === focus));
    planets.forEach((pl) => {
      const dim = focus && pl.p.cat !== focus;
      pl.mesh.material.opacity = dim ? 0.18 : pl.p.retired ? 0.75 : 1;
      pl.halo.material.opacity = dim ? 0.05 : pl.p.retired ? 0.15 : 0.5;
      pl.label.classList.toggle("dim", !!dim);
    });
    edges.forEach((e) => {
      const keep = !focus || (planets[e.a].p.cat === focus && planets[e.b].p.cat === focus);
      e.line.material.opacity = keep ? e.base * (focus ? 2.5 : 1) : 0.02;
    });
  }));

  // ---------- 루프 ----------
  const v = new THREE.Vector3();
  let running = false, last = performance.now(), time = 0;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    time += dt;

    if (!dragging) {
      vel *= 0.94;
      galaxy.rotation.y += vel + (reduceMotion || hover >= 0 ? 0 : dt * 0.035);
    }
    world.rotation.x += (tilt - world.rotation.x) * Math.min(1, dt * 6);
    camera.position.lerp(CAM_END, reduceMotion ? 1 : Math.min(1, dt * 1.6));
    camera.lookAt(0, 0, 0);

    planets.forEach((pl, i) => {
      pl.mesh.rotation.y += dt * pl.spin;
      const want = pl.size * (i === hover ? 1.35 : 1);
      pl.mesh.scale.setScalar(pl.mesh.scale.x + (want - pl.mesh.scale.x) * Math.min(1, dt * 10));
      pl.g.getWorldPosition(v);
      v.project(camera);
      const vis = v.z < 1;
      pl.label.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`;
      pl.label.style.visibility = vis ? "visible" : "hidden";
    });
    core.material.rotation = time * 0.05;
    renderer.render(scene, camera);
  }
  whenVisible(stage, (vis) => {
    if (vis && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!vis) running = false;
  });
  sec.classList.add("gl-ready");
}
