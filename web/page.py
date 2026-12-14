"""What the MemoryKB web page calls in the browser, through Pyodide. The page writes memory.py, this file and
global.memory into one folder of Pyodide's file system, imports this file, and calls these functions. Every answer
is a string, most of them JSON, so the page needs no Python objects. Nothing here touches the network."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

import memory

G = Path(__file__).resolve().parent / "global.memory"
_registry: dict | None = None


def registry() -> dict:
    """global.memory, loaded and checked once."""
    global _registry
    if _registry is None:
        _registry = memory.load(G)
    return _registry


def check(memories_json: str) -> str:
    """The bot's answer to memories the person wrote, given as the JSON the relay will send:
    {"ok": bool, "memories": [...], "errors": [...], "warnings": [...], "repeats": int}."""
    return json.dumps(memory.preview(registry(), memories_json))


def search(cue: str, limit: int = 5) -> str:
    """The memories closest to a cue: [{"score", "id", "title", "text"}], best first."""
    return json.dumps([{"score": round(score, 6), "id": r["id"], "title": r["title"], "text": r["text"]}
                       for score, r in memory.search(registry(), cue, int(limit))])


def embed(text: str) -> str:
    """The unit vector of any text in the embedding layer, as search makes it: [] if no word is known."""
    return json.dumps(memory.unit(registry(), text))


def words(text: str) -> str:
    """What the index reads in a text: each word once, with how often it appears and whether the index knows it."""
    known = registry()["column"]
    return json.dumps([{"word": w, "count": n, "known": w in known} for w, n in sorted(Counter(memory.tokenize(text)).items())])


def export(fmt: str = "markdown") -> str:
    """Every memory as Markdown, JSON Lines with vectors, or CSV, exactly as `memory.py export` writes them."""
    return memory.export(registry(), fmt)
