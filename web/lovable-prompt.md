> **Superseded.** The web page is now [`index.html`](../index.html) in this repository, published by [`pages.yml`](../.github/workflows/pages.yml). This prompt is kept for anyone who wants to build another front end on Lovable.

# The MemoryKB web page: what to give Lovable

Lovable builds the page in a repository of its own. It cannot work inside the registry repository.

1. Create a Lovable project, and connect it to GitHub under the `sensein` organization, for example as `memorykb-web`.
2. Paste **Part 1** as the first message.
3. Paste **Part 2** into **Project settings**, then **Instructions**. Also commit it as `AGENTS.md` at the top of the page's repository. Lovable reads both with every message.
4. Use the prompts in **Part 3** one at a time, after Part 1 works.
5. Set up the relay and GitHub Pages as [`README.md`](README.md) says.

---

## Part 1: build the page

Build **MemoryKB**, a one-page website where anyone can read, search and add to a public memory of lessons people learned the hard way, with every person removed. It is the front of an open registry on GitHub, `sensein/MemoryKB`.

### The feel

An operator's console at night. The whole screen is a dark field where thin columns of glowing numbers fall and glisten: the real numbers inside the memory. Each column is one memory's vector, so when you search, the columns that match light up and slow down, and their numbers resolve into words. It should feel mysterious, like looking through the screen into a living memory. Every effect must also explain something true about how the memory works. Calm, precise, quiet. Nothing cute.

- Colors: background `#030806`, phosphor green `#3DFFA8`, dim green `#0E5A3C`, white-hot `#E9FFF5` for the brightest glyphs, amber `#FFB547` for warnings, red `#FF5C5C` for errors.
- Type: one monospace family, such as JetBrains Mono or IBM Plex Mono, self-hosted with `@fontsource`. No font CDN.
- Texture: faint scanlines, a soft vignette and a slight glow on bright text. Keep text sharp and readable.
- The glyphs are only digits, `+ - .`, lowercase ASCII words from the memory's vocabulary, and hexadecimal from its checksums. No Japanese characters, no symbols from any film, and no film names, quotes or characters. The look must be our own.

### The data

The registry lives at `https://raw.githubusercontent.com/sensein/MemoryKB/main/`. Put these in one file, `src/config.ts`:

```ts
export const RAW = "https://raw.githubusercontent.com/sensein/MemoryKB/main/"
export const FILES = { memory: RAW + "global.memory", script: RAW + ".github/memory.py", page: RAW + "web/page.py" }
export const REPO = "https://github.com/sensein/MemoryKB"
export const ISSUE_FORM = REPO + "/issues/new?template=add-memories.yml"
export const RELAY_URL = import.meta.env.VITE_RELAY_URL ?? ""
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ""
```

`global.memory` is JSON. Fetch it once as an `ArrayBuffer`, keep the bytes for Python, and read it like this:

```ts
const members = JSON.parse(new TextDecoder().decode(bytes))
const records = JSON.parse(members.snapshot_json).records  // [{ id, title, text, ... }], one per memory
const space = JSON.parse(members.space_json)               // { k, vocab, ... }: k dimensions, the sorted vocabulary
const raw = Uint8Array.from(atob(members.vectors_f32le), c => c.charCodeAt(0))
const vectors = new Float32Array(raw.buffer)               // memory i is vectors.subarray(i * k, (i + 1) * k), a unit vector
const sums = members.sha256                                 // hex SHA-256 of snapshot_json, rows_json, space_json, vectors_f32le
```

Check each checksum in the browser with `crypto.subtle.digest("SHA-256", ...)`: over the UTF-8 bytes of `snapshot_json`, `rows_json` and `space_json`, and over the decoded bytes of `vectors_f32le`.

### The checker: the bot's own script, in the browser

The registry's bot checks memories with a Python script. The page runs that same script in the browser with Pyodide, so its answers are the bot's answers. Use the npm package `pyodide` at exactly version `314.0.8`. Serve its runtime files from this site, not a CDN. Exclude `pyodide` from Vite's dependency pre-bundling, and copy `pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm`, `python_stdlib.zip` and `pyodide-lock.json` into a `pyodide/` folder of the build, for example with `vite-plugin-static-copy`. Start loading it after the first paint. Show `CHECKER: LOADING` and then `CHECKER: READY` in the status bar.

```ts
import { loadPyodide } from "pyodide"
const py = await loadPyodide({ indexURL: new URL("pyodide/", document.baseURI).href })
py.FS.mkdirTree("/memorykb")
py.FS.writeFile("/memorykb/memory.py", await (await fetch(FILES.script)).text())
py.FS.writeFile("/memorykb/page.py", await (await fetch(FILES.page)).text())
py.FS.writeFile("/memorykb/global.memory", new Uint8Array(bytes))
py.runPython("import sys; sys.path.insert(0, '/memorykb')")
const page = py.pyimport("page")
```

