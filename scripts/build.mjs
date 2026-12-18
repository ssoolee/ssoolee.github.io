// GitHub 저장소 정보를 받아 data/projects.json 의 설명과 합쳐 dist/ 에 정적 사이트를 만든다.
// 사용: node scripts/build.mjs            (GitHub API 조회 → data/repos.json 갱신 → dist 생성)
//       node scripts/build.mjs --offline  (저장된 data/repos.json 으로만 생성)
import { readFile, writeFile, mkdir, cp, rm, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const conf = JSON.parse(await readFile(path.join(ROOT, "data/projects.json"), "utf8"));
const OWNER = conf.site.owner;
const offline = process.argv.includes("--offline");

// ---------- GitHub 조회 ----------
async function gh(url) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-build" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${url}`, { headers });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json();
}

async function fetchRepos() {
  const list = await gh(`/users/${OWNER}/repos?per_page=100&type=owner&sort=pushed`);
  const pub = list.filter((r) => !r.private && !r.fork && !conf.site.exclude.includes(r.name));
  const out = [];
  for (const r of pub) {
    const languages = await gh(`/repos/${OWNER}/${r.name}/languages`).catch(() => ({}));
    out.push({
      name: r.name,
      description: r.description || "",
      html_url: r.html_url,
      homepage: r.homepage || "",
      pages_url: r.has_pages ? `https://${OWNER}.github.io/${r.name}/` : "",
      language: r.language || "",
      languages,
      stars: r.stargazers_count,
      forks: r.forks_count,
      topics: r.topics || [],
      license: r.license?.spdx_id || "",
      archived: r.archived,
      created: r.created_at,
      pushed: r.pushed_at,
    });
  }
  return { fetchedAt: new Date().toISOString(), repos: out };
}

let snapshot;
const snapPath = path.join(ROOT, "data/repos.json");
if (!offline) {
  try {
    snapshot = await fetchRepos();
    await writeFile(snapPath, JSON.stringify(snapshot, null, 2) + "\n");
    console.log(`GitHub에서 공개 저장소 ${snapshot.repos.length}개를 받았습니다.`);
  } catch (e) {
    console.warn(`GitHub 조회 실패, 저장된 data/repos.json 사용: ${e.message}`);
  }
}
snapshot ??= JSON.parse(await readFile(snapPath, "utf8"));

// ---------- 병합 ----------
const byName = new Map(snapshot.repos.map((r) => [r.name, r]));
// 소개 목록은 projects.json 이 기준. 공개 저장소가 있으면 별·언어·GitHub 링크를 덧붙인다.
const EMPTY = { description: "", html_url: "", homepage: "", pages_url: "", language: "", languages: {}, stars: 0, license: "", archived: false, created: "", pushed: "" };
const ordered = [...conf.projects.filter((p) => p.featured), ...conf.projects.filter((p) => !p.featured)];
const projects = ordered.map((p, i) => {
  const g = { ...EMPTY, ...(byName.get(p.repo) || {}) };
  const url = p.noOpen ? "" : p.url || g.homepage || g.pages_url || "";
  return { ...p, gh: g, num: String(i + 1).padStart(2, "0"), title: p.title || p.repo, url, retired: p.retired || g.archived };
});

// ---------- 집계 ----------
const langBytes = {};
for (const p of projects) for (const [k, v] of Object.entries(p.gh.languages || {})) langBytes[k] = (langBytes[k] || 0) + v;
const langs = Object.entries(langBytes).sort((a, b) => b[1] - a[1]);
const langTotal = langs.reduce((s, [, v]) => s + v, 0) || 1;

const LANG_NAMES = new Set(Object.keys(langBytes).concat(["HTML", "CSS", "JavaScript", "TypeScript"]));
const toolCount = {};
for (const p of projects)
  for (const t of new Set((p.stack || "").split(/[·/]/).map((s) => s.trim().replace(/\s+\d+(\.\d+)*$/, "")).filter(Boolean)))
    if (!LANG_NAMES.has(t)) toolCount[t] = (toolCount[t] || 0) + 1;
const tools = Object.entries(toolCount).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"));

