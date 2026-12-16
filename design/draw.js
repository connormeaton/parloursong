// Shared drawing helpers for the Parlour Song design mock-ups (SVG strings).
// ================= drawing helpers =================
let uid = 0; const nid = p => p + (++uid);
const r1 = n => n.toFixed(1);

// a holly leaf pointing along +x, length L, centred on its stem at (0,0)
function hollyLeaf(L = 30, fill = "var(--green)", vein = "rgba(255,255,255,.25)") {
  const k = L / 30;
  const d = `M0 0 C${5*k} ${-5*k},${8*k} ${-8*k},${12*k} ${-8*k} L${13*k} ${-12*k} L${17*k} ${-8.5*k} L${20*k} ${-11.5*k} L${22*k} ${-7*k} L${26*k} ${-8*k} L${25*k} ${-3.5*k} L${30*k} 0
             L${25*k} ${3.5*k} L${26*k} ${8*k} L${22*k} ${7*k} L${20*k} ${11.5*k} L${17*k} ${8.5*k} L${13*k} ${12*k} L${12*k} ${8*k} C${8*k} ${8*k},${5*k} ${5*k},0 0Z`;
  return `<path d="${d}" fill="${fill}"/><path d="M${2*k} 0 L${27*k} 0" stroke="${vein}" stroke-width="${0.9*k}"/>`;
}
const berries = (x, y, r = 3.2, c = "var(--red)") =>
  [[0, 0], [r * 1.7, r * .5], [r * .7, r * 1.6]].map(([dx, dy]) => `<circle cx="${r1(x + dx)}" cy="${r1(y + dy)}" r="${r}" fill="${c}"/><circle cx="${r1(x + dx - r*.35)}" cy="${r1(y + dy - r*.35)}" r="${r*.3}" fill="rgba(255,255,255,.55)"/>`).join("");