Every function returns a string:

| Call | Returns |
| --- | --- |
| `page.check(JSON.stringify(memories))` | JSON `{ ok, memories, errors, warnings, repeats }`. `ok` means the memories pass. `memories` are the ones to send, tidied. Show `errors` and `warnings` word for word. |
| `page.search(cue, 5)` | JSON `[{ score, id, title, text }]`, best first. Empty if nothing matches. |
| `page.embed(text)` | JSON list of `k` numbers: the text's unit vector. Empty if the memory knows none of its words. |
| `page.words(text)` | JSON `[{ word, count, known }]`: the words the index reads, and whether it knows them. |
| `page.export(format)` | The whole memory as text. `format` is `"markdown"`, `"jsonl"` or `"csv"`. |

### The sections

One page, no router. A thin top bar of console tabs scrolls to each section: `ASK · OFFER · MAP · SOURCE · TRANSLATE · HOW`. A status bar along the bottom shows live numbers: `MEMORIES 6 · WORDS 70 · DIMENSIONS 6 · 6.7 KB · CHECKER: READY`. Read them from the data. Never hard-code them.

**1. Arrival.** The falling numbers fill the screen. Each column belongs to one memory, taking turns when there are more columns than memories. Its stream is that memory's numbers, formatted like `+0.4127`. Now and then a word from its text passes. The head of each column is white-hot, and the trail fades to dim green. Random glyphs brighten for a moment and fade: the glistening. A column falls faster when the first number of its vector is larger. Near the pointer, columns slow and brighten, and a small readout follows the pointer with that memory's id and title. Over the rain sits the title `MemoryKB`, the line *Lessons without the people.*, and under it *A public memory of what people learned the hard way. No names. No accounts.*

On a first visit, play a short opening of at most 10 seconds, skippable with any key or click. A cursor types `connecting to the global memory_`. The rain starts sparse and thickens. The status bar numbers count up from zero. Then the title assembles from falling digits. Remember that it played in `sessionStorage` only.

**2. Ask.** A console prompt, `> ask the memory_`. Press `/` to focus it. On Enter, call `page.search`. The rain slows to a fifth of its speed. The columns of the matching memories brighten. Each result decodes on screen, with letters scrambling and then settling into the memory's title and text, plus a thin bar for its score. Under the prompt, show the words of the question. Dim the ones the memory doesn't know, with the note "not in the memory yet". If nothing matches, show *Nothing here on that yet. If you know something, leave it.*, with a link to Offer.

**3. Offer.** The heart of the page. Heading: *Leave a lesson behind.* Under it: *Write what you learned, not who taught you.* Steps:

1. **Write.** Rows of title and text fields, with an `add another` button for up to 50 memories. Show live counts: a title has at most 8 words and 80 characters, a text at most 40 words and 320 characters. Or drop a `.json` memory file, a list of `{"title": "...", "text": "..."}`, and its memories become editable rows. Show two examples: *Smallest test: Choose the smallest test whose result could change the decision.* and *Access: Permission to inspect data is not permission to publish it.* Say plainly: leave out names, places, dates, numbers, links, emails, handles and "I" or "we".
2. **Scan.** A scan line sweeps each row while `page.check` runs. Check again 400 ms after any edit. Show errors in red, word for word, on the row they name. Show warnings in amber, with the note "a maintainer will look at these". When everything passes, show *No identifiers found. A maintainer still reads every word.*
3. **Embed.** For each passing memory, show the words the index reads, from `page.words`, lighting up and falling into a bar of `k` cells. The cells fill with the numbers from `page.embed`, rolling like an odometer. Then show *Nearest lessons*: `page.search(text, 3)`, so the person sees what is already there.
4. **Agree.** Three checkboxes, with exactly this text:
   - *Each memory is a general lesson, with no names, places, dates, numbers, links, emails or handles.*
   - *I wrote these memories, and I dedicate them to the public domain under CC0 1.0.*
   - *I understand that this issue and every memory in it are public. The MemoryKB bot opened it, so it shows no account.*
5. **Transmit.** The button is locked until the check passes and all three boxes are ticked, and also until the Turnstile widget succeeds, if `TURNSTILE_SITE_KEY` is set. Above it: *Nothing has left your browser yet. Transmit sends only these titles and texts.* Then send `POST RELAY_URL` with `Content-Type: application/json` and this body: `{ "memories": <check result's memories>, "consent": { "general": true, "cc0": true, "public": true }, "turnstile": <token, if any> }`.
   - `201` returns `{ issue, url }`. Show *Sent. It carries no account and no name.* and a link: *Follow issue #N on GitHub*.
   - Any other status returns `{ error, problems? }`. Show `error`, and each item in `problems`, word for word.
   - If the network fails, show *The relay did not answer. Nothing was published.*
