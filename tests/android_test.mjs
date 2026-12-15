// The real Android app on an emulator (or a phone plugged in), driven with real taps through adb; the page is checked
// through the WebView's DevTools socket, which only a debuggable test build opens.
//   DEBUG=1 ./app/build.sh                       → app/build/ParlourSong-debug.apk
//   ~/Library/Android/sdk/emulator/emulator -avd <name> -no-window &   (or plug in a phone with USB debugging)
//   node tests/android_test.mjs
import { execSync } from "child_process";
import path from "path"; import { fileURLToPath } from "url";
const A = process.env.HOME + "/Library/Android/sdk/platform-tools/adb", PORT = 9555;
const sh = c => execSync(`${A} ${c}`).toString();
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = {}, logs = [];
async function connect() {
  const all = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter(x => x.type === "page");
  const t = all.find(x => JSON.parse(x.description || "{}").attached) || all[0];
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === "Runtime.exceptionThrown") logs.push("EXC " + JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") logs.push("CONSOLE " + d.params.args.map(a => a.value ?? a.description).join(" ").slice(0, 300)); };
  await send("Runtime.enable");
}
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await Promise.race([send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }), sleep(10000).then(() => ({ timeout: true }))]);
  if (r.timeout) throw new Error("page stopped answering at: " + e.slice(0, 60)); return r.result?.result?.value; };
