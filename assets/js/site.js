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
  var melonDrop = document.querySelector(".hero-melon-drop");
  var copy = document.querySelector(".hero-copy");
  var supportsScroll = CSS.supports("animation-timeline: scroll()");
  var rollDistance = 0;
  var rollTurn = 0;
  var ticking = false;

  var melonSizedWidth = 0;

  function sizeMelon() {
    if (!melon || !copy) return;
    var viewport = document.documentElement.clientWidth;
    if (melonSizedWidth === viewport) return;
    var copyHeight = copy.getBoundingClientRect().height;
    var maxSize = viewport <= 800 ? viewport * 0.42 : copyHeight;
    var size = Math.max(96, Math.min(copyHeight, maxSize));
    document.documentElement.style.setProperty("--melon-size", size.toFixed(1) + "px");
    melonSizedWidth = viewport;
  }

  function measureRoll() {
    if (!melon) return;
    var radius = Math.max(12, melon.offsetHeight / 2);
    var visible = melon.offsetWidth * 0.75;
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

  function restDropTop() {
    if (!melonDrop) return 0;
    var parent = melonDrop.offsetParent || document.body;
    return parent.getBoundingClientRect().top + melonDrop.offsetTop - melonDrop.offsetHeight / 2;
  }

  function parkMelonDrop() {
    if (!melonDrop || reduce) return;
    var from = -(restDropTop() + melonDrop.offsetHeight + 28);
    document.documentElement.style.setProperty("--drop-from", from.toFixed(1) + "px");
    document.documentElement.classList.add("melon-drop-pending");
  }

  function finishMelonDrop() {
    document.documentElement.classList.remove("melon-drop-pending");
    document.body.classList.remove("melon-dropping");
    measureRoll();
  }

  function dropOffset(progress) {
    var from = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--drop-from")) || -480;
    function easeIn(t) { return t * t; }
    function easeOut(t) { return 1 - (1 - t) * (1 - t); }
    if (progress < 0.52) return from * (1 - easeIn(progress / 0.52));
    if (progress < 0.64) return -56 * easeOut((progress - 0.52) / 0.12);
    if (progress < 0.76) return -56 * (1 - easeIn((progress - 0.64) / 0.12));
    if (progress < 0.86) return -24 * easeOut((progress - 0.76) / 0.10);
    if (progress < 0.94) return -24 * (1 - easeIn((progress - 0.86) / 0.08));
    if (progress < 0.98) return -8 * easeOut((progress - 0.94) / 0.04);
    return -8 * (1 - Math.min(1, (progress - 0.98) / 0.02));
  }

  function startMelonDrop() {
    if (!melonDrop || reduce || !document.documentElement.classList.contains("js-motion")) {
      finishMelonDrop();
      return;
    }
    parkMelonDrop();
    document.body.classList.add("melon-dropping");
    var duration = 1550;
    function frame(now, started) {
      var progress = Math.min(1, (now - started) / duration);
      var y = dropOffset(progress);
      melonDrop.style.transform = "translate(25%, calc(-50% + " + y.toFixed(2) + "px))";
      if (progress < 1) {
        window.requestAnimationFrame(function (next) { frame(next, started); });
        return;
      }
      melonDrop.style.transform = "";
      document.body.dataset.melonDropDone = "1";
      finishMelonDrop();
    }
    document.documentElement.classList.remove("melon-drop-pending");
    melonDrop.style.transform = "translate(25%, calc(-50% + " + dropOffset(0).toFixed(2) + "px))";
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function (started) {
        frame(started, started);
      });
    });
  }

  if (melon) {
    sizeMelon();
    measureRoll();
    if (!reduce && document.documentElement.classList.contains("js-motion")) {
      parkMelonDrop();
      var dropScheduled = false;
      function scheduleDrop() {
        if (dropScheduled) return;
        dropScheduled = true;
        window.setTimeout(startMelonDrop, 150);
      }
      if (document.readyState === "complete") scheduleDrop();
      else window.addEventListener("load", scheduleDrop);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measureRoll();
      });
    }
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
        measureRoll();
      });
      measureObserver.observe(melon);
    }
  }

  var blinds = document.querySelectorAll(".what-we-do .blind");
  var whatWeDo = document.querySelector(".what-we-do");
  var supportsView = CSS.supports("animation-timeline: view()");
  var blindTicking = false;

  function gridGap() {
    var grid = whatWeDo && whatWeDo.querySelector(".grid");
    if (!grid) return 24;
    var gap = parseFloat(getComputedStyle(grid).rowGap);
    if (isNaN(gap)) return 24;
    return Math.max(24, gap);
  }

  function finishLine() {
    return window.innerHeight;
  }

  function easeMid(t) {
    return Math.pow(t, 1.7);
  }

  function blindProgress(blind, index) {
    var box = blind.getBoundingClientRect();
    var vh = window.innerHeight;
    var gap = gridGap();
    var startTop = vh * 0.9;
    var endTop = finishLine() - gap - box.height;
    if (endTop >= startTop - 8) endTop = startTop - 8;
    if (box.top >= startTop) return 0;
    if (box.top <= endTop) return 1;
    var linear = (startTop - box.top) / (startTop - endTop);
    return easeMid(Math.min(1, Math.max(0, linear)));
  }

  function applyBlinds() {
    blindTicking = false;
    if (!blinds.length || reduce) return;
    blinds.forEach(function (blind, index) {
      var progress = blindProgress(blind, index);
      var fade = 0;
      if (progress > 0.4) {
        var t = (progress - 0.4) / 0.6;
        fade = t * t * (3 - 2 * t);
      }
      blind.style.setProperty("--blind-angle", (-100 * (1 - progress)).toFixed(2) + "deg");
      blind.style.setProperty("--blind-copy", fade.toFixed(3));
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
  var step1Open = false;
  var blindSnapped = [false, false, false];
  var blindSnapReady = false;
  var snapTicking = false;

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

  function setUnfurled(step, open) {
    if (open) {
      step.classList.remove("is-rolling");
      step.classList.add("is-unfurled");
    } else if (step.classList.contains("is-unfurled")) {
      step.classList.remove("is-unfurled");
      step.classList.add("is-rolling");
    }
  }

  function setBounce(step) {
    var land = step.querySelector(".step-land");
    land.classList.remove("is-bouncing");
    void land.offsetWidth;
    land.classList.add("is-bouncing");
    land.addEventListener("animationend", function (event) {
      if (event.target !== land) return;
      land.classList.remove("is-bouncing");
      if ((step === processSteps[1] && step2Landed) || (step === processSteps[2] && step3Landed)) {
        setUnfurled(step, true);
      }
    });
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
    var drop2Top = dropEl2.getBoundingClientRect().top;
    var drop3Top = dropEl3.getBoundingClientRect().top;
    var step1Top = processSteps[0].getBoundingClientRect().top;
    var step2Top = processSteps[1].getBoundingClientRect().top;
    var step3Top = processSteps[2].getBoundingClientRect().top;
    var drop2Started = drop2Top - step1Top > 1.5;
    var drop3Started = drop3Top - step2Top > 1.5;
    processSteps[1].classList.toggle("is-waiting", !drop2Started);
    processSteps[2].classList.toggle("is-waiting", !drop3Started);
    processSteps[1].classList.toggle("is-falling", drop2Started && Math.abs(drop2Top - step2Top) >= 2.5);
    processSteps[2].classList.toggle("is-falling", drop3Started && Math.abs(drop3Top - step3Top) >= 2.5);
    drop2 = Math.abs(drop2Top - step2Top) < 2.5 ? 1 : 0;
    drop3 = Math.abs(drop3Top - step3Top) < 2.5 ? 1 : 0;
    var sectionTop = process.getBoundingClientRect().top;
    if (sectionTop < window.innerHeight * 0.92) {
      if (!step1Open) {
        step1Open = true;
        setUnfurled(processSteps[0], true);
      }
    } else if (sectionTop > window.innerHeight) {
      step1Open = false;
      setUnfurled(processSteps[0], false);
    }
    if (drop2 >= 0.995) {
      if (!step2Landed) {
        step2Landed = true;
        setBounce(processSteps[1]);
      }
    } else if (drop2 < 0.9) {
      step2Landed = false;
      processSteps[1].querySelector(".step-land").classList.remove("is-bouncing");
      setUnfurled(processSteps[1], false);
    }
    if (drop3 >= 0.995) {
      if (!step3Landed) {
        step3Landed = true;
        setBounce(processSteps[2]);
      }
    } else if (drop3 < 0.9) {
      step3Landed = false;
      processSteps[2].querySelector(".step-land").classList.remove("is-bouncing");
      setUnfurled(processSteps[2], false);
    }
  }

  function playSnap(card) {
    card.classList.remove("is-snapping");
    void card.offsetWidth;
    card.classList.add("is-snapping");
    card.addEventListener("animationend", function () {
      card.classList.remove("is-snapping");
    }, { once: true });
  }

  function watchSnaps() {
    snapTicking = false;
    if (!blinds.length || reduce) return;
    blinds.forEach(function (blind, index) {
      var card = blind.querySelector(".card");
      var progress = blindProgress(blind, index);
      if (progress >= 0.995) {
        if (!blindSnapped[index]) {
          blindSnapped[index] = true;
          if (blindSnapReady) playSnap(card);
        }
      } else if (progress < 0.9) {
        blindSnapped[index] = false;
        card.classList.remove("is-snapping");
      }
    });
    blindSnapReady = true;
  }

  function onSnapScroll() {
    if (snapTicking) return;
    snapTicking = true;
    window.requestAnimationFrame(watchSnaps);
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

  if (blinds.length && whatWeDo && !reduce && document.documentElement.classList.contains("js-motion")) {
    whatWeDo.classList.add("blind-fallback");
    applyBlinds();
    window.addEventListener("scroll", onBlindScroll, { passive: true });
    window.addEventListener("resize", onBlindScroll);
  }

  if (blinds.length && !reduce && document.documentElement.classList.contains("js-motion")) {
    watchSnaps();
    window.addEventListener("scroll", onSnapScroll, { passive: true });
    window.addEventListener("resize", onSnapScroll);
  }

  document.querySelectorAll(".product-demo").forEach(function (demo) {
    var video = demo.querySelector("video");
    var button = demo.querySelector(".product-demo-play");
    if (!video || !button) return;
    video.muted = true;
    if (reduce) {
      video.removeAttribute("autoplay");
      video.pause();
      button.hidden = false;
      button.addEventListener("click", function () {
        video.play();
        button.hidden = true;
      });
    } else {
      var playAttempt = video.play();
      if (playAttempt && playAttempt.catch) playAttempt.catch(function () {});
    }
  });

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
