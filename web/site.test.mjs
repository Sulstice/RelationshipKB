// The web page (index.html at the repository root) against the bot: its downloads are memory.py's exports byte for
// byte, it leaves out and refuses what the bot does, and what it sends is an issue the bot takes.
import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { formJson, FORM_CONSENTS, CONSENTS, problems } from "./checks.js"
import { read, checksums, stats, exportAs, offer, fingerprint, pyFloat, search } from "./registry.js"

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..")
const script = join(repo, ".github", "memory.py")
const python = (args, input) => execFileSync("python3", args, { encoding: "utf8", input, maxBuffer: 64 * 2 ** 20 })
const memory = (root, ...args) => python([script, "--root", root, ...args])
const registry = root => read(new Uint8Array(readFileSync(join(root, "global.memory"))))

test("downloads are what memory.py export writes, byte for byte", () => {
  const roots = [repo]
  let numpy = true
  try {
    python(["-c", "import numpy"])
  } catch {
    numpy = false
    console.log("numpy is missing, so only the registry's own global.memory is exported")
  }
  if (numpy) {
    const root = mkdtempSync(join(tmpdir(), "memorykb-site-"))
    mkdirSync(join(root, "memories"))
    writeFileSync(join(root, "memories", "odd.json"), JSON.stringify([  // commas, quotes, typography, and cells a spreadsheet would run
      { title: "Commas, quotes", text: "Quote \"exactly\", then check the units, the sources and the totals." },
      { title: "-Dashes", text: "=Sum the units before the sources, and check the totals twice." },
      { title: "+Signs", text: "-Check the sources \u2013 the \u201cunits\u201d \u2026 and the totals\u2019 sums." },
      { title: "Plain", text: "Check the sources of the totals before you sum the units." }]))
    memory(root, "build")
    roots.push(root)
  }
  for (const root of roots) {
    const g = registry(root)
    for (const format of ["markdown", "jsonl", "csv"]) assert.equal(exportAs(g, format), memory(root, "export", "--format", format), `${root} ${format}`)
    const s = JSON.parse(memory(root, "stats"))
    assert.deepEqual(stats(g), { memories: s.memories, words: s.words, dimensions: s.dimensions, kilobytes: s.kilobytes })
  }
})

test("numbers are written the way Python writes them", () => {
  const view = new DataView(new ArrayBuffer(4))
  const values = [0, -0, 1, -1, 0.5, 1e-4, 1e-5, 9.999e-5, 1e-7, 123456789, 1e15, 1e16, 1.5e16, 1e22, 5e-324, 2 ** -149, 3.4028234663852886e38]
  for (let i = 0; i < 2000; i += 1) {
    view.setUint32(0, (Math.imul(i + 1, 2654435761) >>> 0) & 0xff7fffff)  // float32 bit patterns, never NaN or infinite
    values.push(view.getFloat32(0))
  }
  const theirs = JSON.parse(python(["-c", "import json, sys; print(json.dumps([repr(float(x)) for x in json.load(sys.stdin)]))"],
                                   JSON.stringify(values.map(v => Object.is(v, -0) ? "-0.0" : v))))
  assert.deepEqual(values.map(pyFloat), theirs)
})

test("the page's checksums and ids are the bot's", async () => {
  const g = registry(repo)
  assert.deepEqual(await checksums(g), { ok: 4, total: 4 })
  for (const r of g.records) assert.equal(await fingerprint(r.text), r.id)
  const broken = read(new Uint8Array(readFileSync(join(repo, "global.memory"))))
  broken.members.rows_json = broken.members.rows_json.replace("[", "[ ")
  assert.deepEqual(await checksums(broken), { ok: 3, total: 4 })
})

test("the page leaves out and refuses what the bot does", async () => {
  const g = registry(repo)
  const [one, two] = g.records
  const fresh = i => ({ title: `Fresh ${i}`, text: `Check the units of measurement number ${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"abcdefghijklmnopqrstuvwxyz"[Math.floor(i / 26)]} before you report it.` })
  const offers = [
    [fresh(0)],
    [fresh(0), fresh(0), { title: "Again", text: one.text }],
    [{ title: one.title, text: one.text }, { title: "Twice", text: two.text.toUpperCase() }],
    Array.from({ length: 50 }, (_, i) => fresh(i)),
    Array.from({ length: 49 }, (_, i) => fresh(i)).concat([{ title: "Again", text: one.text }]),
  ]
  for (const memories of offers) {
    assert.ok(memories.every(m => !problems(m).length), JSON.stringify(memories))
    const mine = await offer(g, memories)
    const bot = JSON.parse(python(["-I", "-c", `
import json, sys
sys.path.insert(0, sys.argv[1])
import memory
g = memory.load(memory.Path(sys.argv[2]))
print(json.dumps(memory.preview(g, sys.stdin.read())))`, dirname(script), join(repo, "global.memory")], JSON.stringify(memories)))
    assert.deepEqual(mine.send, bot.memories)
    assert.deepEqual(mine.errors, bot.errors)
    assert.equal(mine.repeats, bot.repeats)
  }
})

