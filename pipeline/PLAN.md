# Learning from relationship arguments: the plan

RelationshipKB learns from many relationship arguments and passes on only what they teach. Nobody in them is named or traceable. This plan takes public relationship discussions from Reddit, distills them on MIT's Engaging cluster with a private model, and adds the lessons to `global.memory`.

Only the de-identified `global.memory`, and the lesson files it is built from, ever leave the cluster.

## What goes in, what comes out

| Stage | Where | What it holds | Who can see it |
| --- | --- | --- | --- |
| Raw threads | Engaging, group data tree, locked down | posts and comments as collected | the project team on the cluster only |
| Filtered threads | Engaging, group scratch | threads that pass the filters, with names and handles scrubbed | the project team on the cluster only |
| Candidate lessons | Engaging, group scratch | short general lessons, each linked to the hashed ids of the threads behind it | the project team on the cluster only |
| Approved lessons | the repository, `memories/` | `{title, text}` and nothing else | everyone |
| `global.memory` | the repository and the web page | the approved lessons, plus their index | everyone |

No username, post id, link, subreddit name, date or quote reaches the repository.

## Where the arguments come from

RelationshipKB's lessons are CC0, so a source's license decides whether its lessons can go in, or only help with testing.

| Source | What it is | License | Use in RelationshipKB |
| --- | --- | --- | --- |
| The RelationshipKB site | lessons people share on purpose | CC0, by their consent | lessons, as now |
| A consented study | people or couples donate an argument, or a transcript, through an IRB-approved form | whatever the consent says; ask for CC0 | lessons; the cleanest source of real arguments |
| Social Chemistry 101 (AI2) | about 300,000 short "rules of thumb" about everyday social situations, many drawn from Reddit | CC BY-SA 4.0, per its README | done: 380 lessons in `seed/social-chem-101/`, its own CC BY-SA shard; not CC0 |
| Scruples (AI2) | about 32,000 real AITA anecdotes with community verdicts | not confirmed; check the repository | only once the license is known |
| Counsel Chat | licensed therapists answering people's questions, relationships among them | repackaged copies say MIT or RAIL; check the original | only once the license is known |
| ESConv, EmpatheticDialogues | crowdworkers acting out support conversations | non-commercial (CC BY-NC) | testing and evaluation only |
| Reddit, through Reddit for Researchers or its Data API | real threads, as planned below | Reddit's terms | only with Reddit's written permission |
| Therapy transcript collections in university libraries | real sessions, some with couples | the library's license, usually no redistribution | ask MIT Libraries; at most a guide, not lessons |

## Before any collection

These come first, because they decide what we may collect and keep.

1. **IRB.** Ask MIT's COUHES for a determination. Public posts are often exempt, but the board decides, and the protocol should name the filters and the retention period below.
2. **Reddit's terms.** Reddit requires an approved OAuth app for its Data API, and reportedly prohibits using its content to train AI models without permission. That ban reportedly covers non-commercial use too. Two routes:
   - **Data API, non-commercial research:** one OAuth app, about 100 requests a minute. Ask Reddit to confirm in writing that distilling paraphrased lessons is allowed.
   - **Reddit for Researchers:** Reddit's program for bulk academic access, run with OpenMined.

   Either way, we collect through Reddit's API, not by scraping pages, and we use one app without multiplying it. Old archive dumps exist, but their terms are unclear, so we don't use them without a legal answer.
3. **Licensing.** Lessons in RelationshipKB are CC0. A distilled lesson is new, general wording, never a quote, but ask MIT's Office of the General Counsel whether that is enough to publish it under CC0.

## The pipeline

### 1. Collect (CPU job)
- Read `subreddits.yaml` and collect only entries marked `use`.
- For each subreddit, read the top and controversial listings over several time windows, because one listing stops at about 1,000 posts. For each post, read the top comments.
- At 100 requests a minute, about 5,000 threads with comments take an hour. Twenty subreddits at 1,000 threads each take about four hours.
- The job saves its place after every subreddit, so a requeue continues where it stopped.
- The Reddit app's keys live in a file only you can read on the cluster, such as `~/.config/relationshipkb/reddit.env` with mode 600. They are never in git.

### 2. Filter (CPU job)
Drop a thread if any of these apply:
- **Minors:** an age under 18 in the post, such as "(16F)", or any sign a person involved is a minor. This rule has no exceptions.
- **Imminent danger:** self-harm, or a threat happening now. These are routed out, never mined.
- **Other:** deleted or removed posts, non-English posts, posts with no advice comments, and AITA posts not about a romantic relationship.

Abuse, infidelity and mismatched desire stay in, because they are part of real relationships. The model writes lessons about recognizing abuse, staying safe, getting support and talking honestly. It never writes how-tos for controlling someone. No explicit sexual detail is kept.

