// Homepage modals (<dialog class="modal_dialog">): opened by [data-modal-trigger] or a link to
// #<modal id>, or by ?modal-id=<id> in the URL; closed by [data-modal-close], Escape or the backdrop.
import { gsap } from 'gsap';
import { Disposer } from './disposer';

type Lenis = { start?: () => void; stop?: () => void };
const lenis = (): Lenis | undefined => (window as unknown as { lenis?: Lenis }).lenis;

export function initModals(root: HTMLElement): Disposer {
  const d = new Disposer();

  root.querySelectorAll<HTMLDialogElement>('dialog.modal_dialog').forEach((modal) => {
    const modalId = modal.getAttribute('data-modal-target');
    const variant = modal.getAttribute('data-wf--modal--variant');
    let lastFocused: Element | null = null;

    let tl: gsap.core.Timeline | null = null;
    const ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: true, onReverseComplete: resetModal });
      if (variant === 'side-panel') {
        tl.fromTo('.modal_backdrop', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
        tl.from('.modal_content', { xPercent: 100, duration: 0.3, ease: 'power1.out' }, '<');
      } else if (variant === 'full-screen') {
        tl.set('.modal_backdrop', { opacity: 0 });
        tl.from('.modal_content', { opacity: 0, duration: 0.2, ease: 'power1.out' });
        tl.from('.modal_slot', { opacity: 0, y: '2rem', duration: 0.2, ease: 'power1.out' }, '<0.1');
      } else {
        tl.fromTo('.modal_backdrop', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
        tl.from('.modal_content', { opacity: 0, y: '6rem', duration: 0.3, ease: 'power1.out' }, '<');
      }
    }, modal);
    d.add(() => ctx.revert());

    function resetModal() {
      const l = lenis();
      if (l?.start) l.start();
      else document.body.style.overflow = '';
      modal.close();
      if (lastFocused instanceof HTMLElement) lastFocused.focus();
      window.dispatchEvent(new CustomEvent('modal-close', { detail: { modal } }));
    }
    function openModal() {
      const l = lenis();
      if (l?.stop) l.stop();
      else document.body.style.overflow = 'hidden';
      lastFocused = document.activeElement;
      modal.showModal();
      tl?.play();
      modal.querySelectorAll<HTMLElement>('[data-modal-scroll]').forEach((el) => (el.scrollTop = 0));
      window.dispatchEvent(new CustomEvent('modal-open', { detail: { modal } }));
    }
    function closeModal() {
      if (tl) tl.reverse();
      else resetModal();
    }

    if (modalId && new URLSearchParams(location.search).get('modal-id') === modalId) {
      openModal();
      const url = new URL(location.href);
      url.searchParams.delete('modal-id');
      history.replaceState({}, '', url);
    }
    d.on(modal, 'cancel', (e) => {
      e.preventDefault();
      closeModal();
    });
    d.on(modal, 'click', (e) => {
      if ((e.target as Element).closest('[data-modal-close]')) closeModal();
    });
    d.on(document, 'click', (e) => {
      if (!modalId) return;
      const trigger = (e.target as Element).closest(`[data-modal-trigger='${modalId}'], a[href='#${modalId}']`);
      if (!trigger) return;
      if (trigger.tagName === 'A') e.preventDefault();
      openModal();
    });
    d.add(() => {
      if (modal.open) modal.close();
    });
  });

  return d;
}
