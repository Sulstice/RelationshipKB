# Maintaining MemoryKB

The details behind the [README](../README.md): how to approve and take down memories, who sees what, the limits, and the full build.

## Approving memories

- Reload the issue, then read the bot's latest reply. The `approved` label adds exactly the memories in the last reply that was on the issue when you added the label. The bot tracks them by their digest. If the issue changed since, the bot checks again and asks you to approve again. A closed issue, or one labeled `added`, adds nothing.
- Ask of every memory: could someone who knows the author recognize them? Prefer a few general memories per person.
- Only people with write access can approve. The bot pushes to `main`, so if `main` is protected, let GitHub Actions push.
- An issue from the relay was opened by the bot, so no one can edit it. If its check fails, close it: the person fixes the memories on the page and sends them again. Close spam the same way.
- To run the web page and its relay, follow [`web/README.md`](../web/README.md).
- To work by hand, run `check`, `build` and `verify`. `build` and `verify` need numpy: `pip install numpy`.

## The campus challenge

- `campuses.json` lists the campuses taking part, as `"id": "Name"`, such as `"mit": "MIT"`. To add a campus, add a line and push. Use a large campus: a small one says more about who wrote a lesson.
- The issue form has an optional Campus field. The bot accepts the id or the name, and its reply says which campus the memories will count for. The `approved` label approves the memories and their campus together, so if someone changes the campus later, the bot asks you to approve again.
- When the bot adds the memories, it records each one's campus in `campuses.json`, under the memory's id. Nothing else about the contributor is stored.
- A campus that is not in the list counts for nothing. The bot says so in its reply. If you add the campus, edit the issue so the bot checks it again.
- The web page and the README stats count only memories that are still in `global.memory`. After you take a memory down, `check` warns about its leftover line in `campuses.json`; delete that line.

## Taking a memory down

- Turn on private vulnerability reporting (Settings, then Security), so people can report a memory without making it more visible.
- To take a memory down, delete it from its file in `memories/`, or delete the file, and push. Every push to `main` rebuilds `global.memory` and the README stats.
- To clear the text from GitHub as well, delete the issue, or delete the revisions in its edit history that held it and every bot reply that quotes it.
- Removal is not erasure. The git history, forks and copies already given to AI tools keep the text.

## Who sees what

| What | Who sees it |
| --- | --- |
| A contributor's private memory | the contributor and their assistant's provider; the registry never receives it |
| The memories offered | everyone, in the issue, its edit history, the bot's replies and `global.memory`, including any the bot refuses |
| The contributor's GitHub account | from the issue form, and from the web page without the relay, everyone, on the issue; through the relay, no one, because the bot opens the issue, unless the contributor later comments on it or subscribes to it |
| The contributor's network address | GitHub, which serves the web page and `global.memory`, as for any GitHub page; through the relay, the relay too, for its rate limit only; it keeps and logs nothing |
| The campus a contributor picks | everyone, in the issue and in `campuses.json`, next to the memory's id |
| The commits | everyone; the bot makes them under its own name, so no commit names a contributor |
| `global.memory` | everyone; the build adds no account, name, email or file name |

The writing itself can still give a contributor away. If a contributor asks an AI tool to draft lessons from their private memory, that tool's provider sees it too.

## Limits

- The checks catch common shapes of identifying text. They miss lowercase names, single first names, nicknames, short dates such as 3/14, and web addresses with less common endings. The maintainer who reads every memory is the real gate.
- Memories are in English with ASCII letters.
- One `global.memory` holds about 500 memories. Past 128 memories, each memory must share words with the others, directly or through other memories. A memory, or a small group, that shares no word with the rest is refused, because the embedding layer could lose it.
- Search matches exact words, not meanings: `combine` does not find `combining`.
- Builds match byte for byte on the same numerical libraries. On another machine, `verify` accepts rounding differences of at most one millionth. To trust a copy fully, build your own: `python3 .github/memory.py build`.

## The build in full

1. **Check.** The bot tidies the spaces in each title and text and applies the rules. It leaves out memories already in the registry. Then it checks the rest together with every memory already there, for copies and, past 128 memories, for links through shared words. It replies with the memories that pass and their digest: the SHA-256 of their JSON, written one fixed way.
2. **Approve.** The `approved` label approves the digest in the bot's last reply before it, and nothing else.
3. **Store.** The bot writes the memories as one new file, `memories/<first 12 hex digits of the digest>.json`, and commits it under its own name. The digest is the SHA-256 of the memories written one fixed way.
4. **Build.**
   1. Each memory once. Its id is the first 12 hex digits of the SHA-256 of its words: runs of ASCII letters and digits, in lowercase, joined by single spaces.
   2. The vocabulary: the 4,096 words found in the most memories, ties broken alphabetically, then sorted.
   3. A table with one row per memory and one column per word. Each cell is the word's count, times 1 + ln((1 + n) / (1 + d)), for n memories and d memories with that word.
   4. The table's singular value decomposition. The basis B is the top k directions, with k at most 128, and fewer where two singular values tie, so two machines never disagree about which directions to keep. In each direction, the entry of largest magnitude is made positive.
   5. Each memory's vector, z = B·x / ‖B·x‖, stored as float32 numbers.
   6. A SHA-256 checksum of every layer.
5. **Search.** A question becomes a vector the same way, with the stored vocabulary, weights and basis, and exactly rounded sums. The memories with the highest cosine similarity answer it, and a tie goes to the smaller id.

## Inside `global.memory`

It is a `dot-memory/0.1` file with these members.

| Member | What it holds |
| --- | --- |
| `snapshot_json` | the memories: a title, a text and a 12-character id for each |
| `rows_json` | each id with a SHA-256 hash of its text |
| `space_json` | the embedding layer: the vocabulary, the word weights and the basis |
| `vectors_f32le` | one unit vector per memory, as little-endian float32 numbers in base64 |
| `sha256` | a checksum for each layer, so anyone can tell if one byte changed |

The full specification of the format is [spec/CONTAINER.md](https://github.com/sensein/RelationshipKB/blob/6d7e6df/spec/CONTAINER.md) in this repository's history.

`python3 .github/memory.py embed "any text"` prints a text's vector in the same space, so a vector database loaded with `export --format jsonl` answers questions the way `search` does.

The README's numbers come from `global.memory` and `memories/`, and the bot refreshes them. Submissions counts the memory files, one per approved issue. The registry counts no people, because a memory sent through the relay has no account to count. The first submission, the six starting memories, came from the maintainers.

## What is in this repository

```text
memories/                      the accepted memory files, one per issue
global.memory                  the memory base, rebuilt from memories/
campuses.json                  the campus challenge: the campuses, and the campus of each memory that names one
index.html                     the web page, published at https://sensein.github.io/RelationshipKB/
.github/memory.py              the one script: check, intake, build, verify, search, export, embed, rules, stats, test
.github/ISSUE_TEMPLATE/        the Add memories form
.github/workflows/memory.yml   tests, checks each issue, adds approved memories, rebuilds global.memory
.github/workflows/paper.yml    builds the paper's PDF; on main it saves it in paper/
.github/workflows/pages.yml    tests the page against the bot, then publishes it
web/                           the page's checks and global.memory reader, the relay that opens issues for it, the tests, and two prompts
paper/                         the paper for the Journal of Open Source Software, and its PDF
```
