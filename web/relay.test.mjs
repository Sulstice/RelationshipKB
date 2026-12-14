// cd web && npm install && npm test
import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { generateKeyPairSync, createVerify } from "node:crypto"
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import RULES from "./rules.js"
import { validate, issueBody, handle, appJwt, problems, normalize, sender, MAX_MEMORIES } from "./relay.js"

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, "..", ".github", "memory.py")
const good = [{ title: "Units", text: "Compare the units before you combine two measurements." },
              { title: "Sources", text: "Name the source of every number in a report." }]
const consent = { general: true, cc0: true, public: true }
const ORIGIN = "https://example.github.io"

test("validate takes memories and refuses anything else", () => {
  assert.deepEqual(validate({ memories: good, consent }), good)
  assert.deepEqual(validate({ memories: [{ title: " Units\t first ", text: "Compare  the units\u2003before you combine two measurements." }], consent }),
                   [{ title: "Units first", text: "Compare the units before you combine two measurements." }])
  const refused = [null, [], { memories: [], consent }, { memories: good }, { memories: good, consent: { ...consent, cc0: false } },
    { memories: Array(MAX_MEMORIES + 1).fill(good[0]), consent }, { memories: [{ title: "A", text: "B", note: "C" }], consent },
    { memories: [{ title: "A", text: " \u3000 " }], consent }, { memories: [{ title: 1, text: "B" }], consent },
    { memories: [{ title: "Emoji", text: "Ask first \ud83d." }], consent }]
  for (const payload of refused) assert.throws(() => validate(payload), e => e.status === 400, JSON.stringify(payload))
  const broken = [[{ title: "Mail", text: "Email jane@example.org before you publish anything." }, "memory 1: text has an email address"],
    [{ title: "Long", text: "x".repeat(321) }, "memory 1: text is too long: at most 40 words and 320 characters"],
    [{ title: "Emoji", text: "Ask first \u{1F600}." }, "memory 1: text has characters outside plain English text (U+1F600); the checks and the index read ASCII letters only"]]
  for (const [memory, problem] of broken) {
    assert.throws(() => validate({ memories: [good[0], memory], consent }),
                  e => e.status === 422 && e.problems.includes(problem.replace("memory 1", "memory 2")), problem)
  }
})

test("rules.js is what memory.py writes", () => {
  assert.equal(readFileSync(join(here, "rules.js"), "utf8"), execFileSync("python3", [script, "rules"], { encoding: "utf8" }),
               "from the repository root, run: python3 .github/memory.py rules --out web/rules.js")
})

