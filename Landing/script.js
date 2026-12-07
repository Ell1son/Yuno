(function () {
  "use strict";

  var ids = ["home", "features", "about", "start"];
  var screens = ids.map(function (id) {
    return document.getElementById(id);
  });
  var header = document.getElementById("hd");
  var burger = document.getElementById("burger");
  var dotsBox = document.getElementById("dots");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var current = 0;
  var locked = false;

  /* ---------- side dots ---------- */
  ids.forEach(function (id, n) {
    var b = document.createElement("button");
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", id);
    b.addEventListener("click", function () {
      go(n);
    });
    dotsBox.appendChild(b);
  });

  /* ---------- switching screens ---------- */
  function go(n, fromHash) {
    if (n < 0 || n >= ids.length) return;
    if (locked && !fromHash) return;
    if (n === current && !fromHash) return;

    current = n;
    locked = true;
    setTimeout(function () {
      locked = false;
    }, 750);

    screens.forEach(function (s, k) {
      s.classList.toggle("active", k === n);
      s.classList.toggle("past", k < n);
    });
    Array.prototype.forEach.call(dotsBox.children, function (d, k) {
      d.classList.toggle("on", k === n);
      d.setAttribute("aria-selected", k === n);
    });
    Array.prototype.forEach.call(
      document.querySelectorAll("nav .link"),
      function (b) {
        b.classList.toggle("on", b.dataset.go === ids[n]);
      },
    );

    document.body.dataset.i = n;
    screens[n].scrollTop = 0;
    closeMenu();

    if (ids[n] === "about") countUp();

    if (!fromHash) {
      try {
        history.replaceState(
          null,
          "",
          n ? "#" + ids[n] : location.pathname + location.search,
        );
      } catch (e) {}
    }
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-go],[data-next]");
    if (!t) return;
    if (t.hasAttribute("data-next")) go(current + 1);
    else go(ids.indexOf(t.dataset.go));
  });

  /* wheel: switch only when the current screen can't scroll any further */
  document.addEventListener(
    "wheel",
    function (e) {
      if (Math.abs(e.deltaY) < 20) return;
      var s = screens[current];
      var atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
      var atTop = s.scrollTop <= 0;
      if (e.deltaY > 0 && atEnd) go(current + 1);
      else if (e.deltaY < 0 && atTop) go(current - 1);
    },
    { passive: true },
  );

  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowDown" || e.key === "PageDown") go(current + 1);
    if (e.key === "ArrowUp" || e.key === "PageUp") go(current - 1);
    if (e.key === "Escape") closeMenu();
  });

  /* touch swipe */
  var startY = null;
  document.addEventListener(
    "touchstart",
    function (e) {
      startY = e.touches[0].clientY;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    function (e) {
      if (startY === null) return;
      var d = startY - e.changedTouches[0].clientY;
      startY = null;
      var s = screens[current];
      var atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
      var atTop = s.scrollTop <= 0;
      if (d > 60 && atEnd) go(current + 1);
      else if (d < -60 && atTop) go(current - 1);
    },
    { passive: true },
  );

  /* links like site.html#features */
  function fromHash() {
    var n = ids.indexOf(location.hash.slice(1));
    go(n < 0 ? 0 : n, true);
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();

  /* ---------- mobile menu ---------- */
  function closeMenu() {
    header.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
  }
  burger.addEventListener("click", function () {
    var open = header.classList.toggle("menu-open");
    burger.setAttribute("aria-expanded", open);
  });

  /* ---------- soft parallax and light that follows the cursor ---------- */
  var bg = document.querySelector(".bg");
  var glow = document.getElementById("glow");
  var tx = innerWidth / 2,
    ty = innerHeight / 2,
    gx = tx,
    gy = ty;

  if (!reduce && window.matchMedia("(hover:hover)").matches) {
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
      document.documentElement.style.setProperty(
        "--mx",
        (tx / innerWidth - 0.5).toFixed(3),
      );
      document.documentElement.style.setProperty(
        "--my",
        (ty / innerHeight - 0.5).toFixed(3),
      );
      glow.classList.add("on");
    });
    document.documentElement.addEventListener("mouseleave", function () {
      glow.classList.remove("on");
    });

    (function tick() {
      gx += (tx - gx) * 0.06;
      gy += (ty - gy) * 0.06;
      glow.style.transform =
        "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- numbers count up on the About screen ---------- */
  function countUp() {
    if (reduce) return;
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-count]"),
      function (el) {
        var to = +el.dataset.count,
          t0 = null,
          dur = 1200;
        el.textContent = "0";
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0 - 500) / dur, 1);
          if (p > 0) el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = to;
        }
        requestAnimationFrame(step);
      },
    );
  }

  /* ---------- sign-up form ---------- */
  var email = document.getElementById("email");
  var msg = document.getElementById("msg");
  var box = document.querySelector(".signup");

  function submit() {
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    msg.classList.remove("show");
    void msg.offsetWidth; // restart the fade-in
    msg.className = "msg show" + (ok ? "" : " err");
    msg.textContent = ok
      ? "Thanks! Check your inbox for the link."
      : "Enter a valid email address.";
    if (!ok) {
      box.classList.remove("shake");
      void box.offsetWidth;
      box.classList.add("shake");
    }
  }
  document.getElementById("send").addEventListener("click", submit);
  email.addEventListener("keydown", function (e) {
    if (e.key === "Enter") submit();
  });
})();
