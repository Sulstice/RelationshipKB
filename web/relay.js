// The MemoryKB relay. The web page sends it memories; it opens the issue as the MemoryKB bot, a GitHub App, so
// the issue shows no contributor's account. The bot in .github/workflows/memory.yml then checks the memories as
// usual. The relay keeps nothing and logs nothing.
//
// Settings (secrets on Cloudflare Workers, or environment variables on Deno or Supabase):
//   GITHUB_APP_ID            the App's id
//   GITHUB_APP_PRIVATE_KEY   the App's private key, as downloaded from GitHub (PEM)
//   REPOSITORY               owner/name of the registry, such as sensein/MemoryKB
//   ALLOWED_ORIGIN           the web page's origin, such as https://sensein.github.io; the relay refuses to run without it
//   TURNSTILE_SECRET         optional: require a Cloudflare Turnstile token from the page
//   RATE_LIMITER             optional: a Cloudflare Workers rate-limiting binding
//
// The page sends POST with JSON: {"memories": [{"title": "...", "text": "..."}], "consent": {"general": true,
// "cc0": true, "public": true}, "turnstile": "..."}. The answer is {"issue": 12, "url": "https://github.com/..."},
// or {"error": "...", "problems": ["memory 1: text has an email address", ...]}.
//
// Anyone can send to the relay without the page, so the relay itself refuses every memory that breaks the bot's
// rules (rules.js, generated from .github/memory.py). The bot's account never publishes such a memory.

import RULES from "./rules.js"

export const MAX_BYTES = 65536
export const MAX_MEMORIES = 50
export const SECTION = "### Memory files"
export const CONSENTS = {
  general: "Each memory is a general lesson, with no names, places, dates, numbers, links, emails or handles.",
  cc0: "I wrote these memories, and I dedicate them to the public domain under CC0 1.0.",
  public: "I understand that this issue and every memory in it are public. The MemoryKB bot opened it, so it shows no account.",
}

export class Problem extends Error {
  constructor(status, message, problems = []) {
    super(message)
    this.status = status
    this.problems = problems
  }
}

const SPACE = new RegExp(`[${RULES.space}]+`, "u")
const PATTERNS = RULES.rules.map(rule => ({ message: rule.message, pattern: new RegExp(rule.pattern, rule.flags) }))
const TYPOGRAPHY = new Set(RULES.typography)
const hex = code => `U+${code.toString(16).toUpperCase().padStart(4, "0")}`

// Python's " ".join(value.split()), which the bot applies to every title and text before it checks them.
export const normalize = value => value.split(SPACE).filter(Boolean).join(" ")

// Why a memory breaks the rules, word for word as memory.py's problems() says it; empty when it follows them.
// The two agree on every text made of plain English characters; any other character breaks the rules in both.
export function problems(memory) {
  const found = []
  for (const field of ["title", "text"]) {
    const value = memory[field]
    const chars = [...value]
    const { words, characters } = RULES.limits[field]
    if (value.split(" ").length > words || chars.length > characters) {
      found.push(`${field} is too long: at most ${words} words and ${characters} characters`)
    }
    const odd = [...new Set(chars.filter(c => !((c >= " " && c <= "~") || TYPOGRAPHY.has(c))).map(c => c.codePointAt(0)))].sort((a, b) => a - b)
    if (odd.length) {
      found.push(`${field} has characters outside plain English text (${odd.slice(0, 3).map(hex).join(", ")}); the checks and the index read ASCII letters only`)
    }
    for (const { message, pattern } of PATTERNS) if (pattern.test(value)) found.push(`${field} has ${message}`)
  }
  const words = (memory.text.match(/[A-Za-z0-9]+/g) || []).map(w => w.toLowerCase())
  if (!words.length) {
    found.push("text has no letters or digits, so search cannot find it")
  } else {
    const counts = new Map()
    for (const w of words) counts.set(w, (counts.get(w) || 0) + 1)
    let word = "", n = 0
    for (const [w, count] of counts) if (count > n) [word, n] = [w, count]  // the first of the most common, as Counter gives it
    if (n >= 4 && n / words.length > 0.25 && word.length > 3) found.push(`text repeats '${word}' ${n} times, which games the search`)
  }
  return found
}

// The memories in a request, with their spaces tidied the way the bot tidies them, or a Problem. The bot still
// checks them against the whole registry; the relay refuses anything that breaks a rule on its own.
export function validate(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Problem(400, "send a JSON object")
  const { memories, consent } = payload
  if (!Array.isArray(memories) || memories.length === 0) throw new Problem(400, "memories must be a list of at least one memory")
  if (memories.length > MAX_MEMORIES) throw new Problem(400, `at most ${MAX_MEMORIES} memories at a time`)
  if (!consent || typeof consent !== "object" || Object.keys(CONSENTS).some(key => consent[key] !== true)) {
    throw new Problem(400, "all three statements must be confirmed")
  }
  const clean = memories.map((m, i) => {
    const where = `memory ${i + 1}`
    if (!m || typeof m !== "object" || Array.isArray(m) || Object.keys(m).sort().join() !== "text,title") {
      throw new Problem(400, `${where} must be {"title": "...", "text": "..."} and nothing else`)
    }
    for (const field of ["title", "text"]) {
      if (typeof m[field] !== "string" || !normalize(m[field])) throw new Problem(400, `${where}: ${field} must be filled in`)
      if (/\p{Cs}/u.test(m[field])) throw new Problem(400, `${where}: ${field} has text that is not valid Unicode, such as half of an emoji`)
    }
    return { title: normalize(m.title), text: normalize(m.text) }
  })
  const found = clean.flatMap((m, i) => problems(m).map(p => `memory ${i + 1}: ${p}`))
  if (found.length) throw new Problem(422, "these memories break the rules, so the relay did not send them", found)
  return clean
}

