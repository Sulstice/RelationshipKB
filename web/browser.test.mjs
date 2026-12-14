// The web page runs the bot's own script in the browser with Pyodide. This test does what the page does, with the
// same Pyodide version the page pins, and checks that the page gets the bot's answers.
import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { loadPyodide } from "pyodide"

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..")
const python = (code, ...args) => execFileSync("python3", ["-c", code, ...args], { cwd: repo, encoding: "utf8" })

test("the page loads memory.py in Pyodide and gets the bot's answers", async () => {
  const py = await loadPyodide()
  py.FS.mkdirTree("/memorykb")
  py.FS.writeFile("/memorykb/memory.py", readFileSync(join(repo, ".github", "memory.py"), "utf8"))
  py.FS.writeFile("/memorykb/page.py", readFileSync(join(here, "page.py"), "utf8"))
  py.FS.writeFile("/memorykb/global.memory", readFileSync(join(repo, "global.memory")))
  py.runPython("import sys; sys.path.insert(0, '/memorykb')")
  const page = py.pyimport("page")

  const offers = [
    [{ title: "Units first", text: "Compare the units of two measurements before you combine them in a report." }],
    [{ title: "Mail", text: "Email jane@example.org before publishing anything." }],
    [{ title: "Emoji", text: "Ask first \ud83d." }],
  ]
  const dir = mkdtempSync(join(tmpdir(), "memorykb-"))
  for (const offer of offers) {
    const text = JSON.stringify(offer)
    writeFileSync(join(dir, "offer.json"), text)
    const bot = JSON.parse(python("import sys, json; sys.path.insert(0, '.github'); import memory; from pathlib import Path; "
      + "print(json.dumps(memory.preview(memory.load(Path('global.memory')), Path(sys.argv[1]).read_bytes())))", join(dir, "offer.json")))
    assert.deepEqual(JSON.parse(page.check(text)), bot, text)
  }
  assert.equal(JSON.parse(page.check(JSON.stringify(offers[0]))).ok, true)
  assert.equal(JSON.parse(page.check(JSON.stringify(offers[1]))).ok, false)

  const cue = "compare units before combining measurements"
  const bot = python("import sys; sys.path.insert(0, '.github'); import memory; from pathlib import Path; "
    + "print([r['id'] for _, r in memory.search(memory.load(Path('global.memory')), sys.argv[1], 3)])", cue)
  assert.equal(JSON.stringify(JSON.parse(page.search(cue, 3)).map(h => h.id)).replace(/"/g, "'").replace(/,/g, ", "), bot.trim())
  assert.equal(page.export("jsonl"), python("import sys; sys.path.insert(0, '.github'); import memory; from pathlib import Path; "
    + "sys.stdout.write(memory.export(memory.load(Path('global.memory')), 'jsonl'))"))
  const k = JSON.parse(JSON.parse(JSON.parse(readFileSync(join(repo, "global.memory"), "utf8")).space_json).k)
  assert.equal(JSON.parse(page.embed(cue)).length, k)
  assert.deepEqual(JSON.parse(page.embed("zebra quokka")), [])
  assert.deepEqual(JSON.parse(page.words("Units, units and zebras")).map(w => [w.word, w.count]), [["and", 1], ["units", 2], ["zebras", 1]])
})

test("the page can read global.memory's numbers in plain JavaScript, before Python has loaded", () => {
  const members = JSON.parse(readFileSync(join(repo, "global.memory"), "utf8"))
  const records = JSON.parse(members.snapshot_json).records
  const { k, vocab } = JSON.parse(members.space_json)
  const bytes = Buffer.from(members.vectors_f32le, "base64")
  const vectors = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
  assert.equal(vectors.length, records.length * k)
  const rows = readFileSync(join(repo, "global.memory"), "utf8") && JSON.parse(python("import sys, json; sys.path.insert(0, '.github'); "
    + "import memory; from pathlib import Path; print(json.dumps(memory.load(Path('global.memory'))['vectors']))"))
  rows.forEach((row, i) => row.forEach((x, j) => assert.equal(vectors[i * k + j], Math.fround(x))))
  assert.ok(vocab.length > 0 && records.every(r => r.id && r.title && r.text))
})
