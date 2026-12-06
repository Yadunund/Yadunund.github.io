(() => {
  const trackerNum = document.getElementById("tracker-num");
  const trackerYear = document.getElementById("tracker-year");
  const progress = document.getElementById("progress");
  const pager = document.getElementById("pager");
  const pagerLabel = document.getElementById("pager-label");
  const pages = [...document.querySelectorAll(".page")];

  const label = (el) => {
    if (!el) return ["COVER", ""];
    if (el.id === "talks") return ["ON AIR", "●"];
    if (el.id === "workshop") return ["ANNUAL", "∞"];
    if (el.id === "origins") return ["#1", "ORIGINS"];
    return [`#${el.dataset.num}`, el.dataset.year];
  };

  let current = -1;
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    const mid = innerHeight * 0.35;
    current = -1;
    pages.forEach((p, i) => {
      if (p.getBoundingClientRect().top < mid) current = i;
    });
    const [num, year] = label(pages[current]);
    trackerNum.textContent = num;
    trackerYear.textContent = year;
    pagerLabel.textContent = current < 0 ? "Cover" : `${num} ${year}`.trim();
    pager.classList.toggle("show", scrollY > innerHeight * 0.6);
  };
  let queued = false;
  const onScrollFrame = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      onScroll();
    });
  };
  addEventListener("scroll", onScrollFrame, { passive: true });
  addEventListener("resize", onScrollFrame);
  onScroll();

  const goTo = (i) => {
    const target = i < 0 ? 0 : pages[Math.min(i, pages.length - 1)];
    if (target === 0) scrollTo({ top: 0, behavior: "smooth" });
    else scrollTo({ top: target.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" });
  };
  const turn = (dir, from) => {
    const idx = from ? pages.indexOf(from.closest(".page")) : current;
    goTo(dir === "next" ? idx + 1 : idx - 1);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) {
      const id = a.getAttribute("href");
      const target = id === "#top" || id === "#" ? null : document.querySelector(id);
      if (target || id === "#top") {
        e.preventDefault();
        if (target) target.scrollIntoView({ behavior: "smooth" });
        else scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    const b = e.target.closest("[data-turn]");
    if (b) turn(b.dataset.turn, b.closest(".page") ? b : null);
  });
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector("dialog[open]") || e.target.closest("input, textarea, [contenteditable]")) return;
    if (e.key === "ArrowRight") turn("next");
    else if (e.key === "ArrowLeft") turn("prev");
  });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const desktop = matchMedia("(min-width: 768px)").matches;

  document.querySelectorAll("[data-split]").forEach((el) => {
    el.innerHTML = [...el.textContent].map((c) => `<span class="ch">${c}</span>`).join("");
  });

  gsap
    .timeline({ defaults: { ease: "back.out(1.8)" } })
    .from(".cover-frame", { y: 40, rotate: -2, opacity: 0, duration: 0.6, ease: "power3.out" })
    .from(".mh-small", { x: -60, opacity: 0, duration: 0.4 }, "-=0.2")
    .from(".mh-big .ch", { yPercent: -120, rotate: () => gsap.utils.random(-25, 25), opacity: 0, stagger: 0.035, duration: 0.5 }, "-=0.2")
    .from(".cover-art", { scale: 0.85, rotate: 3, opacity: 0, duration: 0.6 }, "-=0.6")
    .from(".cover-art img", { yPercent: 30, duration: 0.7, ease: "power3.out" }, "-=0.4")
    .from(".cover-bubble", { scale: 0, transformOrigin: "20% 100%", duration: 0.45 }, "-=0.2")
    .from(".cover-burst", { scale: 0, rotate: -120, duration: 0.6, ease: "elastic.out(1, 0.5)" }, "-=0.2")
    .from(".featuring li, .who > *", { y: 16, opacity: 0, stagger: 0.04, duration: 0.3 }, "-=0.5");

  if (desktop) gsap.to(".cover-burst", { rotate: 12, scale: 1.06, yoyo: true, repeat: -1, duration: 1.4, ease: "sine.inOut", delay: 2 });

  const once = (el, start = "top 88%") => ({ trigger: el, start, once: true });
  const quiet = { y: 16, opacity: 0, duration: 0.25, ease: "power2.out", clearProps: "transform,opacity" };
  gsap.utils.toArray(".meanwhile span, .intro, .socials, .section-title").forEach((el) =>
    gsap.from(el, { ...quiet, scrollTrigger: once(el) })
  );

  // build section animations in small idle-time chunks so first scroll isn't blocked
  const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 16));
  const queue = [];
  const drain = (deadline) => {
    while (queue.length && deadline.timeRemaining() > 2) queue.shift()();
    if (queue.length) idle(drain);
    else ScrollTrigger.refresh();
  };
  const later = (fn) => queue.push(fn);

  // calm reading: each splash turns once, briefly, the same way on every page; everything else fades up once
  gsap.utils.toArray(".issue-head, .onair-head, .annual-head, .origins-head").forEach((head) => later(() => {
    let shade = head.querySelector(".turn-shade");
    if (!shade) {
      shade = document.createElement("span");
      shade.className = "turn-shade";
      head.appendChild(shade);
    }
    gsap
      .timeline({ scrollTrigger: once(head, "top 85%") })
      .fromTo(head, { rotateY: desktop ? -20 : -12, transformOrigin: "0% 50%" }, { rotateY: 0, duration: 0.3, ease: "power2.out", clearProps: "transform" })
      .fromTo(shade, { opacity: 0.6 }, { opacity: 0, duration: 0.3, ease: "power1.out" }, 0);
  }));

  later(() => ScrollTrigger.batch(".panel, .power, .tv, .back", {
    start: "top 92%",
    once: true,
    onEnter: (els) => gsap.from(els.filter((el) => el.getBoundingClientRect().bottom > 0), { ...quiet, stagger: 0.06 }),
  }));
  idle(drain);

})();
