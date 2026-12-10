// Small homepage behaviours: the cohort journey animation, the admission steps line, "Read more",
// lead forms, tabs, the FAQ accordion and count-up numbers. Each one works on the server-rendered
// markup and returns a Disposer that undoes it.
import { Disposer, prefersReducedMotion } from './disposer';

/** Cohort section: lights the semester stages one by one while the widget is on screen. */
export function initCohortJourney(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>("[data-bsl='root']").forEach((el) => {
    const stages = Array.from(el.querySelectorAll<HTMLElement>('[data-bsl-stage]'));
    const wires = Array.from(el.querySelectorAll<HTMLElement>('[data-bsl-wire]'));
    const fill = el.querySelector<HTMLElement>('[data-bsl=fill]');
    const marker = el.querySelector<HTMLElement>('[data-bsl=marker]');
    const month = el.querySelector<HTMLElement>('[data-bsl=month]');
    if (!fill || !marker || !month) return;

    let step = -1;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const timeouts = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timeouts.delete(t);
        fn();
      }, ms);
      timeouts.add(t);
      return t;
    };
    d.add(() => timeouts.forEach(clearTimeout));

    function setJourney(n: number) {
      step = n;
      stages.forEach((s, k) => s.classList.toggle('lit', k <= n));
      wires.forEach((w, k) => w.classList.toggle('done', k < n));
      const m = Math.min(12, Math.max(0, (n + 1) * 3));
      const pct = (m / 12) * 100 + '%';
      fill!.style.width = pct;
      marker!.style.left = pct;
      month!.textContent = 'MONTH ' + m + ' / 12';
    }
    function tick() {
      const next = step + 1;
      if (next > 4) {
        setJourney(-1);
        timer = later(tick, 900);
        return;
      }
      const wire = next > 0 ? wires[next - 1] : undefined;
      if (wire) {
        wire.classList.remove('go');
        void wire.offsetWidth; // restart the CSS animation
        wire.classList.add('go');
      }
      later(() => setJourney(next), next > 0 ? 700 : 0);
      timer = later(tick, next === 4 ? 3600 : 1900);
    }

    setJourney(-1);
    if (prefersReducedMotion()) {
      setJourney(4);
      return;
    }
    d.observe(
      new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            if (!timer) tick();
          } else {
            if (timer) clearTimeout(timer);
            timer = null;
          }
        },
        { threshold: 0.15 },
      ),
      el,
    );
  });
  return d;
}

