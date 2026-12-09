/**
 * Lesson durations come from the video (UI plan, phase 6): read from the public Mux
 * stream, filled in on admin save, and "—" for lessons without a video.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  isMuxPlaybackId,
  firstMediaPlaylistUrl,
  sumSegmentSeconds,
  fetchMuxDurationSeconds,
} from '../lib/mux-duration.ts';
import {
  formatLessonClock,
  lessonHasVideo,
  lessonDurationLabel,
  courseDuration,
} from '../lib/course-stats.ts';
import { fillVideoDurations } from '../lib/courses/lesson-durations.ts';

const ID = 'iybZvocdgFrKRGg81D01oZhOC2vAdl02QZxPOspT00sY68';
const MASTER = `#EXTM3U
#EXT-X-VERSION:5
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="Default",URI="https://manifest.fastly.mux.com/abc/audio.m3u8?sig=1"
#EXT-X-STREAM-INF:BANDWIDTH=595100,RESOLUTION=640x360
https://manifest.fastly.mux.com/abc/rendition.m3u8?sig=2
#EXT-X-STREAM-INF:BANDWIDTH=2000000
https://manifest.fastly.mux.com/abc/rendition-hd.m3u8`;
const MEDIA = `#EXTM3U
#EXT-X-TARGETDURATION:5
#EXTINF:5.005,
seg0.ts
#EXTINF:5.005,
seg1.ts
#EXTINF:2.5,
seg2.ts
#EXT-X-ENDLIST`;

describe('Reading the running time from the Mux stream', () => {
  test('playback IDs are checked before any request', () => {
    assert.ok(isMuxPlaybackId(ID));
    for (const bad of ['', 'short', '../../etc', 'abc.def.ghi.jkl', 'http://x.y/z', null, undefined]) {
      assert.strictEqual(isMuxPlaybackId(bad as string), false, String(bad));
    }
  });

  test('the first video rendition is followed', () => {
    assert.strictEqual(
      firstMediaPlaylistUrl(MASTER, `https://stream.mux.com/${ID}.m3u8`),
      'https://manifest.fastly.mux.com/abc/rendition.m3u8?sig=2'
    );
  });

  test('links that leave Mux or https are refused', () => {
    const evil = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://evil.example.com/x.m3u8';
    assert.strictEqual(firstMediaPlaylistUrl(evil, 'https://stream.mux.com/a.m3u8'), null);
    const plain = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttp://manifest.mux.com/x.m3u8';
    assert.strictEqual(firstMediaPlaylistUrl(plain, 'https://stream.mux.com/a.m3u8'), null);
    const lookalike = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://mux.com.evil.io/x.m3u8';
    assert.strictEqual(firstMediaPlaylistUrl(lookalike, 'https://stream.mux.com/a.m3u8'), null);
  });

  test('segment lengths are summed', () => {
    assert.strictEqual(sumSegmentSeconds(MEDIA), 12.51);
    assert.strictEqual(sumSegmentSeconds('#EXTM3U\n'), null);
  });

  test('fetch: master, then rendition, rounded to whole seconds', async () => {
    const calls: string[] = [];
    const fake = async (url: string) => {
      calls.push(url);
      return { ok: true, text: async () => (url.includes('stream.mux.com') ? MASTER : MEDIA) };
    };
    assert.strictEqual(await fetchMuxDurationSeconds(ID, fake), 13);
    assert.deepStrictEqual(calls, [`https://stream.mux.com/${ID}.m3u8`, 'https://manifest.fastly.mux.com/abc/rendition.m3u8?sig=2']);
  });

  test('fetch: signed or missing streams, errors and bad IDs give null', async () => {
    const forbidden = async () => ({ ok: false, text: async () => '' });
    const throws = async () => { throw new Error('offline'); };
    let called = false;
    const spy = async () => { called = true; return { ok: true, text: async () => MEDIA }; };
    assert.strictEqual(await fetchMuxDurationSeconds(ID, forbidden), null);
    assert.strictEqual(await fetchMuxDurationSeconds(ID, throws), null);
    assert.strictEqual(await fetchMuxDurationSeconds('../x', spy), null);
    assert.strictEqual(called, false);
  });
});

describe('Lesson duration labels', () => {
  test('clock format', () => {
    assert.strictEqual(formatLessonClock(256), '4:16');
    assert.strictEqual(formatLessonClock(59), '0:59');
    assert.strictEqual(formatLessonClock(3723), '1:02:03');
  });

  test('only video lessons with a video have a duration', () => {
    assert.strictEqual(lessonDurationLabel({ type: 'video', duration: '4:16', hasVideo: true }), '4:16');
    assert.strictEqual(lessonDurationLabel({ type: 'video', duration: '4:16', muxPlaybackId: ID }), '4:16');
    assert.strictEqual(lessonDurationLabel({ type: 'video', duration: '19:30' }), '—');
    assert.strictEqual(lessonDurationLabel({ type: 'video', duration: '19:30', hasVideo: false, muxPlaybackId: ID }), '—');
    assert.strictEqual(lessonDurationLabel({ type: 'quiz', duration: '12:30', muxPlaybackId: ID }), '—');
    assert.strictEqual(lessonHasVideo({ type: 'project', hasVideo: true }), false);
  });

  test('course totals count only lessons with a video', () => {
    const course = {
      curriculum: [{
        title: 's',
        lessons: [
          { id: 'a', title: 'a', type: 'video' as const, duration: '4:16', hasVideo: true },
          { id: 'b', title: 'b', type: 'video' as const, duration: '3:11', hasVideo: true },
          { id: 'c', title: 'c', type: 'video' as const, duration: '19:30' },
        ],
      }],
    };
    assert.strictEqual(courseDuration(course)?.seconds, 447);
    assert.strictEqual(courseDuration({ curriculum: [{ title: 's', lessons: [course.curriculum[0].lessons[2]] }] }), null);
  });
});

describe('Admin save fills durations from the video', () => {
  test('new or changed videos are read; unchanged ones keep their stored time; others untouched', async () => {
    const seen: string[] = [];
    const fetchDuration = async (id: string) => { seen.push(id); return id === 'failingVideo0001' ? null : 256; };
    const sections = [{
      lessons: [
        { id: 'new', type: 'video', muxPlaybackId: 'newVideo00000001', duration: '' },
        { id: 'same', type: 'video', muxPlaybackId: 'sameVideo0000001', duration: '99:99' },
        { id: 'changed', type: 'video', muxPlaybackId: 'otherVideo000001', duration: '3:00' },
        { id: 'fails', type: 'video', muxPlaybackId: 'failingVideo0001', duration: '12:30' },
        { id: 'novideo', type: 'video', muxPlaybackId: null, duration: '10:00' },
        { id: 'quiz', type: 'quiz', muxPlaybackId: 'quizVideo0000001', duration: '5:00' },
      ],
    }];
    const stored = new Map([
      ['same', { muxPlaybackId: 'sameVideo0000001', duration: '3:11' }],
      ['changed', { muxPlaybackId: 'oldVideo00000001', duration: '3:00' }],
    ]);
    const result = await fillVideoDurations(sections, stored, fetchDuration);
    const d = Object.fromEntries(sections[0].lessons.map((l) => [l.id, l.duration]));
    assert.deepStrictEqual(d, { new: '4:16', same: '3:11', changed: '4:16', fails: '', novideo: '10:00', quiz: '5:00' });
    assert.deepStrictEqual(seen.sort(), ['failingVideo0001', 'newVideo00000001', 'otherVideo000001']);
    assert.deepStrictEqual(result, { fetched: 2, failed: 1 });
  });
});

describe('No invented default durations', () => {
  const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
  test('saving and creating lessons never fills in a made-up duration', () => {
    assert.doesNotMatch(read('lib/validation-schemas.ts'), /duration: z\.string\(\)\.trim\(\)\.default\('10m'\)/);
    assert.doesNotMatch(read('lib/courses/curriculum-sync.ts'), /\|\| '10m'/);
    assert.doesNotMatch(read('lib/courses/curriculum-guard.ts'), /\|\| '10m'/);
    assert.doesNotMatch(read('app/api/admin/courses/route.ts'), /\|\| '10:00'/);
    assert.doesNotMatch(read('components/admin/course-editor.tsx'), /duration: '(10:00|12:30)'/);
  });
  test('pages show the label helper, not the stored text', () => {
    assert.doesNotMatch(read('components/course-detail-client.tsx'), /\{lesson\.duration\}/);
    assert.doesNotMatch(read('app/courses/[slug]/learn/page.tsx'), /\{(lesson|activeLesson)\.duration\}/);
  });
});
