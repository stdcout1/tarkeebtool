import { randomUUID } from 'node:crypto';
import { stripMarks } from '@tarkeeb/core';
import { eq } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '../src/client.ts';
import * as t from '../src/schema.ts';
import { migrateRange, scratchDatabase } from './scratch.ts';

const scratch = scratchDatabase();
beforeAll(() => migrateRange(scratch(), 0));

type Values<T extends PgTable> = T['$inferInsert'];

/** Adds a row and returns it. */
async function add<T extends PgTable>(table: T, values: Values<T>): Promise<T['$inferSelect']> {
  const rows = (await scratch()
    .insert(table)
    .values(values as never)
    .returning()) as T['$inferSelect'][];
  return rows[0] as T['$inferSelect'];
}

/** Checks Postgres refuses a row, by the name of the constraint or column that refused it. */
async function refuses<T extends PgTable>(table: T, values: Values<T>, by: string) {
  // A savepoint, so the refusal doesn't end the file's transaction.
  const error = await scratch()
    .transaction((tx) => (tx as unknown as Database).insert(table).values(values as never))
    .then(
      () => null,
      (e) => e.cause as { constraint_name?: string; column_name?: string },
    );
  expect(error, `a row that ${by} should refuse was saved`).not.toBeNull();
  expect(error?.constraint_name ?? error?.column_name).toBe(by);
}

const name = (prefix: string) => `${prefix}-${randomUUID()}`;
const user = () => add(t.users, { username: name('u'), passwordHash: 'x' });
const aClass = () => add(t.classes, { name: 'Class', code: name('code') });
let semesterNumber = 0;
const semester = () => add(t.semesters, { number: ++semesterNumber, title: 'Semester' });
const week = async (number = 1) =>
  add(t.weeks, {
    semesterId: (await semester()).id,
    number,
    title: 'Week',
    slug: name('week'),
    source: 'new',
  });
const lesson = async () =>
  add(t.lessons, {
    weekId: (await week()).id,
    number: 1,
    title: 'Lesson',
    slug: name('lesson'),
    source: 'new',
  });
const topic = () => add(t.topics, { slug: name('topic'), title: 'Topic' });
const idea = async () =>
  add(t.ideas, {
    slug: name('idea'),
    topicId: (await topic()).id,
    titleEn: 'Idea',
    body: 'Body',
    source: 'new',
  });
const sentence = async () =>
  add(t.sentences, {
    bookId: (await add(t.books, { slug: name('book') })).id,
    position: 1,
    text: 'نص',
  });
const ism = { kind: 'ism', arabic: 'كِتَابٌ', english: 'book', source: 'new' } as const;
const verb = { kind: 'verb', arabic: 'كَتَبَ', english: 'to write', source: 'new' } as const;

describe('accounts and access', () => {
  it('keeps an email unique ignoring case, and allows many accounts without one', async () => {
    const [a, b] = [name('u'), name('u')];
    await user();
    await user();
    await add(t.users, { username: a, passwordHash: 'x', email: 'Someone@example.test' });
    await refuses(
      t.users,
      { username: b, passwordHash: 'x', email: 'someone@EXAMPLE.test' },
      'users_email_lower_unique',
    );
  });

  it('keeps password resets with their account', async () => {
    const { id: userId } = await user();
    const reset = { id: name('hash'), userId, expiresAt: new Date() };
    expect(await add(t.passwordResets, reset)).toMatchObject({ usedAt: null });
    await refuses(t.passwordResets, reset, 'password_resets_pkey');
    await refuses(
      t.passwordResets,
      { ...reset, id: name('hash'), userId: randomUUID() },
      'password_resets_user_id_users_id_fk',
    );
  });

  it('gives a class its own code, and a member one role in it, starting as member', async () => {
    const c = await aClass();
    await refuses(t.classes, { name: 'Other', code: c.code }, 'classes_code_unique');
    const { id: userId } = await user();
    const member = await add(t.classMembers, { classId: c.id, userId });
    expect(member.role).toBe('member');
    await refuses(
      t.classMembers,
      { classId: c.id, userId, role: 'admin' },
      'class_members_class_id_user_id_pk',
    );
    await refuses(
      t.classMembers,
      { classId: c.id, userId: (await user()).id, role: 'super' as never },
      'class_members_role_check',
    );
    // The same person can be an admin of another class.
    await add(t.classMembers, { classId: (await aClass()).id, userId, role: 'admin' });
  });

  it('needs an action and a target in the audit log', async () => {
    const entry = { action: 'role.grant', targetType: 'user', targetId: 'x' };
    expect(await add(t.auditLog, entry)).toMatchObject({ actorId: null, details: {} });
    await refuses(t.auditLog, { ...entry, action: null as never }, 'action');
    await refuses(t.auditLog, { ...entry, targetId: null as never }, 'target_id');
  });
});

