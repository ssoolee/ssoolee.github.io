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

  // 주소에 #저장소이름 이 있으면 그 행을 열기
  const hit = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (hit?.classList.contains("work-row")) {
    setOpen(hit, true);
    setTimeout(() => hit.scrollIntoView({ block: "start" }), 50);
  } else if (rows[0]) {
    setOpen(rows[0], true);
  }
})();
