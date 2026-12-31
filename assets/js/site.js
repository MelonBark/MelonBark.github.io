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

  var cards = document.querySelectorAll(".what-we-do .card");
  var cardGrid = document.querySelector(".what-we-do .grid");
  function openCards() {
    cards.forEach(function (card) {
      card.classList.add("is-open");
    });
  }
  if (cards.length) {
    if (reduce || !document.documentElement.classList.contains("js-motion") || !("IntersectionObserver" in window) || !cardGrid) {
      openCards();
    } else {
      var cardObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              openCards();
              cardObserver.disconnect();
            }
          });
        },
        { rootMargin: "0px 0px -25% 0px", threshold: 0 }
      );
      cardObserver.observe(cardGrid);
    }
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
