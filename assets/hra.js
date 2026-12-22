(function (root) {
  "use strict";
  var MAX = 6, SKIP = "-";
  var H = {
    MAX: MAX, SKIP: SKIP,
    dayNumber: function (start, now) {
      var s = start.split("-"), a = Date.UTC(+s[0], +s[1] - 1, +s[2]), b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      return Math.max(1, Math.round((b - a) / 864e5) + 1);
    },
    dishIndex: function (day, count) { return (day - 1) % count; },
    msToMidnight: function (now) { return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now; },
    fold: function (s) {
      return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/ß/g, "ss").replace(/đ/g, "d").replace(/ø/g, "o").replace(/œ/g, "oe").replace(/æ/g, "ae")
        .replace(/&/g, " and ").replace(/['’ʼ‘`]/g, "").replace(/[-.,()/]/g, " ").replace(/\s+/g, " ").trim();
    },
    search: function (dishes, text) {
      var q = H.fold(text), out = [];
      dishes.forEach(function (d) {
        var n = H.fold(d.n), i = n.indexOf(q), a = d.a ? H.fold(d.a).indexOf(q) : -1;
        var rank = !q ? 0 : i === 0 ? 0 : i > 0 && n.charAt(i - 1) === " " ? 1 : i > 0 ? 2 : q.length > 1 && a >= 0 ? 3 : -1;
        if (rank >= 0) out.push({ d: d, r: rank });
      });
      return out.sort(function (x, y) { return x.r - y.r || x.d.k - y.d.k; }).map(function (x) { return x.d; });
    },
    exact: function (dishes, text) {
      var q = H.fold(text);
      if (!q) return null;
      var hit = dishes.filter(function (d) { return H.fold(d.n) === q; })[0] || dishes.filter(function (d) { return d.a && H.fold(d.a) === q; })[0];
      if (hit) return hit;
      var all = H.search(dishes, text);
      return all.length === 1 ? all[0] : null;
    },
    state: function (dish, tries) {
      var won = tries.length > 0 && tries[tries.length - 1] === dish.id;
      return { won: won, over: won || tries.length >= MAX, shown: won || tries.length >= MAX ? MAX : tries.length + 1 };
    },
    mark: function (dish, guess) {
      if (!guess) return "skip";
      if (guess.id === dish.id) return "win";
      return guess.t === dish.t || guess.c === dish.c ? "near" : "miss";
    },
    share: function (title, day, dish, tries, byId, link) {
      var box = { win: "🟩", near: "🟨", miss: "🟥", skip: "⬜" };
      var won = H.state(dish, tries).won;
      return title + " #" + day + "\n" + tries.map(function (g) { return box[H.mark(dish, byId[g])]; }).join("") + " " + (won ? tries.length : "X") + "/" + MAX + "\n" + link;
    },
    stats: function (days, today, dishFor) {
      var played = 0, won = 0, live = {};
      Object.keys(days).forEach(function (k) {
        var s = H.state(dishFor(+k), days[k].g);
        if (!s.over) return;
        played++; if (s.won) won++;
        if (days[k].d) live[k] = 1;
      });
      var streak = 0, d = live[today] ? today : today - 1;
      while (live[d]) { streak++; d--; }
      return { played: played, won: won, streak: streak };
    },
    clean: function (raw, byId) {
      var out = {};
      try {
        var days = (JSON.parse(raw) || {}).days || {};
        Object.keys(days).forEach(function (k) {
          var g = days[k] && days[k].g;
          if (!/^[1-9]\d*$/.test(k) || !Array.isArray(g)) return;
          g = g.filter(function (x) { return x === SKIP || Object.prototype.hasOwnProperty.call(byId, x); }).slice(0, MAX);
          if (g.length) out[k] = { g: g, d: days[k].d ? 1 : 0 };
        });
      } catch (e) {}
      return out;
    }
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = H; return; }
  var data = JSON.parse(document.getElementById("ck-data").textContent), G = data.game;
  if (!G) return;
  var T = G.ui, KEY = "ck.hra", byId = {};
  var $ = function (id) { return document.getElementById("hra-" + id); };
  var make = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  var order = G.dishes.slice();
  var sorted = G.dishes.slice().sort(function (a, b) { return a.n.localeCompare(b.n, data.htmlLang); });
  sorted.forEach(function (d, i) { d.k = i; byId[d.id] = d; });
  var dishFor = function (day) { return order[H.dishIndex(day, order.length)]; };
  var regions = null;
  try { regions = new Intl.DisplayNames([data.htmlLang], { type: "region" }); } catch (e) {}
  var country = function (c) { return regions ? regions.of(c) : c; };
  var flag = function (c) { return String.fromCodePoint(c.charCodeAt(0) + 127397, c.charCodeAt(1) + 127397); };
  var memory = null;
  var load = function () { var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {} return raw === null && memory ? memory : H.clean(raw, byId); };
  var save = function (days) { memory = days; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, days: days })); } catch (e) {} };
  var today = H.dayNumber(G.start, new Date()), day = today, picked = null, active = -1, options = [];
  var tries = function () { var d = load()[day]; return d ? d.g : []; };
  function renderBoard(fresh) {
    var dish = dishFor(day), g = tries(), s = H.state(dish, g);
    $("day").textContent = T.day.replace("%d", day);
    var list = $("list"); list.textContent = "";
    for (var i = 0; i < MAX; i++) {
      var open = i < s.shown, li = make("li", open ? "on" : "off");
      li.appendChild(make("b", "", String(i + 1)));
      li.appendChild(make("span", "", open ? dish.s[i] : ""));
      if (!open) li.setAttribute("aria-hidden", "true");
      if (open && fresh && !s.over && i === s.shown - 1) li.classList.add("new");
      list.appendChild(li);
    }
    var past = $("tries"); past.textContent = "";
    g.forEach(function (id) {
      var guess = byId[id], m = H.mark(dish, guess), row = make("li", "g-" + m);
      row.appendChild(make("b", "", guess ? guess.n : T.skipped));
      if (guess && m !== "win") {
        [[G.types[guess.t], guess.t === dish.t, T.type], [flag(guess.c) + " " + country(guess.c), guess.c === dish.c, T.country]].forEach(function (h) {
          var chip = make("span", h[1] ? "ok" : "no", h[0] + (h[1] ? " ✓" : " ✗"));
          chip.setAttribute("role", "img");
          chip.setAttribute("aria-label", h[2] + ": " + h[0].replace(/^\S+ (?=\S)/, function (x) { return /[\u{1F1E6}-\u{1F1FF}]/u.test(x) ? "" : x; }) + ", " + (h[1] ? T.yes : T.no));
          row.appendChild(chip);
        });
      }
      past.appendChild(row);
    });
    $("past").hidden = !g.length;
    $("form").hidden = s.over;
    $("skip").textContent = g.length === MAX - 1 ? T.giveup : T.skip;
    $("end").hidden = !s.over;
    $("prev").hidden = !(s.over && day > 1);
    $("now").hidden = day === today;
    if (s.over) renderEnd(dish, g, s);
  }
  function renderEnd(dish, g, s) {
    $("emoji").textContent = dish.e;
    $("name").textContent = dish.n;
    $("from").textContent = flag(dish.c) + " " + country(dish.c) + " · " + G.types[dish.t];
    $("verdict").textContent = s.won ? T.win.replace("%d", g.length) : day === today ? T.lose : "";
    $("boxes").textContent = H.share("", day, dish, g, byId, "").split("\n")[1];
    $("find").href = "https://duckduckgo.com/?q=" + encodeURIComponent(T.recipe + " " + dish.n);
    var st = H.stats(load(), today, dishFor);
    $("played").textContent = st.played; $("won").textContent = st.won; $("streak").textContent = st.streak;
    tick();
  }
  function tick() {
    var now = new Date(), n = H.dayNumber(G.start, now);
    if (n !== today) {
      var wasToday = day === today, over = H.state(dishFor(day), tries()).over;
      today = n;
      if (wasToday && (over || !tries().length)) { day = today; pick(null); $("input").value = ""; }
      renderBoard(false);
    }
    var t = Math.max(0, Math.floor(H.msToMidnight(now) / 1000)), two = function (x) { return (x < 10 ? "0" : "") + x; };
    $("next").textContent = T.nextin.replace("%s", two(Math.floor(t / 3600)) + ":" + two(Math.floor(t / 60) % 60) + ":" + two(t % 60));
  }
  var say = function (text) { $("say").textContent = text; };
  function pick(d) { picked = d; if (d) $("input").value = d.n; close(); }
  function close() { $("options").hidden = true; active = -1; $("input").setAttribute("aria-expanded", "false"); $("input").removeAttribute("aria-activedescendant"); }
  function show() {
    var box = $("options"); options = H.search(sorted, $("input").value); box.textContent = ""; active = -1;
    $("input").removeAttribute("aria-activedescendant");
    options.forEach(function (d, i) {
      var li = make("li", "", d.n); li.id = "hra-o" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { pick(d); say(""); $("input").focus(); close(); });
      box.appendChild(li);
    });
    box.hidden = !options.length; box.scrollTop = 0;
    $("input").setAttribute("aria-expanded", String(!!options.length));
  }
  function move(step) {
    if ($("options").hidden) { show(); }
    if (!options.length) return;
    var items = $("options").children;
    if (active >= 0) { items[active].classList.remove("now"); items[active].setAttribute("aria-selected", "false"); }
    active = active < 0 ? (step > 0 ? 0 : options.length - 1) : (active + step + options.length) % options.length;
    items[active].classList.add("now"); items[active].setAttribute("aria-selected", "true");
    items[active].scrollIntoView({ block: "nearest" });
    $("input").setAttribute("aria-activedescendant", items[active].id);
  }
  function turn(id) {
    var days = load(), rec = days[day] || { g: [], d: day === today ? 1 : 0 }, dish = dishFor(day);
    if (H.state(dish, rec.g).over) return renderBoard(false);
    rec.g = rec.g.concat(id); days[day] = rec; save(days);
    pick(null); $("input").value = "";
    renderBoard(true);
    var s = H.state(dish, rec.g);
    if (s.over) { say(""); $("end").focus({ preventScroll: true }); $("end").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
    else {
      say(T.hidden + ": " + dish.s[s.shown - 1]);
      if (innerWidth < 600) { $("input").blur(); $("board").scrollIntoView({ block: "start" }); }
    }
  }
  $("input").addEventListener("input", function () { picked = null; say(""); show(); });
  $("input").addEventListener("click", function () { if ($("options").hidden) show(); });
  $("input").addEventListener("focus", function () { if (matchMedia("(pointer: coarse)").matches || innerWidth < 600) setTimeout(function () { $("input").scrollIntoView({ block: "start" }); }, 250); });
  $("input").addEventListener("blur", close);
  $("input").addEventListener("keydown", function (e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Escape") close();
    else if (e.key === "Enter" && active >= 0 && !$("options").hidden) { e.preventDefault(); pick(options[active]); }
  });
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = $("input").value, d = picked || H.exact(sorted, text);
    if (!d) { say(text.trim() && !H.search(sorted, text).length ? T.none : T.pick); $("input").focus(); return; }
    if (tries().indexOf(d.id) >= 0) { say(T.already); $("input").select(); return; }
    turn(d.id);
  });
  $("skip").addEventListener("click", function () { turn(SKIP); });
  var go = function (n) { day = n; pick(null); $("input").value = ""; say(""); renderBoard(false); $("board").scrollIntoView({ block: "start" }); };
  $("prev").addEventListener("click", function () { go(day - 1); });
  $("now").addEventListener("click", function () { go(today); });
  $("share").addEventListener("click", function () {
    var text = H.share("Coolinarka: " + T.title, day, dishFor(day), tries(), byId, G.link), btn = $("copied");
    var copy = function () {
      var old = function () {
        var a = make("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        a.remove(); btn.textContent = ok ? T.copied : text;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { btn.textContent = T.copied; }, old); else old();
    };
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ text: text }).catch(function (e) { if (e.name !== "AbortError") copy(); });
    else copy();
  });
  addEventListener("storage", function (e) { if (e.key === KEY) renderBoard(false); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  setInterval(tick, 1000);
  document.getElementById("hra-board").hidden = false;
  renderBoard(false);
})(this);
