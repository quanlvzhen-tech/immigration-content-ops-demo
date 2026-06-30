from __future__ import annotations

import re

from app.data import SAMPLE_SOURCES
from app.schemas import RegulationSource


class KnowledgeBase:
    def __init__(self, sources: list[RegulationSource]):
        self.sources = sources

    @classmethod
    def from_sample_sources(cls) -> "KnowledgeBase":
        return cls(SAMPLE_SOURCES)

    def search(self, query: str, limit: int = 3) -> list[RegulationSource]:
        query_terms = set(_tokenize(query))
        ranked = sorted(
            self.sources,
            key=lambda source: (_score_source(source, query_terms), source.published_at),
            reverse=True,
        )
        return [source for source in ranked if _score_source(source, query_terms) > 0][:limit] or ranked[:limit]


def _tokenize(text: str) -> list[str]:
    ascii_terms = re.findall(r"[A-Za-z0-9-]+", text.lower())
    zh_terms = [term for term in re.split(r"[\s,，。/、：:（）()]+", text) if term]
    return ascii_terms + zh_terms


def _score_source(source: RegulationSource, query_terms: set[str]) -> int:
    haystack = " ".join(
        [
            source.country,
            source.source_name,
            source.title,
            source.summary,
            " ".join(source.tags),
        ]
    ).lower()
    return sum(1 for term in query_terms if term.lower() in haystack)