const stars = projects.reduce((s, p) => s + p.gh.stars, 0);
const live = projects.filter((p) => p.url && !p.retired).length;
const lastPush = projects.map((p) => p.gh.pushed).filter(Boolean).sort().at(-1) || snapshot.fetchedAt;

// ---------- HTML ----------
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ymd = (iso = "") => iso.slice(0, 10).replaceAll("-", ".");
const catLabel = Object.fromEntries(conf.categories.map((c) => [c.key, c.label]));
const host = (u) => { try { return new URL(u).host + new URL(u).pathname.replace(/\/$/, ""); } catch { return u; } };

function row(p) {
  const g = p.gh;
  const tag = [p.label, catLabel[p.cat] || "기타", g.language, g.stars ? `★ ${g.stars}` : "", p.retired ? "운영 중지" : p.url ? "Live" : ""]
    .filter(Boolean).map(esc).join(" · ");
  const feats = p.feats?.length
    ? `<ul class="feats">${p.feats.map(([b, t]) => `<li><b>${esc(b)}</b>${esc(t)}</li>`).join("")}</ul>` : "";
  const spec = [
    ["Stack", p.stack || g.language || "—"],
    ...(g.pushed ? [["Updated", ymd(g.pushed)], ["Created", ymd(g.created)]] : []),
    ["Status", p.retired ? "운영 중지" : p.url ? "운영 중" : "소스 공개"],
    ...(g.license ? [["License", g.license]] : []),
    ...(p.url && !p.retired ? [["Host", host(p.url)]] : []),
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const links = [
    p.url && !p.retired ? `<a class="cta" href="${esc(p.url)}" target="_blank" rel="noopener">열기 ↗</a>` : "",
    g.html_url ? `<a class="cta ghost" href="${esc(g.html_url)}" target="_blank" rel="noopener">GitHub ↗</a>` : "",
  ].join("");
  return `
    <article class="work-row${p.retired ? " is-retired" : ""}" data-cat="${esc(p.cat)}" id="${esc(p.repo)}">
      <button class="row-head" aria-expanded="false" aria-controls="panel-${p.num}">
        <span class="row-num">${p.num}</span>
        <span class="row-main"><span class="row-tag">${tag}</span><span class="row-title">${esc(p.title)}${p.ko ? ` <small>${esc(p.ko)}</small>` : ""}</span></span>
        <svg class="row-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8 7 8-7"/></svg>
      </button>
      <div class="row-panel" id="panel-${p.num}" role="region"><div class="row-panel-in"><div class="panel">
        <div class="panel-text">
          <p class="lead">${esc(p.desc || g.description || "설명이 아직 없습니다.")}</p>
          ${feats}
          <div class="panel-links">${links}</div>
        </div>
        <dl class="panel-spec">${spec}</dl>
      </div></div></div>
    </article>`;
}

const cats = conf.categories.filter((c) => projects.some((p) => p.cat === c.key));

// Board: Xbox 대시보드처럼 크기가 다른 타일. 대표는 2×2, 운영 중지는 1×1, 나머지는 셋에 하나씩 2×1.
let wideTurn = 0;
function tile(p) {
  const g = p.gh;
  const size = p.featured ? "big" : p.retired ? "small" : ++wideTurn % 3 === 0 ? "wide" : "small";
  const href = p.url && !p.retired ? p.url : g.html_url;
  const state = p.retired ? "운영 중지" : p.url ? "Live" : "Code";
  const meta = [g.language, g.stars ? `★ ${g.stars}` : "", g.pushed ? ymd(g.pushed) : host(p.url)].filter(Boolean).map(esc).join(" · ");
  return `
    <div class="tile t-${size} tc-${esc(p.cat)}${p.retired ? " is-retired" : ""}" data-cat="${esc(p.cat)}">
      <a class="tile-hit" href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(p.title)} ${p.url && !p.retired ? "열기" : "GitHub"}"></a>
      <span class="tile-num" aria-hidden="true">${p.num}</span>
      <span class="tile-top"><span class="tile-label">${esc(p.label)}</span><span class="tile-state s-${state === "Live" ? "live" : state === "Code" ? "code" : "off"}">${state}</span></span>
      <span class="tile-body">
        <span class="tile-title">${esc(p.title)}</span>
        ${p.ko ? `<span class="tile-ko">${esc(p.ko)}</span>` : ""}
        ${size !== "small" ? `<span class="tile-desc">${esc(p.desc || g.description || "")}</span>` : ""}
        <span class="tile-meta">${meta}</span>
      </span>
      <a class="tile-more" href="#${esc(p.repo)}" aria-label="${esc(p.title)} 자세히 보기">자세히</a>
    </div>`;
}

// 3D 마을·은하가 읽는 데이터
const stackTokens = (p) => [...new Set((p.stack || "").split(/[·/]/).map((t) => t.trim().replace(/\s+\d+(\.\d+)*$/, "")).filter(Boolean))];
const sceneData = {
  owner: OWNER,
  logo: conf.site.logo,
  categories: cats,
  projects: projects.map((p) => ({
    num: p.num, repo: p.repo, title: p.title, ko: p.ko || "", cat: p.cat, catLabel: catLabel[p.cat] || "기타",
    label: p.label, desc: p.desc || p.gh.description || "", url: p.retired ? "" : p.url, retired: !!p.retired,
    featured: !!p.featured, stars: p.gh.stars, lang: p.gh.language,
    bytes: Object.values(p.gh.languages || {}).reduce((a, b) => a + b, 0) || 60000, stack: stackTokens(p), gh: p.gh.html_url,
  })),
};
const sceneJson = JSON.stringify(sceneData).replace(/</g, "\u003c");
const s = conf.site;
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.logo)} — 프로젝트 ${projects.length}개</title>
<meta name="description" content="${esc(`${s.heroLines.join(" ")} 프로젝트 ${projects.length}개`)}">
<meta property="og:title" content="AI행정앱제작소 본부 · ${esc(s.logo)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="AI행정앱제작소 본부">
<meta property="og:description" content="양평에서 직접 만든 Firebase 웹앱 마을 — 프로젝트 ${projects.length}개">
<meta property="og:url" content="https://${OWNER}.github.io/">
<meta property="og:image" content="https://${OWNER}.github.io/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="3D 마을 위로 비행선이 날고, 「AI행정앱제작소 본부」 글씨가 적힌 그림">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://${OWNER}.github.io/assets/og.jpg">
<meta name="theme-color" content="#f5f1e8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14130f" media="(prefers-color-scheme: dark)">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%232f6b4f'/><path d='M6 19c3-3 5-3 8 0s5 3 8 0 4-2 4-2' stroke='%23f5f1e8' stroke-width='2.6' fill='none' stroke-linecap='round'/></svg>">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="assets/style.css">
<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}</script>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"}}</script>
</head>
<body>
<a class="skip" href="#work">목록으로 바로 가기</a>
<nav class="nav"><div class="nav-inner">
  <a class="nav-logo" href="#top">${esc(s.logo)}</a>
  <div class="nav-clock">${esc(s.clockLabel)} <b id="clock">--:--:--</b><span class="nav-stars"> · 서비스 <b>${projects.length}</b></span></div>
  <div class="nav-spacer"></div>
  <div class="nav-links">
    <a href="#tour">Tour</a><a href="#board" class="nav-opt2">Board</a><a href="#work">Work</a><a href="#galaxy">Galaxy</a><a href="#stack" class="nav-opt">Stack</a>
    <a href="https://github.com/${OWNER}" target="_blank" rel="noopener">GitHub ↗</a>
  </div>
  <button class="theme-btn" id="theme-btn" type="button" aria-label="야간 모드" aria-pressed="false" title="야간 모드">🌙</button>
