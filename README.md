<p align="center"><img width="560" alt="RelationshipKB logo" src="https://github.com/user-attachments/assets/6f448cdb-38c3-4323-83a5-38aeee82fd19"></p>

<h1 align="center">RelationshipKB</h1>

<p align="center"><b>Dating advice from real people, with every person removed.</b></p>

<p align="center">
<a href="https://sensein.github.io/RelationshipKB/#upload">Share a lesson</a> ·
<a href="https://sensein.github.io/RelationshipKB/#download">Download for your AI</a> ·
<a href="#algorithm">How it works</a>
</p>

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

Everyone who dates learns things the hard way: what to put in a profile, where to go on a first date, how fast to text back, how to say no. Those lessons usually stay private, mixed up with the people they came from.

RelationshipKB keeps the lessons and leaves out the people. Anyone can share what dating taught them as a short lesson, like these:

> **First dates.** Pick a short first date in a public place, so either person can leave easily.
>
> **Texting.** Match the other person's pace of replies before deciding they have lost interest.
>
> **Saying no.** A clear and kind no is better than slowly fading away.

A bot checks every lesson, a person reads it, and it joins one open file, `global.memory`, that anyone can read and any AI assistant can use.

**Why open?** Dating advice often rests on stereotypes, like *Men Are from Mars, Women Are from Venus*, yet a large study found that men and women mostly do not fall into separate groups. Dating apps such as Tinder, Bumble and Hinge know a lot about modern dating, but they keep their data private. Here, every lesson is public and every number can be checked.

**Use it with your AI.** On the [web page](https://sensein.github.io/RelationshipKB/#download), press **Download for your AI** and attach the file to ChatGPT, Claude, Gemini or another assistant. Or from a copy of this repository:

```bash
python3 .github/memory.py export --format markdown > relationshipkb.md     # every lesson, for an AI
python3 .github/memory.py search "where to go on a first date"           # the closest lessons
```

The file tells your AI to treat each lesson as advice to weigh, never as a fact about a person. The registry starts with six lessons the maintainers wrote while building it, which are about research, not dating. Dating lessons appear as people share them.

## Algorithm

A lesson takes five steps, and each one is a fixed program that anyone can run again.

1. **Check.** The bot refuses emails, links, phone numbers, @handles, long numbers, dates, two capitalized words in a row, "I" or "we", placeholders such as `[NAME]`, and words aimed at an AI. It leaves out lessons already shared.
2. **Approve.** A maintainer reads every lesson and adds the `approved` label.
3. **Store.** The bot saves the approved lessons in `memories/`.
4. **Build.** The bot rebuilds `global.memory`. It counts the words in each lesson, weights rare words more than common ones, weight = count × (1 + ln((1 + n) / (1 + d))) for n lessons, d of which hold the word, and squeezes the counts into at most 128 numbers with a singular value decomposition. Each lesson becomes an arrow of length 1.
5. **Search.** A question becomes an arrow the same way, and the lessons that point closest to it answer.

Every build on the same libraries is identical, byte for byte, and `python3 .github/memory.py verify` checks a copy on any machine.

**The privacy proof.** `build` reads only the lessons people share. So two people with different dating lives who share the same lessons produce the same file: it reveals nothing about you beyond what you shared. The proof does not make a lesson safe. If a lesson points to you or someone you dated, the file does too, which is why a bot and a person check every one. The paper in [`paper/`](paper/) gives the full proof.

## Contribution

**Write** one thing dating taught you, as advice anyone could follow:

- a `title` of at most 8 words and a `text` of at most 40 words;
- no "I" or "we", and no story;
- no names, places, dates, numbers, links or handles;
- nothing that could point to a match, a date or an ex.

**Send** it the easy way, on the [web page](https://sensein.github.io/RelationshipKB/#upload). It checks your lessons in the browser with the bot's own rules, then opens a GitHub issue with them filled in. Or paste a JSON list into the [issue form](https://github.com/sensein/RelationshipKB/issues/new?template=add-memories.yml):

```json
[
  {"title": "Profiles", "text": "Show what a normal weekend looks like, not only the best day of the year."},
  {"title": "Listen first", "text": "Ask what your partner needs before you offer a fix."}
]
```

To check a file yourself first, with Python 3.10 or later:

```bash
curl -sO https://raw.githubusercontent.com/sensein/RelationshipKB/main/.github/memory.py
python3 memory.py check lessons.json
```

The bot answers on the issue, and once a maintainer approves, your lessons join `global.memory`.

**Before you send.** Everything you send is public at once, including your GitHub account on the issue. The people you dated never agreed to be in it, and the checks catch shapes such as emails, not meaning. Share a few general lessons, not your dating history. To take a lesson back, use **Report a vulnerability** on the Security tab and give its id; do not open a public issue.

Maintainers: see [`.github/MAINTAINING.md`](.github/MAINTAINING.md). To share without a GitHub account, a maintainer can set up the relay in [`web/README.md`](web/README.md).

## Acknowledgements

- Thank you to everyone who shares a lesson. Lessons credit no one, on purpose: they are in the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), so credit can never become a way to name someone.
- RelationshipKB runs on Python and numpy, and the web page checks lessons with the bot's own rules, tested against the script.
- Generative AI helped build it: Perplexity Computer built the first prototype, and Claude Code wrote much of the code and documentation. The authors set the design and take responsibility for all of it.
- The code is under the [MIT license](LICENSE). To cite RelationshipKB, cite the paper in [`paper/`](paper/), which uses the project's former name, MemoryKB.
