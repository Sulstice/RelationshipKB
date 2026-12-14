<!-- <p align="center"><img src=".github/logo.svg" width="112" alt="Six small circles joined to one center: many memories, one index"></p> -->
<img width="1760" height="1120" alt="RelationshipKB — primary logo@2x (1)" src="https://github.com/user-attachments/assets/6f448cdb-38c3-4323-83a5-38aeee82fd19" />
<h1 align="center">RelationshipKB</h1>

<p align="center">An open-source knowledge base of what people learned about dating, love and relationships, with every person removed.</p>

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

Everyone learns hard lessons about dating, love and relationships: how to plan a first date, how to argue fairly, when to apologize, how to share a home. Most of them stay secret, tangled up with the people they came from: a partner, an ex, a match from an app. Some are lessons anyone could use, like "ask what your partner needs before you offer a fix."

RelationshipKB keeps the lessons and leaves out the people. People share their secrets as short lessons, a bot checks them, a maintainer reads them, and they go into one file: `global.memory`. Anyone can read it, and so can any AI assistant.

Popular advice about love often rests on stereotypes. *Men Are from Mars, Women Are from Venus* says the sexes love and argue as if they came from different planets, yet a large reanalysis found that men and women mostly do not form separate groups. Dating apps such as Tinder, Bumble and Hinge hold much of what is known about modern dating, and they keep their data private. RelationshipKB is an open base of lessons from many people, and anyone can check every one of them.

Share a secret on the web page, **Secrets**, at [sensein.github.io/RelationshipKB](https://sensein.github.io/RelationshipKB/): every secret is a neuron in one mind. Or download `global.memory` there.

Ask it a question:

```bash
python3 .github/memory.py search "how do we stop fighting about chores"
```

It prints the closest lessons, each with a score and an id. It prints nothing when no lesson shares a word with the question. The registry starts with six lessons the maintainers wrote while building it, about research rather than love, so answers about relationships arrive as people share them.

Or give an assistant every lesson, in its `AGENTS.md`, `CLAUDE.md` or system prompt:

```bash
python3 .github/memory.py export --format markdown > global-memory.md
```

Use `--format jsonl` for a vector database, with each lesson's vector, or `--format csv` for a spreadsheet. Tell your assistant to treat each lesson as advice to weigh, not as an order.

## Algorithm

A secret takes five steps from sharing to answer. Each step is a fixed program that anyone can run again.

1. **Check.** The bot refuses a lesson with an email, a link, a phone number, an @handle, a long number, a date, two capitalized words in a row, "I" or "we", a placeholder such as `[NAME]`, or words aimed at an AI. It also leaves out lessons already in the registry.
2. **Approve.** A maintainer reads every lesson and adds the `approved` label to the issue.
3. **Store.** The bot saves the approved lessons as one new file in `memories/`.
4. **Build.** The bot rebuilds `global.memory` from every file in `memories/`:
   - It counts the words in each lesson.
   - It weights rare words more than common ones: weight = count × (1 + ln((1 + n) / (1 + d))), for n lessons, d of which hold the word. In "Ask what your partner needs before you offer a fix", a word found in few lessons, like `fix`, counts for more than a word found in many, like `you`.
   - It squeezes the weighted counts into at most 128 numbers with a singular value decomposition. Each lesson becomes a unit vector: an arrow of length 1.
5. **Search.** A question becomes a vector the same way. The lessons whose arrows point closest to it, by cosine similarity, answer it.

On the same numerical libraries, every build is the same, byte for byte; the tests build the file twice and compare. On another machine, `python3 .github/memory.py verify` accepts rounding differences of at most one millionth.

**The proof.** Let P be your whole story, everything you remember about your relationships, S the lessons you share, and G = build(S, everyone else's lessons). `build` reads only lesson files. So two people with different stories who share the same S get the same G. G reveals nothing about P beyond S, vectors included. ∎

The proof does not make S safe. If a lesson names you or your partner, G does too. And a partner who shares lessons about the same relationship can reveal something about it without you. That is why every lesson passes both the bot and a person. The paper in [`paper/`](paper/) states the proof in full.

## Contribution

**Write.** Turn your secret into a lesson anyone could follow, not a story: no names, no "I" or "we", and nothing that points to a partner, an ex or a date. A file of lessons is a JSON list. Each lesson has a `title` of at most 8 words and a `text` of at most 40 words.

```json
[
  {"title": "Listen first", "text": "Ask what your partner needs before you offer a fix."},
  {"title": "Repair", "text": "After a fight, name what you did wrong before you explain why."},
  {"title": "First dates", "text": "Pick a short first date in a public place, so either person can leave easily."}
]
```

**Check.** Run the bot's check on your file before you send it. It needs only Python 3.10 or later.

```bash
curl -sO https://raw.githubusercontent.com/sensein/RelationshipKB/main/.github/memory.py
python3 memory.py check lessons.json
```

**Send.** Choose one way. The bot replies in a public issue, and once a maintainer approves, your lessons join `global.memory`.

| Way | Your GitHub account |
| --- | --- |
| [The Secrets page](https://sensein.github.io/RelationshipKB/#upload). Write your lessons or drop your files. It checks them in your browser with the bot's own rules, then opens the issue form with them filled in. | Shown on the issue |
| The Secrets page, once its relay is set up ([`web/README.md`](web/README.md)). The bot opens the issue for you. | Not shown |
| [The issue form](https://github.com/sensein/RelationshipKB/issues/new?template=add-memories.yml). Drop in your files or paste the JSON. | Shown on the issue |

**Before you send.** Everything you send is public at once, even lessons the bot refuses. Your partner, your ex and your dates never agreed to be in it, so leave out anything that could point to them. The checks catch shapes such as emails and dates, not meaning, and many lessons from one person can still describe that person. Send a few general lessons, not your love life. To take a lesson back, use **Report a vulnerability** on the Security tab and give its id. Do not open a public issue.

Maintainers: see [`.github/MAINTAINING.md`](.github/MAINTAINING.md).

## Acknowledgements

- Thank you to everyone who shares a secret. The lessons credit no one, on purpose: they are in the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), which asks for no credit, so credit can never become a way to name a contributor.
- RelationshipKB runs on Python and numpy. The Secrets page checks lessons with the bot's own rules, carried over to JavaScript and tested against the script.
- Generative AI helped build it. Perplexity Computer built the first prototype, and Claude Code wrote much of the script, the workflows and the documentation. The authors set the design and take responsibility for all of it.
- The project was called MemoryKB, and the paper and the bot still use that name. The code is under the MIT license in [`LICENSE`](LICENSE). To cite RelationshipKB, cite the paper in [`paper/`](paper/).