export function issueBody(memories) {
  return [
    "_Sent through the MemoryKB web page. The MemoryKB bot opened this issue, so it shows no contributor's account._",
    "",
    SECTION,
    "",
    "```json",
    JSON.stringify(memories, null, 2),
    "```",
    "",
    "### Before you submit",
    "",
    ...Object.values(CONSENTS).map(text => `- [X] ${text}`),
    "",
  ].join("\n")
}

const encoder = new TextEncoder()
const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

function derLength(n) {
  if (n < 128) return [n]
  const bytes = []
  for (; n > 0; n >>= 8) bytes.unshift(n & 255)
  return [0x80 | bytes.length, ...bytes]
}

// GitHub hands out PKCS#1 keys ("BEGIN RSA PRIVATE KEY"); Web Crypto reads PKCS#8, so wrap them.
export function pkcs8(pem) {
  const body = pem.replace(/-----(BEGIN|END) [A-Z ]+-----/g, "").replace(/\s+/g, "")
  const der = Uint8Array.from(atob(body), c => c.charCodeAt(0))
  if (!/BEGIN RSA PRIVATE KEY/.test(pem)) return der
  const algorithm = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]
  const inner = [0x02, 0x01, 0x00, ...algorithm, 0x04, ...derLength(der.length), ...der]
  return Uint8Array.from([0x30, ...derLength(inner.length), ...inner])
}

export async function appJwt(appId, pem, now) {
  const key = await crypto.subtle.importKey("pkcs8", pkcs8(pem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"])
  const header = base64url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })))
  const iss = /^\d+$/.test(String(appId)) ? Number(appId) : String(appId)
  const claims = base64url(encoder.encode(JSON.stringify({ iat: now - 60, exp: now + 540, iss })))
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(`${header}.${claims}`))
  return `${header}.${claims}.${base64url(signature)}`
}

async function github(fetcher, path, token, init = {}) {
  const response = await fetcher(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "memorykb-relay",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  })
  if (!response.ok) throw new Problem(502, `GitHub answered ${response.status}; try again later`)
  return response.json()
}

// Open the issue with a token that can only write issues, in the registry alone.
export async function openIssue(memories, env, fetcher, now) {
  const [owner, name] = String(env.REPOSITORY || "").split("/")
  if (!owner || !name || !env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) throw new Problem(500, "the relay is not set up")
  const jwt = await appJwt(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY, now)
  const installation = await github(fetcher, `/repos/${owner}/${name}/installation`, jwt)
  const { token } = await github(fetcher, `/app/installations/${installation.id}/access_tokens`, jwt, {
    method: "POST",
    body: JSON.stringify({ repositories: [name], permissions: { issues: "write" } }),
  })
  const issue = await github(fetcher, `/repos/${owner}/${name}/issues`, token, {
    method: "POST",
    body: JSON.stringify({ title: "Add memories", body: issueBody(memories), labels: ["memory"] }),
  })
  return { issue: issue.number, url: issue.html_url }
}

async function human(token, env, fetcher) {
  if (!env.TURNSTILE_SECRET) return true
  if (typeof token !== "string" || !token) return false
  const form = new FormData()
  form.append("secret", env.TURNSTILE_SECRET)
  form.append("response", token)
  const response = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form })
  return response.ok && (await response.json()).success === true
}

export async function handle(request, env = {}, { fetch: fetcher = globalThis.fetch, now = () => Math.floor(Date.now() / 1000) } = {}) {
  const origin = request.headers.get("Origin")
  const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "null", "Access-Control-Allow-Methods": "POST, OPTIONS",
                 "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" }
  const answer = (status, value) => new Response(JSON.stringify(value), { status, headers: { ...cors, "Content-Type": "application/json" } })
  try {
    if (!env.ALLOWED_ORIGIN) throw new Problem(500, "the relay is not set up")
    if (origin !== env.ALLOWED_ORIGIN) throw new Problem(403, "this relay only takes memories from the MemoryKB web page")
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors })
    if (request.method !== "POST") throw new Problem(405, "send the memories with POST")
    if (Number(request.headers.get("Content-Length") || 0) > MAX_BYTES) throw new Problem(413, `larger than ${MAX_BYTES} bytes`)
    const text = await request.text()
    if (encoder.encode(text).length > MAX_BYTES) throw new Problem(413, `larger than ${MAX_BYTES} bytes`)
    if (env.RATE_LIMITER) {
      const { success } = await env.RATE_LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" })
      if (!success) throw new Problem(429, "too many submissions from here; try again in a while")
    }
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      throw new Problem(400, "send JSON")
    }
    const memories = validate(payload)
    if (!(await human(payload.turnstile, env, fetcher))) throw new Problem(403, "the check that you are a person failed; reload the page and try again")
    return answer(201, await openIssue(memories, env, fetcher, now()))
  } catch (e) {
    if (!(e instanceof Problem)) return answer(500, { error: "the relay failed; try again later" })
    return answer(e.status, e.problems.length ? { error: e.message, problems: e.problems } : { error: e.message })
  }
}

export default { fetch: (request, env) => handle(request, env) }
