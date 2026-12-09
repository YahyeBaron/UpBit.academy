/**
 * Real lesson durations from Mux (UI plan, phase 6).
 *
 * Lesson videos use public playback IDs, so the length can be read from the public HLS
 * stream without API credentials: the master playlist lists the renditions, and a
 * rendition playlist lists every segment with its length (#EXTINF). Their sum is the
 * running time. Signed playback IDs return 403 here, and the result is null.
 *
 * Server-only (network). Pure parsers are exported for tests.
 */

const MUX_STREAM = 'https://stream.mux.com/';

/** Mux playback IDs are alphanumeric. Anything else is never sent anywhere. */
export function isMuxPlaybackId(id: string | null | undefined): id is string {
  return typeof id === 'string' && /^[A-Za-z0-9]{10,100}$/.test(id);
}

/** Only follow playlist links that stay on Mux over https. */
function isMuxUrl(url: URL): boolean {
  return url.protocol === 'https:' && (url.hostname === 'mux.com' || url.hostname.endsWith('.mux.com'));
}

/**
 * The URL of the first media playlist in a master playlist: the first video variant
 * (the line after #EXT-X-STREAM-INF), else the first audio rendition (URI="..."). Null if
 * none, or if the link leaves Mux.
 */
export function firstMediaPlaylistUrl(master: string, baseUrl: string): string | null {
  const lines = master.split(/\r?\n/).map((l) => l.trim());
  let candidate: string | null = null;
  for (let i = 0; i < lines.length && !candidate; i++) {
    if (lines[i].startsWith('#EXT-X-STREAM-INF')) {
      const next = lines.slice(i + 1).find((l) => l && !l.startsWith('#'));
      if (next) candidate = next;
    }
  }
  if (!candidate) {
    const media = lines.find((l) => l.startsWith('#EXT-X-MEDIA') && /URI="[^"]+"/.test(l));
    if (media) candidate = /URI="([^"]+)"/.exec(media)![1];
  }
  if (!candidate) return null;
  try {
    const url = new URL(candidate, baseUrl);
    return isMuxUrl(url) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Sum of the #EXTINF segment lengths in a media playlist, in seconds. Null if there are none. */
export function sumSegmentSeconds(media: string): number | null {
  let total = 0;
  let found = false;
  for (const m of media.matchAll(/^#EXTINF:\s*([0-9]+(?:\.[0-9]+)?)/gm)) {
    total += Number(m[1]);
    found = true;
  }
  return found && total > 0 ? total : null;
}

type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; text(): Promise<string> }>;

async function getText(url: string, fetchImpl: FetchLike, timeoutMs: number): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The video's running time in whole seconds, read from its public Mux stream.
 * Null when the ID is invalid, the stream is signed or missing, or Mux doesn't answer.
 */
export async function fetchMuxDurationSeconds(
  playbackId: string | null | undefined,
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
  timeoutMs = 8000
): Promise<number | null> {
  if (!isMuxPlaybackId(playbackId)) return null;
  const masterUrl = `${MUX_STREAM}${playbackId}.m3u8`;
  const master = await getText(masterUrl, fetchImpl, timeoutMs);
  if (!master) return null;
  // A playlist that already has segments is a media playlist.
  const direct = sumSegmentSeconds(master);
  if (direct !== null) return Math.round(direct);
  const mediaUrl = firstMediaPlaylistUrl(master, masterUrl);
  if (!mediaUrl) return null;
  const media = await getText(mediaUrl, fetchImpl, timeoutMs);
  const seconds = media ? sumSegmentSeconds(media) : null;
  return seconds === null ? null : Math.round(seconds);
}
