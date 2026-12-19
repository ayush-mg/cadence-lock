# CADENCELOCK (LITE) — Keystroke Rhythm Authenticator

Pure Vanilla HTML5, CSS3, and ES6+ JavaScript biometric-style keystroke dynamics authenticator built for **Script Wars (20 Dec 2026)** — **Task 01 (Easy, 100 pts)**.

![CadenceLock Light Mode Demo](screenshot.png)

### Dark Flashlight Mode (Cursor Spotlight)

![CadenceLock Dark Flashlight Mode](screenshot-dark.png)

## Live Demo & Repository

- **Repository:** https://github.com/ayush-mg/cadence-lock
- **Live Demo (Vercel):** https://cadence-lock-steel.vercel.app/

## Features

- **Enrollment Mode (3-Rep Averaging):** Captures 3 consecutive repetitions of a passphrase (minimum 4 characters), computes inter-keystroke flight times with `performance.now()`, averages each transition across the 3 samples, and persists the profile in `localStorage` (`cadencelockprofile`).
- **Unlock / Verification Mode:** Compares live typing cadence against the enrolled profile and returns **ACCESS GRANTED** (`>= 50%`) or **ACCESS DENIED** (`< 50%`) with an exact similarity percentage and average millisecond deviation.
- **Live Visual Cadence Bar:** Renders expected vs. actual timing bars (`ms`) for every character transition (`a→b`, `b→c`, ...) in real time as you type.
- **Strict Input Hygiene:**
  - Blocks `paste` and `drop` events (plus `insertFromPaste` / `insertFromDrop` input types) with a visual `PASTE BLOCKED` alert.
  - Ignores held-down key repeats (`e.repeat`).
  - Keeps `timestamps` 1:1 synced on `Backspace`, selection deletes, and modifier keys (`Shift`, `Ctrl`, `Alt`, `Meta`).
- **Configurable Tolerance Slider:** Adjusts verification strictness from `±25ms` (`ULTRA STRICT`) to `±250ms` (`FORGIVING`) and re-evaluates the last attempt live.
- **Dual Scoring Modes (Optional Story):** Toggle between **Strict Millisecond Mode** (`STRICT MS`) and **Normalized Rhythm Mode** (`NORMALIZED`, relative cadence regardless of overall typing speed).
- **Attempt History Log (Optional Story):** Persists the last 5 unlock attempts with timestamp, mode, similarity score, and verdict in `localStorage` (`cadencelockhistory`).

---

## Similarity Algorithm

1. Raw `performance.now()` timestamps `[t₀, t₁, ..., tₙ₋₁]` are converted into inter-keystroke intervals via `getintervals(timestamps)`:
   ```js
   deltas[i - 1] = timestamps[i] - timestamps[i - 1]
   ```
2. In `scoreattempt(expected, actual, tolerance, normalized)` (`script.js` lines 138–166):
   - **Strict MS Mode:** For each interval `i`, `msdiff = Math.abs(actual[i] - expected[i])`, and:
     ```js
     pairscore = Math.max(0, 100 * (1 - msdiff / (tolerance * 2)))
     ```
   - **Normalized Rhythm Mode:** Each interval is divided by the attempt's mean interval (`actual[i] / actmean` vs. `expected[i] / expmean`), and `reldiff` is scored against `reltol = tolerance / 100`:
     ```js
     pairscore = Math.max(0, 100 * (1 - reldiff / (reltol * 2)))
     ```
   - The overall similarity score is `Math.round(scoresum / expected.length)`. Access is granted when the typed passphrase matches exactly and `score >= 50`.

---

## README Questions

### Question 01
> *If I type 5 letters, hit Backspace twice, and then hold Shift for a capital letter, how does your keydown handler keep the timestamps synced with the actual text? Show me where you handle that in your code.*

In `handlekeydown` (`script.js` lines 177–191) and `synconinput` (`script.js` lines 192–204):

1. **5 letters:** Each printable key has `e.key.length === 1` (and no `Ctrl`/`Meta`/`Alt` held), so `timestamps.push(performance.now())` records 5 timestamps matching the 5 characters.
2. **Backspace twice:** `if (e.key === "Backspace")` pops one entry from `timestamps` per press (leaving 3 timestamps for 3 characters). Additionally, `synconinput` runs on the `input` event (`while (timestamps.length > inputel.value.length) { timestamps.pop(); }`), so even multi-character selection deletes stay 1:1 synced.
3. **Hold Shift for a capital letter:** While `Shift` is held, `e.key === "Shift"` (`e.key.length !== 1`) and `e.repeat` is ignored (`if (e.repeat) return;`), so holding `Shift` pushes **zero** timestamps. When the capital letter is finally pressed (e.g., `e.key === "A"`), `e.key.length === 1` is true, pushing 1 timestamp — resulting in 4 timestamps for 4 characters.

```js
function handlekeydown(e,timestamps,inputel,keysel,deltael){
if(e.repeat)return;
if(e.key==="Backspace"){
if(timestamps.length>0){
timestamps.pop();
}
updatetelemetry(timestamps,keysel,deltael);
return;
}
if(e.ctrlKey||e.metaKey||e.altKey)return;
if(e.key.length!==1)return;
timestamps.push(performance.now());
updatetelemetry(timestamps,keysel,deltael);
spawnkeyripple(inputel,document.body.classList.contains("flashlight")?"#e09f3e":"#d1492a");
}
```

### Question 02
> *Open your scoring function. If the saved gap between two keys is 200ms and I type it in 300ms, what exact score does your code give me, and what changes when I drag the tolerance slider?*

In `scoreattempt` (`script.js` lines 138–166), in default **Strict MS Mode** with `expected = [200]` and `actual = [300]`:

- `msdiff = Math.abs(300 - 200) = 100`
- `pairscore = Math.max(0, 100 * (1 - msdiff / (tolerance * 2)))`

At the default slider value **`tolerance = 100` ms**:
- `100 * (1 - 100 / (100 * 2)) = 100 * (1 - 0.5) = 50%` → **ACCESS GRANTED** (`score >= 50`).

When you drag the **tolerance slider** (`toleranceslider`, `25ms`–`250ms`), `updatesliderui()` (`script.js` lines 312–325) immediately re-runs `scoreattempt` with the new `tolerance`:
- **Dragging lower (stricter), e.g., `tolerance = 50ms`:** `100 * (1 - 100 / 100) = 0%` → **ACCESS DENIED** (and the cadence bar turns red).
- **Dragging higher (more forgiving), e.g., `tolerance = 200ms`:** `100 * (1 - 100 / 400) = 75%` → **ACCESS GRANTED** (and the cadence bar turns green).

---

## Run Locally

Open `index.html` directly in a browser, or serve the folder statically:

```bash
python -m http.server 4173
```
