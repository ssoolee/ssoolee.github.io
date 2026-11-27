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
const curated = conf.projects.filter((p) => byName.has(p.repo)); // 비공개·삭제된 저장소는 자동 제외
const known = new Set(curated.map((p) => p.repo));
const extra = snapshot.repos
  .filter((r) => !known.has(r.name))
  .sort((a, b) => b.pushed.localeCompare(a.pushed))
  .map((r) => ({ repo: r.name, cat: "etc", label: "Repo", ko: "", desc: r.description, feats: [], stack: r.language }));

const ordered = [...curated.filter((p) => p.featured), ...curated.filter((p) => !p.featured), ...extra];
const projects = ordered.map((p, i) => {
  const g = byName.get(p.repo);
  const url = p.url || g.homepage || g.pages_url || "";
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
const lastPush = projects.map((p) => p.gh.pushed).sort().at(-1);

// ---------- HTML ----------
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ymd = (iso) => iso.slice(0, 10).replaceAll("-", ".");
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
    ["Updated", ymd(g.pushed)],
    ["Created", ymd(g.created)],
    ["Status", p.retired ? "운영 중지" : p.url ? "운영 중" : "소스 공개"],
    ...(g.license ? [["License", g.license]] : []),
    ...(p.url && !p.retired ? [["Host", host(p.url)]] : []),
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const links = [
    p.url && !p.retired ? `<a class="cta" href="${esc(p.url)}" target="_blank" rel="noopener">열기 ↗</a>` : "",
    `<a class="cta ghost" href="${esc(g.html_url)}" target="_blank" rel="noopener">GitHub ↗</a>`,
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
const s = conf.site;
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.logo)} — 프로젝트 ${projects.length}개</title>
<meta name="description" content="${esc(`${s.heroLines.join(" ")} 프로젝트 ${projects.length}개`)}">
<meta property="og:title" content="${esc(s.logo)} — 프로젝트 ${projects.length}개">
<meta property="og:type" content="website">
<meta name="theme-color" content="#f5f1e8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14130f" media="(prefers-color-scheme: dark)">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%232f6b4f'/><path d='M6 19c3-3 5-3 8 0s5 3 8 0 4-2 4-2' stroke='%23f5f1e8' stroke-width='2.6' fill='none' stroke-linecap='round'/></svg>">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="assets/style.css">
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
<a class="skip" href="#work">목록으로 바로 가기</a>
<nav class="nav"><div class="nav-inner">
  <a class="nav-logo" href="#top">${esc(s.logo)}</a>
  <div class="nav-clock">${esc(s.clockLabel)} <b id="clock">--:--:--</b><span class="nav-stars"> · 공개 저장소 <b>${projects.length}</b></span></div>
  <div class="nav-spacer"></div>
  <div class="nav-links">
    <a href="#work">Work</a><a href="#stack">Stack</a><a href="#about">About</a>
    <a href="https://github.com/${OWNER}" target="_blank" rel="noopener">GitHub ↗</a>
  </div>
</div></nav>

<main id="top">
<header class="hero">
  <p class="kicker" data-reveal>${esc(s.kicker)}</p>
  <h1>
    ${s.heroLines.map((l) => `<span class="l" data-reveal>${esc(l)}</span>`).join("\n    ")}
    <span class="l" data-reveal>프로젝트 <span class="n" data-count="${projects.length}">${projects.length}</span>개</span>
  </h1>
  <p class="hero-copy" data-reveal>${s.heroCopy}</p>
  <div class="hero-meta" data-reveal>
    <span><b>${live}</b> 운영 중</span><span><b>${langs.length}</b> 언어</span><span>마지막 업데이트 <b>${ymd(lastPush)}</b></span>
  </div>
  <svg class="river" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 40 Q 150 10 300 40 T 600 40 T 900 40 T 1200 40"/>
    <path d="M0 56 Q 150 30 300 56 T 600 56 T 900 56 T 1200 56"/>
  </svg>
</header>

<section class="work" id="work" aria-label="프로젝트 목록">
  <div class="work-head">
    <h2 class="sec-title"><span>01</span>Work</h2>
    <div class="filters" role="group" aria-label="분류">
      <button class="on" data-filter="all">전체 <i>${projects.length}</i></button>
      ${cats.map((c) => `<button data-filter="${c.key}">${esc(c.label)} <i>${projects.filter((p) => p.cat === c.key).length}</i></button>`).join("\n      ")}
    </div>
    <button class="expand-all" type="button" aria-pressed="false">모두 펼치기</button>
  </div>
  <div class="work-list">${projects.map(row).join("")}
  </div>
</section>

<section class="stack" id="stack">
  <h2 class="sec-title"><span>02</span>Stack</h2>
  <div class="stack-grid">
    <div class="stack-group">
      <h3>Languages <small>GitHub 코드 비율</small></h3>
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
  <h2 class="sec-title"><span>03</span>About</h2>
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
  <span>저장소 정보는 GitHub에서 매일 자동으로 갱신됩니다 · 기준 ${ymd(snapshot.fetchedAt)}</span>
</footer>
<script src="assets/app.js" defer></script>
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
