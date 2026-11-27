"""Three-way word agreement between independent readings of the same pages (no ground truth).

Usage: python3 -I data/ai/scripts/agreement.py AI_TEXT_DIR TRANSCRIPTION_JSON QARI_DIR [OUT_MD]

Each reading of the whole chapter is cut into words, Qur'anic quotations (﴿…﴾) dropped, and the
readings are aligned word by word (difflib). For every word of the AI reading it says whether the
other two agree with it. Where the other two agree with each other against the AI, the AI is
likely wrong; where the AI and Qari agree against the transcription, the transcription is. Two
levels: "full" (marks and punctuation count) and "letters" (letters only). Standard library only.
"""

import json
import re
import sys
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

MARKS = re.compile(r"[ً-ٰٟۖ-ۭ]")
TAGS = re.compile(r"<[^>]+>")
QURAN = re.compile(r"﴿[^﴾]*﴾")


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s).replace("ـ", "")
    return re.sub(r"\s+", " ", s).strip()


def words(text: str, level: str) -> list[str]:
    text = QURAN.sub(" ", norm(text))
    if level == "letters":
        text = re.sub(r"[^ء-يٱ-ۓ\s]", " ", MARKS.sub("", text))
    else:
        text = re.sub(r"\s+([.،؟!:؛])", r"\1", text)
    return [w for w in text.split() if w]


def ai_text(d: Path) -> str:
    return "\n".join(p.read_text() for p in sorted(d.glob("page-*.txt")))


def qari_text(d: Path) -> str:
    out = []
    for p in sorted(d.glob("page-*.txt")):
        for line in TAGS.sub("\n", p.read_text()).splitlines():
            if not re.fullmatch(r"\s*[\d٠-٩]*\s*", line):
                out.append(line)
    return "\n".join(out)


def transcription_text(f: Path) -> str:
    return "\n".join(s["text"] for s in json.loads(f.read_text())["sentences"])


def aligned(a: list[str], b: list[str]) -> list[int | None]:
    """For each word of a, the index of the equal word in b, or None."""
    out: list[int | None] = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            out[blk.a + k] = blk.b + k
    return out


def compare(g: list[str], e: list[str], q: list[str]) -> dict:
    ge, gq = aligned(g, e), aligned(g, q)
    eq = aligned(e, q)
    counts = {"all three": 0, "AI = transcription only": 0, "AI = Qari only": 0, "AI alone": 0}
    ai_alone, transcription_alone = [], []
    e_matched_by_g = {j for j in ge if j is not None}
    for i, w in enumerate(g):
        if ge[i] is not None and gq[i] is not None:
            counts["all three"] += 1
        elif ge[i] is not None:
            counts["AI = transcription only"] += 1
        elif gq[i] is not None:
            counts["AI = Qari only"] += 1
            transcription_alone.append(" ".join(g[max(0, i - 2) : i + 3]))
        else:
            counts["AI alone"] += 1
    # Words where the transcription and Qari agree but the AI has something else.
    for j, w in enumerate(e):
        if eq[j] is not None and j not in e_matched_by_g:
            ai_alone.append(" ".join(e[max(0, j - 2) : j + 3]))
    total = len(g)
    return {
        "words": total,
        "AI vs transcription": round(sum(1 for x in ge if x is not None) / total, 4),
        "AI vs Qari": round(sum(1 for x in gq if x is not None) / total, 4),
        "transcription vs Qari": round(sum(1 for x in eq if x is not None) / len(e), 4),
        "counts": counts,
        "transcription and Qari agree, AI differs": ai_alone,
        "AI and Qari agree, transcription differs": transcription_alone,
    }


def main() -> None:
    ai, tr, qari = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    texts = {"g": ai_text(ai), "e": transcription_text(tr), "q": qari_text(qari)}
    res = {lvl: compare(*(words(texts[k], lvl) for k in "geq")) for lvl in ("full", "letters")}
    lines = ["# Three-way agreement (no ground truth)", ""]
    for lvl, r in res.items():
        lines += [
            f"## {lvl}",
            "",
            f"- words in the AI reading: {r['words']}",
            f"- AI agrees with the transcription on {r['AI vs transcription']:.1%}, with Qari on "
            f"{r['AI vs Qari']:.1%}; the transcription agrees with Qari on {r['transcription vs Qari']:.1%}",
            *(f"- {k}: {v}" for k, v in r["counts"].items()),
            "",
            f"Transcription and Qari agree, the AI differs ({len(r['transcription and Qari agree, AI differs'])}):",
            "",
            *(f"- {x}" for x in r["transcription and Qari agree, AI differs"]),
            "",
            f"AI and Qari agree, the transcription differs ({len(r['AI and Qari agree, transcription differs'])}):",
            "",
            *(f"- {x}" for x in r["AI and Qari agree, transcription differs"]),
            "",
        ]
    md = "\n".join(lines)
    if len(sys.argv) > 4:
        Path(sys.argv[4]).write_text(md)
    print(md)


if __name__ == "__main__":
    main()
