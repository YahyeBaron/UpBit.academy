// Homepage video player ([data-bunny-player-init]): custom play/pause, mute, fullscreen, a scrubbable
// timeline and controls that hide when idle. The page has one player, a lazy-loaded MP4
// (data-player-lazy="true"): nothing downloads until the visitor presses play.
import { Disposer } from './disposer';

type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type WebkitVideo = HTMLVideoElement & {
  webkitSupportsFullscreen?: boolean;
  webkitDisplayingFullscreen?: boolean;
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
};

const pad2 = (n: number) => (n < 10 ? '0' : '') + n;
export function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? h + ':' + pad2(m) + ':' + pad2(r) : pad2(m) + ':' + pad2(r);
}
function safePlay(video: HTMLVideoElement) {
  video.play()?.catch(() => {});
}

export function initVideoPlayers(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>('[data-bunny-player-init]').forEach((player) => {
    const src = player.getAttribute('data-player-src');
    const video = player.querySelector('video') as WebkitVideo | null;
    if (!src || !video) return;
    const doc = document as WebkitDocument;

    const setStatus = (s: string) => {
      if (player.getAttribute('data-player-status') !== s) player.setAttribute('data-player-status', s);
    };
    const setMuted = (v: boolean) => {
      video.muted = v;
      player.setAttribute('data-player-muted', video.muted ? 'true' : 'false');
    };
    const setFs = (v: boolean) => player.setAttribute('data-player-fullscreen', v ? 'true' : 'false');
    const setActivated = (v: boolean) => player.setAttribute('data-player-activated', v ? 'true' : 'false');
    if (!player.hasAttribute('data-player-activated')) setActivated(false);

    const timeline = player.querySelector<HTMLElement>('[data-player-timeline]');
    const progressBar = player.querySelector<HTMLElement>('[data-player-progress]');
    const bufferedBar = player.querySelector<HTMLElement>('[data-player-buffered]');
    const handle = player.querySelector<HTMLElement>('[data-player-timeline-handle]');
    const durationEls = player.querySelectorAll('[data-player-time-duration]');
    const progressEls = player.querySelectorAll('[data-player-time-progress]');
    const setText = (nodes: NodeListOf<Element>, text: string) => nodes.forEach((n) => (n.textContent = text));

    const updateSize = player.getAttribute('data-player-update-size');
    const lazy = player.getAttribute('data-player-lazy') === 'true';
    const autoplay = player.getAttribute('data-player-autoplay') === 'true';
    let pendingPlay = false;

    if (autoplay) {
      setMuted(true);
      video.loop = true;
    } else {
      setMuted(player.getAttribute('data-player-muted') === 'true');
    }
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.playsInline = true;
    video.disableRemotePlayback = true;
    if (autoplay) video.autoplay = false;

    const readyIfIdle = () => {
      if (!pendingPlay && player.getAttribute('data-player-activated') !== 'true' && player.getAttribute('data-player-status') === 'idle') {
        player.setAttribute('data-player-status', 'ready');
      }
    };
    const setRatio = (w: number, h: number) => {
      if (updateSize !== 'true' || !w || !h) return;
      const before = player.querySelector<HTMLElement>('[data-player-before]');
      if (before) before.style.paddingTop = (h / w) * 100 + '%';
    };
    const ratioFromVideo = () => {
      if (updateSize !== 'true') return;
      const before = player.querySelector<HTMLElement>('[data-player-before]');
      if (!before) return;
      const hasPad = before.style.paddingTop && before.style.paddingTop !== '0%';
      if (!hasPad && video.videoWidth && video.videoHeight) setRatio(video.videoWidth, video.videoHeight);
    };

    let attached = false;
    const attach = () => {
      if (attached) return;
      attached = true;
      video.src = src;
    };
    if (lazy) video.preload = 'none';
    else attach();

    // Undo what this player set on the <video>, so a second mount starts clean.
    d.add(() => {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        /* ignore */
      }
    });

    function togglePlay() {
      if (video!.paused || video!.ended) {
        if (lazy && !attached) attach();
        pendingPlay = true;
        setStatus('loading');
        safePlay(video!);
      } else {
        video!.pause();
      }
    }
    function toggleMute() {
      video!.muted = !video!.muted;
      player.setAttribute('data-player-muted', video!.muted ? 'true' : 'false');
    }
    const isFs = () => !!(document.fullscreenElement || doc.webkitFullscreenElement);
    function enterFs() {
      if (typeof player.requestFullscreen === 'function') return player.requestFullscreen();
      if (typeof video!.requestFullscreen === 'function') return video!.requestFullscreen();
      if (video!.webkitSupportsFullscreen && video!.webkitEnterFullscreen) video!.webkitEnterFullscreen();
    }
    function exitFs() {
      if (typeof document.exitFullscreen === 'function') return document.exitFullscreen();
      if (doc.webkitExitFullscreen) return doc.webkitExitFullscreen();
      if (video!.webkitDisplayingFullscreen && video!.webkitExitFullscreen) video!.webkitExitFullscreen();
    }
    const toggleFs = () => (isFs() || video.webkitDisplayingFullscreen ? exitFs() : enterFs());
    d.on(document, 'fullscreenchange', () => setFs(isFs()));
    d.on(document, 'webkitfullscreenchange', () => setFs(isFs()));
    d.on(video, 'webkitbeginfullscreen', () => setFs(true));
    d.on(video, 'webkitendfullscreen', () => setFs(false));

    d.on(player, 'click', (e) => {
      const btn = (e.target as Element).closest('[data-player-control]');
      if (!btn || !player.contains(btn)) return;
      const type = btn.getAttribute('data-player-control');
      if (type === 'play' || type === 'pause' || type === 'playpause') togglePlay();
      else if (type === 'mute') toggleMute();
      else if (type === 'fullscreen') toggleFs();
    });

    const updateTimes = () => {
      if (durationEls.length) setText(durationEls, formatTime(video.duration));
      if (progressEls.length) setText(progressEls, formatTime(video.currentTime));
    };
    d.on(video, 'timeupdate', updateTimes);
    d.on(video, 'loadedmetadata', () => { updateTimes(); ratioFromVideo(); });
    d.on(video, 'loadeddata', ratioFromVideo);
    d.on(video, 'playing', ratioFromVideo);
    d.on(video, 'durationchange', updateTimes);

    let rafId = 0;
    const updateProgress = () => {
      if (!video.duration) return;
      const pct = (video.currentTime / video.duration) * 100;
      if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + pct) + '%)';
      if (handle) handle.style.left = pct + '%';
    };
    const loop = () => {
      updateProgress();
      if (!video.paused && !video.ended) rafId = requestAnimationFrame(loop);
    };
    d.add(() => cancelAnimationFrame(rafId));
    const updateBuffered = () => {
      if (!bufferedBar || !video.duration || !video.buffered.length) return;
      const end = video.buffered.end(video.buffered.length - 1);
      bufferedBar.style.transform = 'translateX(' + (-100 + (end / video.duration) * 100) + '%)';
    };
    d.on(video, 'progress', updateBuffered);
    d.on(video, 'loadedmetadata', updateBuffered);
    d.on(video, 'durationchange', updateBuffered);

    d.on(video, 'play', () => { setActivated(true); cancelAnimationFrame(rafId); loop(); setStatus('playing'); });
    d.on(video, 'playing', () => { pendingPlay = false; setStatus('playing'); });
    d.on(video, 'pause', () => { pendingPlay = false; cancelAnimationFrame(rafId); updateProgress(); setStatus('paused'); });
    d.on(video, 'waiting', () => setStatus('loading'));
    d.on(video, 'canplay', readyIfIdle);
    d.on(video, 'ended', () => { pendingPlay = false; cancelAnimationFrame(rafId); updateProgress(); setStatus('paused'); setActivated(false); });

    // Scrubbing
    if (timeline) {
      let dragging = false;
      let wasPlaying = false;
      let targetTime = 0;
      let lastSeek = 0;
      let rect: DOMRect | null = null;
      d.on(window, 'resize', () => { if (!dragging) rect = null; });
      const fractionAt = (x: number) => {
        if (!rect) rect = timeline.getBoundingClientRect();
        return Math.min(Math.max((x - rect.left) / rect.width, 0), 1);
      };
      const preview = (f: number) => {
        if (!video.duration) return;
        if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + f * 100) + '%)';
        if (handle) handle.style.left = f * 100 + '%';
        if (progressEls.length) setText(progressEls, formatTime(f * video.duration));
      };
      const maybeSeek = (now: number) => {
        if (!video.duration || now - lastSeek < 180) return;
        lastSeek = now;
        video.currentTime = targetTime;
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const f = fractionAt(e.clientX);
        targetTime = f * video.duration;
        preview(f);
        maybeSeek(performance.now());
        e.preventDefault();
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        player.setAttribute('data-timeline-drag', 'false');
        rect = null;
        video.currentTime = targetTime;
        if (wasPlaying) safePlay(video);
        else { updateProgress(); updateTimes(); }
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      const onDown = (e: PointerEvent) => {
        if (!video.duration) return;
        dragging = true;
        wasPlaying = !video.paused && !video.ended;
        if (wasPlaying) video.pause();
        player.setAttribute('data-timeline-drag', 'true');
        rect = timeline.getBoundingClientRect();
        const f = fractionAt(e.clientX);
        targetTime = f * video.duration;
        preview(f);
        maybeSeek(performance.now());
        timeline.setPointerCapture?.(e.pointerId);
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp, { passive: true });
        e.preventDefault();
      };
      d.on(timeline, 'pointerdown', onDown, { passive: false });
      if (handle) d.on(handle, 'pointerdown', onDown, { passive: false });
      d.add(() => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      });
    }

    // Controls show on pointer activity and hide after 3 s idle.
    let hoverTimer: ReturnType<typeof setTimeout> | undefined;
    const setHover = (state: string) => {
      if (player.getAttribute('data-player-hover') !== state) player.setAttribute('data-player-hover', state);
    };
    const wake = () => {
      setHover('active');
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => setHover('idle'), 3000);
    };
    d.add(() => clearTimeout(hoverTimer));
    d.on(player, 'pointerdown', wake);
    d.on(document, 'fullscreenchange', wake);
    d.on(document, 'webkitfullscreenchange', wake);
    let tracking = false;
    const onGlobalMove = (e: PointerEvent) => {
      const r = player.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) wake();
    };
    d.on(player, 'pointerenter', () => {
      wake();
      if (!tracking) {
        tracking = true;
        window.addEventListener('pointermove', onGlobalMove, { passive: true });
      }
    });
    d.on(player, 'pointerleave', () => {
      setHover('idle');
      clearTimeout(hoverTimer);
      if (tracking) {
        tracking = false;
        window.removeEventListener('pointermove', onGlobalMove);
      }
    });
    d.add(() => window.removeEventListener('pointermove', onGlobalMove));

    // Autoplay players play while on screen and pause when scrolled away.
    if (autoplay) {
      d.observe(
        new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && entry.intersectionRatio > 0) {
                if (lazy && !attached) attach();
                if (video.paused) {
                  pendingPlay = true;
                  setStatus('loading');
                  safePlay(video);
                } else setStatus('playing');
              } else if (!video.paused && !video.ended) {
                video.pause();
                setStatus('paused');
              }
            });
          },
          { threshold: 0.1 },
        ),
        player,
      );
    }
  });
  return d;
}