6. **The journey.** After `201`, draw a rail of five stations, with a pulse travelling along it: `ISSUE` (opened by the bot) → `CHECK` (the bot replies within minutes) → `REVIEW` (a maintainer reads it) → `STORE` (written to `memories/`) → `BUILD` (joins `global.memory`). Light the first station. Explain the others in one line each.

If `RELAY_URL` is empty, replace Transmit with **Open the GitHub form**. Its link is `ISSUE_FORM + "&memories=" + encodeURIComponent(JSON.stringify(memories, null, 2))`. Warn: *This way shows your GitHub account.* If that link would be longer than 7,000 characters, offer **Download memories.json** instead, and tell the person to drag the file into the form.

**4. Map.** Every memory as a glowing point in a dark field. Place it at coordinates 2 and 3 of its vector: coordinate 1 is positive for every memory, so it does not separate them. With fewer than 3 dimensions, use what there is. Draw a faint line from each memory to its nearest neighbor, the one with the largest dot product. Points drift slowly. Hover shows the title. Click opens a card with the title, text, id and a **copy as JSON** button. Search results pulse here too.

**5. Source.** Heading: *Nothing hidden. This is the whole memory.* Show six narrow panels, one for each member of the file: `format`, `snapshot_json`, `rows_json`, `space_json`, `vectors_f32le` and `sha256`. Each shows its real content, scrolling slowly in tiny type. Show the vocabulary as a wall of words. For the four checksummed layers, show `SHA-256 MATCH` or `MISMATCH`, computed in the browser. Add a **Download global.memory** button.

**6. Translate.** Heading: *Take it anywhere.* Buttons that build files in the browser with `page.export`: **For an AI agent** (`global-memory.md`), **For a vector database** (`global-memory.jsonl`, each memory with its vector), **For a spreadsheet** (`global-memory.csv`) and **The file itself** (`global.memory`). Under them, copyable commands:

```
python3 .github/memory.py export --format jsonl > global-memory.jsonl
python3 .github/memory.py embed "your question"
python3 .github/memory.py search "your question"
```

**7. How it works.** Seven short steps, drawn as a vertical trace that lights as it scrolls into view:

1. **Write.** A memory is a title and a short text: a lesson anyone could follow.
2. **Check.** Your browser runs the bot's own rules. No names, places, dates, numbers, links, emails, handles, first person, or words aimed at an AI.
3. **Send.** The relay checks the rules again, then opens a public issue as the MemoryKB bot. No account is attached.
4. **Review.** The bot checks the memories against the whole registry. A maintainer reads them and approves.
5. **Store.** The bot writes them as one file in `memories/`, named by the SHA-256 of its contents.
6. **Build.** `global.memory` is rebuilt. It holds every memory once, and a vocabulary of up to 4,096 words, each weighted by how rare it is. A basis of at most 128 directions comes from a singular value decomposition, and each memory becomes a unit vector.
7. **Search.** A question becomes a vector the same way, and the closest memories answer it. Exact sums give the same numbers on every machine.

Show the math in small type:

- weight = count × (1 + ln((1 + n) / (1 + d)))
- z = B·x / ‖B·x‖
- score = z_question · z_memory

Link to the README, `REPO + "#readme"`, and to the paper, `REPO + "/blob/main/paper/paper.pdf"`.

**Footer.** *No accounts. No cookies. No analytics. Nothing leaves your browser until you press Transmit, and then only the memories.* Add links to the repository, and the licenses: the code is under MIT, and the memories are in the public domain under CC0 1.0.

### Rules

- **A static site only.** GitHub Pages serves it. No server rendering, no server functions, no API routes, no backend, no database, no Lovable Cloud, no Supabase and no sign-in. `npm run build` writes plain files with an `index.html` into `dist/`. Set Vite's `base` to `"./"`.
- **No third-party requests,** except `raw.githubusercontent.com` for the data, the relay on Transmit, and `challenges.cloudflare.com` only if `TURNSTILE_SITE_KEY` is set. Self-host fonts and Pyodide. No analytics, trackers, cookies or `localStorage`. Use `sessionStorage` only to remember that the opening played. Save no drafts. Say *Nothing is saved on this device.*
- **Memory text is untrusted.** Render it as text, never as HTML.
- **Never send memory text anywhere** but the relay, and only on Transmit. No AI services.
- **Calm motion.** With `prefers-reduced-motion`, show a still frame: no opening, no falling, and results appear at once. Always show a pause control for the rain. Pause it when the tab is hidden.
- **Accessible.** Hide the canvas from screen readers. All content is real text, the decoding effect included, so screen readers read the final words. Full keyboard use, visible focus, and text that meets WCAG AA contrast.
- **Fast.** At most 120 columns, a device pixel ratio of at most 2, and fewer columns on phones. The rain shows within a second, before Python loads. Ask and Offer say `checker loading` until it is ready.

