// The rules every memory must follow, and the issue the bot reads, shared by the relay (relay.js) and the web page
// (index.html at the repository root). The rules come from rules.js, which .github/memory.py writes; the web tests
// check that problems() here says what memory.py's problems() says, message for message.

import RULES from "./rules.js"

export const MAX_BYTES = 65536
export const MAX_MEMORIES = 50
const LONGEST = 2500  // characters; the rules allow 320, so a longer field is refused before the patterns run on it
export const SECTION = "### Memory files"
export const CAMPUS_SECTION = "### Campus"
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
      if (m[field].length > LONGEST) throw new Problem(422, `${where}: ${field} is far too long`)  // before any pattern runs on it
      if (/\p{Cs}/u.test(m[field])) throw new Problem(400, `${where}: ${field} has text that is not valid Unicode, such as half of an emoji`)
    }
    return { title: normalize(m.title), text: normalize(m.text) }
  })
  const found = clean.flatMap((m, i) => problems(m).map(p => `memory ${i + 1}: ${p}`))
  if (found.length) throw new Problem(422, "these memories break the rules, so the relay did not send them", found)
  return clean
}

// The campus a request names for the campus challenge: "" for none, or a short id such as "mit". The bot counts it
// only if the campus is in campuses.json.
export function campusOf(payload) {
  const campus = payload?.campus ?? ""
  if (campus === "") return ""
  if (typeof campus !== "string" || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(campus)) {
    throw new Problem(400, "campus must be a short id of lowercase letters, digits and hyphens, such as mit")
  }
  return campus
}

export function issueBody(memories, campus = "") {
  return [
    "_Sent through the MemoryKB web page. The MemoryKB bot opened this issue, so it shows no contributor's account._",
    "",
    SECTION,
    "",
    "```json",
    JSON.stringify(memories, null, 2),
    "```",
    "",
    ...(campus ? [CAMPUS_SECTION, "", campus, ""] : []),
    "### Before you submit",
    "",
    ...Object.values(CONSENTS).map(text => `- [X] ${text}`),
    "",
  ].join("\n")
}

// The issue form's own statements (.github/ISSUE_TEMPLATE/add-memories.yml). On GitHub the person ticks them there.
export const FORM_CONSENTS = {
  general: CONSENTS.general,
  cc0: CONSENTS.cc0,
  public: "I understand that this issue, its edits and every memory in it are public, and that it shows my GitHub account.",
}

// Memories as a JSON list, one memory to a line, as in a memory file.
export const listJson = memories => "[\n" + memories.map(m => "  " + JSON.stringify({ title: m.title, text: m.text })).join(",\n") + "\n]"

// The same list for the issue form's "Memory files" box, in a code block. The bot reads a code block as it is; JSON
// pasted without one has links stripped first, which would change a text such as "f[x]()". The fence is longer
// than any run of backticks in the memories, as the bot's own replies do it.
export function formJson(memories) {
  const list = listJson(memories)
  const fence = "`".repeat(Math.max(3, 1 + Math.max(0, ...(list.match(/`+/g) || []).map(run => run.length))))
  return `${fence}json\n${list}\n${fence}`
}
