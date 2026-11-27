"""Score OCR output for Qiṣaṣ story 1 against the transcription (data/sources; AI-made, unverified).

Usage: python score.py [--corrections GT_CORRECTIONS_JSON] BOOK_JSON OUT_JSON SYSTEM_DIR [...]
Each SYSTEM_DIR holds page-NN.txt (PDF page numbers; printed page = PDF page + PAGE_OFFSET).

Two views:
- page level: the whole page text against the page's sentences joined (includes titles, page
  numbers dropped, headers and Qur'anic quotations): CER / WER.
- sentence level: each ground-truth sentence is located in its page(s) by fuzzy alignment and
  compared with the window found there: exact-match rates, CER / WER, and harakat precision and
  recall on sentences whose letters match exactly.
Levels: "full" (harakat and punctuation kept) and "letters" (harakat, tatweel, punctuation and
digits dropped: only Arabic letters and spaces).
"""

import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

from rapidfuzz.distance import Levenshtein
from rapidfuzz.fuzz import partial_ratio_alignment

PAGE_OFFSET = 2
HARAKAT = re.compile(r"[ً-ٰٟ]")
BIDI = re.compile(r"[​-‏‪-‮⁦-⁩﻿]")
TAG = re.compile(r"<br\s*/?>|</?(?:h\d|p|div|li|ul|ol|tr|td|table)\b[^>]*>", re.I)
INLINE = re.compile(r"</?[a-z][^>]*>|^#+\s*|\*\*", re.I | re.M)
NON_LETTER = re.compile(r"[^ء-غف-يٱ-ۓ\s]")


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s)
    s = BIDI.sub("", s).replace("ـ", "")
    return re.sub(r"\s+", " ", s).strip()


def letters(s: str) -> str:
    s = NON_LETTER.sub(" ", HARAKAT.sub("", norm(s)))
    return re.sub(r"\s+", " ", s).strip()


def clean_page(raw: str) -> str:
    # block tags end a line; inline tags (<b>, <i>, <u>) vanish without a space
    raw = TAG.sub("\n", raw)
    lines = [INLINE.sub("", ln) for ln in raw.splitlines()]
    lines = [ln for ln in lines if not re.fullmatch(r"\s*[\d٠-٩]+\s*", ln)]
    return norm(" ".join(lines))


def printed_pages(ref: str) -> list[int]:
    m = re.search(r"p\. (\d+)(?:–(\d+))?", ref)
    a = int(m.group(1))
    b = int(m.group(2) or a)
    return list(range(a - PAGE_OFFSET, b - PAGE_OFFSET + 1))


def cer(ref: str, hyp: str) -> tuple[int, int]:
    return Levenshtein.distance(ref, hyp), len(ref)


def wer(ref: str, hyp: str) -> tuple[int, int]:
    r, h = ref.split(), hyp.split()
    return Levenshtein.distance(r, h), len(r)


def marks_by_letter(s: str) -> list[tuple[str, frozenset]]:
    out: list[tuple[str, set]] = []
    for ch in norm(s):
        if HARAKAT.match(ch):
            if out:
                out[-1][1].add(ch)
        elif not ch.isspace():
            out.append((ch, set()))
    return [(c, frozenset(m)) for c, m in out]


def locate(sent: str, page: str) -> str:
    """The span of `page` that best matches `sent`, widened to whole words."""
    al = partial_ratio_alignment(letters(sent), letters_with_map(page)[0])
    lt, idx = letters_with_map(page)
    if al is None or al.dest_end <= al.dest_start:
        return ""
    a = idx[al.dest_start]
    b = idx[al.dest_end - 1] + 1
    while a > 0 and not page[a - 1].isspace():
        a -= 1
    while b < len(page) and not page[b].isspace():
        b += 1
    return page[a:b].strip()


_cache: dict[str, tuple[str, list[int]]] = {}


def letters_with_map(page: str) -> tuple[str, list[int]]:
    """letters(page) plus, for each output char, its index in page (spaces map too)."""
    if page in _cache:
        return _cache[page]
    out, idx = [], []
    for i, ch in enumerate(page):
        if HARAKAT.match(ch):
            continue
        if NON_LETTER.match(ch) or ch.isspace():
            if out and out[-1] != " ":
                out.append(" ")
                idx.append(i)
            continue
        out.append(ch)
        idx.append(i)
    while out and out[-1] == " ":
        out.pop()
        idx.pop()
    _cache[page] = ("".join(out), idx)
    return _cache[page]


