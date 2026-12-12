/**
 * Plan 3.1 regression tests (audit H-1, N-10, N-22): the server decides lesson completion, course
 * progress and certificates from its own evidence. Runs against the test database with a
 * throwaway course (1-minute video, video without media, project, quiz, quiz lesson without quiz).
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import {
  completionRule,
  creditWatchSeconds,
  isWatchComplete,
  issueCertificateIfComplete,
  recordLessonProgress,
  HEARTBEAT_SLACK_SECONDS,
  MAX_HEARTBEAT_GAP_SECONDS,
  MAX_PLAYBACK_RATE,
} from '../lib/learning/progress.ts';
import { testUserPool } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const COURSE = `test-h1-${tag}`;
const L = {
  video: `les_h1_v_${tag}`,
  noMedia: `les_h1_n_${tag}`,
  project: `les_h1_p_${tag}`,
  quiz: `les_h1_q_${tag}`,
  quizEmpty: `les_h1_qe_${tag}`,
};
const users = testUserPool('h1');
let quizId = '';

async function enrolledStudent(paymentStatus = 'COMPLETED') {
  const userId = await users.next();
  await prisma.enrollment.create({ data: { userId, courseId: COURSE, paymentStatus, amountPaid: '19.00' } });
  return userId;
}

/** Pretend the previous heartbeat for this lesson was `seconds` ago. */
async function ageProgress(userId: string, lessonId: string, seconds: number) {
  await prisma.$executeRaw`UPDATE "LessonProgress" SET "updatedAt" = now() - make_interval(secs => ${seconds}) WHERE "userId" = ${userId} AND "lessonId" = ${lessonId}`;
}

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE,
      title: `H-1 ${tag}`,
      tagline: 'test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'test',
      longDescription: 'test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: '19.00',
      originalPrice: '19.00',
      lastUpdated: '2026',
      isPublished: true,
      isDeleted: false,
      curriculum: {
        create: [
          {
            title: 'S1',
            order: 1,
            lessons: {
              create: [
                { id: L.video, title: 'Video', type: 'video', duration: '1:00', muxPlaybackId: 'TestPlaybackId0000000001', order: 1 },
                { id: L.noMedia, title: 'No media', type: 'video', duration: '', order: 2 },
                { id: L.project, title: 'Project', type: 'project', duration: '', order: 3 },
                { id: L.quiz, title: 'Quiz', type: 'quiz', duration: '', order: 4 },
                { id: L.quizEmpty, title: 'Quiz without questions', type: 'quiz', duration: '', order: 5 },
              ],
            },
          },
        ],
      },
    },
  });
  const quiz = await prisma.quiz.create({
    data: {
      lessonId: L.quiz,
      title: 'Q',
      passingScore: 70,
      questions: { create: [{ question: '1+1?', choices: { create: [{ text: '2', isCorrect: true }, { text: '3' }] } }] },
    },
  });
  quizId = quiz.id;
});

