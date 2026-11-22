import type { Case } from '@tarkeeb/core';

export type CaseGroup = Case | 'follow';

/** The cases in display order, with their names (role popover groups, colour key). */
export const CASE_GROUPS: { id: CaseGroup; ar: string; en: string }[] = [
  { id: 'raf', ar: 'مرفوع', en: "raf' · nominative" },
  { id: 'nasb', ar: 'منصوب', en: 'nasb · accusative' },
  { id: 'jarr', ar: 'مجرور', en: 'jarr · genitive' },
  { id: 'jazm', ar: 'مجزوم', en: 'jazm · jussive' },
  { id: 'none', ar: 'مبني', en: 'no case of its own' },
  { id: 'follow', ar: 'تابع', en: "follower · takes its head's colour" },
];