test("the page's search finds what memory.py search finds, in the same order", () => {
  const g = registry(repo)
  const cues = ["first date", "what to do after a fight", "how to say no kindly", "texting back slowly", "trust and listening", "zebra quokka",
                ...g.records.slice(0, 3).map(r => r.text)]
  for (const cue of cues) {
    const bot = memory(repo, "search", cue, "-k", "3").split("\n").filter(Boolean).map(line => [line.slice(0, 5), line.match(/\[([0-9a-f]{12})\]$/)[1]])
    assert.deepEqual(search(g, cue, 3).map(([score, r]) => [score.toFixed(3), r.id]), bot, cue)
  }
})

test("the issue form the page opens is one the bot takes", () => {
  const template = readFileSync(join(repo, ".github", "ISSUE_TEMPLATE", "add-memories.yml"), "utf8")
  const page = readFileSync(join(repo, "index.html"), "utf8")
  assert.match(page, /issues\/new\?template=add-memories\.yml"/)
  assert.match(page, /"&memories="/)
  assert.match(template, /^\s+id: memories$/m)
  assert.match(template, /^\s+label: Memory files$/m)
  assert.match(template, /^\s+id: campus$/m)
  assert.match(template, /^\s+label: Campus$/m)
  assert.match(page, /"&campus="/)
  for (const label of Object.values(FORM_CONSENTS)) assert.ok(template.includes(`- label: ${label}`), label)
  assert.equal(FORM_CONSENTS.cc0, CONSENTS.cc0)
  const memories = [{ title: "Units first", text: "Compare the units of two measurements before you combine them in a report." },
                    { title: "Quotes", text: "Quote a \u201cdefinition\u201d exactly \u2013 \"word for word\" \u2026 then check it." },
                    { title: "Hooks", text: "Call the reset hook as f[x]() before each run, then check the log." },
                    { title: "Use [brackets", text: "Close them ]() and `ticks` before the next step in the build." }]
  // How GitHub writes an issue from the form: each field under its label, the ticked boxes as - [X]
  const body = ["### Memory files", "", formJson(memories), "", "### Campus", "", "MIT", "", "### Before you submit", "",
                ...Object.values(FORM_CONSENTS).map(label => `- [X] ${label}`)].join("\n")
  const dir = mkdtempSync(join(tmpdir(), "memorykb-form-"))
  writeFileSync(join(dir, "event.json"), JSON.stringify({ issue: { number: 7, state: "open", body, labels: [], user: { login: "someone", type: "User" } } }))
  const reply = memory(repo, "intake", join(dir, "event.json"))
  assert.match(reply, /\*\*4 memories pass the automatic checks\.\*\*/)
  assert.match(reply, /Campus: \*\*MIT\*\*/)
  assert.ok(reply.includes(JSON.stringify(memories, null, 2)), reply)
})

test("past 128 memories, the page refuses an unlinked memory as the bot does", async t => {
  try {
    python(["-c", "import numpy"])
  } catch {
    return t.skip("numpy is missing")
  }
  const root = mkdtempSync(join(tmpdir(), "memorykb-apart-"))
  mkdirSync(join(root, "memories"))
  const steps = start => Array.from({ length: 50 }, (_, i) => ({ title: "Step", text: `Check step ${start + i} before the release.` }))
  writeFileSync(join(root, "memories", "a.json"), JSON.stringify(steps(0)))
  writeFileSync(join(root, "memories", "b.json"), JSON.stringify(steps(50)))
  writeFileSync(join(root, "memories", "c.json"), JSON.stringify([{ title: "Cold starts", text: "Benchmark cold starts." }]))
  memory(root, "build")
  const g = registry(root)
  const offers = [steps(100), [{ title: "Warm", text: "Benchmark warm caches." }], [{ title: "Step", text: "Check step 900 before the release." }]]
  for (const memories of offers) {
    const bot = JSON.parse(python(["-I", "-c", `
import json, sys
sys.path.insert(0, sys.argv[1])
import memory
print(json.dumps(memory.preview(memory.load(memory.Path(sys.argv[2])), sys.stdin.read())))`, dirname(script), join(root, "global.memory")], JSON.stringify(memories)))
    const mine = await offer(g, memories)
    assert.deepEqual(mine.errors, bot.errors)
  }
  assert.match((await offer(g, steps(100))).errors[0], /^all the memories together: with these memories, memory [0-9a-f]{12} shares no word/)
})