describe('course', () => {
  it('numbers semesters, weeks and lessons uniquely within their parent', async () => {
    const s = await semester();
    await refuses(t.semesters, { number: s.number, title: 'Again' }, 'semesters_number_unique');
    const w = await week(3);
    const again = { title: 'W', source: 'new', number: 3 } as const;
    await add(t.weeks, { ...again, semesterId: s.id, slug: name('w') });
    await refuses(
      t.weeks,
      { ...again, semesterId: s.id, slug: name('w') },
      'weeks_semester_number_unique',
    );
    await refuses(
      t.weeks,
      { ...again, semesterId: s.id, number: 4, slug: w.slug },
      'weeks_slug_unique',
    );
    const l = await lesson();
    await refuses(
      t.lessons,
      { ...l, id: randomUUID(), slug: name('l') },
      'lessons_week_number_unique',
    );
    await refuses(t.lessons, { ...l, id: randomUUID(), number: 2 }, 'lessons_slug_unique');
  });

  it('knows only the four places content comes from', async () => {
    const w = await week();
    const elsewhere = {
      source: 'elsewhere' as never,
      id: randomUUID(),
      slug: name('x'),
      number: 9,
    };
    await refuses(t.weeks, { ...w, ...elsewhere }, 'weeks_source_check');
    await refuses(t.lessons, { ...(await lesson()), ...elsewhere }, 'lessons_source_check');
    await refuses(t.ideas, { ...(await idea()), ...elsewhere }, 'ideas_source_check');
    await refuses(t.words, { ...ism, source: 'elsewhere' as never }, 'words_source_check');
    const { bookId } = await sentence();
    await refuses(
      t.sentences,
      { bookId, position: 2, text: 'نص', source: 'elsewhere' as never },
      'sentences_source_check',
    );
  });

  it('keeps one set of notes for a lesson, unchecked at first', async () => {
    const { id: lessonId } = await lesson();
    const notes = { lessonId, bodyHtml: '<p>Made up</p>' };
    expect(await add(t.lessonNotes, notes)).toMatchObject({ verifiedAt: null, verifiedBy: null });
    await refuses(t.lessonNotes, notes, 'lesson_notes_pkey');
  });

  it('releases a week to a class once', async () => {
    const release = { classId: (await aClass()).id, weekId: (await week()).id };
    await add(t.classReleases, release);
    await refuses(t.classReleases, release, 'class_releases_class_id_week_id_pk');
    await refuses(
      t.classReleases,
      { ...release, weekId: randomUUID() },
      'class_releases_week_id_weeks_id_fk',
    );
  });
});

describe('books', () => {
  it('ties the personal kind to an owner, with one such book each', async () => {
    const { id: ownerId } = await user();
    await add(t.books, { slug: name('b'), kind: 'personal', ownerId });
    await add(t.books, { slug: name('b'), kind: 'story' });
    const by = 'books_personal_owner_check';
    await refuses(t.books, { slug: name('b'), kind: 'personal' }, by);
    await refuses(t.books, { slug: name('b'), kind: 'story', ownerId }, by);
    await refuses(t.books, { slug: name('b'), ownerId }, by);
    await refuses(t.books, { slug: name('b'), kind: 'novel' as never }, 'books_kind_check');
    await refuses(t.books, { slug: name('b'), kind: 'personal', ownerId }, 'books_owner_unique');
  });
});