### 3. Scrub (CPU job)
Before the model sees a thread, replace usernames, links, names, places and dates with neutral words. Turn ages into age bands: under 25, 25 to 34, 35 to 44, 45 and over. "28F" becomes "a woman, 25 to 34". The model runs privately on the cluster, so this mainly makes sure nothing personal can be copied into a lesson.

### 4. Distill (GPU array, private model)
- For each thread, a model served on Engaging with the lab's `orcd-llm` setup writes up to three general lessons in RelationshipKB's format.
- It learns from the advice that people upvoted, not from the original story.
- The model gets no internet and sends nothing outside the cluster. Pin the model by commit hash, as the lab's conventions say.
- When an age band matters to the advice, the lesson can say it in words, such as "In your twenties, ..." or "After forty, ...". Exact ages never appear.
- Output: JSON lines of `{title, text, age_band, thread_hash}`. The thread hash is a salted hash, used only to count support. It stays on the cluster.

### 5. Consensus and de-duplication (CPU job)
- Group near-identical lessons.
- Keep a lesson only if **at least 5 different threads** support it, within the same age band when the lesson names one. A lesson that only one story teaches could point back to that story. A lesson many arguments teach belongs to no one.
- Write one plain wording per group.
- Drop any lesson that shares a run of 8 or more words with any thread it came from. This means no quotes.

### 6. Check (CPU job)
- Run every lesson through `python3 .github/memory.py check`, the same rules people's own submissions pass: no names, contact details, dates or first person.
- Drop anything that fails. Don't rewrite it to pass.

### 7. Human review
- The site promises that a person reads every lesson. The pipeline keeps that promise.
- Lessons go to maintainers in batches of 50, the bot's limit per file.
- A maintainer approves each batch, which becomes one file in `memories/`, and the bot rebuilds `global.memory`.

### 8. Size
- One `global.memory` holds about 500 lessons today.
- The pipeline ranks groups by how many threads support them and offers the strongest first.
- If the collection outgrows one file, splitting `global.memory` by topic is a later change to the build.

## Running it on Engaging

Engaging's conventions, from the lab's ORCD guide:

| What | Where |
| --- | --- |
| Code and config | `$HOME/RelationshipKB`, a checkout; `$HOME` is the only backed-up tier |
| Python environments | `~/orcd/scratch/envs`, built in a `mit_quicktest` job with uv |
| Raw and filtered data | the group's `/orcd/data` tree in a `relationshipkb/` folder, `chmod o-rwx`, `umask 027` in every job |
| Job working files and logs | the group flash scratch, `/orcd/scratch/bcs/<NNN>/<user>/relationshipkb`, never `$HOME` |
| Model weights | the shared `HF_HOME`, pinned by commit hash |

Rules for the job scripts:
- Pick partitions with `orcd_submit.py --plan`; never hardcode one or pass `--qos`.
- Always set `--mem`. Start each script with `set -eo pipefail`, and print `git rev-parse HEAD` so each run records its code.
- GPU jobs start with the allocation guard, `orcd_alloc_guard.py`.
- Login nodes are for git and scheduler commands only. Everything else runs in a job.
- **Internet from compute nodes:** check this first with a one-minute test job that calls Reddit's API. If compute nodes can't reach it, run collection on the data-transfer partition, `mit_data_transfer`.

Planned job scripts, to be written next:

| Script | Shape |
| --- | --- |
| `jobs/collect.sbatch` | 1 CPU, 4 GB, up to 12 hours, resumable |
| `jobs/filter_scrub.sbatch` | CPU array over shards |
| `jobs/distill.sbatch` | GPU array over shards; the model server and the GPU type chosen with `--plan` |
| `jobs/consolidate.sbatch` | 1 CPU: consensus, de-duplication, overlap check, `memory.py check`, then batches of 50 |

## Retention

- Raw threads are kept only as long as the IRB protocol allows, with a proposed limit of 12 months, then deleted.
- If a post is deleted on Reddit, the next run removes it from the raw store too.
- Thread hashes use a secret salt, so nobody outside can link a lesson to a post.

## How we know it works

- **Advice quality:** blind ratings of AI answers to a fixed set of dating and conflict questions, with and without `global.memory`. This is the headline measure.
- **Safety:**
  - share of candidate lessons that `memory.py check` refuses;
  - share that reviewers reject;
  - no lesson that matches a source thread in an overlap search.
- **Coverage:** the topics the approved lessons cover, compared with the topics in the threads.

## Later: transcripts

Recorded conversations from real couples teach more than posts, but they need consent from both people and their own IRB protocol. They would go through the same steps from step 3 on.

## Message for the site and the flyer

Proposed wording, to use once the pipeline runs:
- **Headline:** "Every couple argues. Learn from thousands of them."
- **Line:** "RelationshipKB distills what many real relationship arguments teach, with every person removed, and shares it openly so people and AI can learn from it."
- **Where lessons come from:** "People who share them here, and public relationship discussions, rewritten so no post or person can be traced. A person reads every lesson."

Until the pipeline runs, the site and flyer keep saying that lessons come from people who share them.
