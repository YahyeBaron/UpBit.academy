/**
 * Plan 2.3 (audit N-15) plus resource and video lockdown:
 * - notes and discussion posts are stored as plain text, exactly as typed (no HTML escaping);
 * - only staff (admin session, ADMIN, INSTRUCTOR) can upload or delete course resources;
 *   students can still open and download them;
 * - lesson videos are never offered as downloads.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { sanitizeText } from '../lib/sanitize.ts';
import { canManageCourseResources, isVideoResource } from '../lib/courses/resources.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const LEARN_PAGE = 'app/courses/[slug]/learn/page.tsx';

describe('N-15: plain-text notes and posts', () => {
  test('text is stored as typed, not HTML-escaped', () => {
    assert.strictEqual(sanitizeText('Tom & Jerry'), 'Tom & Jerry');
    assert.strictEqual(sanitizeText('if (a < b && c > d) return "ok";'), 'if (a < b && c > d) return "ok";');
    assert.strictEqual(sanitizeText("it's <b>bold</b>"), "it's <b>bold</b>");
  });

  test('keeps line breaks, normalises line endings, trims', () => {
    assert.strictEqual(sanitizeText('  line 1\r\nline 2  \r\n\r\n\r\n\r\nline 3 \n'), 'line 1\nline 2\n\nline 3');
    assert.strictEqual(sanitizeText('\tindented code'), 'indented code');
    assert.strictEqual(sanitizeText('a\n\tb'), 'a\n\tb');
  });

  test('removes control and invisible characters', () => {
    assert.strictEqual(sanitizeText('a\u0000b\u0007c\u007Fd'), 'abcd');
    assert.strictEqual(sanitizeText('pay\u202Eexe.pdf'), 'payexe.pdf'); // bidi override
    assert.strictEqual(sanitizeText('zero\u200Bwidth\uFEFF'), 'zerowidth');
  });

  test('keeps zero-width joiners used by emoji and some scripts', () => {
    assert.strictEqual(sanitizeText('dev \u{1F469}\u200D\u{1F4BB}'), 'dev \u{1F469}\u200D\u{1F4BB}');
    assert.strictEqual(sanitizeText('\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645'), '\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645');
  });

  test('single-line fields fold whitespace; non-strings become empty', () => {
    assert.strictEqual(sanitizeText('  My\n  question\ttitle ', { singleLine: true }), 'My question title');
    assert.strictEqual(sanitizeText(undefined), '');
    assert.strictEqual(sanitizeText({ $gt: '' }), '');
    assert.strictEqual(sanitizeText(42), '');
  });

  test('Unicode is normalised (NFC) so lengths and comparisons are stable', () => {
    assert.strictEqual(sanitizeText('Cafe\u0301'), 'Caf\u00E9');
    assert.strictEqual(sanitizeText('مرحبا 👋'), 'مرحبا 👋');
  });

  test('nothing renders stored text as HTML, so plain text is safe to store', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(tsx|ts)$/.test(name)) files.push(p);
      }
    };
    walk('app');
    walk('components');
    const offenders = files.filter((f) => read(f).includes('dangerouslySetInnerHTML'));
    assert.deepStrictEqual(offenders, []);
  });

  test('the lesson page shows notes and posts with their line breaks', () => {
    const src = read(LEARN_PAGE);
    assert.ok(src.includes('whitespace-pre-wrap break-words">{note.content}'));
    assert.ok(src.includes('whitespace-pre-wrap break-words">{thread.content}'));
    assert.ok(src.includes('whitespace-pre-wrap break-words">{reply.content}'));
  });
});

describe('Course resources: staff upload, students read', () => {
  test('only an admin session, ADMIN or INSTRUCTOR may manage resources', () => {
    assert.strictEqual(canManageCourseResources({ adminSessionActive: false, role: 'student' }), false);
    assert.strictEqual(canManageCourseResources({ adminSessionActive: false, role: null }), false);
    assert.strictEqual(canManageCourseResources({ adminSessionActive: false, role: 'ADMIN' }), true);
    assert.strictEqual(canManageCourseResources({ adminSessionActive: false, role: 'INSTRUCTOR' }), true);
    assert.strictEqual(canManageCourseResources({ adminSessionActive: true, role: 'student' }), true);
  });

  test('the UploadThing course uploader is staff-only and checks the course and lesson', () => {
    const src = read('app/api/uploadthing/core.ts');
    const uploader = src.slice(src.indexOf('courseResourceUploader'));
    assert.ok(uploader.includes('requireResourceManager()'));
    assert.ok(uploader.includes('validateLessonRelationship(courseId, lessonId)'));
    assert.ok(!/video\s*:/.test(uploader), 'no video file type on the uploader');
  });

  test('resource POST and DELETE are staff-only; GET stays open to enrolled students', () => {
    const src = read('app/api/resources/route.ts');
    const section = (name: string) => src.slice(src.indexOf(`export async function ${name}`)).split('export async function')[1];
    assert.ok(section('POST').includes('requireResourceManager()'));
    assert.ok(section('DELETE').includes('requireResourceManager()'));
    assert.ok(section('GET').includes('requireCourseAccess('));
  });

  test('students see no upload box on the lesson page; resources stay downloadable', () => {
    const src = read(LEARN_PAGE);
    assert.ok(!src.includes('UploadDropzone'));
    assert.ok(!src.includes('courseResourceUploader'));
    assert.ok(src.includes('href={res.url}'));
  });
});

describe('Lesson videos are never downloadable', () => {
  test('video files are rejected as resources, by type or by name', () => {
    assert.strictEqual(isVideoResource('lesson-1.mp4', 'application/octet-stream'), true);
    assert.strictEqual(isVideoResource('lesson.MOV', 'application/zip'), true);
    assert.strictEqual(isVideoResource('playlist.m3u8', 'text/plain'), true);
    assert.strictEqual(isVideoResource('clip', 'video/webm'), true);
    assert.strictEqual(isVideoResource('slides.pdf', 'application/pdf'), false);
    assert.strictEqual(isVideoResource('starter.zip', 'application/zip'), false);
  });

  test('the resources allowlist has no video types', () => {
    const src = read('app/api/resources/route.ts');
    const list = src.slice(src.indexOf('ALLOWED_MIME_TYPES'), src.indexOf(']);'));
    assert.ok(!list.includes("'video/"));
  });

  test('the player blocks the right-click menu and has no download link', () => {
    const src = read(LEARN_PAGE);
    assert.ok(src.includes('onContextMenu={(e) => e.preventDefault()}'));
    assert.ok(!/stream\.mux\.com\/[^'"`]*\.mp4/.test(src));
  });
});
