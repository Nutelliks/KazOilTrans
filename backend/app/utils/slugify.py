"""Slug helpers (ASCII slugs for Cyrillic titles, uniqueness handling)."""

from __future__ import annotations

import re
import unicodedata
from typing import Callable, Iterable

_TRANSLIT_MAP = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
    "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "",
    "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya", "ә": "a", "ғ": "g",
    "қ": "k", "ң": "n", "ө": "o", "ұ": "u", "ү": "u", "һ": "h", "і": "i",
}

_SEPARATORS = re.compile(r"[^a-zA-Z0-9]+")


def transliterate(text: str) -> str:
    """Convert Cyrillic text to a latin approximation (Kazakh + Russian)."""
    result = []
    for char in text.lower():
        if char in _TRANSLIT_MAP:
            result.append(_TRANSLIT_MAP[char])
        else:
            result.append(char)
    return unicodedata.normalize("NFKD", "".join(result))


def slugify(text: str, max_length: int = 200) -> str:
    """Build a URL safe ASCII slug out of arbitrary text."""
    ascii_text = transliterate(text or "")
    ascii_text = _SEPARATORS.sub("-", ascii_text).strip("-")
    slug = ascii_text[:max_length].strip("-")
    return slug or "item"


def unique_slug(
    base: str,
    exists: Callable[[str], bool],
    max_length: int = 200,
    suffix: str = "-{n}",
) -> str:
    """Return ``base`` slug, appending ``-2``, ``-3`` ... until it is free."""
    candidate = slugify(base, max_length=max_length)
    if not exists(candidate):
        return candidate
    index = 2
    while True:
        suffix_text = suffix.format(n=index)
        trimmed = candidate[: max_length - len(suffix_text)].strip("-")
        candidate = f"{trimmed}{suffix_text}"
        if not exists(candidate):
            return candidate
        index += 1


def unique_slug_from_list(base: str, existing: Iterable[str], max_length: int = 200) -> str:
    """Variant of :func:`unique_slug` working on an in-memory collection."""
    taken = {item for item in existing}

    def _exists(candidate: str) -> bool:
        return candidate in taken

    return unique_slug(base, _exists, max_length=max_length)


__all__ = ["slugify", "unique_slug", "unique_slug_from_list", "transliterate"]