</div></nav>

<section class="tour" id="tour" aria-label="양평 마을 둘러보기" style="--stops:${projects.length}">
  <div class="tour-stage">
    <canvas id="tour-canvas" aria-hidden="true"></canvas>
    <div class="tour-scrim"></div>
    <div class="tour-ui">
      <header class="hero" id="top">
        <p class="kicker" data-reveal>${esc(s.kicker)}</p>
        <h1>
          ${s.heroLines.map((l) => `<span class="l" data-reveal>${esc(l)}</span>`).join("\n    ")}
          <span class="l" data-reveal>프로젝트 <span class="n" data-count="${projects.length}">${projects.length}</span>개</span>
        </h1>
        <p class="hero-copy" data-reveal>${s.heroCopy}</p>
        <div class="hero-meta" data-reveal>
          <span><b>${live}</b> 운영 중</span><span><b>${langs.length}</b> 언어</span><span>마지막 업데이트 <b>${ymd(lastPush)}</b></span>
        </div>
        <div class="tour-actions" data-reveal>
          <button class="tour-auto" type="button" aria-pressed="false">▶ 자동 투어</button>
          <button class="walk-btn" type="button">평안이와 걷기</button>
          <a class="tour-skip" href="#work">목록으로 바로 보기 ↓</a>
        </div>
      </header>

      <aside class="tour-card" aria-live="polite"></aside>
      <div class="ferry-ui" role="group" aria-label="양평환경선 투어 조작">
        <button class="fr-prev" type="button">◀ 이전</button>
        <span class="fr-help">Page Down 다음 · Page Up 이전 · Esc 끝내기</span>
        <button class="fr-next" type="button">다음 ▶</button>
        <button class="fr-exit" type="button">✕ 끝내기</button>
      </div>
      <button class="walk-btn walk-fab" type="button">평안이와 걷기</button>
      <div class="walk-ui">
        <p class="walk-help"><span class="wh-key">WASD·방향키 걷기 · Shift 달리기 · 끌어서 시점 · 휠 거리 · Esc 나가기</span><span class="wh-touch">조이스틱으로 걷기 · 화면을 끌어 시점 돌리기</span><span class="wh-dkey">W·↑ 앞으로 · S·↓ 뒤로 · A·D 방향 · Shift 빠르게 · E 내리기 · 끌어서 시점 · Esc 나가기</span><span class="wh-dtouch">조이스틱 위아래로 속도 · 좌우로 방향</span></p>
        <button class="walk-exit" type="button">✕ 걷기 끝내기</button>
        <button class="auto-btn" type="button" aria-pressed="false">🧭 자동 주행</button>
        <button class="drive-btn board-btn" type="button">🚢 배 타기 <kbd>E</kbd></button>
        <button class="drive-btn land-btn" type="button"><span>⚓ 여기서 내리기</span> <kbd>E</kbd></button>
        <div class="joy" aria-hidden="true"><i></i></div>
        <div class="dir-hint" aria-hidden="true"><b class="dh dh-prev"></b><b class="dh dh-next"></b><p class="dh-key"><span class="dhl dhl-next"></span><span class="dhl dhl-prev"></span></p></div>
      </div>
      <div class="npc-bubble" aria-live="polite"></div>
      <p class="tour-hint">스크롤하면 마을을 둘러봅니다</p>
      <div class="tour-progress" aria-hidden="true"><span class="tp-label"></span><span class="tp-bar"><i></i></span></div>
    </div>
  </div>
