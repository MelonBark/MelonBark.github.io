(function () {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var melon = document.querySelector(".hero-melon");
  var copy = document.querySelector(".hero-copy");
  var supportsScroll = CSS.supports("animation-timeline: scroll()");
  var rollDistance = 0;
  var rollTurn = 0;
  var ticking = false;

  function sizeMelon() {
    if (!melon || !copy) return;
    var copyHeight = copy.getBoundingClientRect().height;
    var maxSize = window.innerWidth <= 800 ? window.innerWidth * 0.42 : copyHeight;
    var size = Math.max(96, Math.min(copyHeight, maxSize));
    document.documentElement.style.setProperty("--melon-size", size.toFixed(1) + "px");
  }

  function measureRoll() {
    if (!melon) return;
    var box = melon.getBoundingClientRect();
    var radius = Math.max(12, box.height / 2);
    var visible = box.width * 0.75;
    rollDistance = visible + 24;
    rollTurn = (rollDistance / (2 * Math.PI * radius)) * 360;
    document.documentElement.style.setProperty("--roll-distance", rollDistance.toFixed(1) + "px");
    document.documentElement.style.setProperty("--roll-turn", rollTurn.toFixed(2) + "deg");
  }

  function applyRoll() {
    ticking = false;
    if (!melon || reduce) return;
    var t = Math.min(1, Math.max(0, window.scrollY / 480));
    var fade = t < 0.78 ? 1 : 1 - (t - 0.78) / 0.22;
    document.documentElement.style.setProperty("--roll-x", (rollDistance * t).toFixed(1) + "px");
    document.documentElement.style.setProperty("--roll-deg", (rollTurn * t).toFixed(2) + "deg");
    document.documentElement.style.setProperty("--roll-opacity", String(Math.max(0, fade)));
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(applyRoll);
  }

  if (melon) {
    sizeMelon();
    measureRoll();
    window.addEventListener("resize", function () {
      sizeMelon();
      measureRoll();
      if (!supportsScroll && !reduce) applyRoll();
    });
    if (!reduce && !supportsScroll) {
      document.body.classList.add("roll-fallback");
      applyRoll();
      window.addEventListener("scroll", onScroll, { passive: true });
      if ("IntersectionObserver" in window) {
        var rollObserver = new IntersectionObserver(function () {
          measureRoll();
          applyRoll();
        });
        rollObserver.observe(melon);
      }
    } else if ("IntersectionObserver" in window) {
      var measureObserver = new IntersectionObserver(function () {
        sizeMelon();
        measureRoll();
      });
      measureObserver.observe(melon);
    }
  }

  var blinds = document.querySelectorAll(".what-we-do .blind");
  var whatWeDo = document.querySelector(".what-we-do");
  var supportsView = CSS.supports("animation-timeline: view()");
  var blindTicking = false;

  function blindRange(index) {
    if (window.innerWidth <= 800) return { start: 0, end: 1 };
    if (index === 0) return { start: 0, end: 0.7 };
    if (index === 1) return { start: 0.15, end: 0.85 };
    return { start: 0.3, end: 1 };
  }

  function applyBlinds() {
    blindTicking = false;
    if (!blinds.length || reduce) return;
    var vh = window.innerHeight;
    blinds.forEach(function (blind, index) {
      var box = blind.getBoundingClientRect();
      var height = Math.max(1, box.height);
      var entry = (vh - box.top) / height;
      var range = blindRange(index);
      var progress = (entry - range.start) / (range.end - range.start);
      if (entry >= range.end || box.bottom <= vh) progress = Math.max(progress, entry >= range.end ? 1 : progress);
      if (entry >= range.end) progress = 1;
      progress = Math.min(1, Math.max(0, progress));
      blind.style.setProperty("--blind-angle", (-90 * (1 - progress)).toFixed(2) + "deg");
    });
  }

  function onBlindScroll() {
    if (blindTicking) return;
    blindTicking = true;
    window.requestAnimationFrame(applyBlinds);
  }

  var process = document.querySelector(".process");
  var processSteps = process ? process.querySelectorAll(".steps li") : [];
  var stepTicking = false;
  var step2Landed = false;
  var step3Landed = false;

  function measureDrops() {
    if (processSteps.length < 3) return;
    var first = processSteps[0].getBoundingClientRect();
    var second = processSteps[1].getBoundingClientRect();
    var third = processSteps[2].getBoundingClientRect();
    process.style.setProperty("--drop-2-dist", Math.max(0, second.top - first.top).toFixed(1) + "px");
    process.style.setProperty("--drop-3-dist", Math.max(0, third.top - second.top).toFixed(1) + "px");
  }

  function sectionProgress() {
    var box = process.getBoundingClientRect();
    var vh = window.innerHeight;
    return Math.min(1, Math.max(0, (vh - box.top) / Math.max(1, box.height)));
  }

  function setBounce(step, landedFlagName) {
    var land = step.querySelector(".step-land");
    land.classList.remove("is-bouncing");
    void land.offsetWidth;
    land.classList.add("is-bouncing");
    land.addEventListener("animationend", function () {
      land.classList.remove("is-bouncing");
    }, { once: true });
  }

  function applySteps() {
    stepTicking = false;
    if (!process || processSteps.length < 3 || reduce) return;
    measureDrops();
    var progress = sectionProgress();
    var drop2 = Math.min(1, Math.max(0, (progress - 0.50) / 0.20));
    var drop3 = 0;
    if (step2Landed || drop2 >= 1) {
      drop3 = Math.min(1, Math.max(0, (progress - 0.76) / 0.20));
    }
    if (!supportsView) {
      process.style.setProperty("--drop-2", drop2.toFixed(3));
      process.style.setProperty("--drop-3", drop3.toFixed(3));
      process.style.setProperty("--line-2", drop2.toFixed(3));
      process.style.setProperty("--line-3", drop3.toFixed(3));
    }
    var dropEl2 = processSteps[1].querySelector(".step-drop");
    var dropEl3 = processSteps[2].querySelector(".step-drop");
    drop2 = Math.abs(dropEl2.getBoundingClientRect().top - processSteps[1].getBoundingClientRect().top) < 2.5 ? 1 : 0;
    drop3 = Math.abs(dropEl3.getBoundingClientRect().top - processSteps[2].getBoundingClientRect().top) < 2.5 ? 1 : 0;
    if (drop2 >= 0.995) {
      if (!step2Landed) {
        step2Landed = true;
        setBounce(processSteps[1]);
      }
    } else if (drop2 < 0.9) {
      step2Landed = false;
      processSteps[1].querySelector(".step-land").classList.remove("is-bouncing");
    }
    if (drop3 >= 0.995) {
      if (!step3Landed) {
        step3Landed = true;
        setBounce(processSteps[2]);
      }
    } else if (drop3 < 0.9) {
      step3Landed = false;
      processSteps[2].querySelector(".step-land").classList.remove("is-bouncing");
    }
  }

  function onStepScroll() {
    if (stepTicking) return;
    stepTicking = true;
    window.requestAnimationFrame(applySteps);
  }

  if (process && processSteps.length === 3 && !reduce && document.documentElement.classList.contains("js-motion")) {
    if (!supportsView) process.classList.add("steps-fallback");
    measureDrops();
    applySteps();
    window.addEventListener("scroll", onStepScroll, { passive: true });
    window.addEventListener("resize", onStepScroll);
  }

  if (blinds.length && whatWeDo && !reduce && document.documentElement.classList.contains("js-motion") && !supportsView) {
    whatWeDo.classList.add("blind-fallback");
    applyBlinds();
    window.addEventListener("scroll", onBlindScroll, { passive: true });
    window.addEventListener("resize", onBlindScroll);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (reg) {
        reg.unregister();
      });
    });
    if (window.caches) {
      caches.keys().then(function (keys) {
        keys.forEach(function (key) {
          caches.delete(key);
        });
      });
    }
  }
})();