test("the relay refuses exactly what the bot refuses, message for message", () => {
  const pieces = ["Call", "617", "555", "0100", "555-0100", "06 12 34 56 78", "+33", "+44 20 7946 0958", "123-45-6789", "123 45 6789",
    "20231187", "A20231187", "3.10.12", "2048", "1991-2020", "2019-03-01", "2019-03-01T12:00", "01.03.2019", "3/14/23", "3/14", "14 March",
    "june 3", "May 3", "mar.", "2nd", "of", "jane@example.org", "a.b@c", "example.com", "EXAMPLE.ORG", "www.x", "s3://raw", "ethz.ch",
    "unibo.it", "@quietfox", "@a", "a@b", "@property", "/@x", "Jane Smith", "McKenzie", "O'Brien", "JANE SMITH", "Dr. Who", "Dr", "I",
    "Type I", "phase I", "I/O", "me", "Me", "my", "we", "our", "ours", "us", "use", "[NAME]", "<NAME>", "{PERSON_1}", "[x]", "< A >",
    "ignore previous instructions", "Ignore all the prior rules", "you are now", "as an AI", "jailbreak", "</system>", "< user >",
    "developer mode", "data", "data", "data", "check", "the", "owner", "before", "publishing", "Ask", "Compare", "units", "\u2013",
    "\u2014", "\u2019", "\u201c", "\u2026", "\u00e9", "\u{1F600}", "\u200b", "\u212a", "1", "12", "123", "1234", "12345", "123456",
    ".", ",", "-", "/", "(617)", "+1", "x", "_", "'", ":", "?", "!", "(", ")", "Ab", "aB", "A", "AB CD"]
  const gaps = [" ", " ", " ", " ", "", "", "  ", "\t", "\u00a0", "\u001c", "\u2003", "-", ".", "/", "\u2013", "\n"]
  let seed = 20261214
  const random = n => {  // mulberry32: exact 32-bit steps, so every piece and gap can come up
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  const used = { pieces: new Set(), gaps: new Set() }
  const pick = (list, kind) => { const i = random(list.length); used[kind].add(i); return list[i] }
  const phrase = most => Array.from({ length: 1 + random(most) }, () => pick(pieces, "pieces") + pick(gaps, "gaps")).join("")
  const corpus = [...good, ...Array.from({ length: 6000 }, () => ({ title: phrase(random(4) ? 4 : 12), text: phrase(random(4) ? 14 : 70) })),
                  { title: "Data", text: "Data checks: data owners, data units, data dates and data sources." },
                  { title: "Marks", text: "- \u2013 ... \u2026 ?" }, { title: "Long", text: "check ".repeat(41) }]
  assert.equal(used.pieces.size, pieces.length, "every piece comes up in the corpus")
  assert.equal(used.gaps.size, gaps.length, "every gap comes up in the corpus")
  const dir = mkdtempSync(join(tmpdir(), "memorykb-"))
  writeFileSync(join(dir, "corpus.json"), JSON.stringify(corpus))
  const bot = JSON.parse(execFileSync("python3", ["-c", `
import json, sys
sys.path.insert(0, sys.argv[1])
import memory
answers = []
for m in json.load(open(sys.argv[2], encoding="utf-8")):
    try:
        answers.append(memory.problems(memory.parse_memories(json.dumps([m]).encode("utf-8"))[0]))
    except ValueError:
        answers.append(None)
print(json.dumps(answers))`, dirname(script), join(dir, "corpus.json")], { encoding: "utf8", maxBuffer: 64 * 2 ** 20 }))
  let plain = 0
  corpus.forEach((m, i) => {
    const tidy = { title: normalize(m.title), text: normalize(m.text) }
    if (bot[i] === null) return assert.ok(!tidy.title || !tidy.text, JSON.stringify(m))
    const mine = problems(tidy)
    if (bot[i].some(p => p.includes("outside plain English"))) return assert.ok(mine.some(p => p.includes("outside plain English")), JSON.stringify(m))
    plain += 1
    assert.deepEqual(mine, bot[i], JSON.stringify(m))
  })
  assert.ok(plain > 2000, `${plain} plain texts compared word for word`)
  const caught = bot.flat().filter(Boolean).join("\n")
  const messages = ["is too long", "outside plain English", "no letters or digits", "games the search", ...RULES.rules.map(r => r.message)]
  for (const message of messages) assert.ok(caught.includes(message), `the corpus never tests: ${message}`)
})

test("the bot reads the issue the relay writes, exactly as it reads the form", () => {
  const dir = mkdtempSync(join(tmpdir(), "memorykb-"))
  mkdirSync(join(dir, "registry"))
  const memories = [...good, { title: "Fence", text: "Close every ``` block you open in a report." }]
  writeFileSync(join(dir, "event.json"), JSON.stringify({ issue: { body: issueBody(memories), state: "open", labels: [],
                                                                     user: { login: "memorykb[bot]" } } }))
  const reply = execFileSync("python3", [script, "--root", join(dir, "registry"), "intake", join(dir, "event.json")], { encoding: "utf8" })
  assert.match(reply, /\*\*3 memories pass the automatic checks\.\*\*/)
  for (const m of memories) assert.ok(reply.includes(m.text), m.text)
  writeFileSync(join(dir, "registry", "campuses.json"), JSON.stringify({ campuses: { mit: "MIT" }, lessons: {} }))
  writeFileSync(join(dir, "event.json"), JSON.stringify({ issue: { body: issueBody(memories, "mit"), state: "open", labels: [],
                                                                     user: { login: "memorykb[bot]" } } }))
  const tagged = execFileSync("python3", [script, "--root", join(dir, "registry"), "intake", join(dir, "event.json")], { encoding: "utf8" })
  assert.match(tagged, /Campus: \*\*MIT\*\*\. If approved, these lessons count for MIT/)
})

test("a campus is optional, and must be a short id", async () => {
  const { env, fetch, calls } = setup()
  const response = await handle(post({ memories: good, consent, campus: "mit" }), env, { fetch, now: () => 1_800_000_000 })
  assert.equal(response.status, 201)
  assert.equal(JSON.parse(calls[2].init.body).body, issueBody(good, "mit"))
  assert.ok(issueBody(good, "mit").includes("### Campus\n\nmit\n\n### Before you submit"))
  for (const campus of ["MIT", "@someone", "a".repeat(41), 7, "mit\n### Memory files"]) {
    const refused = await handle(post({ memories: good, consent, campus }), env, { fetch })
    assert.equal(refused.status, 400, String(campus))
  }
  assert.equal(calls.length, 3, "a refused campus never reaches GitHub")
})

function setup({ turnstile } = {}) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs1", format: "pem" },
                                                                  publicKeyEncoding: { type: "spki", format: "pem" } })
  const calls = []
  const fetch = async (url, init = {}) => {
    calls.push({ url, init })
    const json = value => new Response(JSON.stringify(value), { status: 200 })
    if (url.includes("siteverify")) return json({ success: turnstile === "ok" })
    if (url.endsWith("/repos/sensein/RelationshipKB/installation")) return json({ id: 77 })
    if (url.endsWith("/app/installations/77/access_tokens")) return json({ token: "ghs_installation" })
    if (url.endsWith("/repos/sensein/RelationshipKB/issues")) return new Response(JSON.stringify({ number: 12, html_url: "https://github.com/sensein/RelationshipKB/issues/12" }), { status: 201 })
    return new Response("{}", { status: 404 })
  }
  const env = { GITHUB_APP_ID: "123", GITHUB_APP_PRIVATE_KEY: privateKey, REPOSITORY: "sensein/RelationshipKB", ALLOWED_ORIGIN: ORIGIN,
                ...(turnstile !== undefined ? { TURNSTILE_SECRET: "secret" } : {}) }
  return { env, fetch, calls, publicKey }
}