after(async () => {
  await users.cleanup();
  await prisma.quiz.deleteMany({ where: { lessonId: { in: Object.values(L) } } });
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('Plan 3.1 rules', () => {
  test('completion rule per lesson', () => {
    assert.strictEqual(completionRule({ type: 'video', muxPlaybackId: 'abc', hasQuiz: false }), 'watch');
    assert.strictEqual(completionRule({ type: 'video', muxPlaybackId: null, hasQuiz: false }), 'manual');
    assert.strictEqual(completionRule({ type: 'quiz', muxPlaybackId: null, hasQuiz: true }), 'quiz');
    assert.strictEqual(completionRule({ type: 'quiz', muxPlaybackId: null, hasQuiz: false }), 'manual');
    assert.strictEqual(completionRule({ type: 'project', muxPlaybackId: null, hasQuiz: false }), 'manual');
  });

  test('watch time is credited no faster than real time allows', () => {
    const credit = (prev: number, next: number, since: number | null) =>
      creditWatchSeconds({ previousPosition: prev, newPosition: next, secondsSinceLastUpdate: since });
    assert.strictEqual(credit(0, 10, 10), 10, 'normal playback');
    assert.strictEqual(credit(0, 3600, null), HEARTBEAT_SLACK_SECONDS, 'first report cannot jump to the end');
    assert.strictEqual(credit(0, 3600, 10), 10 * MAX_PLAYBACK_RATE + HEARTBEAT_SLACK_SECONDS, 'seek ahead');
    assert.strictEqual(credit(0, 3600, 86400), MAX_HEARTBEAT_GAP_SECONDS * MAX_PLAYBACK_RATE + HEARTBEAT_SLACK_SECONDS, 'idle tab');
    assert.strictEqual(credit(100, 50, 10), 0, 'seek back');
    assert.strictEqual(isWatchComplete(54, 60), true);
    assert.strictEqual(isWatchComplete(53, 60), false);
  });
});

describe('H-1: videos complete by watching, not by asking', () => {
  test('reporting the end position or pressing complete does not complete a video', async () => {
    const userId = await enrolledStudent();
    let r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 60, durationSeconds: 60 });
    assert.strictEqual(r.completed, false);
    r = await recordLessonProgress(userId, COURSE, L.video, { markComplete: true });
    assert.strictEqual(r.completed, false);
    assert.strictEqual(r.notCompletedReason, 'watch_more');
    // A client-reported short duration is ignored: the server knows the video is 60 s.
    r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 2, durationSeconds: 2 });
    assert.strictEqual(r.completed, false);
  });

  test('a seek to the end after a few seconds credits only a little', async () => {
    const userId = await enrolledStudent();
    await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 0 });
    const started = Date.now();
    await ageProgress(userId, L.video, 5);
    const r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 59 });
    const elapsed = 5 + (Date.now() - started) / 1000; // the backdated 5 s plus real time spent on the database
    assert.strictEqual(r.completed, false);
    // Credit is limited by wall-clock time (2x speed + slack), never the 59 s position jump.
    assert.ok(r.watchedSeconds <= elapsed * MAX_PLAYBACK_RATE + HEARTBEAT_SLACK_SECONDS + 1, `${r.watchedSeconds} > bound for ${elapsed}s`);
    assert.ok(r.watchedSeconds < 59, 'the jump itself is not credited');
  });

  test('watching the video in real time completes it at 90%', async () => {
    const userId = await enrolledStudent();
    let r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 0 });
    for (let pos = 10; pos <= 60 && !r.completed; pos += 10) {
      await ageProgress(userId, L.video, 10);
      r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: pos });
    }
    assert.strictEqual(r.completed, true);
    assert.ok(r.watchedSeconds >= 54);
    assert.strictEqual(r.rule, 'watch');
  });
});

describe('Quiz and manual lessons', () => {
  test('a quiz lesson completes only with a passing attempt', async () => {
    const userId = await enrolledStudent();
    let r = await recordLessonProgress(userId, COURSE, L.quiz, { markComplete: true });
    assert.strictEqual(r.completed, false);
    assert.strictEqual(r.notCompletedReason, 'pass_quiz');
    await prisma.quizAttempt.create({ data: { quizId, userId, score: 40, passed: false } });
    r = await recordLessonProgress(userId, COURSE, L.quiz, {});
    assert.strictEqual(r.completed, false, 'failed attempt');
    await prisma.quizAttempt.create({ data: { quizId, userId, score: 100, passed: true } });
    r = await recordLessonProgress(userId, COURSE, L.quiz, {});
    assert.strictEqual(r.completed, true);
  });

  test('lessons without a video or quiz, and projects, complete when marked', async () => {
    const userId = await enrolledStudent();
    for (const lessonId of [L.noMedia, L.project, L.quizEmpty]) {
      assert.strictEqual((await recordLessonProgress(userId, COURSE, lessonId, {})).completed, false, lessonId);
      assert.strictEqual((await recordLessonProgress(userId, COURSE, lessonId, { markComplete: true })).completed, true, lessonId);
    }
  });

  test('N-22: completion never goes back', async () => {
    const userId = await enrolledStudent();
    await recordLessonProgress(userId, COURSE, L.project, { markComplete: true });
    const r = await recordLessonProgress(userId, COURSE, L.project, { markComplete: false, positionSeconds: 0 });
    assert.strictEqual(r.completed, true);
  });
});

