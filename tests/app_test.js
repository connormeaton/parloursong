// Quick checks for the Parlour Song page (run: node tests/app_test.js)
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "app", "assets", "index.html"), "utf8");
const js = html.split("<script>")[1].split("</script>")[0];

const cl = () => ({ _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
  toggle(c, on) { on ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } });
const els = {};
const el = id => els[id] || (els[id] = { id, innerHTML: "", textContent: "", disabled: false, hidden: true, className: "", style: {}, setAttribute(k, v) { this[k] = v; }, classList: cl() });
const keys = Array.from({ length: 24 }, (_, k) => ({ dataset: { i: String(k % 12) }, classList: cl() }));
global.document = { documentElement: { dataset: {} }, querySelector: () => null, getElementById: el, querySelectorAll: () => keys, addEventListener() {}, hidden: false, body: { classList: cl() } };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = () => 1; global.cancelAnimationFrame = () => {};
global.navigator = {};
global.location = { protocol: "file:" };
global.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
// minimal fake Web Audio
const log = []; let lastWave = null, lastPluck = null;
const param = v => ({ value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; },
  setTargetAtTime(x) { this.value = x; log.push(["glide", x]); }, cancelScheduledValues() {} });
global.window = { AudioContext: function () {
  return { currentTime: 0, state: "running", destination: {}, resume() {},
    createOscillator() { const o = { type: "", frequency: param(0), connect() {}, setPeriodicWave(w) { o.wave = w; lastWave = w; }, start() { o.started = true; log.push(["start", o.frequency.value]); }, stop() { if (!o.started) throw new Error("InvalidStateError: stop before start"); log.push(["stop"]); } }; return o; },
    createPeriodicWave(real, imag) { return { real, imag }; },
    createBiquadFilter() { return { type: "", Q: { value: 0 }, frequency: { value: 0, setTargetAtTime(x) { this.value = x; } }, connect() {} }; },
    createBuffer(ch, n, sr) { const d = new Float32Array(n); return { length: n, sampleRate: sr, getChannelData: () => d }; },
    createBufferSource() { const b = { buffer: null, playbackRate: param(1), connect() {}, start() { b.started = true; log.push(["pluck"]); lastPluck = b.buffer; }, stop() { if (!b.started) throw new Error("InvalidStateError: stop before start"); } }; return b; },
    createGain() { return { gain: param(1), connect() {} }; },
    sampleRate: 48000,
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; },
    createAnalyser() { return { fftSize: 0, getFloatTimeDomainData(b) { b.set(micSignal.subarray(0, b.length)); } }; } };
} };

