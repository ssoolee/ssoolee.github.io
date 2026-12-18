(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 시계 (한국 시간)
  const clock = document.getElementById("clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick();
    setInterval(tick, 1000);
  }

  // 나타나기
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.2 });
  document.querySelectorAll("[data-reveal], .langs").forEach((el, i) => {
    if (el.matches("[data-reveal]")) el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
    io.observe(el);
  });

  // 숫자 올라가기
  const n = document.querySelector("[data-count]");
  if (n && !reduce) {
    const target = +n.dataset.count, t0 = performance.now(), dur = 1100;
    n.textContent = "0";
    const step = (t) => {
      const k = Math.min(1, (t - t0 - 300) / dur);
      n.textContent = Math.round(target * (1 - Math.pow(1 - Math.max(0, k), 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // 아코디언
  const rows = [...document.querySelectorAll(".work-row")];
  const setOpen = (row, open) => {
    row.querySelector(".row-head").setAttribute("aria-expanded", open);
    row.querySelector(".row-panel").classList.toggle("open", open);
  };
  rows.forEach((row) => row.querySelector(".row-head").addEventListener("click", () => {
    const open = row.querySelector(".row-head").getAttribute("aria-expanded") !== "true";
    setOpen(row, open);
    if (open) history.replaceState(null, "", `#${row.id}`);
  }));

  const all = document.querySelector(".expand-all");
  all?.addEventListener("click", () => {
    const open = all.getAttribute("aria-pressed") !== "true";
    all.setAttribute("aria-pressed", open);
    all.textContent = open ? "모두 접기" : "모두 펼치기";
    rows.filter((r) => !r.hidden).forEach((r) => setOpen(r, open));
  });

  // 분류 필터
  const btns = [...document.querySelectorAll("[data-filter]")];
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.classList.toggle("on", x === b));
    const f = b.dataset.filter;
    rows.forEach((r) => (r.hidden = f !== "all" && r.dataset.cat !== f));
  }));

  // Board 분류: 다른 분류 타일은 흐리게 (배치는 그대로)
  const bbtns = [...document.querySelectorAll("[data-bfilter]")];
  const tiles = [...document.querySelectorAll(".tile")];
  bbtns.forEach((b) => b.addEventListener("click", () => {
    bbtns.forEach((x) => x.classList.toggle("on", x === b));
    const f = b.dataset.bfilter;
    tiles.forEach((t) => {
      const dim = f !== "all" && t.dataset.cat !== f;
      t.classList.toggle("is-dim", dim);
      t.querySelectorAll("a").forEach((l) => (dim ? l.setAttribute("tabindex", "-1") : l.removeAttribute("tabindex")));
    });
  }));

  // 마을 투어·은하에서 부르는 함수: 필터를 풀고 그 행을 열어 스크롤
  const openProject = (repo, scroll = true) => {
    const row = document.getElementById(repo);
    if (!row?.classList.contains("work-row")) return false;
    if (row.hidden) btns.find((b) => b.dataset.filter === "all")?.click();
    setOpen(row, true);
    if (scroll) row.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${repo}`);
    return true;
  };
  window.openProject = openProject;
  addEventListener("hashchange", () => openProject(decodeURIComponent(location.hash.slice(1))));

  // 주소에 #저장소이름 이 있으면 그 행을 열기
  const first = location.hash && decodeURIComponent(location.hash.slice(1));
  if (first && document.getElementById(first)?.classList.contains("work-row")) setTimeout(() => openProject(first), 50);
  else if (rows[0] && !matchMedia("(max-width: 760px)").matches) setOpen(rows[0], true); // 휴대폰은 모두 접힌 채(제목만)로 시작
})();
