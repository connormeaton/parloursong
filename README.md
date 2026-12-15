# Parlour Song

Learn carols in four-part harmony, together at home: around the hearth or the piano, with family and friends.

- **Carols:** *Lo, How a Rose E'er Blooming*, *Silent Night*, *In the Bleak Midwinter* and *Auld Lang Syne*, each in soprano, alto, tenor and bass. Tap a voice to bring it in or out, drag the music to move through it, and tap it to hear the chord at that point. Pick your part, the key, the tempo and the sound. Follow the music as karaoke bars with a bouncing ball, shape notes, standard notation, or all four parts at once.
- **Mic (optional):** turn it on and the app follows your voice and marks the notes of your part.
- **Warm-ups:** sing intervals and chord tones, with a live trace of your voice.

The music and words are public domain:
- Praetorius (1609), Gruber, and Holst (1906) settings from the [Mutopia Project](https://www.mutopiaproject.org/).
- Words by Theodore Baker, John Freeman Young, Christina Rossetti and Robert Burns.
- *Auld Lang Syne* is arranged for this app.

Sounds (choir ooh/aah, piano, harmonium, organ, recorder) are recordings from the Fluid R3 GM soundfont by Frank Wen (CC BY 3.0), via [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts); `tools/build_samples.py` packs them into `app/assets/samples/`.

Fonts: EB Garamond, Cinzel Decorative and Pinyon Script, all under the SIL Open Font License (licences in `app/assets/fonts/`).

The pipe organ (the default sound) is the Gedackt 8' of the Bureå Funeral Chapel organ, from Lars Palo's GrandOrgue sample set (CC BY-SA 2.5, https://creativecommons.org/licenses/by-sa/2.5/se/). `samples/pipe_organ.js` is copied from the Sarum Schola app, where `tools/build_organ.py` builds it.

Web: https://eatonconnor.com/parloursong/ · Android: [ParlourSong.apk](ParlourSong.apk)

Build: `./app/build.sh` · Test: `node tests/app_test.js` · Publish to the site: `./publish_web.sh`

More tests, before a release:
- `PLAYWRIGHT=/path/to/node_modules/playwright node tests/platforms_test.js` drives the real page in Chromium (Android), WebKit (iPhone/iPad) and Firefox on phone and tablet sizes, light and dark, over http and file://. It needs Playwright and its browsers: `npm i playwright && npx playwright install webkit firefox`.
- `DEBUG=1 ./app/build.sh && node tests/android_test.mjs` installs a debuggable test copy on a running emulator (or a phone with USB debugging) and taps through it. The release APK can't be inspected this way.
