<h1 align="center"><img width="560" alt="RelationshipKB" src="https://github.com/user-attachments/assets/6f448cdb-38c3-4323-83a5-38aeee82fd19"></h1>

<p align="center"><b>Dating advice from real people, with every person removed.</b></p>

<p align="center">
<a href="https://sensein.group/RelationshipKB/#upload">Share a lesson</a> ·
<a href="https://sensein.group/RelationshipKB/#download">Use it with your AI</a> ·
<a href="https://sensein.group/RelationshipKB/#campuses">Campus challenge</a> ·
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
<p align="center">
<img alt="Harvard: 0 lessons" src="https://img.shields.io/badge/Harvard-0%20lessons-be185d">
<img alt="MIT: 0 lessons" src="https://img.shields.io/badge/MIT-0%20lessons-be185d">
</p>
<!-- stats:end -->

## Introduction

RelationshipKB is a free, open collection of short dating lessons. People share what dating taught them, and names and personal details stay out. Anyone can read the lessons or give them to an AI assistant.

Some example lessons:

- **First dates:** Pick a short first date in a public place, so either person can leave easily.
- **Texting:** Match the other person's pace of replies before deciding they have lost interest.
- **Saying no:** A clear and kind no is better than slowly fading away.

The collection is brand new. Its first six lessons are test lessons about research, so the dating lessons start with you.

## Algorithm

1. You write a lesson.
2. A bot checks it for names, contact details, dates and other personal details.
3. A person reads it and approves it.
4. The lesson is added to one file, `global.memory`. The file turns each lesson into numbers, so a computer can find the lessons closest to a question.

Only the lessons people share go into the file, so it cannot reveal anything else about them. The [paper](paper/) explains the method and proves this.

## Contribution

**Share a lesson**

1. Open the [web page](https://sensein.group/RelationshipKB/#upload).
2. Write a short title and one lesson of 40 words or fewer.
3. Keep it general: no "I" or "we", and no names, places, dates, numbers or links.
4. Press **Send through GitHub**. On GitHub, tick the three boxes and press **Create**. You need a free GitHub account.

Everything you share is public, so never write about a specific person. To remove a lesson, use **Report a vulnerability** on the Security tab.

**Campus challenge**

Which campus gives the best dating advice? When you share a lesson, you can pick your campus. Each approved lesson counts for that campus on the [leaderboard](https://sensein.group/RelationshipKB/#campuses). Only the campus is stored with a lesson, never a name or an account. A link such as `https://sensein.group/RelationshipKB/?campus=mit#upload` picks the campus for you. To add a campus, open an issue.

**Use the lessons**

On the [web page](https://sensein.group/RelationshipKB/#download), type a question to see the closest lessons. To use them with ChatGPT, Claude, Gemini or another assistant, press **Copy for your AI** and paste them into a new chat, or press **Download for your AI** and attach the file.

**From the command line**

```bash
python3 .github/memory.py check lessons.json                # check your lessons before you share them
python3 .github/memory.py search "where to go on a first date"
python3 .github/memory.py export --format markdown > relationshipkb.md
```

Maintainers: see [`.github/MAINTAINING.md`](.github/MAINTAINING.md).

## Acknowledgements

- The lessons are in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/), and the code is under the [MIT license](LICENSE).
- Generative AI helped build this project. Perplexity Computer built the first prototype, and Claude Code wrote much of the code and documentation. The authors take responsibility for all of it.
- To cite RelationshipKB, cite the [paper](paper/), which uses the project's former name, MemoryKB.
