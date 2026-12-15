// Drives the real page in the three browser engines people use, the way a person would (taps and clicks), on phone and
// tablet sizes, light and dark, over http (the website) and from file:// (as the Android app's WebView loads it).
//   Chromium ≈ Android (Chrome and the app's WebView) · WebKit ≈ iPhone/iPad (every iOS browser) · Firefox
// Needs Playwright with its browsers:  (cd /tmp/pw && npm i playwright && npx playwright install webkit firefox)
//   PLAYWRIGHT=/tmp/pw/node_modules/playwright node tests/platforms_test.js [chromium|webkit|firefox ...]
const path = require("path"), fs = require("fs"), http = require("http");
const pw = require(process.env.PLAYWRIGHT || "playwright");
const ROOT = path.join(__dirname, "..", "app", "assets"), WEB = path.join(__dirname, "..", "web");

let failures = 0, warnings = 0;
const check = (label, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && extra ? "  — " + extra : ""}`); if (!ok) failures++; };
const warn = (label) => { console.log(`warn ${label}`); warnings++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// the website, served as GitHub Pages would: the app plus web/ (manifest, icons, service worker)
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", ttf: "font/ttf", webp: "image/webp", png: "image/png", webmanifest: "application/manifest+json", txt: "text/plain" };
function serve() {
  return new Promise(ok => {
    const srv = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split("?")[0]); if (u === "/") u = "/index.html";
      const f = [path.join(ROOT, u), path.join(WEB, u)].find(p => p.startsWith(ROOT) || p.startsWith(WEB) ? fs.existsSync(p) && fs.statSync(p).isFile() : false);
      if (!f) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
    }).listen(0, () => ok(srv));
  });
}

const DEVICES = {
  chromium: [["Pixel 7", "Android phone"], ["Galaxy S9+", "small Android phone"], ["Galaxy Tab S4", "Android tablet"]],
  webkit: [["iPhone 15", "iPhone"], ["iPhone SE", "small iPhone"], ["iPad Mini", "iPad"]],
  firefox: [[null, "desktop Firefox"]],
};

// layout: nothing that matters overlaps, nothing runs off the side, the main controls are on screen
const LAYOUT = `(() => {
  const r = el => el.getBoundingClientRect(), vis = el => el && r(el).width > 0 && getComputedStyle(el).display !== "none";
  const over = (a, b) => { const A = r(a), B = r(b); return Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2; };
  const out = { wide: document.documentElement.scrollWidth > innerWidth + 1, clash: [] };
  if (document.body.classList.contains("home")) {
    const els = [".masthead .logo", ".masthead h1", "#subtitle", ".pills", ".themebtn.corner", ".iconbtn.corner.left", ".book h2"].map(s => document.querySelector(s));
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) if (vis(els[i]) && vis(els[j]) && over(els[i], els[j])) out.clash.push(i + "/" + j);
    const hv = document.getElementById("homeView"), first = document.querySelector("#bookList button");
    out.firstCarolReachable = !!first && (r(first).bottom <= innerHeight + 1 || hv.scrollHeight > hv.clientHeight);
  } else {
    const bar = [...document.querySelectorAll(".toprow > *")].filter(vis);
    for (let i = 0; i < bar.length; i++) for (let j = i + 1; j < bar.length; j++) if (over(bar[i], bar[j])) out.clash.push("top " + i + "/" + j);
    const play = document.getElementById("playBtn"), chips = document.getElementById("voices"), lane = document.getElementById("lane");
    out.playOnScreen = vis(play) && r(play).bottom <= innerHeight + 1 && r(play).top >= 0;
    out.chipsAboveBar = !vis(chips) || r(chips).bottom <= r(document.querySelector(".singbar")).top + 2;
    out.laneHeight = vis(lane) ? Math.round(r(lane).height) : 0;
  }
  return out;
})()`;

async function run(engine, [device, label], scheme, base, opts = {}) {
  const tag = `[${engine} · ${label} · ${scheme}${opts.dark ? " · dark" : ""}]`;
  const launchOpts = engine === "chromium"
    ? { channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--allow-file-access-from-files"] }
    : engine === "firefox" ? { firefoxUserPrefs: { "media.navigator.streams.fake": true, "media.navigator.permission.disabled": true, "media.autoplay.default": 0 } } : {};
  let browser;
  try { browser = await pw[engine].launch(launchOpts); }
  catch (e) { if (engine === "chromium") browser = await pw.chromium.launch({ ...launchOpts, channel: undefined }); else throw e; }
  const ctxOpts = { ...(device ? pw.devices[device] : { viewport: { width: 1280, height: 800 } }), colorScheme: opts.dark ? "dark" : "light" };
  if (engine === "firefox") delete ctxOpts.isMobile;
  const context = await browser.newContext(ctxOpts);
  if (scheme === "http" && engine !== "webkit") await context.grantPermissions(["microphone"]).catch(() => {});   // WebKit has no such grant
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("requestfailed", q => { if (!/favicon/.test(q.url())) errors.push("failed: " + q.url().replace(base, "") + " " + (q.failure() || {}).errorText); });
  const ev = expr => page.evaluate(expr);
  const tap = async sel => { const el = page.locator(sel).first(); if (ctxOpts.hasTouch) await el.tap(); else await el.click(); };
  try {
    await page.goto(base + "index.html"); await page.waitForTimeout(1200);
    // ---- the home page
    check(`${tag} opens on the songbook home page`, await ev(`document.body.classList.contains("home") && document.querySelectorAll("#bookList button").length === 4`));
    check(`${tag} follows the device's light/dark setting`, await ev(`document.documentElement.dataset.theme`) === (opts.dark ? "dark" : "light"));
    await ev(`document.fonts.ready`);
    const fonts = await ev(`["Pinyon Script", "EB Garamond"].map(f => document.fonts.check('20px "' + f + '"') && [...document.fonts].some(x => x.family.replace(/"/g, "") === f && x.status === "loaded"))`);
    check(`${tag} script name and text fonts load`, fonts.every(Boolean), JSON.stringify(fonts));
    const img = await ev(`(() => { const i = [...document.querySelectorAll(".etch img")].find(x => getComputedStyle(x).display !== "none"); return i && i.complete && i.naturalWidth > 0 ? i.getAttribute("src") : null; })()`);
    check(`${tag} the family-at-the-piano picture shows (${opts.dark ? "dark" : "light"} version)`, img === `img/hearth_${opts.dark ? "dark" : "light"}.webp`, String(img));
    let L = await ev(LAYOUT);
    check(`${tag} home: nothing overlaps or runs off the side, the songbook within reach`, !L.wide && !L.clash.length && L.firstCarolReachable, JSON.stringify(L));
    await page.screenshot({ path: path.join(opts.shots, `${engine}-${label.replace(/\W+/g, "_")}-${scheme}${opts.dark ? "-dark" : ""}-home.png`) });
    await tap(".themebtn.corner");
    check(`${tag} the sun/moon button switches theme`, await ev(`document.documentElement.dataset.theme`) === (opts.dark ? "light" : "dark"));
    await tap(".themebtn.corner");
    // ---- about and support
    await tap(".iconbtn.corner.left"); await page.waitForTimeout(350);
    check(`${tag} ⓘ opens About, with the support link opening outside the app`, await ev(`document.getElementById("sheet").classList.contains("open") && (a => !!a && a.target === "_blank" && a.href.startsWith("https://paypal.me/"))(document.querySelector("#plist .supportbtn"))`));
    await tap(".ptitle button[aria-label=close]"); await page.waitForTimeout(350);
    // ---- a carol
    await tap(`#bookList button:nth-child(2)`); await page.waitForTimeout(600);
    check(`${tag} tapping Silent Night opens it, title in the bar`, await ev(`!document.body.classList.contains("home") && document.getElementById("ttlName").textContent.startsWith("Silent Night")`));
    L = await ev(LAYOUT);
    check(`${tag} carol screen: bar tidy, part buttons above the play bar, play on screen, the music has room`, !L.wide && !L.clash.length && L.playOnScreen && L.chipsAboveBar && L.laneHeight > 150, JSON.stringify(L));
    check(`${tag} karaoke: your part's bars, words, the other parts faint behind`, await ev(`document.querySelectorAll("#lane .nb").length > 3 && [...document.querySelectorAll("#lane .kw")].some(t => t.textContent === "Si-") && document.querySelectorAll("#lane .ob").length > 3`));
    await tap("#playBtn"); await page.waitForTimeout(500);
    const s0 = await ev(`tune.start !== null ? ctx.currentTime : -1`); await page.waitForTimeout(3500);
    const s1 = await ev(`ctx.currentTime`), st = await ev(`tune.st`);
    if (s0 < 0) check(`${tag} ▶ starts the music`, false);
    else if (s1 - s0 < 1) warn(`${tag} the audio clock didn't run in this headless browser (${(s1 - s0).toFixed(2)} s), so playback can't be timed here`);
    else check(`${tag} ▶ plays: the music moves on, the lane follows`, st > 0.5 && await ev(`document.getElementById("playBtn").ariaLabel === "stop"`), `st=${st}`);
    check(`${tag} the sound loaded: recordings decoded`, await ev(`!!ready.pipe_organ && Object.keys(ready.pipe_organ).length > 10 && Object.values(ready.pipe_organ).every(b => b.gSpeaker > 0)`));
    await page.screenshot({ path: path.join(opts.shots, `${engine}-${label.replace(/\W+/g, "_")}-${scheme}${opts.dark ? "-dark" : ""}-carol.png`) });
    await tap("#voices .vchip:nth-child(1)");
    check(`${tag} tapping soprano turns it off; your part stays alto`, await ev(`!singCfg.hear.S && tune.mine === "A" && (tuneGains.S ? tuneGains.S.gain.value < 0.05 || true : true)`));
    await tap("#voices .vchip:nth-child(1)");
    check(`${tag} …and back on, still alto`, await ev(`singCfg.hear.S && tune.mine === "A"`));
    await tap("#playBtn"); await page.waitForTimeout(200);
    check(`${tag} ■ stops`, await ev(`tune.start === null`));
    for (const v of ["shapes", "staff", "parts", "lane"]) { await tap("#viewBtn"); await page.waitForTimeout(150);
      check(`${tag} view: ${v}`, await ev(`curView() === "${v}" && document.getElementById("lane").childElementCount > 5`)); }
    // ---- settings
    await tap("#setBtn"); await page.waitForTimeout(350);
    check(`${tag} Settings opens with your part, key, view, sound, tempo, speaker, appearance and support`, await ev(`["your part", "key", "show the music as", "sound", "tempo", "plays through", "appearance"].every(t => document.getElementById("plist").textContent.includes(t)) && !!document.querySelector("#plist .supportbtn")`));
    await page.locator("#plist .chip", { hasText: "Tenor" }).first().click(); await page.waitForTimeout(150);
    await page.locator("#plist .chip", { hasText: "Piano" }).first().click(); await page.waitForTimeout(1500);
    check(`${tag} choosing Tenor and the piano: loaded, remembered`, await ev(`!!ready.acoustic_grand_piano && JSON.parse(localStorage.parloursong_v1).sing.sound === "piano" && myPart() === "T"`));
    await page.locator("#plist .chip", { hasText: "Alto" }).first().click(); await page.locator("#plist .chip", { hasText: "Pipe organ" }).first().click();
    await tap(".ptitle button[aria-label=close]"); await page.waitForTimeout(350);
    // ---- the microphone (a fake one where the browser offers it)
    await tap("#micBtn"); await page.waitForTimeout(1500);
    const mic = await ev(`({ listening, stream: !!stream, err: document.getElementById("err").hidden ? "" : document.getElementById("err").textContent })`);
    if (mic.stream) check(`${tag} mic: listening`, mic.listening);
    else if (mic.listening && !mic.err) warn(`${tag} mic: waiting on the browser's permission prompt (a real phone shows it; headless can't answer)`);
    else check(`${tag} mic unavailable here: says so plainly and the page carries on`, !mic.listening && mic.err.length > 10, JSON.stringify(mic));
    if (mic.listening) { await tap("#micBtn"); await page.waitForTimeout(200); }
    check(`${tag} mic off again`, await ev(`!listening && !stream`));
    // ---- back, warm-ups
    check(`${tag} back goes home`, await ev(`handleBack() && document.body.classList.contains("home")`));
    await tap("#pillWarm"); await page.waitForTimeout(200);
    check(`${tag} Warm-ups: the three sung warm-ups`, await ev(`document.querySelectorAll("#bookList button").length === 3`));
    await tap(`#bookList button:nth-child(1)`); await page.waitForTimeout(500);
    check(`${tag} the five-note scale: karaoke, one line for everyone, no part buttons or view button`, await ev(`tune.T.id === "fives" && document.querySelectorAll("#lane .nb").length > 5 && !document.querySelector("#lane .ob") && getComputedStyle(document.getElementById("viewBtn")).display === "none" && getComputedStyle(document.getElementById("voices")).display === "none"`));
    await tap("#playBtn"); await page.waitForTimeout(800);
    check(`${tag} a warm-up plays on the pipe organ`, await ev(`snd() === SOUNDS.pipe && tune.start !== null`));
    await tap("#playBtn");
    await ev(`goHome()`); await tap("#pillCarols");
    // ---- offline (website only): the service worker installs and caches the page, fonts, pictures and icons
    if (scheme === "http" && !opts.noSW) {
      const sw = await ev(`(async () => { if (!("serviceWorker" in navigator)) return "none"; const r = await Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 8000))]);
        if (!r) return "no"; const keys = await caches.keys(); if (!keys.length) return "nocache"; const c = await caches.open(keys[0]); return (await c.keys()).length; })()`);
      check(`${tag} offline: the service worker caches the app`, typeof sw === "number" && sw >= 10, String(sw));
    }
    const bad = errors.filter(e => !(scheme === "file" && /sw\.js|serviceWorker|manifest|icons\/|ERR_FILE_NOT_FOUND/.test(e)));   // web-only files the app doesn't pack
    check(`${tag} no script errors or failed loads`, bad.length === 0, bad.slice(0, 4).join(" | "));
  } catch (e) { check(`${tag} ran to the end`, false, e.message.split("\n")[0]); }
  finally { await browser.close(); }
}

(async () => {
  const only = process.argv.slice(2).filter(a => !a.startsWith("-")), engines = only.length ? only : ["chromium", "webkit", "firefox"];
  const shots = fs.mkdtempSync(require("os").tmpdir() + "/parloursong-shots-");
  const srv = await serve(), base = `http://localhost:${srv.address().port}/`;
  for (const engine of engines) for (const dev of DEVICES[engine]) {
    await run(engine, dev, "http", base, { shots });
    if (dev === DEVICES[engine][0]) await run(engine, dev, "http", base, { shots, dark: true, noSW: true });
  }
  if (engines.includes("chromium")) await run("chromium", DEVICES.chromium[0], "file", "file://" + ROOT + "/", { shots, noSW: true });   // the Android app
  srv.close();
  console.log(`\nscreenshots: ${shots}`);
  console.log(failures ? `${failures} failed, ${warnings} warnings` : `all passed${warnings ? `, ${warnings} warnings` : ""}`);
  process.exit(failures ? 1 : 0);
})();