let fails = 0, warns = 0;
const check = (l, ok, x = "") => { console.log(`${ok ? "ok  " : "FAIL"} [Android app] ${l}${!ok && x ? "  — " + x : ""}`); if (!ok) fails++; };
// a real finger tap on an element: its page rectangle → screen pixels
async function tap(sel) {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, devicePixelRatio]; })()`);
  if (!r) throw new Error("no element " + sel);
  const top = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).map(x => JSON.parse(x.description || "{}")).find(d => d.attached).screenY;
  sh(`shell input tap ${Math.round(r[0] * r[2])} ${Math.round(r[1] * r[2] + top)}`); await sleep(700);
}
const shot = name => execSync(`${A} exec-out screencap -p > "${require_tmp()}/parloursong-android-${name}.png"`);
const require_tmp = () => process.env.TMPDIR || "/tmp";
const APK = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "build", "ParlourSong-debug.apk");
sh(`install -r "${APK}"`); sh("shell pm grant com.parloursong android.permission.RECORD_AUDIO");
sh("shell am force-stop com.parloursong"); sh("shell am start -n com.parloursong/.MainActivity"); await sleep(5000);
const sock = sh("shell cat /proc/net/unix").match(/webview_devtools_remote_\d+/g);
if (!sock) { console.log("FAIL no WebView DevTools socket: is this the DEBUG=1 build?"); process.exit(1); }
sh("forward --remove-all"); sh(`forward tcp:${PORT} localabstract:${sock.pop()}`);
await connect();
await ev(`localStorage.clear(); setTimeout(() => location.reload(), 50); 1`); await sleep(3000); await connect();
check("opens on the songbook", await ev(`document.body.classList.contains("home") && document.querySelectorAll("#bookList button").length === 4`));
check("fonts and picture loaded from the app's files", await ev(`document.fonts.ready.then(() => document.fonts.check('20px "Pinyon Script"') && document.fonts.check('20px "EB Garamond"') && [...document.querySelectorAll(".etch img")].every(i => i.naturalWidth > 0))`));
check("status bar follows the page (Android bridge present)", await ev(`!!(window.Android && Android.setTheme)`));
await tap("#bookList button:nth-child(2)");
check("tap Silent Night → it opens", await ev(`!document.body.classList.contains("home") && document.getElementById("ttlName").textContent.startsWith("Silent Night")`));
await tap("#playBtn"); await sleep(400);
const c0 = await ev(`ctx && ctx.currentTime`); await sleep(4000); const c1 = await ev(`ctx.currentTime`), st = await ev(`tune.st`);
if (c1 - c0 < 1) { console.log(`warn [Android app] audio clock idle in the emulator (no sound device): ${(c1 - c0).toFixed(2)} s`); warns++; }
else check("▶ plays and the music moves on", st > 1 && await ev(`tune.start !== null`), `st=${st}`);
check("the pipe organ recordings decoded", await ev(`!!ready.pipe_organ && Object.keys(ready.pipe_organ).length > 10`));
shot("carol");
await tap("#voices .vchip:nth-child(1)");
check("tap soprano → off, your part stays alto", await ev(`!singCfg.hear.S && tune.mine === "A"`));
await tap("#voices .vchip:nth-child(1)");
await tap("#playBtn");
check("■ stops", await ev(`tune.start === null`));
for (const v of ["shapes", "staff", "parts", "lane"]) { await tap("#viewBtn"); check(`view ⇄ ${v}`, await ev(`curView() === "${v}"`)); }
await tap("#setBtn"); await sleep(400);
check("Settings opens (part, key, sound, support)", await ev(`document.getElementById("sheet").classList.contains("open") && !!document.querySelector("#plist .supportbtn")`));
sh("shell input keyevent 4"); await sleep(600);
check("Android back closes Settings first", await ev(`!document.getElementById("sheet").classList.contains("open") && !document.body.classList.contains("home")`));
await tap("#micBtn"); await sleep(2500);
const mic = await ev(`({ listening, stream: !!stream, err: document.getElementById("err").hidden ? "" : document.getElementById("err").textContent })`);
check("mic: listens, or says plainly why not", (mic.listening && mic.stream) || (!mic.listening && mic.err.length > 10), JSON.stringify(mic));
if (mic.listening) await tap("#micBtn");
sh("shell input keyevent 4"); await sleep(600);
check("Android back → home", await ev(`document.body.classList.contains("home")`));
await tap("#pillWarm"); await sleep(300);
check("Warm-ups: the three sung warm-ups", await ev(`document.querySelectorAll("#bookList button").length === 3`));
await tap("#bookList button:nth-child(2)"); await sleep(600);
check("the arpeggio: karaoke, one line for everyone, no part or view buttons, pipe organ", await ev(`tune.T.id === "arp" && !document.querySelector("#lane .ob") && getComputedStyle(document.getElementById("viewBtn")).display === "none" && getComputedStyle(document.getElementById("voices")).display === "none" && snd() === SOUNDS.pipe`));
sh("shell input keyevent 4"); await sleep(600); await tap("#pillCarols");
await tap(".iconbtn.corner.left"); await sleep(500);
check("ⓘ opens About", await ev(`document.getElementById("plist").textContent.includes("How to use it")`));
await ev(`document.querySelector("#plist .supportbtn").scrollIntoView()`); await sleep(300);
await tap("#plist .supportbtn"); await sleep(2500);
const focus = sh(`shell dumpsys activity activities`).split("\n").find(l => /mResumedActivity|topResumedActivity/.test(l)) || "";
check("Support this app opens outside the app (the phone's browser), not inside it", !/com\.parloursong/.test(focus) && await ev(`location.href.startsWith("file:")`), focus.trim());
sh(`shell am start -n com.parloursong/.MainActivity`); await sleep(1500); await connect();
if (await ev(`document.getElementById("sheet").classList.contains("open")`)) { sh("shell input keyevent 4"); await sleep(600); }
// "match the phone" (light is the default, so choose it first): switched to dark in the middle of a song, the app follows and the song carries on
check("opens in light by default", await ev(`singCfg.theme === "light" && document.documentElement.dataset.theme === "light"`));
await ev(`setTheme("auto"); closePicker(); 1`);
await tap("#bookList button:nth-child(2)"); await tap("#playBtn"); await sleep(1500);
const before = await ev(`tune.st`);
sh("shell cmd uimode night yes"); await sleep(2500);
const dk = await ev(`[document.documentElement.dataset.theme, tune && tune.start !== null, tune.st, document.body.classList.contains("home")]`);
check("phone switched to dark mid-song → the app goes dark and the song carries on (no restart)", dk[0] === "dark" && dk[1] && dk[2] > before && !dk[3], JSON.stringify(dk));
shot("dark");
sh("shell cmd uimode night no"); await sleep(2000);
check("…and back to light", await ev(`document.documentElement.dataset.theme`) === "light");
await ev(`setTheme("light"); closePicker(); 1`);
await tap("#playBtn");
check("no script errors", logs.length === 0, logs.slice(0, 3).join(" | "));
console.log(fails ? `${fails} failed, ${warns} warnings` : `all passed${warns ? ", " + warns + " warnings" : ""}`);
process.exit(fails ? 1 : 0);