describe('grammar reference', () => {
  it('names topics and ideas once, and keeps a topic that still holds ideas', async () => {
    const i = await idea();
    await refuses(t.ideas, { ...i, id: randomUUID() }, 'ideas_slug_unique');
    const { slug } = await topic();
    await refuses(t.topics, { slug, title: 'Again' }, 'topics_slug_unique');
    const gone = scratch().transaction((tx) =>
      tx.delete(t.topics).where(eq(t.topics.id, i.topicId)),
    );
    await expect(gone).rejects.toMatchObject({
      cause: { constraint_name: 'ideas_topic_id_topics_id_fk' },
    });
  });

  it('compares an idea with another, never with itself', async () => {
    const [a, b] = [await idea(), await idea()];
    const pair = { ideaId: a.id, otherIdeaId: b.id, note: 'How they differ' };
    await add(t.ideaComparisons, pair);
    await refuses(t.ideaComparisons, pair, 'idea_comparisons_idea_id_other_idea_id_pk');
    await refuses(t.ideaComparisons, { ...pair, otherIdeaId: a.id }, 'idea_comparisons_not_itself');
  });

  it('links an idea to each lesson and example line once', async () => {
    const { id: ideaId } = await idea();
    const taught = { ideaId, lessonId: (await lesson()).id };
    await add(t.ideaLessons, taught);
    await refuses(t.ideaLessons, taught, 'idea_lessons_idea_id_lesson_id_pk');
    const shown = { ideaId, sentenceId: (await sentence()).id };
    await add(t.ideaExamples, shown);
    await refuses(t.ideaExamples, shown, 'idea_examples_idea_id_sentence_id_pk');
  });

  it('needs a rule question’s answer to be one of its choices', async () => {
    const q = { ideaId: (await idea()).id, prompt: 'Which?', choices: ['a', 'b'] };
    await add(t.ruleQuestions, { ...q, answer: 0 });
    await add(t.ruleQuestions, { ...q, answer: 1 });
    const by = 'rule_questions_answer_is_a_choice';
    await refuses(t.ruleQuestions, { ...q, answer: 2 }, by);
    await refuses(t.ruleQuestions, { ...q, answer: -1 }, by);
    await refuses(t.ruleQuestions, { ...q, choices: [], answer: 0 }, by);
    await refuses(t.ruleQuestions, { ...q, choices: { a: 1 } as never, answer: 0 }, by);
  });

  it('removes a concept map box with its lines, but not the box of a deleted idea', async () => {
    const { id: ideaId } = await idea();
    const at = { x: 1.5, y: -2 };
    const from = await add(t.conceptMapNodes, { slug: name('n'), ...at, ideaId });
    const to = await add(t.conceptMapNodes, { slug: name('n'), ...at, isBlank: true });
    await refuses(t.conceptMapNodes, { slug: from.slug, ...at }, 'concept_map_nodes_slug_unique');
    const edge = { fromNode: from.id, toNode: to.id };
    await add(t.conceptMapEdges, edge);
    await refuses(
      t.conceptMapEdges,
      { ...edge, toNode: randomUUID() },
      'concept_map_edges_to_node_concept_map_nodes_id_fk',
    );
    await scratch().delete(t.ideas).where(eq(t.ideas.id, ideaId));
    const [box] = await scratch()
      .select()
      .from(t.conceptMapNodes)
      .where(eq(t.conceptMapNodes.id, from.id));
    expect(box).toMatchObject({ ideaId: null, ...at });
    await scratch().delete(t.conceptMapNodes).where(eq(t.conceptMapNodes.id, to.id));
    expect(await scratch().$count(t.conceptMapEdges, eq(t.conceptMapEdges.fromNode, from.id))).toBe(
      0,
    );
  });
});

