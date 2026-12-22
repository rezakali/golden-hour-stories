/* Golden Hour Stories: concept site by Ember Codes. No libraries. */
(function () {
  "use strict";
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function inr(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function parse(v) { if (!v) return null; var p = v.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function longDate(d) { return DAYS[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear(); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* phone menu */
  var mb = q(".menu-btn"), mn = q("#mnav");
  if (mb) mb.addEventListener("click", function () {
    var o = mn.classList.toggle("open"); mb.setAttribute("aria-expanded", o ? "true" : "false"); mb.textContent = o ? "Close" : "Menu";
  });

  /* availability model, shared by the calendar and the enquiry form */
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = n * 0x27d4eb2d; n = n ^ (n >>> 15); return Math.abs(n) % 100; }
  function status(d) {
    if (d < today()) return "past";
    var m = d.getMonth(), wk = d.getDay() === 0 || d.getDay() === 6, season = m >= 10 || m <= 1, spring = m === 3 || m === 4;
    var h = hash(d.getFullYear() * 400 + m * 32 + d.getDate());
    var booked = season ? (wk ? 62 : 30) : spring ? (wk ? 40 : 15) : (m >= 5 && m <= 8 ? 5 : 12);
    var limited = booked + (season ? 18 : 12);
    if (h < booked) return "booked";
    if (h < limited) return "limited";
    return "free";
  }
  function popular(d) { var m = d.getMonth(); return (m >= 10 || m <= 1) && (d.getDay() === 0 || d.getDay() === 6); }
  var held = store("gh-hold");

  /* gallery filter + lightbox */
  var mas = q("#masonry"), lb = q("#lb");
  if (mas) {
    qa(".chip[data-tag]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.dataset.tag, n = 0;
        qa(".chip[data-tag]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        qa("figure", mas).forEach(function (f) { var ok = t === "all" || f.dataset.tag === t; f.hidden = !ok; if (ok) n++; });
        var c = q("#g-count"); if (c) c.textContent = n + (n === 1 ? " photo" : " photos");
      });
    });
  }
  if (lb && mas) {
    var list = [], at = 0, opener = null;
    function showAt(i) {
      list = qa("figure:not([hidden]) button", mas); at = (i + list.length) % list.length;
      var b = list[at], im = q("img", b);
      q("#lb-img").src = b.dataset.full; q("#lb-img").alt = im.alt; q("#lb-cap").textContent = q("figcaption", b.parentNode).textContent + "  ·  " + (at + 1) + " of " + list.length;
    }
    mas.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-full]"); if (!b) return;
      opener = b; showAt(qa("figure:not([hidden]) button", mas).indexOf(b)); lb.showModal(); q(".lb-close", lb).focus();
    });
    q(".lb-close", lb).addEventListener("click", function () { lb.close(); });
    q(".lb-prev", lb).addEventListener("click", function () { showAt(at - 1); });
    q(".lb-next", lb).addEventListener("click", function () { showAt(at + 1); });
    lb.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") showAt(at - 1); if (e.key === "ArrowRight") showAt(at + 1); });
    lb.addEventListener("close", function () { if (opener) opener.focus(); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-in")) lb.close(); });
  }

  /* package builder */
  var pkg = q("#pkg");
  if (pkg) {
    var P = JSON.parse(q("#pkg-data").textContent), N = JSON.parse(q("#pkg-names").textContent), albums = 1;
    var saved = store("gh-package");
    if (saved) {
      qa("input", pkg).forEach(function (i) { if (i.name === "cover") i.checked = i.value === saved.cover; if (i.name === "events") i.checked = saved.events.indexOf(i.value) > -1; if (i.name === "addons") i.checked = saved.addons.indexOf(i.value) > -1; });
      pkg.travel.value = saved.travel; albums = saved.albums;
      q("#pkg-saved").textContent = "Your saved package is loaded.";
    }
    function state() {
      return { cover: q('input[name="cover"]:checked', pkg).value, events: qa('input[name="events"]:checked', pkg).map(function (i) { return i.value; }),
        addons: qa('input[name="addons"]:checked', pkg).map(function (i) { return i.value; }), travel: pkg.travel.value, albums: albums };
    }
    function calc() {
      var s = state(), lines = [], tot = 0, days = P.days[s.cover];
      function add(label, v) { lines.push([label, v]); tot += v; }
      add(N[s.cover], P.cover[s.cover]);
      s.events.forEach(function (e) { add(N[e], P.events[e]); });
      s.addons.forEach(function (a) { var p = P.addons[a]; add(N[a] + (p[1] === "perday" ? " × " + days + (days === 1 ? " day" : " days") : ""), p[1] === "perday" ? p[0] * days : p[0]); });
      if (s.albums) add(s.albums + (s.albums === 1 ? " album" : " albums"), s.albums * P.album);
      add("Travel: " + N[s.travel], P.travel[s.travel]);
      q("#pkg-lines").innerHTML = lines.map(function (l) { return "<li><span>" + esc(l[0]) + "</span><b>" + (l[1] ? inr(l[1]) : "Included") + "</b></li>"; }).join("");
      q("#pkg-total").textContent = inr(tot);
      q("#albums").textContent = s.albums;
      return { s: s, tot: tot };
    }
    pkg.addEventListener("change", calc);
    qa("[data-album]").forEach(function (b) { b.addEventListener("click", function () { albums = Math.max(0, Math.min(4, albums + +b.dataset.album)); calc(); }); });
    q("#pkg-save").addEventListener("click", function () { var r = calc(); store("gh-package", Object.assign(r.s, { total: r.tot })); q("#pkg-saved").textContent = "Saved on this device: " + inr(r.tot) + "."; });
    q("#pkg-send").addEventListener("click", function () { var r = calc(); store("gh-package", Object.assign(r.s, { total: r.tot })); });
    calc();
  }

  /* availability calendar */
  var cal = q("#cal");
  if (cal) {
    var start = today(); start.setDate(1);
    var view = new Date(start), chosen = null, last = new Date(start); last.setMonth(last.getMonth() + 12);
    function draw() {
      q("#cal-title").textContent = MON[view.getMonth()] + " " + view.getFullYear();
      q("#cal-prev").disabled = view <= start; q("#cal-next").disabled = view >= last;
      var html = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (d) { return '<span class="dow" aria-hidden="true">' + d + "</span>"; }).join("");
      var first = (view.getDay() + 6) % 7, n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (var i = 0; i < first; i++) html += "<span></span>";
      for (var d = 1; d <= n; d++) {
        var dt = new Date(view.getFullYear(), view.getMonth(), d), st = status(dt), isHeld = held && held.date === iso(dt);
        var lab = { past: "", free: "Free", limited: "1 left", booked: "Booked" }[st];
        var cls = st + (popular(dt) && st !== "past" ? " muhurat" : "");
        var name = longDate(dt) + ": " + ({ past: "past", free: "free", limited: "one team left", booked: "booked" }[st]) + (popular(dt) && st !== "past" ? ", popular date" : "") + (isHeld ? ", held by you" : "");
        html += '<button type="button" class="' + cls + '" data-date="' + iso(dt) + '" aria-label="' + name + '" aria-pressed="' + (chosen === iso(dt) ? "true" : "false") + '"' + (st === "past" || st === "booked" ? " disabled" : "") + ">" + d + (lab ? "<small>" + (isHeld ? "Held" : lab) + "</small>" : "") + "</button>";
      }
      cal.innerHTML = html;
    }
    cal.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-date]"); if (!b || b.disabled) return;
      chosen = b.dataset.date; draw(); q('[data-date="' + chosen + '"]', cal).focus();
      var d = parse(chosen), st = status(d);
      q("#hold-date").innerHTML = "<b>" + longDate(d) + "</b>: " + (st === "limited" ? "one team left, so do not wait long." : "free.") + (popular(d) ? " A popular wedding-season date." : "");
      q("#date-err").textContent = "";
    });
    q("#cal-prev").addEventListener("click", function () { view.setMonth(view.getMonth() - 1); draw(); });
    q("#cal-next").addEventListener("click", function () { view.setMonth(view.getMonth() + 1); draw(); });
    draw();
    var hf = q("#hold");
    hf.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      q("#date-err").textContent = chosen ? "" : "Choose a date on the calendar first.";
      q("#names-err").textContent = hf.names.value.trim().length > 1 ? "" : "Please add your names.";
      q("#contact-err").textContent = hf.contact.value.trim().length > 5 ? "" : "Add a mobile number or an email.";
      if (!chosen) ok = false, q("#cal button:not([disabled])").focus();
      else if (q("#names-err").textContent) ok = false, hf.names.focus();
      else if (q("#contact-err").textContent) ok = false, hf.contact.focus();
      if (!ok) return;
      var d = parse(chosen), until = new Date(); until.setDate(until.getDate() + 7);
      held = { date: chosen, names: hf.names.value.trim() }; store("gh-hold", held);
      var box = q("#hold-ok");
      q("h2", box).textContent = longDate(d);
      q("p:not(.eyebrow)", box).textContent = "Held for " + held.names + " until " + longDate(until) + ". On a real site we would call to confirm. This is a concept, so nothing was sent.";
      hf.hidden = true; box.hidden = false; box.focus(); draw();
    });
  }

  /* golden hour planner (NOAA solar position formulas) */
  var sf = q("#sun");
  if (sf) {
    var PL = JSON.parse(q("#places-data").textContent), rad = Math.PI / 180;
    function sunTimes(date, lat, lon) {
      // returns minutes after IST midnight for given solar altitudes
      var jd = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
      var L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
      var C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
      var lam = L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * rad);
      var eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos((125.04 - 1934.136 * T) * rad);
      var dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad));
      var y = Math.pow(Math.tan(eps * rad / 2), 2);
      var eqt = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
      var noon = 720 - 4 * lon - eqt + 330;
      function at(alt, pm) {
        var c = (Math.sin(alt * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
        var H = Math.acos(Math.max(-1, Math.min(1, c))) / rad;
        return noon + (pm ? 4 * H : -4 * H);
      }
      return { rise: at(-0.833, false), mgold: at(6, false), noon: noon, gold: at(6, true), set: at(-0.833, true), dusk: at(-4, true) };
    }
    function hm(m) { m = Math.round(m); var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am"; return ((h + 11) % 12 + 1) + ":" + String(mm).padStart(2, "0") + " " + ap; }
    var def = new Date(); def.setMonth(def.getMonth() + 2); sf.date.value = iso(def);
    function run() {
      var d = parse(sf.date.value) || def, p = PL[+sf.place.value], t = sunTimes(d, p[1], p[2]);
      q("#t-rise").textContent = hm(t.rise); q("#t-gold").textContent = hm(t.gold); q("#t-set").textContent = hm(t.set); q("#t-dusk").textContent = hm(t.dusk);
      q("#t-morning").textContent = hm(t.rise) + " to " + hm(t.mgold);
      var bar = q("#sunbar"), x0 = 300, x1 = 1260, pct = function (m) { return ((m - x0) / (x1 - x0) * 100).toFixed(2) + "%"; };
      var ticks = ""; for (var h = 6; h <= 20; h += 2) ticks += '<i class="tick" style="left:' + pct(h * 60) + '"></i>';
      bar.innerHTML = ticks + '<div class="gh" style="left:' + pct(t.gold) + ";width:calc(" + pct(t.dusk) + " - " + pct(t.gold) + ')"><span>Golden hour</span></div>';
      var rows = [[t.gold - 300, "Details", "Rings, jewellery, outfits and invitations, by a window."], [t.gold - 210, "Getting ready", "The last touches, with family around."],
        [t.gold - 120, "Family portraits", "Twenty minutes, while the light is still even."], [t.gold - 15, "Walk to the portrait spot", "We scout it the day before."],
        [t.gold, "Couple portraits", "The golden hour: twenty to thirty minutes, just the two of you.", 1], [t.set, "Sunset", "The sky does the work for five more minutes.", 1],
        [t.dusk + 15, "Ceremony or reception", "Lamps, fairy lights and the party."]];
      q("#schedule").innerHTML = rows.map(function (r) { return '<li class="' + (r[3] ? "gold" : "") + '"><time>' + hm(r[0]) + "</time><div><b>" + r[1] + "</b><br><span class=\"muted\">" + r[2] + "</span></div></li>"; }).join("");
    }
    sf.addEventListener("input", run); sf.addEventListener("change", run); run();
  }

  /* enquiry */
  var ef = q("#enquire");
  if (ef) {
    var pk = store("gh-package");
    if (pk && pk.total) q("#e-pkg").textContent = "Your saved package (" + inr(pk.total) + ") will be attached.";
    if (held) { ef.date.value = held.date; ef.names.value = held.names; }
    function dateMsg() {
      var d = parse(ef.date.value), m = q("#e-date-msg");
      if (!d) { m.textContent = ""; return; }
      var st = status(d);
      m.textContent = { past: "That date has passed.", booked: "Sorry, we are booked that day. Try a nearby date.", limited: "One team left that day.", free: "Good news: that date is free." }[st];
    }
    ef.date.addEventListener("change", dateMsg); dateMsg();
    ef.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = ef.names.value.trim(), em = ef.email.value.trim();
      q("#e-names-err").textContent = n.length > 1 ? "" : "Please add your names.";
      q("#e-email-err").textContent = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? "" : "Please add a valid email.";
      if (q("#e-names-err").textContent) return ef.names.focus();
      if (q("#e-email-err").textContent) return ef.email.focus();
      var box = q("#enquire-ok"); q("h2", box).textContent = "Thank you, " + n.split(/[ &]/)[0] + ".";
      ef.hidden = true; box.hidden = false; box.focus();
    });
  }
})();