describe('Progress and certificates in one place', () => {
  async function completeEverything(userId: string) {
    for (const lessonId of [L.noMedia, L.project, L.quizEmpty]) {
      await recordLessonProgress(userId, COURSE, lessonId, { markComplete: true });
    }
    await prisma.quizAttempt.create({ data: { quizId, userId, score: 100, passed: true } });
    await recordLessonProgress(userId, COURSE, L.quiz, {});
    let r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: 0 });
    for (let pos = 10; pos <= 60 && !r.completed; pos += 10) {
      await ageProgress(userId, L.video, 10);
      r = await recordLessonProgress(userId, COURSE, L.video, { positionSeconds: pos });
    }
    return r;
  }

  test('course progress follows completed lessons; the certificate comes with the last lesson', async () => {
    const userId = await enrolledStudent();
    const first = await recordLessonProgress(userId, COURSE, L.project, { markComplete: true });
    assert.strictEqual(first.courseProgress, 20);
    assert.strictEqual(first.certificateIssued, false);
    assert.strictEqual(await prisma.certificate.count({ where: { userId } }), 0);

    const last = await completeEverything(userId);
    assert.strictEqual(last.courseProgress, 100);
    assert.strictEqual(last.certificateIssued, true);
    const cert = await prisma.certificate.findUniqueOrThrow({ where: { userId_courseId: { userId, courseId: COURSE } } });
    assert.match(cert.verificationCode, /^CERT-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);

    const again = await issueCertificateIfComplete(prisma, userId, COURSE);
    assert.deepStrictEqual(again, { issued: true, created: false, certificateId: cert.id });
  });

  test('no certificate for an incomplete course or without a completed enrollment', async () => {
    const partial = await enrolledStudent();
    await recordLessonProgress(partial, COURSE, L.project, { markComplete: true });
    const p = await issueCertificateIfComplete(prisma, partial, COURSE);
    assert.strictEqual(p.issued, false);
    assert.strictEqual(!p.issued && p.reason, 'incomplete');

    const pending = await enrolledStudent('PENDING');
    await completeEverything(pending);
    const q = await issueCertificateIfComplete(prisma, pending, COURSE);
    assert.strictEqual(!q.issued && q.reason, 'not_enrolled');
    assert.strictEqual(await prisma.certificate.count({ where: { userId: pending } }), 0);
  });
});

describe('Routes use the shared module', () => {
  const read = (f: string) => readFileSync(f, 'utf8');

  test('only lib/learning/progress.ts creates certificates or writes lesson progress', () => {
    const files = [
      'app/api/progress/route.ts',
      'app/api/quiz/[quizId]/submit/route.ts',
      'app/api/certificates/route.ts',
      'lib/inngest/functions.ts',
    ];
    for (const f of files) {
      assert.ok(!/certificate\.(upsert|create)\(|lessonProgress\.(upsert|update|create)\(/.test(read(f)), f);
    }
  });

  test('the progress API ignores client completion flags', () => {
    const src = read('app/api/progress/route.ts');
    const post = src.slice(src.indexOf('export async function POST'));
    assert.ok(post.includes('recordLessonProgress('));
    assert.ok(!/body\?\.completed\b|watchedPct: clientWatchedPct/.test(post));
  });

  test('N-10: quiz submit hides answers on failure, needs a lesson, and limits attempts atomically', () => {
    const src = read('app/api/quiz/[quizId]/submit/route.ts');
    assert.ok(src.includes("return NextResponse.json({ score, passed: false, passingScore: quiz.passingScore, attemptId });"));
    assert.ok(src.includes("if (!lesson) return notFoundResponse('Quiz not found');"));
    assert.ok(src.includes('pg_advisory_xact_lock'));
    assert.ok(src.includes('recordLessonProgress('));
  });

  test('N-22: the lesson page has no un-complete action and no quiz skip button', () => {
    const src = read('app/courses/[slug]/learn/page.tsx');
    assert.ok(!src.includes('prev.filter((i) => i !== lessonId)'));
    assert.ok(!src.includes("'Mark Completed'"));
    assert.ok(!/explicitComplete|completed: true,\s*\n\s*watchedPct/.test(src));
  });
});
