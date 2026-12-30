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
  var supportsScroll = CSS.supports("animation-timeline: scroll()");
  var rollDistance = 0;
  var rollTurn = 0;

  function measureRoll() {
    if (!melon) return;
    var box = melon.getBoundingClientRect();
    var radius = Math.max(12, box.height * 0.42);
    rollDistance = Math.min(window.innerWidth * 0.46, 520);
    rollTurn = (rollDistance / (2 * Math.PI * radius)) * 360;
    document.documentElement.style.setProperty("--roll-distance", rollDistance.toFixed(1) + "px");
    document.documentElement.style.setProperty("--roll-turn", rollTurn.toFixed(2) + "deg");
  }

  if (melon && !reduce) {
    measureRoll();
    window.addEventListener("resize", measureRoll);
    if (!supportsScroll) {
      document.body.classList.add("roll-fallback");
      var onScroll = function () {
        var t = Math.min(1, Math.max(0, window.scrollY / 420));
        var fade = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28;
        document.documentElement.style.setProperty("--roll-x", (rollDistance * t).toFixed(1) + "px");
        document.documentElement.style.setProperty("--roll-deg", (rollTurn * t).toFixed(2) + "deg");
        document.documentElement.style.setProperty("--roll-scale", (1 - 0.28 * t).toFixed(3));
        document.documentElement.style.setProperty("--roll-opacity", String(Math.max(0, fade)));
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    } else if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function () {
        measureRoll();
      });
      observer.observe(melon);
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