function sprig(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <g transform="rotate(-150)">${hollyLeaf(30)}</g><g transform="rotate(-30)">${hollyLeaf(30)}</g><g transform="rotate(-95)">${hollyLeaf(26, "color-mix(in srgb, var(--green) 80%, black)")}</g>
    ${berries(-3, -3, 3.4)}</g>`;
}
// a wreath of holly round (cx,cy), radius R, with a bow at the bottom
function wreath(cx, cy, R, n = 22, bow = true) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="color-mix(in srgb, var(--green) 55%, black)" stroke-width="${R*.28}"/>`;
  for (let i = 0; i < n; i++) {
    const a = i / n * 360, x = cx + R * Math.cos(a * Math.PI / 180), y = cy + R * Math.sin(a * Math.PI / 180);
    s += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a + 90 + (i % 2 ? 35 : -35))})">${hollyLeaf(R * .42, i % 3 ? "var(--green)" : "color-mix(in srgb, var(--green) 75%, black)")}</g>`;
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5 * 360 + 20) * Math.PI / 180; s += berries(cx + R * Math.cos(a), cy + R * Math.sin(a), R * .085); }
  if (bow) { const y = cy + R, w = R * .32;
    s += `<path d="M${cx} ${y} C${cx - w} ${y - w*.9},${cx - w*1.5} ${y + w*.2},${cx} ${y}Z M${cx} ${y} C${cx + w} ${y - w*.9},${cx + w*1.5} ${y + w*.2},${cx} ${y}Z" fill="var(--red)" stroke="color-mix(in srgb, var(--red) 60%, black)" stroke-width="1"/>
          <path d="M${cx - 2} ${y} L${cx - w*.7} ${y + w*1.2} L${cx - w*.35} ${y + w*1.05} M${cx + 2} ${y} L${cx + w*.7} ${y + w*1.2} L${cx + w*.35} ${y + w*1.05}" stroke="var(--red)" stroke-width="${w*.28}" fill="none" stroke-linecap="round"/>
          <circle cx="${cx}" cy="${y}" r="${w*.22}" fill="color-mix(in srgb, var(--red) 70%, black)"/>`; }
  return s;
}
// a candle: base centre (x, y), height h, width w; colour c
function candle(x, y, h, w, c, glow = true) {
  const g = nid("fl"), t = y - h;
  return `<defs><radialGradient id="${g}" cx="50%" cy="60%" r="50%"><stop offset="0" stop-color="#fff6d6"/><stop offset=".45" stop-color="var(--flame)"/><stop offset="1" stop-color="var(--flame)" stop-opacity="0"/></radialGradient></defs>
    ${glow ? `<circle cx="${x}" cy="${t - w*.9}" r="${w*2.2}" fill="url(#${g})" opacity=".45"/>` : ""}
    <rect x="${x - w/2}" y="${t}" width="${w}" height="${h}" rx="${w*.12}" fill="${c}"/>
    <rect x="${x - w/2 + w*.14}" y="${t + 2}" width="${w*.16}" height="${h - 4}" fill="rgba(255,255,255,.28)" rx="${w*.08}"/>
    <path d="M${x - w/2} ${t + 1} q${w*.25} ${w*.5} ${w*.42} 0 q${w*.1} ${w*.9} ${w*.25} 0 q${w*.15} ${w*.3} ${w*.33} -1" fill="rgba(255,255,255,.18)"/>
    <line x1="${x}" y1="${t}" x2="${x}" y2="${t - w*.35}" stroke="#2b1a10" stroke-width="${w*.08}"/>
    <path d="M${x} ${t - w*1.75} C${x + w*.42} ${t - w*1.1},${x + w*.4} ${t - w*.5},${x} ${t - w*.32} C${x - w*.4} ${t - w*.5},${x - w*.42} ${t - w*1.1},${x} ${t - w*1.75}Z" fill="url(#${g})"/>
    <path d="M${x} ${t - w*1.2} C${x + w*.16} ${t - w*.9},${x + w*.15} ${t - w*.55},${x} ${t - w*.45} C${x - w*.15} ${t - w*.55},${x - w*.16} ${t - w*.9},${x} ${t - w*1.2}Z" fill="#fffbe9"/>`;
}
// an upright piano, front view, left edge x, top y, width W
function piano(x, y, W, opts = {}) {
  const H = W * .78, k = W / 100, wood = opts.wood || "var(--wood)", hi = "color-mix(in srgb, " + wood + " 70%, white)";
  let s = `<rect x="${x - 3*k}" y="${y}" width="${W + 6*k}" height="${5*k}" rx="${1.5*k}" fill="${hi}"/>
    <rect x="${x}" y="${y + 5*k}" width="${W}" height="${H - 5*k}" rx="${2*k}" fill="${wood}"/>
    <rect x="${x + 12*k}" y="${y + 10*k}" width="${W - 24*k}" height="${24*k}" rx="${2*k}" fill="color-mix(in srgb, ${wood} 75%, black)"/>`;
  // fretwork arches in the upper panel
  for (let i = 0; i < 5; i++) { const ax = x + 15*k + i * (W - 30*k) / 5, aw = (W - 30*k) / 5 - 2*k;
    s += `<path d="M${r1(ax)} ${r1(y + 31*k)} v${-9*k} a${aw/2} ${aw/2} 0 0 1 ${aw} 0 v${9*k}" fill="color-mix(in srgb, var(--red) 55%, ${wood})" stroke="${hi}" stroke-width="${0.9*k}"/>`; }
  // music desk with a sheet
  s += `<rect x="${x + 30*k}" y="${y + 36*k}" width="${40*k}" height="${3*k}" fill="${hi}"/><rect x="${x + 36*k}" y="${y + 25*k}" width="${28*k}" height="${12*k}" fill="#fbf4e2" rx="${.6*k}"/>`;
  for (let j = 0; j < 4; j++) s += `<line x1="${x + 38*k}" x2="${x + 62*k}" y1="${y + (27.5 + j*2.2)*k}" y2="${y + (27.5 + j*2.2)*k}" stroke="#8a7b66" stroke-width="${.35*k}"/>`;
  // keyboard
  const ky = y + 42*k; s += `<rect x="${x - 2*k}" y="${ky}" width="${W + 4*k}" height="${3*k}" fill="${hi}"/><rect x="${x + 2*k}" y="${ky + 3*k}" width="${W - 4*k}" height="${8*k}" fill="#fbf6ea"/>`;
  const nk = 26, kw = (W - 4*k) / nk;
  for (let i = 1; i < nk; i++) s += `<line x1="${r1(x + 2*k + i*kw)}" x2="${r1(x + 2*k + i*kw)}" y1="${ky + 3*k}" y2="${ky + 11*k}" stroke="#cfc4ad" stroke-width="${.3*k}"/>`;
  for (let i = 0; i < nk; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) s += `<rect x="${r1(x + 2*k + (i + .65)*kw)}" y="${ky + 3*k}" width="${r1(kw*.7)}" height="${5*k}" fill="#1c140f"/>`;
  // lower panel and legs
  s += `<rect x="${x + 8*k}" y="${ky + 15*k}" width="${W - 16*k}" height="${H - 64*k}" rx="${2*k}" fill="none" stroke="${hi}" stroke-width="${.8*k}"/>
        <path d="M${x - 1*k} ${ky + 11*k} h${7*k} v${4*k} c${-2*k} ${6*k},${0} ${12*k},${2*k} ${18*k}" stroke="${hi}" stroke-width="${2.4*k}" fill="none"/>
        <path d="M${x + W + 1*k} ${ky + 11*k} h${-7*k} v${4*k} c${2*k} ${6*k},${0} ${12*k},${-2*k} ${18*k}" stroke="${hi}" stroke-width="${2.4*k}" fill="none"/>`;
  // candle sconces on the front, as Victorian uprights had
  if (opts.sconces !== false) for (const sx of [x + 6*k, x + W - 6*k]) {
    s += `<path d="M${sx} ${y + 34*k} q${(sx < x + W/2 ? -1 : 1) * 6*k} ${-2*k} ${(sx < x + W/2 ? -1 : 1) * 6*k} ${-8*k}" stroke="var(--brass)" stroke-width="${1.4*k}" fill="none"/>
          <ellipse cx="${sx + (sx < x + W/2 ? -6 : 6)*k}" cy="${y + 26*k}" rx="${3.4*k}" ry="${1.1*k}" fill="var(--brass)"/>
          ${candle(sx + (sx < x + W/2 ? -6 : 6)*k, y + 26*k, 9*k, 2.6*k, "#f7efdc")}`;
  }
  return s;
}
// a carol-singer's lantern on a ring, centre x, top y, size s
function lantern(x, y, s) {
  const g = nid("lg");
  return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#fff3c9"/><stop offset=".6" stop-color="var(--flame)"/><stop offset="1" stop-color="var(--flame)" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${x}" cy="${y + s*.62}" r="${s*.75}" fill="url(#${g})" opacity=".35"/>
    <circle cx="${x}" cy="${y + s*.06}" r="${s*.07}" fill="none" stroke="var(--brass)" stroke-width="${s*.025}"/>
    <path d="M${x - s*.17} ${y + s*.25} L${x} ${y + s*.12} L${x + s*.17} ${y + s*.25}Z" fill="var(--brass)"/>
    <rect x="${x - s*.22}" y="${y + s*.25}" width="${s*.44}" height="${s*.05}" fill="var(--brass)"/>
    <path d="M${x - s*.19} ${y + s*.3} L${x - s*.23} ${y + s*.86} L${x + s*.23} ${y + s*.86} L${x + s*.19} ${y + s*.3}Z" fill="url(#${g})" stroke="var(--brass)" stroke-width="${s*.025}"/>
    <line x1="${x}" y1="${y + s*.3}" x2="${x}" y2="${y + s*.86}" stroke="var(--brass)" stroke-width="${s*.02}"/>
    ${candle(x, y + s*.8, s*.2, s*.08, "#fbf3df", false)}
    <rect x="${x - s*.27}" y="${y + s*.86}" width="${s*.54}" height="${s*.06}" fill="var(--brass)"/>`;
}
// a treble clef drawn as a path (no font needed), height h, top at (x,y)
const clef = (x, y, h, c = "var(--ink)") => `<path transform="translate(${x} ${y}) scale(${h / 100})" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"
  d="M44 95 C34 98,28 90,32 84 C36 78,46 80,46 88 L40 10 C40 0,52 0,52 12 C52 26,24 36,22 56 C20 72,34 78,44 76 C56 74,60 60,50 54 C42 50,32 56,34 64"/>`;


// ---------- phone screens ----------
function wordmark(fontCss, o = "") { return `<div class="wm" style="${fontCss}">${o ? `Parl<span style="display:inline-block;width:.8em;height:.8em;vertical-align:-.06em">${o}</span>ur<br>Song` : "Parlour<br>Song"}</div>`; }
const CAROLS = [["Silent Night", "Gruber, 1818 · in F", "best 86%"], ["Lo, How a Rose E’er Blooming", "Praetorius, 1609 · in F", ""], ["In the Bleak Midwinter", "Holst, 1906 · in F", "best 72%"], ["Auld Lang Syne", "Scottish air · in F", ""]];
function homePhone(cls, fontCss, logo, hdr, wordO, top = 70) {
  return `<div class="phone ${cls}"><div class="hd">${hdr}
    <div class="icn" style="left:14px">i</div><div class="icn" style="right:14px">☾</div>
    <div class="t" style="top:${top}px"><div style="width:58px;height:58px;margin:0 auto 4px">${logo}</div>${wordmark(fontCss, wordO)}
    <div class="tg">carols in harmony, sung together</div>
    <div class="pills"><span class="on">Carols</span><span>Warm-ups</span></div></div></div>
    <div class="sec">The songbook</div>
    <div class="cardx">${CAROLS.map(([n, s, b], i) => `<div class="it"><div class="nm">${n}<small>${s}</small></div>${b ? `<span class="best">${b}</span>` : ""}<div class="go ${i ? "" : "now"}">▶</div></div>`).join("")}</div>
    <div class="sec">Warm-ups</div>
    <div class="cardx"><div class="it"><div class="nm">Intervals<small>3rds, 5ths, octaves</small></div><div class="go">▶</div></div></div></div>`;
}
function laneSvg() {
  // the opening of Silent Night in F (6/8, in eighths), drawn the way the app draws karaoke: bars at pitch, words inside,
  // the playhead a little in, the sung part dimmed, your voice as a dark line ending in a dot
  const tune = [[7, 1.5, "Si-"], [9, .5, ""], [7, 1, "lent"], [4, 3, "night,"], [7, 1.5, "Ho-"], [9, .5, ""], [7, 1, "ly"], [4, 3, "night,"],
                [14, 2, "All"], [14, 1, "is"], [11, 3, "calm,"], [12, 2, "all"], [12, 1, "is"], [7, 3, "bright,"]];
  const PX = 22, X0 = 96, now = 3.6, y = m => 300 - m * 20, H = 22;
  let s = "", t = 0;
  for (const r of [0, 12]) s += `<line x1="0" x2="330" y1="${y(r)}" y2="${y(r)}" stroke="var(--faint)" stroke-width="1"/><text x="326" y="${y(r) - 6}" text-anchor="end" font-size="12" font-style="italic" fill="var(--faint)">F · root</text>`;
  const pts = [];
  tune.forEach(([m, d, w], i) => {
    const x = X0 + (t - now) * PX, wd = d * PX - 3, past = t + d <= now, cur = t <= now && now < t + d;
    const nx = tune[i + 1];
    if (nx) s += `<line x1="${r1(x + wd)}" x2="${r1(x + wd + 3)}" y1="${y(m)}" y2="${y(nx[0])}" stroke="var(--A)" stroke-width="2.5" opacity=".7"/>`;
    s += `<rect x="${r1(x)}" y="${y(m) - H/2}" width="${r1(wd)}" height="${H}" rx="9" fill="var(--A)" opacity="${past ? .4 : cur ? 1 : .85}" ${cur ? `stroke="var(--ink)" stroke-width="2"` : ""}/>`;
    if (w) s += `<text x="${r1(x + 5)}" y="${y(m) + 5}" font-size="14" font-weight="600" fill="var(--card)">${w}</text>`;
    t += d;
  });
  // your voice: wavering around the notes just sung, ending at the playhead
  const v = [[1.6, 7.2], [2.0, 8.7], [2.4, 8.9], [2.6, 7.3], [3.0, 6.9], [3.4, 4.6], [3.6, 4.1]];
  const vd = v.map(([tt, m], i) => `${i ? "L" : "M"}${r1(X0 + (tt - now) * PX)} ${r1(y(m))}`).join(" ");
  s += `<line x1="${X0}" x2="${X0}" y1="10" y2="330" stroke="var(--accent)" stroke-width="1.5" opacity=".6"/>
        <path d="${vd}" stroke="var(--card)" stroke-width="7" fill="none" stroke-linejoin="round" opacity=".85"/><path d="${vd}" stroke="var(--ink)" stroke-width="3" fill="none" stroke-linejoin="round"/>
        <circle cx="${X0}" cy="${r1(y(4.1))}" r="6.5" fill="var(--green)" stroke="var(--card)" stroke-width="2"/>
        <circle cx="${X0}" cy="${y(4) - H/2 - 9}" r="6" fill="var(--ink)"/>`;
  return `<svg class="lane" width="330" height="340" viewBox="0 0 330 340">${s}</svg>`;
}
function carolPhone(cls, fontCss, logo, hdr) {
  return `<div class="phone ${cls}"><div style="height:120px;position:relative;overflow:hidden">${hdr}
    <div style="position:absolute;inset:0" class="bar"><div class="brand" style="${fontCss};font-size:16px;letter-spacing:.06em">Parlour Song</div>
    <div class="rowb"><div class="rb">‹</div><div class="c"><b style="${fontCss};font-size:24px">Silent Night</b><i>Gruber, 1818 · in F · you sing alto</i></div><div class="rb">☰</div></div></div></div>
    <div class="chips">${[["S", "soprano"], ["A", "alto"], ["T", "tenor"], ["B", "bass"]].map(([k, n]) => `<div class="chip ${k === "A" ? "mine" : ""}"><i style="background:var(--${k})"></i>${n}</div>`).join("")}</div>
    ${laneSvg()}
    <div style="text-align:center;font-style:italic;color:var(--green);margin-top:2px">on it</div>
    <div class="trans"><div><div class="o">⇄</div>view</div><div><div class="o">‹</div>back</div><div><div class="play">▶</div></div><div><div class="o">›</div>forward</div><div><div class="o">»</div>next carol</div></div></div>`;
}

// ---------- logo E (four voices) ----------
// ---------- notes ----------
// a note head (tilted oval) at (x,y); open = whole/half note; stem: +1 up, -1 down, 0 none
function note(x, y, c, { r = 10, open = false, stem = 1, len = 40, sw = 3 } = {}) {
  let s = `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r}" ry="${r * .72}" transform="rotate(-22 ${r1(x)} ${r1(y)})" fill="${open ? "none" : c}" stroke="${c}" stroke-width="${open ? r * .32 : 0}"/>`;
  if (stem === 1) s += `<line x1="${r1(x + r * .92)}" y1="${r1(y - 2)}" x2="${r1(x + r * .92)}" y2="${r1(y - len)}" stroke="${c}" stroke-width="${sw}"/>`;
  if (stem === -1) s += `<line x1="${r1(x - r * .92)}" y1="${r1(y + 2)}" x2="${r1(x - r * .92)}" y2="${r1(y + len)}" stroke="${c}" stroke-width="${sw}"/>`;
  return s;
}
const staff = (x0, x1, y, gap, c = "var(--soft)", w = 1.6) => [0, 1, 2, 3, 4].map(j => `<line x1="${x0}" x2="${x1}" y1="${y + j * gap}" y2="${y + j * gap}" stroke="${c}" stroke-width="${w}"/>`).join("");
const bassClef = (x, y, s, c = "var(--ink)") => `<path d="M${x} ${y + s*.2} C${x + s*.1} ${y - s*.15},${x + s*.75} ${y - s*.15},${x + s*.72} ${y + s*.35} C${x + s*.68} ${y + s*.8},${x + s*.3} ${y + s*1.05},${x - s*.02} ${y + s*1.15}" fill="none" stroke="${c}" stroke-width="${s*.11}" stroke-linecap="round"/>
  <circle cx="${x + s*.1}" cy="${y + s*.22}" r="${s*.11}" fill="${c}"/><circle cx="${x + s*.92}" cy="${y + s*.08}" r="${s*.06}" fill="${c}"/><circle cx="${x + s*.92}" cy="${y + s*.42}" r="${s*.06}" fill="${c}"/>`;
