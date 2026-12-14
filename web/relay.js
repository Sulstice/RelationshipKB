// The MemoryKB relay. The web page sends it memories; it opens the issue as the MemoryKB bot, a GitHub App, so
// the issue shows no contributor's account. The bot in .github/workflows/memory.yml then checks the memories as
// usual. The relay keeps nothing and logs nothing.
//
// Settings (secrets on Cloudflare Workers, or environment variables on Deno or Supabase):
//   GITHUB_APP_ID            the App's id
//   GITHUB_APP_PRIVATE_KEY   the App's private key, as downloaded from GitHub (PEM)
//   REPOSITORY               owner/name of the registry, such as sensein/RelationshipKB
//   ALLOWED_ORIGIN           the web page's origin, such as https://sensein.github.io; the relay refuses to run without it
//   TURNSTILE_SECRET         optional: require a Cloudflare Turnstile token from the page
//   RATE_LIMITER             optional: a Cloudflare Workers rate-limiting binding, counted per address (per /64 for IPv6)
//   GLOBAL_LIMITER           optional: a second binding, counted for all senders together, which address rotation cannot dodge
//
// The page sends POST with JSON: {"memories": [{"title": "...", "text": "..."}], "consent": {"general": true,
// "cc0": true, "public": true}, "campus": "mit", "turnstile": "..."}; campus is optional. The answer is {"issue": 12, "url": "https://github.com/..."},
// or {"error": "...", "problems": ["memory 1: text has an email address", ...]}.
//
// Anyone can send to the relay without the page, so the relay itself refuses every memory that breaks the bot's
// rules (rules.js, generated from .github/memory.py). The bot's account never publishes such a memory.

import { MAX_BYTES, MAX_MEMORIES, SECTION, CONSENTS, Problem, normalize, problems, validate, campusOf, issueBody } from "./checks.js"

export { MAX_BYTES, MAX_MEMORIES, SECTION, CONSENTS, Problem, normalize, problems, validate, campusOf, issueBody }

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
export async function openIssue(memories, env, fetcher, now, campus = "") {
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
    body: JSON.stringify({ title: "Add memories", body: issueBody(memories, campus), labels: ["memory"] }),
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

// The key a rate limit counts by: one IPv6 network (its first 64 bits) gets as few tries as one IPv4 address,
// because one person usually holds a whole /64.
export function sender(address) {
  if (!address) return "unknown"
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)  // an IPv4 address written as IPv6
  if (mapped) return mapped[1]
  if (!address.includes(":")) return address
  const [head, tail = ""] = address.toLowerCase().split("::")
  const left = head ? head.split(":") : [], right = tail ? tail.split(":") : []
  const groups = address.includes("::") ? [...left, ...Array(8 - left.length - right.length).fill("0"), ...right] : left
  return groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, "")).join(":") + "::/64"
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
    const length = request.headers.get("Content-Length")
    if (length === null || !/^\d+$/.test(length)) throw new Problem(411, "send a Content-Length")
    if (Number(length) > MAX_BYTES) throw new Problem(413, `larger than ${MAX_BYTES} bytes`)
    if (env.RATE_LIMITER) {
      const { success } = await env.RATE_LIMITER.limit({ key: sender(request.headers.get("CF-Connecting-IP")) })
      if (!success) throw new Problem(429, "too many submissions from here; try again in a while")
    }
    const text = await request.text()
    if (encoder.encode(text).length > MAX_BYTES) throw new Problem(413, `larger than ${MAX_BYTES} bytes`)
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      throw new Problem(400, "send JSON")
    }
    const memories = validate(payload), campus = campusOf(payload)
    if (!(await human(payload.turnstile, env, fetcher))) throw new Problem(403, "the check that you are a person failed; do it again, then send")
    if (env.GLOBAL_LIMITER) {  // last, so only a request that would reach GitHub uses up everyone's shared budget
      const { success } = await env.GLOBAL_LIMITER.limit({ key: "all" })
      if (!success) throw new Problem(429, "the relay is busy; try again in a while")
    }
    return answer(201, await openIssue(memories, env, fetcher, now(), campus))
  } catch (e) {
    if (!(e instanceof Problem)) return answer(500, { error: "the relay failed; try again later" })
    return answer(e.status, e.problems.length ? { error: e.message, problems: e.problems } : { error: e.message })
  }
}

export default { fetch: (request, env) => handle(request, env) }