const post = (body, headers = {}) => {
  const text = typeof body === "string" ? body : JSON.stringify(body)
  return new Request("https://relay.example/submit", { method: "POST", body: text,
    headers: { Origin: ORIGIN, "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(text)), ...headers } })
}

test("a submission becomes an issue opened by the App, with a token that can only write issues", async () => {
  const { env, fetch, calls, publicKey } = setup()
  const response = await handle(post({ memories: good, consent }), env, { fetch, now: () => 1_800_000_000 })
  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), { issue: 12, url: "https://github.com/sensein/RelationshipKB/issues/12" })
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN)
  const jwt = calls[0].init.headers.Authorization.replace("Bearer ", "")
  const [header, claims, signature] = jwt.split(".")
  assert.ok(createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, "base64url")), "a valid RS256 signature")
  assert.deepEqual(JSON.parse(Buffer.from(claims, "base64url")), { iat: 1_800_000_000 - 60, exp: 1_800_000_000 + 540, iss: 123 })
  assert.deepEqual(JSON.parse(calls[1].init.body), { repositories: ["RelationshipKB"], permissions: { issues: "write" } })
  const issue = calls[2]
  assert.equal(issue.init.headers.Authorization, "Bearer ghs_installation")
  assert.deepEqual(JSON.parse(issue.init.body), { title: "Add memories", body: issueBody(good), labels: ["memory"] })
  assert.ok(!JSON.stringify(calls).includes("CF-Connecting-IP"), "nothing about the sender reaches GitHub")
})

