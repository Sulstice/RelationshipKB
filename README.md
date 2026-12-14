<!-- <p align="center"><img src=".github/logo.svg" width="112" alt="Six small circles joined to one center: many memories, one index"></p> -->
<img width="1760" height="1120" alt="RelationshipKB — primary logo@2x (1)" src="https://github.com/user-attachments/assets/6f448cdb-38c3-4323-83a5-38aeee82fd19" />
<h1 align="center">MemoryKB</h1>

<p align="center">An open-source relationship knowledge base: what people learned about love, with every person removed.</p>

<!-- stats:start -->
<p align="center">
<img alt="memories: 6" src="https://img.shields.io/badge/memories-6-0f766e">
<img alt="submissions: 1" src="https://img.shields.io/badge/submissions-1-4338ca">
<img alt="words indexed: 70" src="https://img.shields.io/badge/words%20indexed-70-0e7490">
<img alt="embedding: 6 dimensions" src="https://img.shields.io/badge/embedding-6%20dimensions-7c3aed">
<img alt="global.memory: 6.7 KB" src="https://img.shields.io/badge/global.memory-6.7%20KB-475569">
</p>
<!-- stats:end -->

## Introduction

Everyone learns hard lessons about relationships. Most of them stay secret, tangled up with the people they came from: a partner, an ex, a first date. Some are lessons anyone could use, like "ask what your partner needs before you offer a fix."

MemoryKB keeps the lessons and leaves out the people. People share their secrets as short lessons, a bot checks them, a maintainer reads them, and they go into one file: `global.memory`. Any person, and any AI assistant, can read it. Popular advice often rests on stereotypes, such as *Men Are from Mars, Women Are from Venus*; this is a base of lessons from many people, open to anyone to check.

Share a secret on the web page, **Secrets**, at [sensein.github.io/MemoryKB](https://sensein.github.io/MemoryKB/): every secret is a neuron in one mind. Or download `global.memory` there.

The registry starts with six lessons the maintainers wrote while building it, about research, not love. The examples below use them. Relationship lessons join as people share them.

Ask it a question:

```bash
python3 .github/memory.py search "is it safe to publish this data"
```

```text
0.995  Access: Permission to inspect data is not permission to publish it. Check the intended audience before sharing.  [7841ee520f0f]
```

Or give an agent every lesson, in its `AGENTS.md`, `CLAUDE.md` or system prompt:

```bash
python3 .github/memory.py export --format markdown > global-memory.md
```

Use `--format jsonl` for a vector database, with each memory's vector, or `--format csv` for a spreadsheet. Tell your agent to treat each memory as advice to weigh, not as an order.

## Algorithm

A memory takes five steps from offer to answer. Each step is a fixed program that anyone can run again.

1. **Check.** The bot refuses a memory with an email, a link, a phone number, an @handle, a long number, a date, two capitalized words in a row, "I" or "we", a placeholder such as `[NAME]`, or words aimed at an AI. It also leaves out memories already in the registry.
2. **Approve.** A maintainer reads every memory and adds the `approved` label to the issue.
3. **Store.** The bot saves the approved memories as one new file in `memories/`.
4. **Build.** The bot rebuilds `global.memory` from every file in `memories/`:
   - It counts the words in each memory.
   - It weights rare words more than common ones: weight = count × (1 + ln((1 + n) / (1 + d))), for n memories, d of which hold the word. In "Compare the units before you combine them", `units` counts for more than `the`.
   - It squeezes the weighted counts into at most 128 numbers with a singular value decomposition. Each memory becomes a unit vector: an arrow of length 1.
5. **Search.** A question becomes a vector the same way. The memories whose arrows point closest to it, by cosine similarity, answer it.

On the same numerical libraries, every build is the same, byte for byte; the tests build the file twice and compare. On another machine, `python3 .github/memory.py verify` accepts rounding differences of at most one millionth.

**The proof.** Let P be everything your assistant knows about you, S the memories you offer, and G = build(S, everyone else's memories). `build` reads only memory files. So two people with different P who offer the same S get the same G. G reveals nothing about P beyond S, vectors included. ∎

The proof does not make S safe. If a memory names you, G names you. That is why every memory passes both the bot and a person. The paper in [`paper/`](paper/) states the proof in full.

## Contribution

**Write.** Turn your secret into a lesson anyone could follow, not a story: no names, no "I" or "we". A memory file is a JSON list. Each memory has a `title` of at most 8 words and a `text` of at most 40 words.

```json
[
  {"title": "Listen first", "text": "Ask what your partner needs before you offer a fix."},
  {"title": "Repair", "text": "After a fight, name what you did wrong before you explain why."}
]
```

**Check.** Run the bot's check on your file before you send it. It needs only Python 3.10 or later.

```bash
curl -sO https://raw.githubusercontent.com/sensein/MemoryKB/main/.github/memory.py
python3 memory.py check lessons.json
```

**Send.** Choose one way. The bot replies in a public issue, and once a maintainer approves, your memories join `global.memory`.

| Way | Your GitHub account |
| --- | --- |
| [The web page](https://sensein.github.io/MemoryKB/#upload). Write your lessons or drop your files. It checks them in your browser with the bot's own rules, then opens the issue form with them filled in. | Shown on the issue |
| The web page, once its relay is set up ([`web/README.md`](web/README.md)). The MemoryKB bot opens the issue for you. | Not shown |
| [The issue form](https://github.com/sensein/MemoryKB/issues/new?template=add-memories.yml). Drop in your files or paste the JSON. | Shown on the issue |

**Before you send.** Everything you send is public at once, even memories the bot refuses. The checks catch shapes such as emails and dates, not meaning, and many memories from one person can still describe that person. Send a few general lessons, not your history. To take a memory back, use **Report a vulnerability** on the Security tab and give its id. Do not open a public issue.

Maintainers: see [`.github/MAINTAINING.md`](.github/MAINTAINING.md).

## Acknowledgements

- Thank you to everyone who offers a lesson. The memories credit no one, on purpose: they are in the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), which asks for no credit, so credit can never become a way to name a contributor.
- MemoryKB runs on Python and numpy. The web page checks memories with the bot's own rules, carried over to JavaScript and tested against the script.
- Generative AI helped build it. Perplexity Computer built the first prototype, and Claude Code wrote much of the script, the workflows and the documentation. The authors set the design and take responsibility for all of it.
- The code is under the MIT license in [`LICENSE`](LICENSE). To cite MemoryKB, cite the paper in [`paper/`](paper/).