// synthetic microphone signals
const SR = 48000;
const tone = (f, parts = [[1, 1]], n = 4096) => Float32Array.from({ length: n }, (_, i) => parts.reduce((s, [h, a]) => s + 0.3 * a * Math.sin(2 * Math.PI * f * h * i / SR + h), 0));
let micSignal = tone(440);
let failures = 0;
const check = (label, ok) => { console.log(`${ok ? "ok  " : "FAIL"} ${label}`); if (!ok) failures++; };
const near = (a, b) => Math.abs(a - b) < 0.005;
eval(js + `
global.peek = src => eval(src);   // later checks run inside the page's scope
check("opens on the carols, mic off, Silent Night in B♭", singCfg.drill === "tune" && !listening && tune && tune.T.id === "silent" && els.tabTune.classList.contains("on") && els.psub.innerHTML.includes("in B♭"));
check("no tuner left in here", typeof INSTRUMENTS === "undefined" && typeof drawWheel === "undefined");
`);
(async () => {
  navigator.mediaDevices = { getUserMedia: () => new Promise(() => {}) };   // mic prompt left open: no live audio in these checks
  peek(`
    check("warm-ups: one line for everyone — the scale and arpeggio in two octaves, chord tuning a held line over the chords", WARM_TUNES.every(t => t.line && t.play.includes(t.line)) && WARM_TUNES[0].play.length === 2 && WARM_TUNES[2].play.length === 1);
    check("the four carols, then the three warm-ups", TUNES.map(T => T.id).join() === "rose,silent,bleak,auld,fives,arp,cadence" && WARM_TUNES.every(T => T.warm));
    check("five-note scale: ma me mi mo mu on 1 2 3 4 5 4 3 2 1, then up a half step", (() => { const S = parseTune(WARM_TUNES[0].voices.S), w = WARM_TUNES[0].words.split(" ");
      return S.slice(0, 9).map(n => n.m - S[0].m).join() === "0,2,4,5,7,5,4,2,0" && S[9].m === S[0].m + 1 && w.slice(0, 5).join(" ") === "ma me mi mo mu"; })());
    check("warm-ups: lower voices an octave below the higher", ["fives", "arp"].every(id => { const T = TUNES.find(t => t.id === id); return parseTune(T.voices.T).every((n, i) => n.m === parseTune(T.voices.S)[i].m - 12); }));
    check("chord tuning: I IV I V I in four parts", (() => { const v = ["S","A","T","B"].map(k => parseTune(WARM_TUNES[2].voices[k]).slice(0, 5).map(n => n.m % 12));
      const chord = i => new Set(v.map(p => p[i])), I = new Set([9, 1, 4]), IV = new Set([2, 6, 9]), V = new Set([4, 8, 11]);
      const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
      return same(chord(0), I) && same(chord(1), IV) && same(chord(2), I) && same(chord(3), V) && same(chord(4), I) && v[3].join() === "9,2,9,4,9"; })());
    check("every carol has four voices of equal length", TUNES.every(T => { const L = ["S","A","T","B"].map(k => parseTune(T.voices[k]).reduce((a, n) => Math.max(a, n.t + n.d), 0)); return L.every(x => x === L[0]); }));
    check("every carol has one syllable (or a hold) per soprano note", TUNES.every(T => T.words.split(" ").length === parseTune(T.voices.S).length && T.words.split(" ")[0] !== "_"));
    check("Lo, How a Rose soprano starts C C C D C C A B♭ A G F", parseTune(TUNES[0].voices.S).slice(0, 11).map(n => tpc(n.m)).join(" ") === "C C C D C C A B♭ A G F");
    check("each voice stays in its range", TUNES.every(T => ["S","A","T","B"].every(k => parseTune(T.voices[k]).every(n => n.m >= VOICE_RANGE[{S:"soprano",A:"alto",T:"tenor",B:"bass"}[k]][0] - 2 && n.m <= VOICE_RANGE[{S:"soprano",A:"alto",T:"tenor",B:"bass"}[k]][1] + 2))));
    check("the words go along the bottom, the first syllable lit at the start", /class="wd[^"]* on/.test(els.lane.innerHTML) && els.lane.innerHTML.includes(">Si-<"));
    singCfg.voice = "alto"; singCfg.mine = null; singCfg.tune = "rose"; loadTune();
    const nbFill = () => [...new Set((els.lane.innerHTML.match(/class="nb[^>]*/g) || []).map(r => r.split('fill="')[1].split('"')[0]))].join();
    const obFill = () => [...new Set((els.lane.innerHTML.match(/class="ob[^>]*/g) || []).map(r => r.split('fill="')[1].split('"')[0]))].sort().join();
    check("carol dropdown, four voice buttons, karaoke: your part (alto) in full, the others faded behind", els.tuneBtn.innerHTML.includes("Lo, How a Rose") && (els.voices.innerHTML.match(/vchip/g) || []).length === 4
      && nbFill() === "var(--A)" && obFill() === "var(--B),var(--S),var(--T)" && els.voices.innerHTML.includes("your part"));
    toggleVoice("B"); toggleVoice("T");
    check("turning tenor and bass off: only soprano shows faded beside your alto", nbFill() === "var(--A)" && obFill() === "var(--S)" && !singCfg.hear.T && singCfg.mine !== "T");
    toggleVoice("B"); toggleVoice("T");
    { singCfg.mine = "T"; loadTune(); toggleVoice("A"); toggleVoice("B");
      const yOf = cls => (els.lane.innerHTML.match(new RegExp('class="' + cls + '[^>]*', "g")) || []).map(r => +r.split(' y="')[1].split('"')[0]);
      check("singing tenor with soprano on: tenor stays your part, soprano shows above it, faint", tune.mine === "T" && nbFill() === "var(--T)" && obFill() === "var(--S)" && Math.min(...yOf("ob")) < Math.min(...yOf("nb")));
      toggleVoice("A"); toggleVoice("B");
      // with all four on, your part still fills most of the view (it's capped near two octaves, not stretched to fit the bass and soprano)
      const hOf = () => { const r = els.lane.innerHTML.match(/class="nb[^>]*/g) || []; return +r[0].split('height="')[1].split('"')[0]; };
      ["S", "A", "B"].forEach(k => { if (singCfg.hear[k]) toggleVoice(k); }); const alone = hOf();
      ["S", "A", "B"].forEach(k => toggleVoice(k)); const all = hOf();
      check("all four parts on: your bars keep most of their size (the view is capped, not stretched to fit every part)", all >= 0.7 * alone);
      singCfg.mine = null; loadTune(); }
    check("your part defaults from your voice: alto", tune.mine === "A" && els.psub.innerHTML.includes("alto") && els.voices.innerHTML.includes("mine"));
    openTunePicker(); check("carol menu lists the four, with poets, and a tick on the current one", ["Lo, How a Rose", "Silent Night", "Bleak Midwinter", "Auld Lang Syne", "Rossetti"].every(n => els.plist.innerHTML.includes(n)) && (els.plist.innerHTML.match(/✓/g) || []).length === 1);
    pickTune("silent"); check("picking a carol loads it", tune.T.id === "silent" && els.tuneBtn.innerHTML.includes("Silent Night") && !els.sheet.classList.contains("open"));
    // ways to see the music
    check("karaoke by default: syllables in the bars, a bouncing ball", els.lane.innerHTML.includes('class="ball"') && els.lane.innerHTML.includes("kw") && els.viewBtn.innerHTML.includes("Karaoke"));
    cycleView(); check("⇄ moves to shape notes, with the legend", singCfg.view === "shapes" && (els.lane.innerHTML.match(/class="shp/g) || []).length > 6 && els.lane.innerHTML.includes(">sol<"));
    cycleView(); check("then notation: staff, clef, time signature 6/8 for Silent Night", singCfg.view === "staff" && (els.lane.innerHTML.match(/class="stl"/g) || []).length >= 5 && els.lane.innerHTML.includes('class="clef"') && els.lane.innerHTML.includes(">6<") && els.lane.innerHTML.includes(">8<"));
    check("notation in B♭: two flats in the key signature", (els.lane.innerHTML.match(/class="ksig"[^>]*>♭/g) || []).length === 2);
    cycleView(); cycleView(); check("then four parts, and round again to karaoke", singCfg.view === "lane");
    check("recorded notes are corrected by each recording's measured tuning", (() => { audio(); const set = { 57: { tune: -0.4, loopFrom: 1, loopTo: 2 } }; const before = singSounds.length; sampleNote(set, 57, 0, 1, 0.2, null, {}, SOUNDS.aahs, true); const n = singSounds.at(-1); singSounds.length = before; return Math.abs(n.osc.playbackRate.value - Math.pow(2, 0.4 / 12)) < 1e-9; })());
    check("the pipe organ is the only sound, and Settings no longer offers a choice", Object.keys(SOUNDS).join() === "pipe" && singCfg.sound === "pipe");
    // chords for accompanying, read from the four parts
    { const seq = () => tune.chords.map(c => c.name).join(" ");
      check("Silent Night's chords as written: B♭ … F7 B♭ … E♭ B♭ … F7 B♭", tune.key === 10 && seq() === "B♭ F7 B♭ E♭ B♭ E♭ B♭ F7 B♭ F7 B♭" && tune.chords[0].b === 0);
      check("a chord change lands on the beat (dotted crotchets in 6/8)", tune.chords.every(c => Math.abs(c.b / 1.5 - Math.round(c.b / 1.5)) < 1e-6));
      check("the chords show along the top of the music, the current one lit", /class="ch on"[^>]*>B/.test(els.lane.innerHTML));
      setKey(-5); closePicker(); check("in F (the key picker) the chords move with it: F … C7 F … B♭ F", seq() === "F C7 F B♭ F B♭ F C7 F C7 F");
      openMixPanel(); setChordsOn(false); check("the chords switch hides them, and says so", !els.lane.innerHTML.includes('class="ch') && els.plist.innerHTML.includes("No chords") && els.plist.innerHTML.includes('aria-checked="false"'));
      setChordsOn(true); check("…and shows them again", els.lane.innerHTML.includes('class="ch') && els.plist.innerHTML.includes("Show chords"));
      closePicker(); setKey(0); closePicker();
      check("chords are always named in the key (no D♯ in E♭ major)", nameChord({ 3: 1, 7: 1, 10: 1 }, 3, 3).r === 3 && spell(3, 3) === "E♭"); }
    check("the other parts get the words too", tune.v.A[0].w === tune.v.S[0].w && tune.v.B.some(n => n.w === "night,"));
    openSingSettings(); check("settings: show the music as …, no rising words", els.plist.innerHTML.includes("show the music as") && els.plist.innerHTML.includes("Shape notes") && !els.plist.innerHTML.includes("Rising")); 
    openSingSettings(); check("settings: no sound choice (pipe organ only)", !els.plist.innerHTML.includes(">sound<") && snd().file === "pipe_organ" && snd().organ); closePicker();
    check("light by default", singCfg.theme === "light" && document.documentElement.dataset.theme === "light");
    flipTheme(); check("the sun/moon button switches to dark, and remembers it", document.documentElement.dataset.theme === "dark" && singCfg.theme === "dark" && JSON.parse(localStorage.getItem(KEY)).sing.theme === "dark");
    flipTheme(); check("and back to light", document.documentElement.dataset.theme === "light");
    openSingSettings(); check("settings › appearance: match the phone, light, dark", els.plist.innerHTML.includes("match the phone") && els.plist.innerHTML.includes("setTheme('dark')"));
    setTheme("light"); closePicker();
    { const keep = [singCfg.tune, singCfg.mine]; let ok = true, bad = "";
      for (const T of TUNES) for (const [k] of VOICE_PARTS) {
        singCfg.tune = T.id; singCfg.mine = k; loadTune(); drawLane(0);
        const ys = [...els.lane.innerHTML.matchAll(/class="semi c"[^>]*y1="([0-9.]+)"/g)].map(m => +m[1]);
        const bars = [...els.lane.innerHTML.matchAll(/class="nb[^"]*"[^>]*y="([0-9.]+)"[^>]*height="([0-9.]+)"/g)].map(m => +m[1] + +m[2] / 2);
        const lab = (els.lane.innerHTML.match(/class="home"[^>]*>([^<]*)</) || [])[1];
        const within = bars.filter(b => b >= Math.min(...ys) - 0.1 && b <= Math.max(...ys) + 0.1).length;
        if (ys.length !== 2 || within < bars.length / 2 || lab !== keyName(tune.key) + " · root") { ok = false; bad += " " + T.id + ":" + k + "(" + ys.length + " lines, " + within + "/" + bars.length + ", " + lab + ")"; }
      }
      check("every carol, every part: exactly two root lines, an octave apart, around most of the part" + bad, ok);
      [singCfg.tune, singCfg.mine] = keep; loadTune(); }
    { const keep = [singCfg.tune, singCfg.mine, singCfg.tempo]; let ok = true, bad = "";
      for (const tempo of [0.75, 1]) for (const [k] of VOICE_PARTS) {
        singCfg.tune = "silent"; singCfg.mine = k; singCfg.tempo = tempo; loadTune();
        const heads = tune.v.S.filter(n => n.w !== "_").map(n => n.w), mine = tune.v[k].filter(n => n.w !== "_").map(n => n.w);
        if (mine.join(" ") !== heads.join(" ")) { ok = false; bad += " " + k + " misses words"; }
        for (let st = 0; st < tune.end; st += 1) { drawLane(st);
          for (const m of els.lane.innerHTML.matchAll(/<rect class="nb[^"]*" x="([-0-9.]+)"[^>]*>(<text class="wd kw[^"]*" x="([-0-9.]+)")?/g))
            if (m[3] !== undefined && (+m[3] < +m[1] || +m[3] > +m[1] + 6)) { ok = false; bad += " " + k + "@" + st; } }
      }
      check("Silent Night, every part, both tempos: every syllable present and starting on its own bar" + bad, ok);
      [singCfg.tune, singCfg.mine, singCfg.tempo] = keep; loadTune(); }
    singCfg.view = "words"; drawLane(0); check("an old saved rising-words choice shows karaoke", els.lane.innerHTML.includes('class="ball"')); singCfg.view = "lane";
    // key
    const s0 = tune.v.S[0].m;
    openMixPanel(); check("the panel's piano offers every key, B♭ lit and marked as written", els.plist.innerHTML.includes("B♭ (as written)") && els.plist.innerHTML.split("mixKey(").length === 13 && /class="b on wr"/.test(els.plist.innerHTML)); closePicker();
    setKey(-5); closePicker();
    check("Silent Night in F: everything down a 4th, spelled in F", tune.key === 5 && tune.v.S[0].m === s0 - 5 && tune.v.S.slice(0, 4).map(n => tpc(n.m)).join(" ") === "C D C A" && els.psub.innerHTML.includes("in F") && els.setBtn.innerHTML.includes("F"));
    check("the key is remembered for that carol only", JSON.parse(localStorage.d.parloursong_v1).sing.keys.silent === -5 && keyShift(TUNES[0]) === 0);
    setKey(4); closePicker(); check("up a major 3rd → D, with F♯ spelled as a sharp", tune.key === 2 && tune.v.S.some(n => tpc(n.m) === "F♯") && !tune.v.S.some(n => tpc(n.m).includes("♭")));
    setKey(-5); closePicker();
    // the button under the music: first visit, then your part; it only ever opens the panel
    { const keepMine = singCfg.mine; singCfg.mine = null; singCfg.partSeen = false; singCfg.mixTip = undefined; loadTune();
      check("first visit: the button says Choose your part and pulses, with a tip to start there", els.setBtn.className.includes("partpill first") && els.setBtn.innerHTML.includes("Choose your part") && els.mxTip.innerHTML.includes("Start here"));
      check("the restart arrow is a round icon button, no word", els.nextBtn.className.includes("rstbtn") && els.nextBtn.innerHTML.includes("<svg") && !els.nextBtn.innerHTML.includes("top") && els.nextBtn.ariaLabel === "back to the start");
      const before = tune.mine; openSetBtn();
      check("tapping it opens the full panel and doesn't change your part by itself", els.sheet.classList.contains("open") && els.sheet.classList.contains("tall") && tune.mine === before);
      check("once opened, the button shows your part with the little choir and the sliders icon", !els.setBtn.className.includes("first") && els.setBtn.innerHTML.includes('class="ma"') && els.setBtn.innerHTML.includes('class="adj"') && els.setBtn.innerHTML.includes(cap(partName(tune.mine))));
      check("no tip while the panel is open", els.mxTip.innerHTML === "");
      closePicker(); check("on closing, a one-time tip: tap here anytime for the mix, key, speed and chords", els.mxTip.innerHTML.includes("Tap here anytime") && singCfg.mixTip === "show");
      mixTipDone(); check("'got it' puts the tip away for good", els.mxTip.innerHTML === "" && singCfg.mixTip === "done");
      openSetBtn(); closePicker(); check("…and it doesn't come back", els.mxTip.innerHTML === "");
      singCfg.partSeen = false; singCfg.mixTip = undefined; singCfg.mine = "B"; loadTune();
      check("someone who already chose a part (before this button) isn't nudged", !els.setBtn.className.includes("first") && els.setBtn.innerHTML.includes("Bass"));
      tune.pos = 5; skipExercise(); check("the restart arrow goes back to the start", tune.pos === 0);
      singCfg.mine = keepMine; singCfg.partSeen = true; singCfg.mixTip = "done"; loadTune(); }
    // the panel: part, mix, speed, key and chords
    { singCfg.mine = "T"; singCfg.mix = null; singCfg.hear = { S: true, A: true, T: true, B: true }; loadTune();
      openSetBtn();
      check("the button under the music opens the panel: the arc, four part sliders and speed", els.sheet.classList.contains("tall") && els.plist.innerHTML.includes('class="arc"') && (els.plist.innerHTML.match(/data-mk="fader"/g) || []).length === 4 && els.plist.innerHTML.includes('data-mk="speed"'));
      check("your section is the one lifted out and filled in your colour", els.plist.innerHTML.includes('data-p="T" style="transform:translate(') && !els.plist.innerHTML.includes('data-p="T" style="transform:translate(0.0px,0.0px)') && els.plist.innerHTML.includes('fill="var(--T)" stroke="var(--card)"'));
      check("your slider is boxed in your colour", els.plist.innerHTML.includes('class="fd mine" style="--c:var(--T)"'));
      check("the usual mix is the same as before: yours forward, the others softer", near(voiceLevel("T"), MINE_BOOST) && near(voiceLevel("S"), OTHER_LEVEL) && mixIsDefault());
      check("the reset is greyed out until you change the mix", /class="mxreset" disabled/.test(els.plist.innerHTML));
      singCfg.mix = { S: .5, A: .5, T: .9, B: 1 }; renderMixPanel();
      check("raising the bass slider makes it louder than your part, and the reset wakes", voiceLevel("B") > voiceLevel("T") && !/class="mxreset" disabled/.test(els.plist.innerHTML));
      singCfg.mix = { S: 0, A: .5, T: .9, B: .5 }; check("a slider at the bottom silences that part", voiceLevel("S") === 0);
      resetMix(); check("reset puts the usual mix back", singCfg.mix === null && near(voiceLevel("S"), OTHER_LEVEL));
      toggleVoice("A"); check("the speaker button mutes a part (and shows it)", voiceLevel("A") === 0 && els.plist.innerHTML.includes('aria-label="unmute alto"')); toggleVoice("A");
      singCfg.mix = { S: .5, A: .5, T: .9, B: 1 }; choosePart("A");
      check("choosing another part brings it forward and resets the mix", tune.mine === "A" && singCfg.mix === null && near(voiceLevel("A"), MINE_BOOST) && near(voiceLevel("T"), OTHER_LEVEL));
      const spb0 = tune.spb; tune.pos = 8 * spb0; mixSpeed(.5, true);
      check("the speed slider slows the music and keeps your place in it", near(tune.spb, spb0 * .75 / .5) && near(tune.pos / tune.spb, 8) && singCfg.tempo === .5 && els.setBtn.innerHTML.includes("very slow"));
      mixSpeed(.73, true); check("speed moves in steps of 5%", singCfg.tempo === .75 && els.setBtn.innerHTML.includes("slow"));
      tune.pos = 0; mixKey(2); check("a key on the piano moves the carol there", tune.key === 0 && keyShift(tune.T) === 2 && els.plist.innerHTML.includes("key · C"));
      mixKey(-5); check("the lowest key on the piano is five half steps down", tune.key === 5);
      openSingSettings(); check("Settings no longer repeat part, key, speed or chords, and ‹ goes back to the panel", !els.plist.innerHTML.includes("your part ·") && !els.plist.innerHTML.includes("setKey") && !els.plist.innerHTML.includes(">tempo<") && !els.plist.innerHTML.includes("chords for piano") && els.pback.style.visibility === "visible" && els.pback.onclick === openMixPanel);
      openTunePicker(); check("other sheets are the usual height, with no back button", !els.sheet.classList.contains("tall") && els.pback.style.visibility === "hidden");
      closePicker(); singCfg.mine = null; loadTune(); }
    check("the soprano button is marked as the melody", /soprano<span class="mel">♪ melody/.test(els.voices.innerHTML) && (els.voices.innerHTML.match(/melody/g) || []).length === 1);
    // all four voices in step even when setting up the notes takes time (the audio clock keeps running meanwhile)
    {
      audio(); const realOsc = ctx.createOscillator.bind(ctx), at = [];
      ctx.createOscillator = () => { ctx.currentTime += 0.002; const o = realOsc(), st = o.start; o.start = t => { at.push([o.frequency.value, t]); st(t); }; return o; };
      startTune();
      const t0 = tune.start, starts = k => at.filter(([f]) => Math.abs(f - midiF(tune.v[k][0].m)) < 0.01).map(x => x[1]);
      check("the first chord's four notes start at exactly the same moment", ["S","A","T","B"].every(k => starts(k).some(x => Math.abs(x - (t0 + tune.v[k][0].t)) < 1e-9)));
      stopTune(); ctx.createOscillator = realOsc; ctx.currentTime = 0;
    }
    let n0 = log.filter(e => e[0] === "start").length;
    toggleVoice("T"); check("paused: muting tenor plays the chord of the other three", !singCfg.hear.T && log.filter(e => e[0] === "start").length - n0 === 3);
    toggleVoice("T");
    // without the mic: plays, nothing marked
    const starts = log.filter(e => e[0] === "start").length;
    startTune();
    const total = ["S","A","T","B"].reduce((a, k) => a + tune.v[k].length, 0);
    check("▶ schedules your first note and all four voices", log.filter(e => e[0] === "start").length - starts === 1 + total && els.playBtn.ariaLabel === "stop");
    tuneStep(4, null);
    choosePart("T"); check("tapping tenor mid-song: it's your part, louder, shown in karaoke, still playing", tune.start !== null && tune.mine === "T" && singCfg.mine === "T" && tuneGains.T.gain.value > tuneGains.A.gain.value && nbFill() === "var(--T)" && els.psub.innerHTML.includes("tenor"));
    check("notes already gone by are not marked", tune.sung.filter(n => n.t + n.d <= 4).every(n => n.result === "skip"));
    choosePart("T"); check("tapping your own part again mutes it", !singCfg.hear.T && tuneGains.T.gain.value === 0);
    choosePart("T"); check("and again brings it back", singCfg.hear.T && tuneGains.T.gain.value > 1);
    choosePart("A");
    toggleVoice("B"); check("muting bass while playing turns its volume to 0", tuneGains.B.gain.value === 0);
    toggleVoice("B"); check("and back on, softer than your part", tuneGains.B.gain.value > 0 && tuneGains.B.gain.value < tuneGains.A.gain.value);
    check("your part (alto) plays about 8 dB above the others", Math.abs(20 * Math.log10(tuneGains.A.gain.value / tuneGains.S.gain.value) - 8.1) < 0.2);
    check("on the speaker, tenor and bass get a measured lift", tuneGains.T.gain.value > tuneGains.S.gain.value && tuneGains.B.gain.value > tuneGains.T.gain.value);
    { const pw = () => ["S","A","T","B"].reduce((a, k) => a + tuneGains[k].gain.value ** 2, 0), all = pw();
      toggleVoice("S"); toggleVoice("T"); toggleVoice("B"); const alone = pw();
      check("turning parts off keeps the whole about as loud", Math.abs(10 * Math.log10(alone / all)) < 1.5 && tuneGains.A.gain.value > 1.4);
      toggleVoice("S"); toggleVoice("T"); toggleVoice("B"); }
    { const a = tuneGains.A.gain.value; listening = true; setMix(); const d = tuneGains.A.gain.value; listening = false; setMix();
      check("while the mic listens on the speaker, the music steps back about 5 dB", Math.abs(20 * Math.log10(d / a) + 5) < 0.3 && tuneGains.A.gain.value === a);
      singCfg.phones = true; listening = true; setMix(); check("with headphones it doesn't need to", tuneGains.A.gain.value > d * 1.5); listening = false; singCfg.phones = false; setMix(); }
    setSing("mine", "T"); check("choosing tenor in Settings mid-song: switches without stopping", tune.start !== null && tune.mine === "T" && tuneGains.T.gain.value > tuneGains.A.gain.value * 2); closePicker();
    setSing("mine", "A"); closePicker();
    const at = st => tune.sung.find(n => st >= n.t && st < n.t + n.d);
    tuneStep(-1.5, null); check("no count-in text", els.sstatus.innerHTML === "");
    tuneStep(2, null); check("mic off: no text, nothing marked", els.sstatus.innerHTML === "" && tune.trail.length === 0);
    const w = tune.v.S.find(n => n.w === "lent");
    tuneStep(w.t + 0.01, null); check("the syllable being sung is lit: 'lent'", /class="wd[^"]* on[^"]*"[^>]*>lent</.test(els.lane.innerHTML));
    for (let st = 0; st < tune.end + 0.5; st += 0.05) tuneStep(st, null);
    check("mic off: the end, no score, no text", tune.done && els.sstatus.innerHTML === "" && !tune.sung.some(n => n.result === "miss"));
    check("no instructions on screen while paused", (renderTune(), els.sstatus.innerHTML === "" && els.score.textContent === "" && !els.psub.innerHTML.includes("tap")));
    // with the mic
    toggleMic(); check("the mic button turns listening on", listening && document.body.classList.contains("listen"));
    startTune();
    for (let st = 0; st < tune.end + 0.5; st += 0.05) { const n = at(st); tuneStep(st, n ? midiF(n.m) * Math.pow(2, 12 / 1200) : null); }
    check("singing every alto note (12 cents sharp) scores 100%", tune.done && tune.hit === tune.sung.length && els.sstatus.innerHTML.includes("100%"));
    check("best score is remembered per carol and part", singCfg.tuneBest["silent:A"] === 100);
    startTune(); for (let st = 0; st < tune.end + 0.5; st += 0.05) tuneStep(st, null);
    check("silence scores nothing", tune.done && tune.hit === 0 && els.sstatus.innerHTML.includes("try it slower"));
    startTune(); for (let st = 0; st < tune.end + 0.5; st += 0.05) { const n = at(st); tuneStep(st, n ? midiF(n.m - 12) : null); }
    check("an octave low still counts", tune.hit === tune.sung.length);
    startTune(); tuneStep(3, midiF(at(3).m) * Math.pow(2, -80 / 1200));
    check("no words while singing a carol: the ball shows it", els.sstatus.innerHTML === "" && tune.cents !== null);
    tuneStep(3.05, midiF(at(3.05).m) * Math.pow(2, 5 / 1200));
    for (let k = 0; k < 8; k++) tuneStep(3.1 + k * 0.005, midiF(at(3.1).m) * Math.pow(2, -30 / 1200));   // the needle eases over a few frames
    // a wobbly, breathy voice (vibrato ±40¢ at 5.5 Hz plus noise) still gives a pitch near the note
    { const f0 = 220, wob = Float32Array.from({ length: 4096 }, (_, i) => { const df = f0 * (Math.pow(2, 40 / 1200) - 1), ph = 2 * Math.PI * f0 * i / SR + (df / 5.5) * Math.sin(2 * Math.PI * 5.5 * i / SR + 1);
        return 0.02 * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph)) + 0.006 * (Math.random() - 0.5); });
      const p = detectPitch(wob, SR, 100, 600, 0.003);
      check("quiet wobbly voice (after echo cancelling) is still heard", p && Math.abs(1200 * Math.log2(p.freq / f0)) < 60); }
    { // your voice, quiet after echo cancelling, on A3, with what is left of two other parts a 3rd and a 6th above it:
      // the search around your note still finds you
      const tone = (f, a) => i => a * (Math.sin(2 * Math.PI * f * i / SR) + 0.4 * Math.sin(4 * Math.PI * f * i / SR) + 0.2 * Math.sin(6 * Math.PI * f * i / SR));
      const me = tone(220, 0.006), o1 = tone(277.18, 0.0025), o2 = tone(369.99, 0.0025);
      const mixd = Float32Array.from({ length: 4096 }, (_, i) => me(i) + o1(i) + o2(i) + 0.002 * (Math.random() - 0.5));
      let p = null; for (const o of [0, -12, 12]) { p = detectPitch(mixd, SR, midiF(57 + o - 7), midiF(57 + o + 7), 0.0012, 0.5); if (p) break; }
      check("your quiet voice is found among the other parts", p && Math.abs(1200 * Math.log2(p.freq / 220)) < 50); }
    check("speaker by default: echo cancelling on for carols", wantEcho());
    singCfg.phones = true; check("headphones: echo cancelling off (cleaner voice)", !wantEcho()); singCfg.phones = false;
    tuneStep(3.2, midiF(at(3.2).m - 3)); check("three notes low: still no words", els.sstatus.innerHTML === "" && tune.cents < -250);
    singAgain(); check("■ stop pauses where you were", tune.start === null && tune.pos > 2.9 && els.playBtn.ariaLabel === "from here" && !els.playBtn.innerHTML.includes("<span"));
    skipExercise(); check("⟲ top rewinds", tune.pos === 0 && els.playBtn.ariaLabel === "sing");
    setSing("mine", "S"); closePicker();
    check("choosing Soprano: your part starts on C4 in F", tune.sung[0].m === 60);
    setSing("mine", "listen"); closePicker();
    check("just listen: ▶ says play, the karaoke view follows the melody", tune.mine === null && els.playBtn.ariaLabel === "play" && focusPart() === "S" && els.lane.innerHTML.includes('stroke="var(--S)"'));
    setView("parts"); check("four parts view: nothing outlined when just listening", !els.lane.innerHTML.includes('class="nb') && els.lane.innerHTML.includes("var(--B)"));
    setView("lane");
    setSing("mine", "A"); closePicker();
    check("back button stops the music first", (startTune(), handleBack() === true && tune.start === null));
    toggleMic(); check("mic off again", !listening);
  `);
  // ---- warm-ups: intervals and chord tones ----
  peek(`
    setDrill("int"); toggleMic(); clearTimeout(nextTimer);
    check("Intervals tab hides the lane", !els.singView.classList.contains("tunes") && ex && ex.kind === "int");
    check("intervals data: major 3rd = 4 semitones, perfect 5th = 7, octave = 12", intName(4) === "major 3rd" && intName(7) === "perfect 5th" && intName(12) === "octave");
    let inRange = true;
    for (const v of Object.keys(VOICE_RANGE)) { singCfg.voice = v; singCfg.dir = "both"; singCfg.ints = INTERVALS.map(x => x[0]);
      for (let k = 0; k < 200; k++) { newExercise(); const [lo, hi] = VOICE_RANGE[v]; if (!ex.tones.every(m => m >= lo && m <= hi)) inRange = false; } }
    check("every interval, up or down, stays inside each voice's range (800 tries)", inRange);
    singCfg.voice = "alto"; singCfg.dir = "up"; singCfg.ints = [3, 4, 5, 7, 12];
    newExercise({ iv: 4, down: false, root: 57 });
    check("A3, sing a major 3rd up → target C♯4", ex.tones[1] === 61 && els.prompt.innerHTML.includes("major 3rd up") && els.psub.innerHTML.includes("A"));
    check("the answer stays hidden until you sing it", els.ladder.innerHTML.includes(">?<") && els.chips.innerHTML.includes(">?<"));
    check("the root note plays first, and the mic ignores it while it sounds", quietUntil > performance.now() && els.sstatus.innerHTML === "listen…");
    singHear(midiF(61), 1000); check("while the note is playing, your voice isn't scored", ex.done.size === 0 && holdSince === 0);
    quietUntil = 0;
    singHear(midiF(61) * Math.pow(2, -40 / 1200), 1000); check("40 cents flat: a little flat — up a touch", els.sstatus.innerHTML.startsWith("a little flat"));
    singHear(midiF(57), 1100); check("singing the root instead: too low — go up", els.sstatus.innerHTML.startsWith("too low"));
    singHear(midiF(61) * Math.pow(2, 8 / 1200), 2000); check("within 15 cents: hold it…", els.sstatus.innerHTML.startsWith("hold it") && els.sstatus.className.includes("intune"));
    singHear(midiF(61), 2700);
    check("held 0.6 s → correct, scored, answer revealed", ex.finished && singStats.right === 1 && singStats.streak === 1 && !els.ladder.innerHTML.includes(">?<") && els.sstatus.innerHTML.startsWith("✓"));
    check("your voice is drawn on the ladder", els.trail.d && els.trail.d.startsWith("M"));
    clearTimeout(nextTimer);
    newExercise({ iv: 7, down: false, root: 57 }); quietUntil = 0;
    singHear(midiF(52), 1000); singHear(midiF(52), 1700);
    check("a 5th sung an octave low still counts", ex.finished && singStats.streak === 2);
    clearTimeout(nextTimer);
    newExercise({ iv: 5, root: 57 }); skipExercise(); check("skipping resets the streak", singStats.streak === 0 && singStats.best === 2);
    clearTimeout(nextTimer);
    setDrill("chord"); newExercise({ chord: "maj", root: 50 }); quietUntil = 0;
    setDrill("int"); check("tapping Intervals turns it red and Chord tones white", els.tabInt.classList.contains("on") && !els.tabChord.classList.contains("on"));
    setDrill("chord"); check("tapping Chord tones swaps them", els.tabChord.classList.contains("on") && !els.tabInt.classList.contains("on"));
    const realOsc = ctx.createOscillator; ctx.createOscillator = () => { throw new Error("audio hiccup"); };
    setDrill("int");
    check("even if the sound fails, the tabs and question still update", els.tabInt.classList.contains("on") && !els.tabChord.classList.contains("on") && els.prompt.innerHTML.startsWith("Sing a"));
    ctx.createOscillator = realOsc; setDrill("chord");
    newExercise({ chord: "maj", root: 50 }); quietUntil = 0;
    check("D major: D3 F♯3 A3, tabs switch", ex.tones.join() === "50,54,57" && els.prompt.innerHTML.includes("major") && els.tabChord.classList.contains("on"));
    check("asks for the root first", els.chips.innerHTML.includes('class=" on"') || els.chips.innerHTML.includes('class="on"') || els.chips.innerHTML.includes(' on"'));
    singHear(midiF(50), 5000); singHear(midiF(50), 5700);
    check("root done → asks for the 3rd", ex.step === 1 && els.sstatus.innerHTML.includes("now the 3rd"));
    singHear(midiF(54), 6000); singHear(midiF(54), 6700); singHear(midiF(57), 7000); singHear(midiF(57), 7700);
    check("root, 3rd, 5th in turn → chord complete", ex.finished && ex.done.size === 3 && els.chips.innerHTML.split("done").length === 4);
    clearTimeout(nextTimer);
    newExercise({ chord: "dom7", root: 48 }); check("C7 has four notes with a ♭7", ex.tones.join() === "48,52,55,58" && els.chips.innerHTML.includes("♭"));
    clearTimeout(nextTimer);
    openSingSettings();
    check("practice settings: voices, chord types, drone option", els.plist.innerHTML.includes("Soprano") && els.plist.innerHTML.includes("dominant 7th") && els.plist.innerHTML.includes("headphones"));
    flipSing("chords", "maj"); flipSing("chords", "min");
    check("you can't untick the last chord type", singCfg.chords.join() === "min");
    setSing("voice", "bass"); closePicker(); clearTimeout(nextTimer);
    check("closing settings starts a new exercise in the new range", ex.tones.every(m => m >= 40 && m <= 60) && ex.name === "minor");
    check("practice settings are remembered", JSON.parse(localStorage.d.parloursong_v1).sing.voice === "bass" && JSON.parse(localStorage.d.parloursong_v1).singBest === 2);
    toggleMic(); setDrill("tune");
    check("back to Carols", tune && els.tabTune.classList.contains("on"));
    stopAll(); check("leaving the app stops everything", !listening && (!tune || tune.start === null));
    // turning the mic on mid-song follows your voice from then on; the notes already gone by don't count
    openCarol("silent"); if (listening) toggleMic(); startTune();
    for (let st = 0; st < 3; st += 0.05) tuneStep(st, null);
    toggleMic(); check("mic on mid-song: starts following straight away", tune.scoring && tune.sung.filter(n => n.t + n.d <= 3).every(n => n.result === "skip"));
    for (let st = 3; st < 5; st += 0.05) { const n = tune.sung.find(x => st >= x.t && st < x.t + x.d); tuneStep(st, n ? midiF(n.m) : null); }
    check("mic on mid-song: the notes after it are marked", tune.sung.some(n => n.result === "hit") && !tune.sung.some(n => n.result === "miss"));
    toggleMic(); check("mic off mid-song: stops following, music keeps going", !tune.scoring && tune.start !== null);
    stopTune();
    // home: the songbook, the warm-ups, and the way back
    goHome(); check("home shows the songbook: every carol, the open one marked", document.body.classList.contains("home")
      && TUNES.every(t => els.bookList.innerHTML.includes("openCarol('" + t.id + "')") === !t.warm) && els.bookHead.textContent === "The songbook"
      && els.pillCarols.classList.contains("on") && (els.bookList.innerHTML.match(/class="now"/g) || []).length === 1);
    showBook("warm"); check("Warm-ups lists the three sung warm-ups only (no interval or chord-tone drills)", WARM_TUNES.every(t => els.bookList.innerHTML.includes("openCarol('" + t.id + "')")) && (els.bookList.innerHTML.match(/<button/g) || []).length === 3 && !els.bookList.innerHTML.includes("openWarmup") && els.pillWarm.classList.contains("on"));
    openCarol("bleak"); check("opening a carol leaves home and loads it, title in the top bar", !document.body.classList.contains("home") && tune && tune.T.id === "bleak"
      && els.ttlName.innerHTML.includes("In the Bleak Midwinter") && els.ttlSub.innerHTML.includes("Holst"));
    startTune(); check("back from a playing carol stops it first", handleBack() && tune.start === null && !document.body.classList.contains("home"));
    check("back again goes home", handleBack() && document.body.classList.contains("home"));
    check("back at home leaves the app", handleBack() === false);
    openCarol("fives"); check("opening a warm-up starts it", !document.body.classList.contains("home") && tune.T.id === "fives" && els.ttlName.innerHTML.startsWith("Five-note scale"));
    goHome(); check("home remembers the warm-up was last", els.bookHead.textContent === "Warm-ups" && els.bookList.innerHTML.split("openCarol").length === 4 && els.bookList.innerHTML.indexOf('class="now"') < els.bookList.innerHTML.indexOf("openCarol('fives')"));
    openCarol("arp"); check("a sung warm-up opens like a carol, titled as a warm-up", tune.T.id === "arp" && els.ttlSub.innerHTML.startsWith("warm-up") && tune.sung.length === 35);
    { singCfg.view = "parts"; singCfg.mine = "listen"; openCarol("arp");
      const nbFill = () => [...new Set((els.lane.innerHTML.match(/class="nb[^>]*/g) || []).map(r => r.split('fill="')[1].split('"')[0]))].join();
      check("warm-up: karaoke only, whatever view the carols use; no view button", curView() === "lane" && els.viewBtn.style.display === "none" && els.lane.innerHTML.includes('class="nb'));
      check("warm-up: one line drawn, no part buttons", tune.mine === "A" && !els.lane.innerHTML.includes('class="ob') && nbFill() === "var(--A)" && els.voices.innerHTML === "" && els.voices.style.display === "none");
      check("warm-up: whatever your part is for carols", (singCfg.mine = "B", loadTune(), tune.mine === "A"));
      startTune();
      check("warm-up: on the pipe organ", snd() === SOUNDS.pipe);
      check("warm-up: the line in two octaves (higher and lower voices), nothing doubled in unison", tuneGains.A.gain.value > 0 && tuneGains.T.gain.value >= tuneGains.A.gain.value && tuneGains.S.gain.value === 0 && tuneGains.B.gain.value === 0);
      stopTune(); openMixPanel(); check("warm-up panel: speed and key only; no arc, part sliders or chords", !els.plist.innerHTML.includes('class="arc"') && !els.plist.innerHTML.includes('data-mk="fader"') && els.plist.innerHTML.includes('data-mk="speed"') && els.plist.innerHTML.includes("mixKey(") && !els.plist.innerHTML.includes("chords")); closePicker();
      openSingSettings(); check("warm-up settings: no parts, view or sound", !els.plist.innerHTML.includes("your part") && !els.plist.innerHTML.includes("show the music as") && !els.plist.innerHTML.includes("Pipe organ</button>")); closePicker();
      check("warm-up: the settings button shows key and tempo, no part", !/Alto|Bass|Listen/.test(els.setBtn.innerHTML));
      openCarol("cadence"); startTune(); check("chord tuning: everyone's line loudest, the chords softly beneath", tune.mine === "S" && ["A","T","B"].every(k => tuneGains[k].gain.value > 0 && tuneGains[k].gain.value < tuneGains.S.gain.value));
      stopTune(); openCarol("silent"); check("back in a carol: your own part again", snd() === SOUNDS.pipe && tune.mine === "B");
      stopTune(); singCfg.view = "lane"; singCfg.mine = "A"; openCarol("arp"); }
    openTunePicker(); check("its picker lists only the warm-ups", els.plist.innerHTML.includes("pickTune('cadence')") && !els.plist.innerHTML.includes("pickTune('silent')")); closePicker();
    openAbout(); check("about: how to use it, credits and the support link", els.plist.innerHTML.includes("How to use it") && els.plist.innerHTML.includes("Mutopia") && els.plist.innerHTML.includes('href="https://paypal.me/connormeaton"') && els.sheet.classList.contains("open")); closePicker();
    openSingSettings(); check("settings ends with the support link", els.plist.innerHTML.includes("Support this app")); closePicker();
    openCarol("silent"); check("opening a carol from warm-ups switches to carols", singCfg.drill === "tune" && tune.T.id === "silent");
  `);
  process.exit(failures ? 1 : 0);
})();
