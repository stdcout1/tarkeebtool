/** Diagram geometry (HANDOFF §6). Everything is on the 8px grid, in px. */
export const G = {
  hostMinWidth: 960,
  sideMargin: 80,
  wordGap: 48,
  partGap: 8,
  minPartWidth: 56,
  tilePadX: 8,
  /** Long words get extra room: max(0, roomPerLetter × letters − roomOffset). */
  roomPerLetter: 16,
  roomOffset: 40,
  chipPadX: 8,
  groupInset: 8,
  groupY: 8,
  groupHeight: 96,
  groupRadius: 20,

  tileY: 16,
  tileHeight: 80,
  typeY: 112,
  typeHeight: 24,
  roleY: 144,
  roleHeight: 32,
  barY: 192,
  barHeight: 8,
  barInset: 8,
  linkStartY: 200,

  levelDrop: 48,
  levelStep: 56,
  labelGap: 8,
  labelHeight: 24,
  labelPadX: 12,
  cornerRadius: 12,
  portSpacing: 28,
  arrowClearance: 7,

  bracketTop: 294,
  bracketBottom: 304,
  phraseLabelY: 312,
  phraseDotY: 344,
  phraseDotSize: 8,
  phraseLinkStartY: 352,

  bottomPadding: 24,
  rowLabels: { words: 48, type: 116, role: 152, links: 232, phrases: 316 },
} as const;

export const ceil8 = (n: number) => Math.ceil(n / 8) * 8;

const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });

/** Letters as the learner sees them: a base letter plus its harakat counts once. */
export const letterCount = (text: string) => [...graphemes.segment(text)].length;

/** Extra horizontal room for a tile, growing with the number of letters. */
export const letterRoom = (text: string) =>
  Math.max(0, G.roomPerLetter * letterCount(text) - G.roomOffset);