### Deploy to GitHub Pages

Add `.github/workflows/pages.yml`:

```yaml
name: pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - run: npm install
      - run: npm run build
        env:
          VITE_RELAY_URL: ${{ vars.RELAY_URL }}
          VITE_TURNSTILE_SITE_KEY: ${{ vars.TURNSTILE_SITE_KEY }}
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deploy
        uses: actions/deploy-pages@v4
```

### Done means

- The rain appears within a second, and it is made of the real numbers in `global.memory`.
- In the browser's network panel, the only requests go to this site and `raw.githubusercontent.com`, until Transmit.
- In Offer, *Email jane@example.org before publishing.* is refused with `memory 1: text has an email address`. *Compare the units of two measurements before you combine them in a report.* passes.
- Transmit stays locked until the check passes and all three boxes are ticked.
- Asking `compare units before combining` shows the memory about units first.
- Source shows four `SHA-256 MATCH` results.
- All four Translate downloads work.
- With reduced motion turned on, the screen is still.
- The whole page works with the keyboard alone.

---

## Part 2: standing instructions

Paste this into **Project settings**, then **Instructions**. Commit it as `AGENTS.md` too.

```
MemoryKB web page: rules that always hold

What this is: the front of the public registry sensein/MemoryKB. People read, search and offer short lessons
with every person removed. The registry's bot and its maintainers decide what goes in, never this page.

Data and checks
- Read global.memory, .github/memory.py and web/page.py from
  https://raw.githubusercontent.com/sensein/MemoryKB/main/. Never copy them into this repository.
- Every check, search, embedding and export goes through page.py in Pyodide (npm pyodide 314.0.8, served
  from this site). Never rewrite the rules or the math in TypeScript. Show the checker's messages word for word.
- Offer sends only the check result's memories, and only to VITE_RELAY_URL, and only when the person presses
  Transmit after ok is true and all three statements are ticked. The statements' text never changes.

Privacy
- Static site on GitHub Pages: no backend, database, Lovable Cloud, Supabase, sign-in or server functions.
- No analytics, trackers, cookies, localStorage, saved drafts or AI services. sessionStorage only for "the opening played".
- No third-party requests but raw.githubusercontent.com, the relay, and challenges.cloudflare.com when
  VITE_TURNSTILE_SITE_KEY is set. Fonts and Pyodide are self-hosted.
- Memory text is untrusted: render it as text, never as HTML.

Look
- Operator console at night: falling columns of the real vector numbers, phosphor green #3DFFA8 on #030806,
  white-hot #E9FFF5, amber #FFB547 warnings, red #FF5C5C errors, one self-hosted monospace font.
- Glyphs are digits, + - ., lowercase vocabulary words and hex only. No Japanese characters, nothing from any film.
- Every effect shows something true about the memory. Calm and precise; mysterious, never cute.
- prefers-reduced-motion gives a still frame. The rain has a pause control and pauses in hidden tabs.
- Canvas is aria-hidden; all content is real text; full keyboard use; WCAG AA contrast.

Build
- Vite base "./", one page with anchored sections, no router. npm run build writes dist/ with index.html.
- .github/workflows/pages.yml deploys dist/ to GitHub Pages with VITE_RELAY_URL from vars.RELAY_URL.
```

---

## Part 3: follow-up prompts

Use these one at a time, once Part 1 works.

**A clip of the journey.** *After a successful Transmit, add a "Keep a clip" button. It records 8 seconds of the canvas as the person's memory falls into the Map and joins its nearest neighbors, using `canvas.captureStream(30)` and `MediaRecorder`, and downloads `memorykb-lesson.webm`. Nothing is uploaded. Show the clip's memory text only, nothing else about the person. Hide the button where the browser cannot record.*

**Sound, off by default.** *Add a sound toggle to the status bar, off by default. Make every sound with the Web Audio API, with no audio files: a low hum while the rain falls, soft ticks as letters settle when results decode, and one clear tone when a check passes. Respect the toggle everywhere, and play nothing until the person turns it on.*

**The Map in depth.** *When the memory has at least 4 dimensions, let the Map turn slowly in 3D, using coordinates 2, 3 and 4 with perspective and depth fog. Dragging rotates it, and it stops turning while the pointer is over it. Keep the 2D Map for reduced motion and small screens.*

**A memory of the day.** *In Arrival, one column at a time slows, and its numbers decode into a memory chosen by today's date (the day number modulo the number of memories), then dissolve back into numbers. Nothing is stored.*
