# Lessons from plays, songs and films

45 relationship lessons drawn from plays, songs and films in the public domain in
the United States. Arguments, jealousy, apologies and breakups fill these works,
and they have been taught and performed for generations.

| Medium | Lessons | Works |
| --- | --- | --- |
| Plays | 26 | Shakespeare, Ibsen, Wilde, Chekhov, Shaw, Rostand, Glaspell, Molière, Euripides |
| Songs | 13 | blues and jazz standards from 1914 to 1930, the roots of R&B, and two traditional folk songs |
| Films | 6 | silent films from the 1920s, and later films whose copyright lapsed |

## How they were made

- **Only public-domain works.** In the US, works published before 1931 are in the public domain, and some later films are too because their copyright was never renewed. Modern R&B, plays and films are copyrighted, so they are not used.
- **Lessons, not quotes.** Each lesson is new, plain wording about what the story teaches. No lyrics, lines or scenes are copied. `sources.json` records the work each lesson comes from, a one-line note on the scene, and the lesson's themes.
- **The lesson passes every RelationshipKB rule** (`memory.py check`), so no names appear in the lesson itself.
- **Fiction is drama, not advice.** Plays reward grand gestures and some carry old norms. So each lesson is the modern takeaway from an argument, not the character's choice: the lesson from *Othello* is to ask before believing a rumor.

The lessons were drafted with Claude and need a maintainer's review, like every other lesson.

## License

The lessons are CC0, like the rest of RelationshipKB. The works they come from are in the public domain. See [LICENSE](LICENSE).

## Rebuild

From this folder:

    python3 -I tools/make.py
    python3 ../../.github/memory.py --root . check
    python3 ../../.github/memory.py --root . build