def score_system(sys_dir: Path, sentences: list[dict]) -> dict:
    pages = {}
    for p in sorted(sys_dir.glob("page-*.txt")):
        pages[int(p.stem.split("-")[1])] = clean_page(p.read_text(encoding="utf-8"))

    # page level: union pages linked by a cross-page sentence
    groups: dict[int, int] = {p: p for p in range(1, 16)}
    for s in sentences:
        ps = printed_pages(s["reference"])
        for q in ps[1:]:
            groups[q] = groups[ps[0]]
    gt_by_group, hyp_by_group = defaultdict(list), defaultdict(list)
    for s in sentences:
        gt_by_group[groups[printed_pages(s["reference"])[0]]].append(norm(s["text"]))
    for p in range(1, 16):
        hyp_by_group[groups[p]].append(pages.get(p, ""))
    page_level = {"full": [0, 0, 0, 0], "letters": [0, 0, 0, 0]}
    for g in gt_by_group:
        ref, hyp = " ".join(gt_by_group[g]), " ".join(hyp_by_group[g])
        for lvl, f in (("full", norm), ("letters", letters)):
            e, n = cer(f(ref), f(hyp))
            we, wn = wer(f(ref), f(hyp))
            acc = page_level[lvl]
            acc[0] += e
            acc[1] += n
            acc[2] += we
            acc[3] += wn

    rows = []
    for s in sentences:
        ps = printed_pages(s["reference"])
        page = " ".join(pages.get(p, "") for p in ps)
        hyp = locate(s["text"], page)
        ref = norm(s["text"])
        quran = "﴿" in s["text"]
        row = {
            "position": s["position"],
            "reference": s["reference"],
            "quran": quran,
            "gt": ref,
            "ocr": hyp,
            "cer_full": cer(ref, hyp),
            "cer_letters": cer(letters(ref), letters(hyp)),
            "wer_full": wer(ref, hyp),
            "wer_letters": wer(letters(ref), letters(hyp)),
        }
        row["exact_full"] = ref == hyp
        row["exact_letters"] = letters(ref) == letters(hyp)
        if row["exact_letters"]:
            a, b = marks_by_letter(ref), marks_by_letter(hyp)
            if [c for c, _ in a] == [c for c, _ in b]:
                gt_m = sum(len(m) for _, m in a)
                ocr_m = sum(len(m) for _, m in b)
                ok = sum(len(x & y) for (_, x), (_, y) in zip(a, b))
                row["harakat"] = {"gt": gt_m, "ocr": ocr_m, "match": ok}
        rows.append(row)

    def agg(rs: list[dict]) -> dict:
        def rate(key):
            e = sum(r[key][0] for r in rs)
            n = sum(r[key][1] for r in rs)
            return round(e / n, 4) if n else None

        hk = [r["harakat"] for r in rs if "harakat" in r]
        gt_m, ocr_m, ok = (sum(h[k] for h in hk) for k in ("gt", "ocr", "match"))
        edits = sorted(r["cer_full"][0] for r in rs)
        return {
            "sentences": len(rs),
            "exact_full": sum(r["exact_full"] for r in rs),
            "exact_letters": sum(r["exact_letters"] for r in rs),
            "cer_full": rate("cer_full"),
            "cer_letters": rate("cer_letters"),
            "wer_full": rate("wer_full"),
            "wer_letters": rate("wer_letters"),
            "harakat_recall": round(ok / gt_m, 4) if gt_m else None,
            "harakat_precision": round(ok / ocr_m, 4) if ocr_m else None,
            "harakat_sentences": len(hk),
            "edits_per_sentence_median": edits[len(edits) // 2] if edits else None,
            "edits_total": sum(edits),
            "sentences_over_5_edits": sum(e > 5 for e in edits),
        }

    return {
        "page_level": {
            lvl: {"cer": round(v[0] / v[1], 4), "wer": round(v[2] / v[3], 4)}
            for lvl, v in page_level.items()
        },
        "prose": agg([r for r in rows if not r["quran"]]),
        "quran": agg([r for r in rows if r["quran"]]),
        "rows": rows,
    }


def apply_corrections(sentences: list[dict], path: Path) -> list[dict]:
    """Ground truth with the adjudicated transcription fixes applied (gt-corrections.json)."""
    fixes = json.loads(path.read_text(encoding="utf-8"))["corrections"]
    by_pos = {s["position"]: dict(s) for s in sentences}
    for f in fixes:
        s = by_pos[f["position"]]
        if f["from"] not in s["text"] and f["to"] in s["text"]:
            continue  # already applied to the book
        assert s["text"].count(f["from"]) == 1, f
        s["text"] = s["text"].replace(f["from"], f["to"])
    return [by_pos[s["position"]] for s in sentences]


def main() -> None:
    args = sys.argv[1:]
    corrections = None
    if args[0] == "--corrections":
        corrections = Path(args[1])
        args = args[2:]
    book = json.loads(Path(args[0]).read_text(encoding="utf-8"))
    if corrections:
        book["sentences"] = apply_corrections(book["sentences"], corrections)
    sys.argv = [sys.argv[0], *args]
    out = {}
    for d in sys.argv[3:]:
        out[Path(d).name] = score_system(Path(d), book["sentences"])
    Path(sys.argv[2]).write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    for name, r in out.items():
        print(f"== {name}")
        print("  page  ", r["page_level"])
        print("  prose ", {k: v for k, v in r["prose"].items()})
        print("  quran ", {k: v for k, v in r["quran"].items()})


if __name__ == "__main__":
    main()
