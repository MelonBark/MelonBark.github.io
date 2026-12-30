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
  var hero = document.querySelector(".hero-lockup");
  var brand = document.querySelector(".brand .logo-lockup");
  var supportsScroll = CSS.supports("animation-timeline: scroll()");
  var dock = { x: 0, y: 0, scale: 1 };

  function measureDock() {
    if (!hero || !brand) return;
    var from = hero.getBoundingClientRect();
    var to = brand.getBoundingClientRect();
    dock.x = to.left + to.width / 2 - (from.left + from.width / 2);
    // The hero moves up with the page, so the end of a 320px dock range
    // needs the scroll distance added back into the vertical offset.
    dock.y = to.top + to.height / 2 - (from.top + from.height / 2) + window.scrollY + (supportsScroll ? 320 : 0);
    dock.scale = from.height ? to.height / from.height : 0.28;
    if (supportsScroll || reduce) {
      document.documentElement.style.setProperty("--dock-x", dock.x.toFixed(1) + "px");
      document.documentElement.style.setProperty("--dock-y", dock.y.toFixed(1) + "px");
      document.documentElement.style.setProperty("--dock-scale", dock.scale.toFixed(4));
    }
  }

  if (hero && brand && !reduce) {
    measureDock();
    window.addEventListener("resize", measureDock);
    if (!supportsScroll) {
      document.body.classList.add("dock-fallback");
      var onScroll = function () {
        var t = Math.min(1, Math.max(0, window.scrollY / 320));
        measureDock();
        document.documentElement.style.setProperty("--dock-x", (dock.x * t).toFixed(1) + "px");
        document.documentElement.style.setProperty("--dock-y", (dock.y * t).toFixed(1) + "px");
        document.documentElement.style.setProperty("--dock-scale", (1 - (1 - dock.scale) * t).toFixed(4));
        document.documentElement.style.setProperty("--dock-opacity", String(1 - t));
        document.documentElement.style.setProperty("--word-opacity", String(Math.max(0, 1 - t / 0.55)));
        document.documentElement.style.setProperty("--mel-shift", (-18 * t).toFixed(1) + "px");
        document.documentElement.style.setProperty("--bark-shift", (18 * t).toFixed(1) + "px");
        document.documentElement.style.setProperty("--header-opacity", String(Math.max(0, (t - 0.4) / 0.6)));
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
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
