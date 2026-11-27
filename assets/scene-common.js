// 마을 투어와 은하가 같이 쓰는 데이터·색·도우미
export const DATA = JSON.parse(document.getElementById("scene-data")?.textContent || '{"projects":[],"categories":[]}');

export const CAT_COLOR = {
  welfare: "#e07a5f", // 코럴
  yp: "#3f9b74",      // 강가 초록
  tool: "#e6a93a",    // 호박
  etc: "#8f7ad6",     // 보라
};
export const catColor = (k) => CAT_COLOR[k] || "#9a9488";

export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const darkQuery = matchMedia("(prefers-color-scheme: dark)");

export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// 0~1 사이 고정 난수 (새로고침해도 같은 마을)
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 원형 빛 번짐 텍스처
export function glowTexture(THREE, inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, inner.replace(/[\d.]+\)$/, "0.55)"));
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 번호 배지 텍스처
export function badgeTexture(THREE, text, color) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = "rgba(255,255,255,.95)";
  g.stroke();
  g.fillStyle = "#fff";
  g.font = "700 54px 'JetBrains Mono', ui-monospace, monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 화면에 보일 때만 그리기
export function whenVisible(el, cb) {
  let on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; cb(on && !document.hidden); }, { rootMargin: "100px" }).observe(el);
  document.addEventListener("visibilitychange", () => cb(on && !document.hidden));
}