describe('shared word list', () => {
  it('keeps plurals to isms, and masdars and the present to verbs', async () => {
    await add(t.words, { ...ism, plurals: ['كُتُبٌ'] });
    await add(t.words, { ...verb, masdars: ['كِتَابَةٌ'], present: 'يَكْتُبُ' });
    await refuses(t.words, { ...verb, plurals: ['كُتُبٌ'] }, 'words_plurals_ism_only');
    await refuses(t.words, { ...ism, masdars: ['كِتَابَةٌ'] }, 'words_masdars_verb_only');
    await refuses(t.words, { ...ism, present: 'يَكْتُبُ' }, 'words_present_verb_only');
    const particle = { ...ism, kind: 'particle' } as const;
    await add(t.words, particle);
    await refuses(t.words, { ...particle, plurals: ['x'] }, 'words_plurals_ism_only');
    await refuses(t.words, { ...ism, kind: 'fil' as never }, 'words_kind_check');
  });

  it('makes the bare word and the joined root itself, also after an edit', async () => {
    const word = await add(t.words, { ...verb, rootLetters: ['ك', 'ت', 'ب'] });
    expect(word).toMatchObject({ arabicBare: 'كتب', root: 'كتب' });
    const [edited] = await scratch()
      .update(t.words)
      .set({ arabic: 'قَرَأَ', rootLetters: ['ق', 'ر', 'أ'] })
      .where(eq(t.words.id, word.id))
      .returning();
    expect(edited).toMatchObject({ arabicBare: 'قرأ', root: 'قرأ' });
    expect((await add(t.words, ism)).root).toBeNull();
  });

  it('removes the same marks as core’s stripMarks', async () => {
    // Every character of the Arabic block, so the two can't drift apart.
    const arabic = Array.from({ length: 0x100 }, (_, i) => String.fromCharCode(0x600 + i)).join('');
    expect((await add(t.words, { ...ism, arabic })).arabicBare).toBe(stripMarks(arabic));
  });

  it('holds each word of an old tool once, and any number of new ones', async () => {
    const fromMap = { ...ism, source: 'map', sourceRef: name('w') } as const;
    await add(t.words, fromMap);
    await refuses(t.words, fromMap, 'words_source_ref_unique');
    await add(t.words, ism);
    await add(t.words, ism);
  });

  it('leaves a learner’s copy when the shared word is deleted', async () => {
    const { id: userId } = await user();
    const { id: wordId } = await add(t.words, ism);
    const copies = [
      [t.vocabIsms, { userId, wordId, singular: 'كتاب' }],
      [t.vocabVerbs, { userId, wordId, past: 'كتب', present: 'يكتب' }],
      [t.vocabParticles, { userId, wordId, particle: 'في', meaning: 'in' }],
    ] as const;
    for (const [table, values] of copies) await add(table, values as never);
    await scratch().delete(t.words).where(eq(t.words.id, wordId));
    for (const [table] of copies) {
      const [copy] = await scratch().select().from(table).where(eq(table.userId, userId));
      expect(copy).toMatchObject({ wordId: null });
    }
  });
});

describe('verification and reports', () => {
  it('counts one approval for each person, item and version', async () => {
    const approval = {
      targetType: 'word',
      targetId: randomUUID(),
      userId: (await user()).id,
      asRole: 'editor',
      contentHash: 'v1',
    } as const;
    await add(t.approvals, approval);
    await refuses(t.approvals, approval, 'approvals_once_per_version');
    await add(t.approvals, { ...approval, contentHash: 'v2' });
    await add(t.approvals, { ...approval, userId: (await user()).id });
    await refuses(
      t.approvals,
      { ...approval, targetType: 'idea' as never },
      'approvals_target_type_check',
    );
    await refuses(
      t.approvals,
      { ...approval, contentHash: 'v3', asRole: 'member' as never },
      'approvals_as_role_check',
    );
  });

  it('opens a report, and needs a time once it is handled', async () => {
    const report = {
      userId: (await user()).id,
      targetType: 'lesson',
      targetId: 'x',
      message: 'A typo',
    } as const;
    expect(await add(t.reports, report)).toMatchObject({ status: 'open', handledAt: null });
    await add(t.reports, { ...report, status: 'fixed', handledAt: new Date() });
    await refuses(t.reports, { ...report, status: 'fixed' }, 'reports_handled_check');
    await refuses(t.reports, { ...report, handledAt: new Date() }, 'reports_handled_check');
    await refuses(
      t.reports,
      { ...report, status: 'lost' as never, handledAt: new Date() },
      'reports_status_check',
    );
    await refuses(
      t.reports,
      { ...report, targetType: 'user' as never },
      'reports_target_type_check',
    );
  });
});

