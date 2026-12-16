# Seed lessons: Social Chemistry 101

380 short dating and relationship lessons to start RelationshipKB with.
They come from crowd workers, not from anyone's private story.

## Where they come from

[Social Chemistry 101](https://github.com/mbforbes/social-chemistry-101)
is a public research dataset of about 290,000 "rules of thumb," such as
"It's good to talk things out with your partner." Paid crowd workers wrote
them, and other workers rated how many people would agree.

> Maxwell Forbes, Jena D. Hwang, Vered Shwartz, Maarten Sap and Yejin Choi.
> Social Chemistry 101: Learning to Reason about Social and Moral Norms.
> EMNLP 2020. https://arxiv.org/abs/2011.00620

## License

CC BY-SA 4.0, not CC0. Anyone may use, share and change these lessons,
including for commercial use, as long as they:

1. credit the dataset and its authors (the citation above), and
2. release anything made from these lessons under the same license.

That is why the seed lives in its own folder, with its own `global.memory`,
apart from the CC0 lessons in the top-level `memories/`. See [LICENSE](LICENSE).

## How they were picked

Only the rules of thumb themselves were used, never the situations they were
written about. A rule was kept only if:

- it is about dating, partners, marriage, breakups or exes;
- workers rated it as one that most people (75% or more) agree with, and did
  not flag it as unclear;
- it is not about family, children, school, work, sex or appearance, and does
  not use stereotypes about groups of people;
- it passes every RelationshipKB rule (`memory.py check`).

Near copies were then dropped, each lesson got a short title, and a person
read the list and removed odd, unkind, off-topic or misspelled ones
(`tools/drops.txt`). The lesson text is the worker's own words, lightly
cleaned.

## Rebuild

Download the dataset (CC BY-SA 4.0) into an empty folder:

    https://storage.googleapis.com/ai2-mosaic-public/projects/social-chemistry/data/social-chem-101.zip

Then, from this folder:

    python3 -I tools/select.py social-chem-101.v1.0.tsv cand.json
    python3 -I tools/refine.py cand.json picked.json 600
    python3 -I tools/final.py picked.json tools/drops.txt final.json

Split `final.json` into files of 50 under `memories/`, then:

    python3 ../../.github/memory.py --root . check
    python3 ../../.github/memory.py --root . build
    python3 ../../.github/memory.py --root . search "how do we stop fighting"

## Known limits

- These are norms that most American crowd workers agreed with around 2019
  and 2020. They are not therapy and not universal.
- Many are simple ("Be honest with your partner"). They are a starting point
  until real, de-identified lessons arrive.