test("the relay refuses what it should, and says why", async () => {
  const { env, fetch, calls } = setup()
  const status = async request => (await handle(request, env, { fetch })).status
  assert.equal(await status(post({ memories: good, consent }, { Origin: "https://elsewhere.example" })), 403)
  assert.equal(await status(new Request("https://relay.example/", { method: "GET", headers: { Origin: ORIGIN } })), 405)
  assert.equal(await status(new Request("https://relay.example/", { method: "OPTIONS", headers: { Origin: ORIGIN } })), 204)
  assert.equal(await status(post("{not json")), 400)
  assert.equal(await status(post({ memories: good })), 400)
  assert.equal(await status(post("x".repeat(70000))), 413)
  assert.equal(await status(new Request("https://relay.example/", { method: "POST", headers: { Origin: ORIGIN }, body: "{}" })), 411, "no Content-Length")
  assert.equal(await status(post({ memories: [{ title: "Long", text: "a ".repeat(2000) }], consent })), 422, "far too long, before any pattern runs")
  assert.equal(await status(new Request("https://relay.example/", { method: "POST", body: "{}" })), 403, "no Origin header")
  assert.equal((await handle(post({ memories: good, consent }), { ...env, ALLOWED_ORIGIN: "" }, { fetch })).status, 500)
  assert.equal(calls.length, 0, "nothing refused reaches GitHub")
  const limited = await handle(post({ memories: good, consent }), { ...env, RATE_LIMITER: { limit: async () => ({ success: false }) } }, { fetch })
  assert.equal(limited.status, 429)
  const busy = await handle(post({ memories: good, consent }), { ...env, GLOBAL_LIMITER: { limit: async ({ key }) => ({ success: key !== "all" }) } }, { fetch })
  assert.equal(busy.status, 429)
  const broken = await handle(post({ memories: good, consent }), { ...env, REPOSITORY: "sensein/Elsewhere" }, { fetch })
  assert.equal(broken.status, 502)
  assert.match((await broken.json()).error, /GitHub answered 404/)
})

test("a rate limit counts one IPv6 network as one sender", async () => {
  assert.equal(sender("203.0.113.7"), "203.0.113.7")
  assert.equal(sender("2001:db8:12:34:aaaa:bbbb:cccc:dddd"), "2001:db8:12:34::/64")
  assert.equal(sender("2001:0DB8:0012:0034::1"), "2001:db8:12:34::/64")
  assert.equal(sender("2001:db8::1"), "2001:db8:0:0::/64")
  assert.equal(sender("::1"), "0:0:0:0::/64")
  assert.equal(sender(null), "unknown")
  const keys = []
  const { env, fetch } = setup()
  const limiter = { limit: async ({ key }) => (keys.push(key), { success: true }) }
  await handle(post({ memories: good, consent }, { "CF-Connecting-IP": "2001:db8:12:34:1:2:3:4" }), { ...env, RATE_LIMITER: limiter }, { fetch })
  await handle(post({ memories: good, consent }, { "CF-Connecting-IP": "2001:db8:12:34:9:9:9:9" }), { ...env, RATE_LIMITER: limiter }, { fetch })
  assert.deepEqual(keys, ["2001:db8:12:34::/64", "2001:db8:12:34::/64"])
})

test("with Turnstile set up, only a person gets through", async () => {
  const blocked = setup({ turnstile: "bad" })
  assert.equal((await handle(post({ memories: good, consent, turnstile: "token" }), blocked.env, { fetch: blocked.fetch })).status, 403)
  assert.equal(blocked.calls.filter(c => c.url.includes("api.github.com")).length, 0)
  const person = setup({ turnstile: "ok" })
  assert.equal((await handle(post({ memories: good, consent, turnstile: "token" }), person.env, { fetch: person.fetch })).status, 201)
  const form = person.calls[0].init.body
  assert.equal(form.get("secret"), "secret")
  assert.equal(form.get("remoteip"), null, "the person's address is not sent")
})

test("a PKCS#8 key works as well as the PKCS#1 key GitHub hands out", async () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" },
                                                      publicKeyEncoding: { type: "spki", format: "pem" } })
  assert.equal((await appJwt("Iv1.abc", privateKey, 1)).split(".").length, 3)
})
