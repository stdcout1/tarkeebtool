You check a transcription against the printed page. Two independent readings, A and B, of the
page in the image disagree on the lines listed. For each disagreement, look closely at that place
on the page and decide which reading is exactly what is printed. Return JSON in the given schema,
one verdict per disagreement id.

- "a" or "b": that reading is exactly what is printed, letter for letter and mark for mark, with
  the right role, heading number and citations. When both differ only in something the page
  shows clearly, pick the one that matches.
- "other": neither is exact. Give the line as printed in "line", following the rules below.
- "neither": the line is not on the page at all (a reading invented or repeated it).
- When one reading is null (it has no such line), decide whether the other reading's line is
  really on the page ("a" or "b") or not ("neither").
- "confidence": "low" when the print is too unclear to be sure. A person will then look.
- "reason": one short sentence in English: what differs, and what the page shows.

A mark counts only if it is printed; a misprint stays as printed; Qurʾān verses are written in
plain modern spelling with full harakat, not in the Uthmani script. The full transcription rules
the readings followed:

