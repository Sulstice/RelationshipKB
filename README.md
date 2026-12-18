<h1 align="center"><img width="560" alt="RelationshipKB" src="https://github.com/user-attachments/assets/6f448cdb-38c3-4323-83a5-38aeee82fd19"></h1>

<p align="center"><b>What people learn from relationships, with every person removed.</b></p>

<p align="center">
<a href="https://sensein.group/RelationshipKB/#download">Ask what to say</a> ·
<a href="https://sensein.group/RelationshipKB/#memories">Every lesson</a> ·
<a href="https://sensein.group/RelationshipKB/#upload">Share a lesson</a> ·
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

Most of what people learn about getting along stays private. It comes from arguments, breakups, apologies and repairs, and it rarely gets passed on, because the stories behind it belong to other people too. Yet that knowledge is exactly what helps in the next hard conversation, and it is what many people say is missing for their generation.

RelationshipKB keeps the lesson and drops the story. It is a free, open collection of short relationship lessons, with no names or personal details, that anyone can read, ask or give to an AI assistant.

Some example lessons:

- **After an argument:** Talk with your partner instead of staying angry.
- **Honesty:** Be honest with your partner, and apologize when you get it wrong.
- **Breaking up:** A clear and kind no is better than slowly fading away.

## Try it

- **[Ask](https://sensein.group/RelationshipKB/#download):** describe the moment you are in, such as "we keep arguing about plans," and a chat window answers with the lessons that fit. It runs in your browser, so nothing you type is sent anywhere. **Copy this for your AI** turns the answer into a prompt that asks your AI for a few things you could say.
- **[Memories](https://sensein.group/RelationshipKB/#memories):** read every lesson, filter them, and see where each one came from.

## Where the lessons come from

| Source | What it is | License | Where |
| --- | --- | --- | --- |
| People who share them here | lessons written on the web page, checked by the bot and approved by a person | CC0 | [`memories/`](memories/), built into [`global.memory`](global.memory) |
| [Social Chemistry 101](https://github.com/mbforbes/social-chemistry-101) | 380 rules of thumb about dating and partners, written by paid crowd workers for a public research dataset (Forbes et al., EMNLP 2020) | CC BY-SA 4.0 | [`seed/social-chem-101/`](seed/social-chem-101/), with its own `global.memory` |

The seed is a starting point until more people share their own lessons. It stays in its own folder because its license asks for credit and the same license on anything made from it. The first six lessons in `memories/` are test lessons about research. RelationshipKB collects nothing from social media or forums, and never copies anyone's story. [`pipeline/PLAN.md`](pipeline/PLAN.md) says how more lessons will be added.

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

On the [web page](https://sensein.group/RelationshipKB/#download), describe your situation in the chat to see the closest lessons. To use them with ChatGPT, Claude, Gemini or another assistant, press **Copy for your AI** and paste them into a new chat, or press **Download for your AI** and attach the file.

**From the command line**

```bash
python3 .github/memory.py check lessons.json                # check your lessons before you share them
python3 .github/memory.py search "where to go on a first date"
python3 .github/memory.py export --format markdown > relationshipkb.md
```

Maintainers: see [`.github/MAINTAINING.md`](.github/MAINTAINING.md).

## Acknowledgements

- The lessons people share are in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/), and the code is under the [MIT license](LICENSE). The seed lessons in `seed/social-chem-101/` are adapted from Social Chemistry 101 by Maxwell Forbes, Jena D. Hwang, Vered Shwartz, Maarten Sap and Yejin Choi, under [CC BY-SA 4.0](seed/social-chem-101/LICENSE).
- Generative AI helped build this project. Perplexity Computer built the first prototype, and Claude Code wrote much of the code and documentation. The authors take responsibility for all of it.
- To cite RelationshipKB, cite the [paper](paper/), which uses the project's former name, MemoryKB.