describe('practice', () => {
  it('keeps one score for each item', async () => {
    const item = { userId: (await user()).id, itemType: 'word', itemId: 'w1' } as const;
    const fresh = { right: 0, wrong: 0, streak: 0, known: false };
    expect(await add(t.practiceProgress, item)).toMatchObject(fresh);
    await refuses(t.practiceProgress, item, 'practice_progress_user_id_item_type_item_id_pk');
    await add(t.practiceProgress, { ...item, itemType: 'rule_question' });
    await refuses(
      t.practiceProgress,
      { ...item, itemType: 'idea' as never },
      'practice_progress_item_type_check',
    );
    for (const count of ['right', 'wrong', 'streak'])
      await refuses(
        t.practiceProgress,
        { ...item, itemId: 'w2', [count]: -1 },
        'practice_progress_not_negative',
      );
  });

  it('keeps one total for each day and kind, with no more right answers than answers', async () => {
    const row = { userId: (await user()).id, day: '2026-01-31', kind: 'words' } as const;
    expect(await add(t.learnerDailyStats, { ...row, attempts: 3, correct: 3 })).toMatchObject({
      day: '2026-01-31',
      minutes: 0,
    });
    await refuses(t.learnerDailyStats, row, 'learner_daily_stats_user_id_day_kind_pk');
    const other = { ...row, day: '2026-02-01' };
    await refuses(
      t.learnerDailyStats,
      { ...other, kind: 'ideas' as never },
      'learner_daily_stats_kind_check',
    );
    const by = 'learner_daily_stats_counts_check';
    await refuses(t.learnerDailyStats, { ...other, attempts: 1, correct: 2 }, by);
    await refuses(t.learnerDailyStats, { ...other, correct: -1 }, by);
    await refuses(t.learnerDailyStats, { ...other, minutes: -1 }, by);
  });
});

describe('deleting an account', () => {
  it('deletes the learner’s work and keeps what they did for others', async () => {
    const db = scratch();
    const { id } = await user();
    const s = await sentence();
    const c = await add(t.classes, { name: 'Class', code: name('c'), createdBy: id });
    await add(t.classMembers, { classId: c.id, userId: id, role: 'admin' });
    await add(t.books, { slug: name('mine'), kind: 'personal', ownerId: id });
    await add(t.practiceProgress, { userId: id, itemType: 'word', itemId: 'w' });
    await add(t.auditLog, { actorId: id, action: 'x', targetType: 'class', targetId: c.id });
    await add(t.workedAnswers, {
      sentenceId: s.id,
      graph: {} as never,
      registryVersion: '0',
      status: 'complete',
      publishedBy: id,
      publishedAt: new Date(),
      verifiedBy: id,
    });

    await db.delete(t.users).where(eq(t.users.id, id));

    expect(await db.$count(t.classMembers, eq(t.classMembers.classId, c.id))).toBe(0);
    expect(await db.$count(t.books, eq(t.books.ownerId, id))).toBe(0);
    expect(await db.$count(t.practiceProgress, eq(t.practiceProgress.userId, id))).toBe(0);
    const [kept] = await db.select().from(t.classes).where(eq(t.classes.id, c.id));
    expect(kept).toMatchObject({ createdBy: null });
    const [entry] = await db.select().from(t.auditLog).where(eq(t.auditLog.targetId, c.id));
    expect(entry).toMatchObject({ actorId: null, action: 'x' });
    const [answer] = await db
      .select()
      .from(t.workedAnswers)
      .where(eq(t.workedAnswers.sentenceId, s.id));
    expect(answer).toMatchObject({ publishedBy: null, verifiedBy: null });
    expect(answer?.publishedAt).not.toBeNull();
  });
});