/** Admission steps: fills each connector line as the page scrolls and marks steps as reached. */
export function initProcessSteps(root: HTMLElement): Disposer {
  const d = new Disposer();
  const el = root.querySelector<HTMLElement>('[data-process-steps]');
  if (!el || prefersReducedMotion()) return d;
  const steps = el.querySelectorAll<HTMLElement>('.process_step');
  let queued = false;
  el.classList.add('is-animated');
  d.add(() => el.classList.remove('is-animated'));

  function update() {
    queued = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const trigger = atBottom ? Infinity : window.innerHeight * 0.6;
    steps.forEach((step) => {
      const num = step.querySelector('.process_step_number');
      if (!num) return;
      const dot = num.getBoundingClientRect();
      step.classList.toggle('is-reached', dot.top + dot.height / 2 <= trigger);
      const fill = step.querySelector<HTMLElement>('.process_step_line-fill');
      if (!fill || !fill.parentElement) return;
      const line = fill.parentElement.getBoundingClientRect();
      fill.style.transform = 'scaleY(' + Math.min(Math.max((trigger - line.top) / line.height, 0), 1) + ')';
    });
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  d.on(window, 'scroll', queue, { passive: true });
  d.on(window, 'resize', queue);
  update();
  return d;
}

/** "Read more" / "Read less" toggles. */
export function initReadMore(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>('[data-read-more="wrapper"]').forEach((wrapper) => {
    const content = wrapper.querySelector('[data-read-more="content"]');
    const button = wrapper.querySelector('[data-read-more="toggle"]');
    const text = wrapper.querySelector('[data-read-more="text"]');
    if (!content || !button) return;
    const setState = (open: boolean) => {
      content.setAttribute('data-state', open ? 'expanded' : 'collapsed');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (text) text.textContent = open ? 'Read less' : 'Read more';
    };
    setState(false);
    d.on(button, 'click', (e) => {
      e.preventDefault();
      setState(content.getAttribute('data-state') !== 'expanded');
    });
  });
  return d;
}

/**
 * Lead forms (.w-form): submitting hides the form and shows its success message. The forms are not
 * sent anywhere yet; this is what the Webflow page did too.
 */
export function initLeadForms(root: HTMLElement): Disposer {
  const d = new Disposer();
  d.on(
    root,
    'submit',
    (e) => {
      const form = (e.target as Element | null)?.closest?.('.w-form form') as HTMLFormElement | null;
      if (!form) return;
      e.preventDefault();
      e.stopPropagation();
      const done = form.closest('.w-form')?.querySelector<HTMLElement>('.w-form-done');
      form.style.display = 'none';
      if (done) done.style.display = 'block';
    },
    true,
  );
  return d;
}

/** Webflow tabs (.w-tabs): clicking a tab link shows its pane. */
export function initTabs(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>('.w-tabs').forEach((tabs) => {
    const links = tabs.querySelectorAll<HTMLElement>('.w-tab-link');
    const panes = tabs.querySelectorAll<HTMLElement>('.w-tab-pane');
    links.forEach((link) => {
      d.on(link, 'click', (e) => {
        e.preventDefault();
        const name = link.getAttribute('data-w-tab');
        links.forEach((l) => {
          const active = l === link;
          l.classList.toggle('w--current', active);
          l.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panes.forEach((p) => p.classList.toggle('w--tab-active', p.getAttribute('data-w-tab') === name));
      });
    });
  });
  return d;
}

/** FAQ accordion: clicking a question opens it and, with close-siblings, closes the others. */
export function initAccordion(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>('[data-accordion-css-init]').forEach((accordion) => {
    const closeSiblings = accordion.getAttribute('data-accordion-close-siblings') === 'true';
    d.on(accordion, 'click', (e) => {
      const toggle = (e.target as Element).closest('[data-accordion-toggle]');
      const item = toggle?.closest('[data-accordion-status]');
      if (!item) return;
      const isActive = item.getAttribute('data-accordion-status') === 'active';
      item.setAttribute('data-accordion-status', isActive ? 'not-active' : 'active');
      if (closeSiblings && !isActive) {
        accordion.querySelectorAll('[data-accordion-status="active"]').forEach((sibling) => {
          if (sibling !== item) sibling.setAttribute('data-accordion-status', 'not-active');
        });
      }
    });
  });
  return d;
}

/** Numbers marked data-count-up (e.g. "100%") count up from 0 when they scroll into view. */
export function initCountUp(root: HTMLElement): Disposer {
  const d = new Disposer();
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-count-up]'));
  if (!els.length || !('IntersectionObserver' in window) || prefersReducedMotion()) return d;

  type Item = { target: number; decimals: number; commas: boolean; duration: number; num: HTMLSpanElement; played: boolean; frame: number };
  const items = new Map<Element, Item>();
  const ease = (t: number) => 1 - Math.pow(1 - t, 4);
  const format = (n: number, item: Item) => {
    const s = n.toFixed(item.decimals);
    return item.commas ? s.replace(/^\d+/, (i) => i.replace(/\B(?=(\d{3})+$)/g, ',')) : s;
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const item = items.get(entry.target);
        if (!item) return;
        if (entry.intersectionRatio >= 0.5 && !item.played) {
          item.played = true;
          const start = performance.now();
          cancelAnimationFrame(item.frame);
          const step = (now: number) => {
            const p = Math.min(Math.max((now - start) / item.duration, 0), 1);
            item.num.textContent = format(item.target * ease(p), item);
            if (p < 1) item.frame = requestAnimationFrame(step);
          };
          item.frame = requestAnimationFrame(step);
        } else if (!entry.isIntersecting) {
          // Reset once fully out of view so it counts up again on the next scroll in.
          cancelAnimationFrame(item.frame);
          item.played = false;
          item.num.textContent = format(0, item);
        }
      });
    },
    { threshold: [0, 0.5] },
  );

  let cancelled = false;
  const originals = new Map<HTMLElement, string>();
  function setup() {
    if (cancelled) return;
    els.forEach((el) => {
      const match = (el.textContent || '').trim().match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
      if (!match) return;
      originals.set(el, el.textContent || '');
      const item: Item = {
        target: parseFloat(match[2].replace(/,/g, '')),
        decimals: (match[2].split('.')[1] || '').length,
        commas: match[2].includes(','),
        duration: parseInt(el.getAttribute('data-count-up') || '', 10) || 2000,
        num: document.createElement('span'),
        played: false,
        frame: 0,
      };
      el.setAttribute('aria-label', match[0]);
      el.textContent = match[1];
      el.appendChild(item.num);
      el.appendChild(document.createTextNode(match[3]));
      // Reserve the final number's width and right-align, so the text after it doesn't shift while counting.
      item.num.style.cssText = 'display:inline-block;text-align:right;font-variant-numeric:tabular-nums';
      item.num.textContent = match[2];
      item.num.style.minWidth =
        item.num.getBoundingClientRect().width / parseFloat(getComputedStyle(item.num).fontSize) + 'em';
      item.num.textContent = format(0, item);
      items.set(el, item);
      observer.observe(el);
    });
  }
  // Measure with the real web font, not the fallback.
  if (document.fonts?.ready) document.fonts.ready.then(setup);
  else setup();

  d.add(() => {
    cancelled = true;
    observer.disconnect();
    items.forEach((item) => cancelAnimationFrame(item.frame));
    originals.forEach((text, el) => {
      el.textContent = text;
      el.removeAttribute('aria-label');
    });
  });
  return d;
}