</section>

<main>

<section class="board" id="board" aria-label="전체 서비스 한눈에 보기">
  <div class="board-head">
    <h2 class="sec-title"><span>01</span>Board</h2>
    <p>서비스 ${projects.length}개를 한 화면에 모았습니다. 타일을 누르면 바로 열리고, ‘자세히’는 아래 목록의 설명으로 갑니다.</p>
  </div>
  <div class="board-stage">
    <div class="board-pivot" role="group" aria-label="분류">
      <button class="on" data-bfilter="all">전체 <i>${projects.length}</i></button>
      ${cats.map((c) => `<button data-bfilter="${c.key}"><b class="c-${c.key}"></b>${esc(c.label)} <i>${projects.filter((p) => p.cat === c.key).length}</i></button>`).join("\n      ")}
    </div>
    <div class="tiles">${projects.map(tile).join("")}
    </div>
  </div>
</section>

<section class="work" id="work" aria-label="프로젝트 목록">
  <div class="work-head">
    <h2 class="sec-title"><span>02</span>Work</h2>
    <div class="filters" role="group" aria-label="분류">
      <button class="on" data-filter="all">전체 <i>${projects.length}</i></button>
      ${cats.map((c) => `<button data-filter="${c.key}">${esc(c.label)} <i>${projects.filter((p) => p.cat === c.key).length}</i></button>`).join("\n      ")}
    </div>
    <button class="expand-all" type="button" aria-pressed="false">모두 펼치기</button>
  </div>
  <div class="work-list">${projects.map(row).join("")}
  </div>
