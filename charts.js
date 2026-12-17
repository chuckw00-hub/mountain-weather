// Charts for the Mountain Weather page. Data is rebuilt hourly by wx-page-data.py on box2.
const PAGE_URL = "https://tools.srv1781963.hstgr.cloud/weather/page";
const $ = id => document.getElementById(id);
const BLUE = "#257de0", ORANGE = "#f47230", GRAY = "#5d7488", GRID = "#e3e9ee", SOFT = "#dcebfb";
const TZ = "America/New_York";
let DATA = null, SPOT = "morrisville";

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === "style" ? n.style.cssText = v : n.setAttribute(k, v);
  n.append(...kids.filter(k => k !== null && k !== undefined)); return n;
}
function sv(tag, attrs = {}, text) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text; return n;
}
const put = (id, ...kids) => $(id).replaceChildren(...kids.filter(Boolean));
const tile = (label, value, sub) => el("div", { class: "tile" }, el("span", {}, label), el("strong", {}, value), sub ? el("span", {}, sub) : null);
const inch = v => v === null || v === undefined ? "–" : (Math.round(v * 10) / 10) + "″";
const when = (iso, o) => new Date(iso).toLocaleString("en-US", { timeZone: TZ, ...o });
const stamp = iso => when(iso, { weekday: "short", hour: "numeric" });
const dayDate = d => new Date(d + "T12:00:00Z");
const md = d => dayDate(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const addDays = (d, n) => { const x = dayDate(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const SKY = { clear: ["☀️", "Sunny"], partly: ["⛅", "Partly sunny"], cloudy: ["☁️", "Cloudy"], fog: ["🌫️", "Fog"], rain: ["🌧️", "Rain"], snow: ["🌨️", "Snow"], mix: ["🌨️", "Snow and rain"], storm: ["⛈️", "Thunderstorm"] };
function sky(k, night) {
  if (night && k === "clear") return ["🌙", "Clear"];
  if (night && k === "partly") return ["☁️", "Partly cloudy"];
  return SKY[k] || SKY.cloudy;
}
// Season axis is Oct 1 to May 31 with Feb 29 left out, so find the calendar day by stepping over it.
function axisDay(start, i) {
  const d = addDays(start, i), y = +start.slice(0, 4) + 1, leap = y % 4 === 0;
  return leap && d >= `${y}-02-29` ? addDays(d, 1) : d;
}

function tipOn(node, rows) {
  const show = e => {
    const t = $("tip"), list = rows(e); if (!list) { t.hidden = true; return; }
    t.replaceChildren(...list.map(([v, l, c]) => el("div", {}, c ? el("i", { style: `display:inline-block;width:12px;border-top:3px solid ${c};vertical-align:middle;margin-right:6px` }) : null, v ? el("b", {}, v + " ") : null, l)));
    t.hidden = false;
    const b = node.getBoundingClientRect(), x = e.clientX ?? b.left + b.width / 2, y = e.clientY ?? b.top, w = t.offsetWidth;
    t.style.left = Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)) + "px"; t.style.top = Math.max(6, y - t.offsetHeight - 16) + "px";
  };
  node.addEventListener("pointermove", show); node.addEventListener("pointerdown", show); node.addEventListener("focus", show);
  for (const ev of ["pointerleave", "blur"]) node.addEventListener(ev, () => { $("tip").hidden = true; });
}

// ---- next 18 hours
function hourly(f, spot) {
  const now = when(new Date(), { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const [, mo, da, yr, hh] = now.match(/(\d+)\/(\d+)\/(\d+), (\d+)/), cur = `${yr}-${mo}-${da}T${hh}:00`;
  let H = f[spot].hours.filter(h => h.t >= cur); if (!H.length) H = f[spot].hours;
  H = H.slice(0, 18);
  const summit = spot === "mansfield", cw = 43, W = cw * H.length, snowy = H.some(h => h.snow >= .05), rainy = H.some(h => h.rain >= .01), tot = f[spot].tot18;
  const yT = 62, hT = 78, yP = 196, hP = 40, rows = [];
  let y = yP + 34;
  if (snowy) { rows.push(["snow", y]); y += 38; }
  if (rainy) { rows.push(["rain", y]); y += 38; }
  if (!snowy && !rainy) { rows.push(["dry", y]); y += 38; }
  rows.push(["wind", y]); y += 58;
  const s = sv("svg", { viewBox: `0 0 ${W} ${y - 8}`, role: "img", "aria-label": "Temperature, chance and amount of rain or snow, and wind speed and direction by the hour", style: `min-width:${W}px` });
  const T = H.map(h => h.temp), lo = Math.min(...T) - 1, hi = Math.max(...T) + 1;
  const X = i => i * cw + cw / 2, Y = v => yT + 18 + (hi - v) / (hi - lo) * (hT - 24);
  const tag = (t, yy) => s.append(sv("text", { x: 4, y: yy, style: "font-size:11px" }, t));
  if (lo < 32 && hi > 32) s.append(sv("line", { x1: 0, x2: W, y1: Y(32), y2: Y(32), stroke: GRAY, "stroke-width": 1.5, "stroke-dasharray": "6 4" }), sv("text", { x: W - 4, y: Y(32) - 5, "text-anchor": "end" }, "Freezing 32°"));
  s.append(sv("path", { d: H.map((h, i) => (i ? "L" : "M") + X(i) + " " + Y(h.temp)).join(""), fill: "none", stroke: BLUE, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  tag("Chance of rain or snow", yP - hP - 4);
  s.append(sv("line", { x1: 0, x2: W, y1: yP, y2: yP, stroke: GRID }));
  rows.forEach(([k, yy]) => tag({ snow: "Snow each hour, inches", rain: "Rain each hour, inches", dry: "Rain or snow each hour", wind: "Wind, mph, and where it comes from" }[k], yy - 2));
  H.forEach((h, i) => {
    const hr = +h.t.slice(11, 13), sun = f.sun, night = hr < +sun.rise.slice(11, 13) || hr > +sun.set.slice(11, 13), [icon, word] = sky(h.sky, night);
    const name = hr === 0 ? dayDate(h.t.slice(0, 10)).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }) : (hr % 12 || 12) + (hr < 12 ? "am" : "pm");
    const mid = { x: X(i), "text-anchor": "middle" };
    s.append(sv("text", { ...mid, y: 14, ...(hr === 0 ? { class: "v" } : {}) }, i ? name : "Now"), sv("text", { ...mid, y: 42, style: "font-size:21px" }, icon));
    s.append(sv("circle", { cx: X(i), cy: Y(h.temp), r: 4, fill: BLUE, stroke: "#fff", "stroke-width": 2 }), sv("text", { ...mid, y: Y(h.temp) - 9, class: "v" }, h.temp + "°"));
    const p = h.pop || 0, ph = p / 100 * (hP - 14);
    if (p > 0) s.append(bar(X(i) - 11, yP - ph, 22, ph));
    s.append(sv("text", { ...mid, y: yP - ph - 4 }, p + "%"));
    rows.forEach(([k, yy]) => {
      if (k !== "wind") return s.append(sv("text", { ...mid, y: yy + 15, class: "v" }, k === "snow" ? (h.snow >= .05 ? inch(h.snow) : "–") : k === "rain" ? (h.rain >= .01 ? h.rain.toFixed(2).replace(/^0/, "") + "″" : "–") : "0″"));
      if (h.dir !== null && h.wind > 0) s.append(sv("path", { d: "M0 -8L5 1H1.5V8H-1.5V1H-5Z", fill: BLUE, transform: `translate(${X(i)} ${yy + 10}) rotate(${(h.dir + 180) % 360})` }));
      s.append(sv("text", { ...mid, y: yy + 34, class: "v" }, h.wind), sv("text", { ...mid, y: yy + 48, style: "font-size:11px" }, h.wind > 0 ? compass(h.dir) : "calm"));
    });
    const hit = sv("rect", { x: i * cw, y: 0, width: cw, height: y - 8, fill: "transparent" });
    tipOn(hit, () => [[null, `${name} · ${word}`], [h.temp + "°", `feels like ${h.feels}°`], [p + "%", "chance of rain or snow"], ...(h.snow >= .05 ? [[inch(h.snow), "snow"]] : []), ...(h.rain >= .01 ? [[h.rain.toFixed(2) + "″", "rain"]] : []), [h.wind + " mph", `wind from the ${compass(h.dir)}` + (h.gust ? `, gusts ${h.gust}` : "")]]);
    s.append(hit);
  });
  put("hourly-" + spot, s);
  const feels = Math.min(...H.map(h => h.feels)), top = H.reduce((a, h) => h.wind > a.wind ? h : a, H[0]), hr = +top.t.slice(11, 13);
  $("hsub-" + spot).textContent = `${Math.min(...T)}° to ${Math.max(...T)}°, feeling as cold as ${feels}°.` + (summit ? " Wind is for the height of the summit; gusts can run well above it." : "");
  const amt = (t, d) => !t || t.hi < (d === 2 ? .01 : .05) ? ["None", "in the next 18 hours"] : [t.mid.toFixed(d) + "″", `models range ${t.lo.toFixed(d)} to ${t.hi.toFixed(d)}″`];
  put("hourtiles-" + spot, tile("Snow, 18-hour total", ...amt(tot.snow, 1)), tile("Rain, 18-hour total", ...amt(tot.rain, 2)), tile("Strongest wind", `${top.wind} mph ${compass(top.dir)}`, `around ${hr % 12 || 12} ${hr < 12 ? "AM" : "PM"}`));
}
const compass = d => d === null || d === undefined ? "" : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(d / 45) % 8];
function bar(x, y, w, h) { // rounded top, square base
  const r = Math.min(4, h, w / 2);
  return sv("path", { d: `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`, fill: BLUE });
}

// ---- week
function week(f) {
  const D = f[SPOT].days, lo = Math.min(...D.map(d => d.lo)), hi = Math.max(...D.map(d => d.hi)), pad = innerWidth < 560 ? 25 : 13, pos = v => pad + (v - lo) / Math.max(1, hi - lo) * (100 - 2 * pad);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const head = el("div", { class: "day head" }, el("div"), el("div"), el("div", { class: "r" }, "Precip"), el("div", { style: "text-align:center" }, "Low to high"), el("div", { class: "r" }, "Snow"));
  put("week", head, ...D.filter(d => d.d >= today).map(d => {
    const [icon, word] = sky(d.sky), t = el("div", { class: "track" });
    if (lo < 32 && hi > 32) t.append(el("u", { style: `left:${pos(32)}%` }));
    t.append(el("b", { style: `left:${pos(d.lo)}%;width:${Math.max(2, pos(d.hi) - pos(d.lo))}%` }),
      el("i", { style: `right:${100 - pos(d.lo)}%;padding-right:6px;color:var(--muted)` }, el("span", {}, d.lo + "°")), el("i", { style: `left:${pos(d.hi)}%;padding-left:6px` }, el("span", {}, d.hi + "°")));
    const snow = el("div", { class: "r" }, d.snow >= .1 ? el("strong", {}, inch(d.snow)) : d.snow_hi >= .1 ? "trace" : "–");
    if (d.snow_hi >= .1) snow.append(el("div", { style: "font-size:.75rem;color:var(--muted)" }, `${d.snow_lo}–${d.snow_hi}″`));
    const row = el("div", { class: "day", tabindex: 0 }, el("div", {}, d.d === today ? "Today" : dayDate(d.d).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })),
      el("div", { class: "i", role: "img", "aria-label": word }, icon), el("div", { class: "p" }, (d.pop ?? "–") + "%"), t, snow);
    tipOn(row, () => [[null, `${md(d.d)} · ${word}`], [`${d.lo}° to ${d.hi}°`, ""], [d.gust + " mph", "top gust"], ...(d.rain >= .05 ? [[d.rain + "″", "rain"]] : [])]);
    return row;
  }));
}

// ---- recent snowfall
function snowfall(s) {
  const p = s.spots[SPOT], keys = ["6", "12", "18", "24", "48", "72"], vals = keys.map(k => p.totals[k]);
  const W = innerWidth < 560 ? 350 : 560, H = 190, base = 150, max = Math.max(2, ...vals.map(v => v || 0)), cw = W / 6;
  const g = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Snowfall over the last 6 to 72 hours" });
  g.append(sv("line", { x1: 0, x2: W, y1: base, y2: base, stroke: GRID }));
  keys.forEach((k, i) => {
    const v = vals[i], h = (v || 0) / max * 118, x = i * cw + cw / 2;
    if (h > 0) g.append(bar(x - 12, base - h, 24, h));
    g.append(sv("text", { x, y: base - h - 8, "text-anchor": "middle", class: "v", style: "font-size:16px" }, inch(v)), sv("text", { x, y: base + 20, "text-anchor": "middle", style: "font-size:14px" }, k + " hr"));
  });
  put("totals", g);
  $("ssub").textContent = `Totals for the hours up to ${stamp(s.end)}.`;
  const st = p.storm;
  put("stormtiles", st ? tile("Latest storm total", inch(st.total), `${stamp(st.start)} to ${stamp(st.end)}`) : tile("Latest storm total", "None", "in the last two weeks"),
    tile("Season so far here", inch(p.season), s.season_end ? "since Oct 1, through " + when(s.season_end, { month: "short", day: "numeric" }) : ""));
}

// ---- line chart over the Oct-May season
function seasonChart(id, d, opt) {
  const narrow = innerWidth < 560, W = narrow ? 350 : 760, H = narrow ? 230 : 270, L = 30, R = 10, T = 12, B = 24, n = d.avg.length;
  const all = [...d.cur, ...d.last, ...d.avg, ...(opt.band ? d.hi : [])].filter(v => v !== null), step = Math.max(...all) > 100 ? 50 : 20, max = Math.ceil(Math.max(...all) / step) * step;
  const X = i => L + i / (n - 1) * (W - L - R), Y = v => T + (1 - v / max) * (H - T - B);
  const g = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opt.label });
  for (let v = 0; v <= max; v += step) g.append(sv("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: GRID }), sv("text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, v + "″"));
  let acc = 0; [["Oct", 31], ["Nov", 30], ["Dec", 31], ["Jan", 31], ["Feb", 28], ["Mar", 31], ["Apr", 30], ["May", 31]].forEach(([m, len]) => { g.append(sv("text", { x: X(acc + len / 2), y: H - 6, "text-anchor": "middle" }, m)); acc += len; });
  if (opt.band) {
    const idx = d.hi.map((v, i) => i).filter(i => d.hi[i] !== null && d.lo[i] !== null);
    g.append(sv("path", { d: "M" + idx.map(i => X(i) + " " + Y(d.hi[i])).join("L") + "L" + idx.slice().reverse().map(i => X(i) + " " + Y(d.lo[i])).join("L") + "Z", fill: SOFT }));
  }
  const line = (a, c, w, dash) => {
    let p = "", pen = false, miss = 0;
    a.forEach((v, i) => { if (v === null) { if (++miss > 10) pen = false; return; } p += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); pen = true; miss = 0; });
    g.append(sv("path", { d: p, fill: "none", stroke: c, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round", ...(dash ? { "stroke-dasharray": "6 4" } : {}) }));
  };
  line(d.avg, GRAY, 1.5, true); line(d.last, ORANGE, 2); line(d.cur, BLUE, 3);
  const e = d.cur.length - 1; g.append(sv("circle", { cx: X(e), cy: Y(d.cur[e]), r: 5, fill: BLUE, stroke: "#fff", "stroke-width": 2 }));
  const cross = sv("line", { y1: T, y2: H - B, stroke: GRAY, visibility: "hidden" }), hit = sv("rect", { x: L, y: 0, width: W - L - R, height: H, fill: "transparent", style: "touch-action:pan-y" });
  g.append(cross, hit);
  tipOn(hit, ev => {
    const b = hit.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((ev.clientX - b.left) / b.width * (n - 1)))); if (Number.isNaN(i)) return null;
    cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
    return [[null, md(axisDay(d.start, i))], ...(i <= e ? [[inch(d.cur[i]), "this season", BLUE]] : []), [inch(d.last[i]), "last season", ORANGE], [inch(d.avg[i]), "average", GRAY], ...(opt.band ? [[`${inch(d.lo[i])} to ${inch(d.hi[i])}`, "least and most"]] : [])];
  });
  hit.addEventListener("pointerleave", () => cross.setAttribute("visibility", "hidden"));
  put(id, g);
}
const key = (c, t, dash) => el("span", {}, el("i", c === "band" ? { class: "band" } : { style: `border-color:${c};border-top-style:${dash ? "dashed" : "solid"}` }), t);
function table(head, rows) {
  return el("table", {}, el("tr", {}, ...head.map(h => el("th", {}, h))), ...rows.map(r => el("tr", {}, ...r.map(c => el("td", {}, String(c))))));
}
const MONTHS = [[0, "Oct 1"], [31, "Nov 1"], [61, "Dec 1"], [92, "Jan 1"], [123, "Feb 1"], [151, "Mar 1"], [182, "Apr 1"], [212, "May 1"]];
const monthRows = (d, a) => [...MONTHS, [d.cur.length - 1, md(d.date)]].sort((x, y) => x[0] - y[0]).map(([i, m]) => [m, i < d.cur.length ? inch(d.cur[i]) : "", inch(d.last[i]), inch(d.avg[i])]);

