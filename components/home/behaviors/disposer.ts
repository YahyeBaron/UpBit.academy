// Collects listeners, timers and observers set up by a homepage behaviour so React can undo them
// when the page unmounts (client navigation, or Strict Mode's extra mount in development).
export class Disposer {
  private fns: Array<() => void> = [];

  add(fn: () => void): void {
    this.fns.push(fn);
  }

  on<E extends Event = Event>(
    target: EventTarget,
    type: string,
    fn: (e: E) => void,
    options?: boolean | AddEventListenerOptions,
  ): void {
    const listener = fn as unknown as EventListener;
    target.addEventListener(type, listener, options);
    this.add(() => target.removeEventListener(type, listener, options));
  }

  observe(observer: IntersectionObserver | ResizeObserver, el: Element): void {
    observer.observe(el);
    this.add(() => observer.disconnect());
  }

  dispose(): void {
    for (const fn of this.fns.reverse()) fn();
    this.fns = [];
  }
}

export type Behavior = (root: HTMLElement) => Disposer;

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True when a focus event came from the keyboard (":focus-visible"), so mouse clicks don't pause autoplay. */
export function isKeyboardFocus(e: FocusEvent): boolean {
  try {
    return (e.target as Element).matches(':focus-visible');
  } catch {
    return true;
  }
}
