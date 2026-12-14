---
title: 'MemoryKB: an open-source relationship knowledge base'
tags:
  - Python
  - relationships
  - dating
  - de-identification
  - privacy
  - embeddings
authors:
  - name: Suliman Sharif
    affiliation: 1
  - name: Satrajit Ghosh
    affiliation: 1
affiliations:
  - name: Affiliations to be added before submission
    index: 1
date: 8 December 2026
bibliography: paper.bib
---

# Summary

People learn hard lessons about relationships: how to argue fairly, when to apologize, what to say on a first date. They sit in private chats and AI assistants' memories, next to the names of the people involved. MemoryKB is an open-source relationship knowledge base that pools the lessons and leaves out the people. Contributors write short lessons on its web page, *Secrets*, or in a GitHub issue. A bot checks them against rules that refuse common identifiers, first-person stories and text aimed at an AI, and a maintainer reads every lesson before approving it. The bot then rebuilds `global.memory`, one file in the open `dot-memory/0.1` format that holds the lessons, an embedding layer fitted on them alone, and a checksum for each layer. One Python script checks, builds, verifies and searches it; only building and verifying need numpy.

# Statement of need

Popular advice about relationships often rests on stereotypes. *Men Are from Mars, Women Are from Venus* [@gray1992mars] made famous the idea that the sexes love and argue as if from different planets, yet a reanalysis of sex differences across many psychological attributes found that men and women mostly do not form distinct groups [@carothers2013earth]. Much evidence about modern dating sits inside apps. Studies have asked why people use Tinder [@sumter2017tinder], how Bumble's software encodes gender [@bivens2018bumble], and, with a Hinge co-author, what predicts a match in hundreds of millions of candidate pairs [@levy2019polar]. The data behind them stay private, and what one person learned rarely reaches anyone else. Sharing raw stories is risky: they involve partners who never agreed, and a few ordinary attributes can single out a person [@sweeney2000simple]. The gist of an experience is what is worth sharing [@reyna1995fuzzy]. MemoryKB serves researchers of relationships and privacy, and anyone, or any AI assistant, wanting an open base of relationship lessons.

# State of the field

Advice books, forums and dating apps hold relationship knowledge, but none offers a public, pooled base in which every entry was checked for identifying details and every number can be recomputed from text anyone can read. De-identification rules such as HIPAA Safe Harbor list identifier types to remove [@cfr164514], and tools such as Presidio [@presidio] mask them, but none does so reliably in free text [@lison2021anonymisation]. Memory systems for AI assistants keep a private store for one user [@lewis2020retrieval; @packer2023memgpt; @chhikara2025mem0], and the learned embeddings they store can leak the text they encode [@morris2023text]. We built a registry with an embedding that anyone can recompute from the shared text alone.

# Software design

When an issue is opened or edited, a workflow checks the offered lessons with the default branch's script, which an issue cannot change, and replies with the result and a digest of the memories. When a maintainer adds the `approved` label, the workflow adds exactly the memories with that digest to `memories/` and rebuilds `global.memory`.

The embedding layer is latent semantic analysis [@deerwester1990indexing], fitted on the memories' text alone. For $n$ memories, keep at most the 4096 words found in the most memories, let $c_{ij}$ count word $j$ in memory $i$, and let $d_j$ count the memories that contain word $j$. Then
$$x_{ij} = c_{ij}\left(1 + \ln\frac{1+n}{1+d_j}\right), \qquad X = U\Sigma V^\top, \qquad z_i = \frac{B x_i}{\lVert B x_i \rVert},$$
where the rows of $B$ are the first $k \le \min(128, \operatorname{rank} X)$ right singular vectors, with no tie among singular values split at $k$, each signed so that its entry of largest magnitude is positive. A cue is embedded the same way, and memories are ranked by cosine similarity. A neural embedding would match meaning better, but its numbers would depend on training data outside the registry. Canonical JSON, float32 values and fixed signs make the build a fixed program; continuous integration builds twice and compares bytes. On another machine, `verify` accepts differences of at most one millionth, and rotations among tied directions.

The design gives one guarantee with a very simple proof. Let $P$ be a contributor's private memory, $S$ the memories they upload, $O$ everyone else's uploads, and $G = \mathrm{build}(S, O)$.

**Proposition.** For any fixed $O$, if $S(P) = S(P')$, then $G(P) = G(P')$.

*Proof.* $\mathrm{build}$ is a fixed program whose only input is the uploads, so $G(P) = \mathrm{build}(S(P), O) = \mathrm{build}(S(P'), O) = G(P')$. $\blacksquare$

So, given $O$, $P \to S \to G$ is a Markov chain, and $I(P;G \mid O) \le I(P;S \mid O)$ by the data-processing inequality [@cover2006elements]: the file, embedding layer included, reveals nothing about a private memory beyond the uploads. The proof does not make $S$ safe: that is the job of the check and the reviewer, and many safe memories from one person can still single them out together [@sweeney2002k]. Nor does it cover $O$: a partner who uploads lessons about the same relationship can reveal something about $P$ that never passed through $S$.

# Research impact statement

The registry gives research on relationships and privacy a reproducible public baseline, one file that a short script rebuilds byte for byte on the same numerical libraries, with the claims above covered by a self-test. A first trial, on an earlier version built for AI assistants' memories, shaped the design: its AI drafting step turned 378 records that one author exported from two assistants into 308 candidate lessons, and 191 survived near-copy merging and the automatic checks, yet its final review still rated their combined re-identification risk high. So the registry keeps a person in the loop and asks for a few general lessons, not a whole history.

# AI usage disclosure

Generative AI was used throughout. Perplexity Computer built and tested the first prototype and drafted its paper. Claude Code wrote the script, workflows and README, drafted the trial's lessons and ran its reviews, drafted this paper, and checked its references against publisher and project records. The authors set the design and its requirements, will state here how they checked this work, and take responsibility for all content.

# Acknowledgements

The authors will list funding sources here before submission.

# References