// ---- snow stake
function stakeArt(d, mini) {
  const top = Math.max(24, Math.ceil((Math.max(d.depth, d.avg_today, d.last_year || 0) + 6) / 12) * 12), W = 210, H = 330, y0 = 296, Y = v => y0 - v / top * 270, x = 62, w = 38;  // same drawing, large in the detail card and small up top
  const g = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Snow stake showing ${d.depth} inches`, ...(mini ? { style: "max-width:150px;margin:0 auto" } : {}) });
  g.append(sv("rect", { x, y: Y(top) - 8, width: w, height: y0 - Y(top) + 8, rx: 4, fill: "#fff8e6", stroke: "#b9c6d1" }));
  for (let v = 0; v <= top; v += 2) {
    const big = v % 12 === 0; g.append(sv("line", { x1: x, x2: x + (big ? w : 11), y1: Y(v), y2: Y(v), stroke: big ? "#15324b" : "#8fa2b2", "stroke-width": big ? 2 : 1 }));
    if (big && v > d.depth) g.append(sv("text", { x: x - 8, y: Y(v) + 4, "text-anchor": "end", class: "v" }, v + "″"));
  }
  const ys = Y(d.depth);
  g.append(sv("path", { d: `M0 ${y0 + 26}V${ys + 3}Q35 ${ys - 5} 70 ${ys + 1}T140 ${ys}T${W} ${ys + 2}V${y0 + 26}Z`, fill: "#cce3fd", "fill-opacity": .88 }));
  g.append(sv("path", { d: `M0 ${ys + 3}Q35 ${ys - 5} 70 ${ys + 1}T140 ${ys}T${W} ${ys + 2}`, fill: "none", stroke: BLUE, "stroke-width": 2 }));
  const marks = [[d.avg_today, "Average", GRAY], [d.last_year, "Last year", ORANGE]].filter(m => m[0] !== null);
  let used = [ys - 8];
  marks.sort((a, b) => a[0] - b[0]).forEach(([v, t, c]) => {
    let ty = Y(v) + 4; if (used.some(u => Math.abs(u - ty) < 30)) ty = Math.min(...used) - 30; used.push(ty);
    g.append(sv("line", { x1: x + w, x2: x + w + 12, y1: Y(v), y2: ty - 4, stroke: c, "stroke-width": 3 }), sv("text", { x: x + w + 17, y: ty, class: "v" }, inch(v)), sv("text", { x: x + w + 17, y: ty + 15 }, t));
  });
  g.append(sv("text", { x: x + w / 2, y: y0 + 18, "text-anchor": "middle", class: "v", style: "font-size:17px" }, inch(d.depth)));
  return g;
}
function stake(d) {
  put("stake", stakeArt(d));
  $("ksub").textContent = `${inch(d.depth)} on the ground near the summit on ${md(d.date)}` + (d.change ? `, ${d.change > 0 ? "up" : "down"} ${inch(Math.abs(d.change))} from the reading before.` : ", no change from the reading before.");
  const diff = d.depth - d.avg_today;
  put("staketiles", tile("Compared with average", (diff > 0 ? "+" : diff < 0 ? "−" : "") + inch(Math.abs(diff)), `average for the date is ${inch(d.avg_today)}`),
    tile("Out of " + (d.rank_of + 1) + " winters", "#" + (d.rank_of + 1 - d.rank_below), "deepest for this date" ),
    tile("Most on this date", inch(d.record_today.depth), "in " + d.record_today.year), tile("Deepest on record", inch(d.record_ever.depth), "winter of " + d.record_ever.season));
  put("klegend", key(BLUE, "This season"), key(ORANGE, "Last season"), key(GRAY, "Average since 1954", true), key("band", "Least to most on record"));
  seasonChart("stakeline", d, { band: true, label: "Snow depth at the Mansfield stake through the season" });
  put("staketable", table(["Depth", "This season", "Last season", "Average"], monthRows(d)));
}

// ---- season snowfall
function season(d) {
  $("nsub").textContent = `Measured in Jeffersonville, the nearby observer with the longest steady record. Through ${md(d.date)}.`;
  put("seasontiles", tile("So far", inch(d.total), `${Math.round(d.total / d.avg_to_date * 100)}% of average`), tile("Average by now", inch(d.avg_to_date)), tile("Last season by now", inch(d.last_to_date)),
    tile("Average full season", inch(d.avg_full)), tile("Snowiest", inch(d.most.total), d.most.season), tile("Least snowy", inch(d.least.total), d.least.season));
  put("nlegend", key(BLUE, "This season"), key(ORANGE, "Last season"), key(GRAY, "Average since 1999", true));
  seasonChart("seasonline", d, { label: "Snowfall adding up through the season in Jeffersonville" });
  const S = d.seasons, narrow = innerWidth < 560, W = narrow ? 350 : 760, H = 190, base = 160, max = Math.max(...S.map(s => s.full)), cw = (W - 4) / S.length;
  const g = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Full season snowfall by winter" }), Y = v => base - v / max * 130, ya = Y(d.avg_full);
  g.append(sv("line", { x1: 0, x2: W, y1: base, y2: base, stroke: GRID }));
  S.forEach((s, i) => {
    const h = base - Y(s.full), b = bar(i * cw + 1, base - h, Math.min(24, cw - 2), h), x = i * cw + cw / 2; g.append(b);
    if (s.s === d.most.season || (s.s === d.least.season && !narrow)) g.append(sv("text", { x, y: base - h - 6, "text-anchor": "middle", class: "v" }, Math.round(s.full) + "″"));
    if (i % (narrow ? 8 : 5) === 0) g.append(sv("text", { x, y: base + 18, "text-anchor": i ? "middle" : "start" }, s.s));
    const hit = sv("rect", { x: i * cw, y: 0, width: cw, height: base, fill: "transparent" }); tipOn(hit, () => [[inch(s.full), s.s], [inch(s.to_date), "by " + md(d.date)]]);
    hit.addEventListener("pointerenter", () => b.setAttribute("fill", "#1757ac")); hit.addEventListener("pointerleave", () => b.setAttribute("fill", BLUE)); g.append(hit);
  });
  g.insertBefore(sv("line", { x1: 0, x2: W, y1: ya, y2: ya, stroke: GRAY, "stroke-width": 1.5, "stroke-dasharray": "6 4" }), g.querySelector("rect"));
  put("history", g);
  $("hist-sub").textContent = `Full-season totals. The dashed line is the ${Math.round(d.avg_full)}″ average.`;
  put("seasontable", table(["Total by", "This season", "Last season", "Average"], monthRows(d)), table(["Winter", "By " + md(d.date), "Full season"], S.slice().reverse().map(s => [s.s, inch(s.to_date), inch(s.full)])));
}

// ---- today, tonight, tomorrow
function nowPanel(f) {
  const D = f.morrisville.days, today = new Date().toLocaleDateString("en-CA", { timeZone: TZ }), i = Math.max(0, D.findIndex(d => d.d === today)), a = D[i], b = D[i + 1];
  const nite = f.morrisville.hours.filter(h => h.t.slice(0, 10) > today ? +h.t.slice(11, 13) <= 8 : +h.t.slice(11, 13) >= 18);
  const reach = nite.some(h => h.t.slice(0, 10) > today && +h.t.slice(11, 13) >= 6), low = reach ? Math.min(...nite.map(h => h.temp)) : b?.lo, mid = nite.find(h => h.t.endsWith("00:00")) || nite[nite.length - 1];
  const p = (t, [icon, word], v, sub) => el("div", {}, el("em", { role: "img", "aria-label": word }, icon), el("span", {}, t), el("strong", {}, v), el("span", {}, sub));
  const snow = d => d.snow >= .1 ? inch(d.snow) + " of snow" : sky(d.sky)[1];
  put("now", p("Today", sky(a.sky), "High " + a.hi + "°", snow(a)), p("Tonight", sky(mid?.sky || "cloudy", true), "Low " + low + "°", sky(mid?.sky || "cloudy", true)[1]), b ? p("Tomorrow", sky(b.sky), "High " + b.hi + "°", snow(b)) : null);
}

// ---- storm tracker
const span = (a, b) => a === b ? md(a) : a.slice(0, 7) === b.slice(0, 7) ? `${md(a)}–${+b.slice(8)}` : `${md(a)} – ${md(b)}`;
const rng = c => c.lo === c.hi ? inch(c.lo) : `${c.lo}–${c.hi}″`;
const VERDICT = { hit: "✓ Right on", less: "▼ Less than forecast", more: "▲ More than forecast" };
const tally = list => { const v = list.flatMap(e => Object.values(e.spots).map(s => s.verdict)).filter(Boolean); return [v.filter(x => x === "hit").length, v.length]; };
function storms(list) {
  const [hit, of] = tally(list), open = list.filter(e => e.state !== "final"), shown = [...open.slice().reverse(), ...list.filter(e => e.state === "final")], keep = open.length + 3;
  $("tsub").textContent = of ? `What Ozzy forecast against what fell. Right on ${hit} of ${of} forecasts this season.` : "What Ozzy forecast against what fell.";
  put("tlegend", el("span", {}, el("i", { class: "fc" }), "Forecast range"), el("span", {}, el("i", { class: "dot", style: "background:#0e3d7e" }), "NOAA measured"), el("span", {}, el("i", { class: "dot", style: "background:#f47230" }), "Snow stake rise"));
  const max = Math.max(6, ...shown.flatMap(e => [e.noaa?.mansfield || 0, e.stake || 0, ...Object.values(e.spots).map(s => s.hi)])) * 1.06, pc = v => v / max * 100 + "%";
  const step = max > 14 ? 6 : 2;
  const rowsOut = shown.map((e, n) => {
    const rows = [["mansfield", "Summit"], ["morrisville", "Morrisville"]].filter(([k]) => e.spots[k] || (!e.issued && k === "mansfield")).map(([k, name]) => {
      const c = e.spots[k], rail = el("div", { class: "rail", tabindex: 0 }), stake = k === "mansfield" && e.state === "final" && e.stake !== null ? Math.max(0, e.stake) : null, got = e.state === "next" ? null : e.noaa?.[k];
      if (c) rail.append(el("b", { style: `left:${pc(c.lo)};width:${(c.hi - c.lo) / max * 100}%` }));
      if (got !== null && got !== undefined) rail.append(el("i", { style: `left:max(7px,${pc(got)})` }));
      if (stake !== null) rail.append(el("i", { class: "s", style: `left:max(7px,${pc(stake)})` }));
      tipOn(rail, () => [[null, `${name}, ${span(e.start, e.end)}`], ...(c ? [[rng(c), "forecast", "#9dc8f7"]] : []), ...(got != null ? [[inch(got), "NOAA" + (e.state === "now" ? " so far" : ""), "#0e3d7e"]] : []), ...(stake !== null ? [[inch(stake), "stake rise", ORANGE]] : [])]);
      return el("div", { class: "call" }, el("div", {}, name), rail, el("div", { class: "c" }, c?.verdict ? VERDICT[c.verdict] : c ? rng(c) : "Not forecast"));
    });
    const say = [];
    if (e.state === "final") {
      const m = e.spots.mansfield || !e.issued ? `Summit: ${e.spots.mansfield ? rng(e.spots.mansfield) + " forecast, " : ""}${inch(e.noaa?.mansfield)} measured` + (e.stake > 0 ? ` and the stake rose ${inch(e.stake)}.` : ".") : "", v = e.spots.morrisville ? ` Morrisville: ${rng(e.spots.morrisville)} forecast, ${inch(e.noaa?.morrisville)} measured.` : "";
      say.push((m + v).trim());
    } else if (e.state === "now" && e.noaa) say.push(`So far: ${inch(e.noaa.mansfield)} on the summit, ${inch(e.noaa.morrisville)} in Morrisville.`);
    const H = e.history.filter(c => c.mansfield); if (H.length > 1) say.push("How the summit forecast changed: " + H.map(c => `${md(c.issued.slice(0, 10))}, ${rng({ lo: c.mansfield[0], hi: c.mansfield[1] })}`).join(" → ") + ".");
    const scale = el("div", { class: "call" }, el("div"), el("div", { class: "scale" }, ...Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => el("span", { style: `left:${pc(i * step)}` }, i * step + "″"))), el("div"));
    return el("div", { class: "storm" }, el("h3", {}, (e.state === "next" ? "Coming up: " : e.state === "now" ? "Happening now: " : "") + span(e.start, e.end)), ...rows, n === 0 ? scale : null, ...say.map(t => el("p", {}, t)));
  });
  put("storms", ...rowsOut.slice(0, keep), rowsOut.length > keep ? el("details", {}, el("summary", {}, `Earlier storms (${rowsOut.length - keep})`), ...rowsOut.slice(keep)) : null);
}

// ---- small boxes that jump to each section
function glance() {
  const g = k => DATA[k]?.data, ok = id => !$(id).hidden, B = [];
  const box = (id, title, value, sub, gfx, cls = "") => { if (ok(id)) B.push(el("a", { class: "box " + cls, href: "#" + id }, el("span", { class: "t" }, title), value ? el("strong", {}, value) : null, sub ? el("span", {}, sub) : null, gfx ? el("div", { class: "g" }, gfx) : null)); };
  const k = g("stake"), f = g("forecast")?.[SPOT], s = g("snowfall"), n = g("season"), t = g("storms");
  if (k) box("d-stake", "Snow stake", inch(k.depth), `average is ${inch(k.avg_today)}`, stakeArt(k, true), "tall");
  if (t) {
    const e = t.filter(x => x.state !== "final").pop() || t[0], [hit, of] = tally(t), c = e && (e.spots.mansfield || e.spots.morrisville), where = e?.spots.mansfield ? "on the summit" : "in Morrisville";
    if (e) box("d-storms", e.state === "next" ? "Next snow" : e.state === "now" ? "Snowing now" : "Last storm", e.state === "final" ? inch(e.noaa?.mansfield) : c ? rng(c) : "–", `${where}, ${span(e.start, e.end)}. Forecasts right ${hit} of ${of}`);
  }
  if (s) { const p = s.spots[SPOT]; box("d-snow", "Snow, last 24 hours", inch(p.totals["24"]), `${inch(p.totals["72"])} in 72 hours` + (p.storm ? `, ${inch(p.storm.total)} last storm` : "")); }
  if (n) box("d-season", "Season so far", inch(n.total), `${Math.round(n.total / n.avg_to_date * 100)}% of average, Jeffersonville`, el("div", { class: "meter" }, el("i", { style: `width:${Math.min(100, n.total / n.avg_to_date * 100)}%` })));
  if (f) {
    const H = f.hours.slice(0, 18), T = H.map(h => h.temp), lo = Math.min(...T), hi = Math.max(...T), v = sv("svg", { viewBox: "0 0 200 44", "aria-hidden": "true" }), X = i => 4 + i / (H.length - 1) * 192, Y = x => 38 - (x - lo) / Math.max(1, hi - lo) * 32;
    v.append(sv("path", { d: T.map((x, i) => (i ? "L" : "M") + X(i) + " " + Y(x)).join(""), fill: "none", stroke: BLUE, "stroke-width": 2, "stroke-linejoin": "round" }), sv("circle", { cx: X(0), cy: Y(T[0]), r: 4, fill: BLUE }));
    box("d-hours", "Next 18 hours", `${lo}° to ${hi}°`, null, v);
    const D = f.days.filter(d => d.d >= new Date().toLocaleDateString("en-CA", { timeZone: TZ }));
    box("d-week", "The week", null, null, el("div", { class: "mini" }, ...D.map(d => el("div", {}, dayDate(d.d).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }), el("br"), el("i", {}, sky(d.sky)[0]), el("b", {}, d.hi + "°"), d.lo + "°"))), "wide");
  }
  put("glance", ...B);
}

// History only: nobody publishes a matching summit snowfall total for this winter.
function summit(d) {
  $("summit-sub").textContent = `History only, from ${d.winters} winters with complete daily records between ${d.first} and ${d.last}. Daily snowfall readings there ended in 2017, so there's no matching total for this winter.`;
  put("summittiles", tile("Average full season", Math.round(d.avg_full) + "″"), tile("Average by " + md(d.date), Math.round(d.avg_to_date) + "″"), tile("Snowiest", Math.round(d.most.total) + "″", d.most.season), tile("Least snowy", Math.round(d.least.total) + "″", d.least.season));
}

