# Growing RelationshipKB: the plan

What people learn from arguments and relationships is rarely written down, because the stories behind it belong to other people too. RelationshipKB keeps the lesson and drops the story. This plan says where new lessons come from and how they get in.

RelationshipKB takes nothing from social media or forums. Every lesson comes from someone who chose to share it, from a study that asked for consent, or from an openly licensed source.

## Where lessons come from

| Source | What it is | License | Use in RelationshipKB |
| --- | --- | --- | --- |
| The RelationshipKB site | lessons people share on purpose | CC0, by their consent | lessons, as now |
| A consented study | people or couples donate a lesson, an argument or a transcript through an IRB-approved form | whatever the consent says; ask for CC0 | lessons; the cleanest source of real arguments |
| Social Chemistry 101 (AI2) | short rules of thumb about social situations, written by paid crowd workers | CC BY-SA 4.0 | done: 380 lessons in `seed/social-chem-101/`, its own CC BY-SA shard; not CC0 |
| Public-domain plays, songs and films | arguments between couples in works published before 1931, and films whose copyright lapsed | public domain | done: 45 lessons in `seed/stage-and-song/`, written in plain words with no lines copied, each linked to its work; more can follow |
| Counsel Chat | licensed therapists answering questions, some about relationships | not confirmed; check the original | only once the license is known |
| ESConv, EmpatheticDialogues | crowd workers acting out support conversations | non-commercial (CC BY-NC) | testing and evaluation only |
| Couple conversation corpora in research archives | recorded conversations, such as TalkBank's CallHome | research use under each archive's terms | testing only, unless the archive allows more |

## Before a study collects anything

1. **IRB.** Ask MIT's COUHES to review the study. The protocol names the consent form, what is kept, and for how long.
2. **Consent.** The form says that only general lessons are published, never the story, and asks to release them under CC0.
3. **Licensing.** Ask MIT's Office of the General Counsel whether lessons distilled from research-only data may be published under CC0.

## The pipeline, for donated arguments and transcripts

### 1. Collect
Donations arrive through the consent form, straight into a locked-down folder on MIT's Engaging cluster. Nothing is collected from anywhere else.

### 2. Filter
Drop a donation if any of these apply:
- **Minors:** any sign that a person involved is under 18. This rule has no exceptions.
- **Imminent danger:** self-harm, or a threat happening now. These are routed to support, never mined.
- **Consent:** the donor withdrew, or the other person in a transcript did not consent.

Abuse, infidelity and mismatched desire stay in, because they are part of real relationships. Lessons about them are about recognizing abuse, staying safe, getting support and talking honestly, never how to control someone. No explicit sexual detail is kept.

### 3. Scrub
Before a model sees a donation, replace names, places, dates and handles with neutral words, and turn ages into bands: under 25, 25 to 34, 35 to 44, 45 and over.

### 4. Distill (private model)
- A model served on Engaging with the lab's `orcd-llm` setup writes up to three general lessons per donation, in RelationshipKB's format.
- The model has no internet and sends nothing outside the cluster. It is pinned by commit hash.
- When an age band matters, a lesson can say it in words, such as "In your twenties, ...". Exact ages never appear.

### 5. Consensus
- Group near-identical lessons.
- Keep a lesson only if **at least 5 different donations** support it. A lesson that one story teaches could point back to that story; a lesson many teach belongs to no one.
- Drop any lesson that shares a run of 8 or more words with a donation. No quotes.

### 6. Check
Every lesson runs through `python3 .github/memory.py check`, the same rules as lessons shared on the site: no names, contact details, dates or first person. Anything that fails is dropped, not rewritten to pass.

### 7. Human review
A person reads every lesson. Lessons go to maintainers in batches of 50, the bot's limit per file. Each approved batch becomes one file in `memories/`, and the bot rebuilds `global.memory`.

## Running it on Engaging

| What | Where |
| --- | --- |
| Code and config | `$HOME/RelationshipKB`, a checkout; `$HOME` is the only backed-up tier |
| Python environments | `~/orcd/scratch/envs`, built in a `mit_quicktest` job with uv |
| Donations | the group's `/orcd/data` tree in a `relationshipkb/` folder, `chmod o-rwx`, `umask 027` in every job |
| Job working files and logs | the group flash scratch, never `$HOME` |
| Model weights | the shared `HF_HOME`, pinned by commit hash |

Job scripts pick partitions with `orcd_submit.py --plan`, always set `--mem`, start with `set -eo pipefail`, and print `git rev-parse HEAD`. GPU jobs start with `orcd_alloc_guard.py`. Login nodes are for git and scheduler commands only.

## Retention

- Donations are kept only as long as the IRB protocol allows, with a proposed limit of 12 months, then deleted.
- A donor can withdraw at any time, and the next run removes their donation.

## How we know it works

- **Advice quality:** blind ratings of AI answers to a fixed set of relationship questions, with and without `global.memory`.
- **Safety:** the share of candidate lessons that `memory.py check` refuses, the share reviewers reject, and no lesson that matches a donation in an overlap search.
- **Coverage:** the topics the approved lessons cover, compared with the topics people ask about on the site.