function bow(x, y, w, c = "var(--red)") {
  return `<path d="M${x} ${y} C${x - w} ${y - w*.9},${x - w*1.5} ${y + w*.2},${x} ${y}Z M${x} ${y} C${x + w} ${y - w*.9},${x + w*1.5} ${y + w*.2},${x} ${y}Z" fill="${c}"/>
    <path d="M${x - 2} ${y} L${x - w*.7} ${y + w*1.25} M${x + 2} ${y} L${x + w*.7} ${y + w*1.25}" stroke="${c}" stroke-width="${w*.3}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${w*.24}" fill="color-mix(in srgb, ${c} 70%, black)"/>`;
}
// points along a swag (a sagging curve) from (a,y0) to (b,y0), sag s: returns [x,y,slope]
const swagAt = (a, b, y0, s, t) => [a + (b - a) * t, y0 + s * 4 * t * (1 - t), Math.atan2(s * 4 * (1 - 2 * t), b - a) * 180 / Math.PI];

// ---------- logo E versions ----------
const PARTS = ["B", "T", "A", "S"];
function logoE(v, mid = "ps") {
  const bg = "var(--card)";
  if (v === 1) // as before: a garland-swagged staff, four notes, holly
    return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="${bg}" stroke="var(--accent)" stroke-width="4"/>
      ${[0, 1, 2, 3, 4].map(j => `<path d="M24 ${82 + j*11} Q100 ${102 + j*11} 176 ${82 + j*11}" stroke="var(--soft)" stroke-width="1.6" fill="none"/>`).join("")}
      ${[[52, 128], [82, 112], [116, 100], [148, 82]].map(([x, y], i) => note(x, y, `var(--${PARTS[i]})`, { r: 11, len: 44 })).join("")}
      ${sprig(30, 60, 1, -30)}${sprig(170, 60, 1, 210)}</svg>`;
  if (v === 2) // grand staff with a brace — how a hymn is printed for the piano: soprano and alto above, tenor and bass below
    return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="${bg}" stroke="var(--accent)" stroke-width="4"/>
      ${staff(44, 168, 52, 9)}${staff(44, 168, 118, 9)}
      <path d="M40 50 C30 60,38 86,30 101 C38 116,30 142,40 154" stroke="var(--ink)" stroke-width="3" fill="none"/>
      ${clef(48, 38, 66, "var(--ink)")}${bassClef(52, 120, 22)}
      <line x1="168" y1="52" x2="168" y2="154" stroke="var(--soft)" stroke-width="1.6"/>
      ${note(118, 61, "var(--S)", { r: 8, open: true, stem: 0 })}${note(118, 79.5, "var(--A)", { r: 8, open: true, stem: 0 })}
      ${note(118, 122.5, "var(--T)", { r: 8, open: true, stem: 0 })}${note(118, 145, "var(--B)", { r: 8, open: true, stem: 0 })}
      <line x1="118" y1="88" x2="118" y2="114" stroke="var(--faint)" stroke-width="1" stroke-dasharray="2 3"/>
      ${sprig(156, 30, .8, 200)}</svg>`;
  if (v === 3) { // the staff bent into a wreath, four notes climbing round it, a bow at the foot
    let s = "";
    for (let j = 0; j < 5; j++) { const R = 52 + j * 7, a0 = 120 * Math.PI / 180 + Math.PI / 2, a1 = Math.PI / 2 + 2 * Math.PI - 120 * Math.PI / 180;
      const p = a => [r1(100 + R * Math.cos(a)), r1(100 + R * Math.sin(a))], [x0, y0] = p(Math.PI / 2 + .55), [x1, y1] = p(Math.PI / 2 - .55);
      s += `<path d="M${x0} ${y0} A${R} ${R} 0 1 1 ${x1} ${y1}" fill="none" stroke="var(--green)" stroke-width="2"/>`; }
    [[200, 3], [250, 2], [300, 1.2], [345, 0]].forEach(([deg, line], i) => { const a = deg * Math.PI / 180, R = 52 + line * 7 + 3.5;
      s += note(100 + R * Math.cos(a), 100 + R * Math.sin(a), `var(--${PARTS[i]})`, { r: 8, stem: 0 }); });
    return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="${bg}"/>${s}${bow(100, 160, 20)}${berries(70, 152, 3.5)}${berries(124, 152, 3.5)}
      ${wreathMid(mid)}</svg>`;
  }
  if (v === 4) // plain icon: ivory staff on the accent colour, four rising notes
    return `<svg viewBox="0 0 200 200"><rect x="4" y="4" width="192" height="192" rx="44" fill="var(--accent)"/>
      ${staff(30, 170, 70, 15, "color-mix(in srgb, var(--card) 70%, transparent)", 2.4)}
      ${[[56, 137], [84, 115], [116, 100], [146, 77]].map(([x, y], i) => note(x, y, i === 3 ? "var(--card)" : `color-mix(in srgb, var(--card) ${55 + i * 12}%, var(--accent))`, { r: 12, len: 50, sw: 4 })).join("")}</svg>`;
  if (v === 5) // candle notes: four notes whose stems are lit candles
    return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="${bg}" stroke="var(--brass)" stroke-width="3"/>
      ${staff(26, 174, 112, 12)}
      ${[[54, 154], [84, 142], [114, 130], [144, 118]].map(([x, y], i) => `${candle(x + 9, y - 2, 52 + i * 4, 7, `var(--${PARTS[i]})`)}<ellipse cx="${x}" cy="${y}" rx="12" ry="8.6" transform="rotate(-22 ${x} ${y})" fill="var(--${PARTS[i]})"/>`).join("")}
      ${sprig(38, 52, .9, -20)}</svg>`;
  if (v === 6) // the staff as a garland ribbon hung from two bows
    return `<svg viewBox="0 0 200 200"><rect x="4" y="4" width="192" height="192" rx="40" fill="${bg}" stroke="var(--accent)" stroke-width="3"/>
      ${[0, 1, 2, 3, 4].map(j => `<path d="M26 ${58 + j*9} Q100 ${128 + j*9} 174 ${58 + j*9}" stroke="var(--green)" stroke-width="2" fill="none"/>`).join("")}
      ${[[.2, 2], [.4, 1], [.6, .5], [.8, -1]].map(([t, dy], i) => { const [x, y] = swagAt(26, 174, 58, 70, t); return note(x, y + 18 + dy * 9 - 4, `var(--${PARTS[i]})`, { r: 10, len: 38 }); }).join("")}
      ${bow(26, 58, 16)}${bow(174, 58, 16)}${berries(96, 160, 4)}</svg>`;
  if (v === 7) // engraved: one ink colour, fine lines, in an oval frame like a sheet-music cover
    return `<svg viewBox="0 0 200 200"><ellipse cx="100" cy="100" rx="86" ry="94" fill="${bg}" stroke="var(--ink)" stroke-width="2.5"/>
      <ellipse cx="100" cy="100" rx="79" ry="87" fill="none" stroke="var(--ink)" stroke-width="1"/>
      ${[...Array(18)].map((_, i) => `<line x1="${30 + i * 8}" y1="150" x2="${44 + i * 8}" y2="168" stroke="var(--ink)" stroke-width=".6" opacity=".5"/>`).join("")}
      ${staff(34, 166, 74, 10, "var(--ink)", 1.2)}
      ${[[56, 129], [84, 114], [116, 104], [146, 84]].map(([x, y]) => note(x, y, "var(--ink)", { r: 10, len: 40, sw: 2 })).join("")}
      <path d="M60 46 Q100 26 140 46" fill="none" stroke="var(--ink)" stroke-width="1.2"/><circle cx="100" cy="34" r="3" fill="var(--ink)"/></svg>`;
  if (v === 8) { // a red wax seal pressed with the four notes
    let edge = ""; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, R = i % 2 ? 90 : 96; edge += `${i ? "L" : "M"}${r1(100 + R * Math.cos(a))} ${r1(100 + R * Math.sin(a))}`; }
    return `<svg viewBox="0 0 200 200"><path d="${edge}Z" fill="var(--red)"/><circle cx="100" cy="100" r="72" fill="none" stroke="color-mix(in srgb, var(--red) 60%, black)" stroke-width="3"/>
      ${staff(46, 154, 76, 10, "color-mix(in srgb, var(--red) 55%, black)", 2)}
      ${[[64, 126], [88, 111], [114, 101], [138, 81]].map(([x, y]) => note(x, y, "color-mix(in srgb, var(--red) 55%, black)", { r: 9, len: 36 })).join("")}
      <path d="M58 56 Q72 44 86 52" stroke="rgba(255,255,255,.3)" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  }
}
// what sits inside the E3 wreath
function wreathMid(mid) {
  if (mid === "ps") return `<text x="100" y="112" text-anchor="middle" font-family="Cinzel Decorative" font-size="34" fill="var(--accent)">PS</text>`;
  if (mid === "script") return `<text x="100" y="120" text-anchor="middle" font-family="Pinyon Script" font-size="54" fill="var(--accent)">P<tspan dx="6">S</tspan></text>`;
  if (mid === "candle") return `<ellipse cx="100" cy="128" rx="16" ry="4" fill="var(--brass)"/>${candle(100, 128, 40, 12, "var(--card)")}<rect x="94" y="88" width="12" height="40" fill="none" stroke="var(--faint)" stroke-width="1"/>`;
  if (mid === "note") return note(98, 110, "var(--accent)", { r: 16, open: true, stem: 0 });
  return "";
}