function extras() {
  const out = [], f = DATA.forecast?.data, n = DATA.season?.data;
  if (f) {
    const t = s => { const [h, m] = s.slice(11, 16).split(":"); return (h % 12 || 12) + ":" + m; }, mins = (new Date(f.sun.set) - new Date(f.sun.rise)) / 6e4;
    out.push(tile("Sunrise and sunset", `${t(f.sun.rise)} – ${t(f.sun.set)}`, `${Math.floor(mins / 60)} hr ${Math.round(mins % 60)} min of daylight`));
    const wk = k => f[k].days.reduce((a, d) => a + (d.snow || 0), 0);
    out.push(tile("Snow in the 7-day forecast", inch(wk("mansfield")), `on the summit, ${inch(wk("morrisville"))} in Morrisville`));
  }
  const age = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 % 29.530588, lit = Math.round((1 - Math.cos(age / 29.530588 * 2 * Math.PI)) * 50);
  const ph = [["🌑", "New moon"], ["🌒", "Waxing crescent"], ["🌓", "First quarter"], ["🌔", "Waxing gibbous"], ["🌕", "Full moon"], ["🌖", "Waning gibbous"], ["🌗", "Last quarter"], ["🌘", "Waning crescent"]][Math.round(age / 29.530588 * 8) % 8];
  out.push(tile("Moon tonight", ph[0] + " " + lit + "%", ph[1]));
  const mo = +when(new Date(), { month: "numeric" }), dd = +when(new Date(), { day: "numeric" });
  if (n && (mo === 11 || (mo === 12 && dd <= 25))) out.push(tile("White Christmas history", Math.round(n.white_christmas.years / n.white_christmas.of * 100) + "%", `${n.white_christmas.years} of ${n.white_christmas.of} years had an inch or more in Jeffersonville`));
  put("extras", ...out);
}
function alerts(a) {
  put("alerts", ...(a.length ? [el("div", { class: "card alert" }, el("h2", {}, "⚠️ Weather alert"), ...a.map(x => el("p", {}, el("strong", {}, x.event), x.ends ? " until " + when(x.ends, { weekday: "short", hour: "numeric", minute: "2-digit" }) : "")))] : []));
}
// A section whose source has been down too long is hidden rather than shown as current.
function draw() {
  const run = (name, ids, hours, fn) => {
    const s = DATA[name], ok = s && Date.now() - new Date(s.asof) < hours * 36e5;
    if (ok) try { fn(s.data); } catch (e) { console.error(name, e); ids.forEach(i => $(i).closest(".card").hidden = true); return; }
    ids.forEach(i => $(i).closest(".card").hidden = !ok);
  };
  run("forecast", ["hourly-morrisville", "week"], 12, d => { nowPanel(d); hourly(d, "morrisville"); hourly(d, "mansfield"); week(d); });
  run("snowfall", ["totals"], 24, snowfall); run("stake", ["stake"], 72, stake); run("season", ["seasonline"], 72, season); run("storms", ["storms"], 72, storms);
  if (DATA.alerts && Date.now() - new Date(DATA.alerts.asof) < 2 * 36e5) alerts(DATA.alerts.data); else put("alerts");
  $("summit").hidden = !DATA.summit; if (DATA.summit) summit(DATA.summit.data);
  extras(); glance();
  document.querySelectorAll("#graphics > .card").forEach(c => { if (!c.querySelector(".up")) c.append(el("a", { class: "up", href: "#outlook" }, "↑ Top")); });
  $("graphics").hidden = false;
}
async function loadGraphics() {
  try { DATA = await (await fetch(PAGE_URL, { cache: "no-store" })).json(); draw(); } catch (e) { console.error(e); }
}
document.querySelectorAll(".pick button").forEach(b => b.addEventListener("click", () => {
  SPOT = b.dataset.spot; document.querySelectorAll(".pick button").forEach(x => x.setAttribute("aria-pressed", x === b)); if (DATA) draw();
}));
let lastW = innerWidth; addEventListener("resize", () => { if ((innerWidth < 560) !== (lastW < 560) && DATA) draw(); lastW = innerWidth; });
load();