</section>

<section class="galaxy" id="galaxy">
  <div class="galaxy-head">
    <h2 class="sec-title"><span>03</span>Galaxy</h2>
    <p>분류마다 나선팔이 하나씩 있습니다. 행성 크기는 코드 양이고, 같은 기술을 쓰는 프로젝트끼리 선으로 이었습니다.</p>
  </div>
  <div class="galaxy-stage">
    <canvas id="galaxy-canvas" aria-label="프로젝트 은하 지도"></canvas>
    <div class="gx-labels" aria-hidden="true"></div>
    <div class="gx-tip" role="tooltip"></div>
    <div class="gx-legend" role="group" aria-label="분류 강조">
      ${cats.map((c) => `<button data-cat="${c.key}"><i class="c-${c.key}"></i>${esc(c.label)}</button>`).join("")}
    </div>
    <p class="gx-help">끌어서 돌리고, 행성을 누르면 프로젝트로 갑니다</p>
  </div>
</section>

<section class="stack" id="stack">
  <h2 class="sec-title"><span>04</span>Stack</h2>
  <div class="stack-grid">
    <div class="stack-group">
      <h3>Languages <small>공개 저장소 코드 비율</small></h3>
      <ul class="langs">${langs.slice(0, 8).map(([k, v]) => {
        const pct = (v / langTotal) * 100;
        return `<li><span>${esc(k)}</span><span class="bar"><i style="--w:${pct.toFixed(1)}%"></i></span><em>${pct < 1 ? "<1" : pct.toFixed(0)}%</em></li>`;
      }).join("")}</ul>
    </div>
    <div class="stack-group">
      <h3>Frameworks · Services <small>프로젝트 수</small></h3>
      <ul class="chips">${tools.map(([k, n]) => `<li>${esc(k)}${n > 1 ? ` <i>${n}</i>` : ""}</li>`).join("")}</ul>
    </div>
  </div>
</section>

<section class="about" id="about">
  <h2 class="sec-title"><span>05</span>About</h2>
  <p class="about-text">${esc(s.about)}</p>
  <dl class="stats">
    <div><dt>프로젝트</dt><dd>${projects.length}</dd></div>
    <div><dt>운영 중인 서비스</dt><dd>${live}</dd></div>
    <div><dt>사용 언어</dt><dd>${langs.length}</dd></div>
    <div><dt>GitHub 별</dt><dd>${stars}</dd></div>
  </dl>
  <div class="contact">
    <p>작업이나 협업 이야기는 GitHub로 연락 주세요.</p>
    <a class="cta" href="https://github.com/${OWNER}" target="_blank" rel="noopener">github.com/${OWNER} ↗</a>
  </div>
</section>
</main>

<footer class="foot">
  <span>© ${new Date().getFullYear()} ${esc(OWNER)}</span>
  <span>모든 서비스는 Firebase Hosting에서 운영됩니다 · 기준 ${ymd(snapshot.fetchedAt)}</span>
</footer>
<script type="application/json" id="scene-data">${sceneJson}</script>
<script src="assets/app.js" defer></script>
<script type="module" src="assets/tour.js"></script>
<script type="module" src="assets/galaxy.js"></script>
</body>
</html>
`;

await mkdir(DIST, { recursive: true });
for (const f of await readdir(DIST)) await rm(path.join(DIST, f), { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(path.join(ROOT, "assets"), path.join(DIST, "assets"), { recursive: true });
await writeFile(path.join(DIST, "index.html"), html);
await writeFile(path.join(DIST, ".nojekyll"), "");
console.log(`dist/index.html 생성 — 프로젝트 ${projects.length}개 (운영 중 ${live})`);
