(function (root) {
  "use strict";
  var MARK = /^#?1\.([1-3])\.([1-3])\.([0-9a-f]{4})\.([A-Za-z0-9_-]+)$/, MAX = 65536, LINES = 500, BREAK = "\u2028";
  function checksum(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return ("000" + ((h >>> 0) & 0xffff).toString(16)).slice(-4);
  }
  function parse(hash) {
    if (!/^#?\d+\.\d+\.\d+\./.test(hash || "")) return null;
    var m = MARK.exec(hash);
    if (!m || +m[1] > +m[2]) return { error: true };
    if (+m[2] > 1) return { parts: +m[2] };
    return checksum(m[4]) === m[3] ? { data: m[4] } : { error: true };
  }
  function number(text, max) { return /^\d{1,5}$/.test(text) && +text >= 1 && +text <= max ? +text : null; }
  function recipe(text) {
    var lines = text.split("\n"), nums = (lines[1] || "").split(";"), inSteps = false, r;
    if (lines.length < 3 || lines.length > LINES || !lines[0].trim() || nums.length < 4) return null;
    r = { title: lines[0], servings: number(nums[0], 999), prep: number(nums[1], 99999), cook: number(nums[2], 99999), source: null, groups: [], steps: [] };
    lines.slice(2).forEach(function (line) {
      var first = line.charAt(0), rest = line.slice(1);
      if (!line) return;
      if (line === ">" && !inSteps) inSteps = true;
      else if (first === "#" && !inSteps) r.groups.push({ title: rest || null, items: [] });
      else if (first === "@" && !inSteps) r.source = /^https?:\/\/\S+$/.test(rest) ? rest : null;
      else {
        var value = first === "\\" ? rest : line;
        if (inSteps) r.steps.push(value.split(BREAK).join("\n"));
        else { if (!r.groups.length) r.groups.push({ title: null, items: [] }); r.groups[r.groups.length - 1].items.push(value); }
      }
    });
    r.groups = r.groups.filter(function (g) { return g.items.length; });
    return inSteps && (r.groups.length || r.steps.length) ? r : null;
  }
  function bytes(data) {
    var raw = atob(data.replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function inflate(data) {
    var reader = new Blob([bytes(data)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), chunks = [], size = 0;
    return (function next() {
      return reader.read().then(function (r) {
        if (r.done) {
          var all = new Uint8Array(size), at = 0;
          chunks.forEach(function (c) { all.set(c, at); at += c.length; });
          return new TextDecoder("utf-8", { fatal: true }).decode(all);
        }
        size += r.value.length;
        if (size > MAX) { reader.cancel(); throw new Error("dlhé"); }
        chunks.push(r.value);
        return next();
      });
    })();
  }
  function host(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  var K = { checksum: checksum, parse: parse, recipe: recipe, inflate: inflate, host: host };
  if (typeof module !== "undefined" && module.exports) { module.exports = K; return; }
  root.CKKod = K;
  var box = document.getElementById("kod"), blob = document.getElementById("ck-data");
  if (!box || !blob) return;
  var D = JSON.parse(blob.textContent), T = D.kod;
  function glue(text) { return /^(sk|cs|pl)$/.test(D.lang) ? text.replace(/(^|[\s(„])([aikosuvzAIKOSUVZwW]) (?=\S)/g, "$1$2\u00a0") : text; }
  function add(parent, tag, text, cls) {
    var el = document.createElement(tag);
    if (text) el.textContent = glue(text);
    if (cls) el.className = cls;
    parent.appendChild(el);
    return el;
  }
  function show(r) {
    var meta = [];
    if (r.servings) meta.push(T.servings + ": " + r.servings);
    if ((r.prep || 0) + (r.cook || 0)) meta.push(T.minutes.replace("{n}", (r.prep || 0) + (r.cook || 0)));
    add(box, "p", T.note, "note");
    add(box, "h2", r.title);
    if (meta.length) add(box, "p", meta.join(", "), "kod-meta");
    if (r.groups.length) add(box, "h3", T.ingredients);
    r.groups.forEach(function (g) {
      if (g.title) add(box, "h4", g.title);
      var ul = add(box, "ul");
      g.items.forEach(function (i) { add(ul, "li", i); });
    });
    if (r.steps.length) {
      add(box, "h3", T.method);
      var ol = add(box, "ol");
      r.steps.forEach(function (s) { add(ol, "li", s); });
    }
    if (r.source && host(r.source)) add(box, "p", T.source + ": " + host(r.source), "note");
    add(box, "p", T.save, "kod-save");
  }
  function message(text) { add(box, "p", text); }
  function render() {
    var found = parse(location.hash);
    box.textContent = "";
    box.hidden = !found;
    if (!found) return;
    Array.prototype.forEach.call(document.querySelectorAll(".langs a[hreflang]"), function (a) { a.hash = location.hash; });
    if (found.parts) return message(T.parts);
    if (found.error) return message(T.error);
    var at = location.hash;
    Promise.resolve().then(function () { return inflate(found.data); }).then(function (text) {
      if (location.hash !== at) return;
      var r = recipe(text);
      if (r) show(r); else message(T.error);
    }).catch(function () { if (location.hash === at) { box.textContent = ""; message(T.error); } });
  }
  addEventListener("hashchange", render);
  render();
})(this);
