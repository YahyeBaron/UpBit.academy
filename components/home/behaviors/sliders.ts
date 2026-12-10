// Homepage sliders: the "demand" report slider and the Swiper card rows.
import Swiper from 'swiper';
import { A11y, Keyboard, Mousewheel, Navigation, Pagination } from 'swiper/modules';
import { Disposer, isKeyboardFocus, prefersReducedMotion } from './disposer';

/**
 * Report slider ([data-report-slider='component']): arrows, bullets, arrow keys, swipe and autoplay
 * (data-autoplay, in ms). Autoplay pauses on hover, keyboard focus, off screen and in hidden tabs.
 */
export function initReportSliders(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>("[data-report-slider='component']").forEach((el) => {
    const mask = el.querySelector<HTMLElement>('.report-slider_mask');
    const track = el.querySelector<HTMLElement>('.report-slider_track');
    const slides = track ? (Array.from(track.children) as HTMLElement[]) : [];
    if (!mask || !track || slides.length < 2) return;

    const bulletList = el.querySelector<HTMLElement>('.report-slider_bullets');
    const prevBtn = el.querySelector("[data-report-slider='prev']");
    const nextBtn = el.querySelector("[data-report-slider='next']");
    const delay = parseInt(el.getAttribute('data-autoplay') || '', 10) || 0;
    const reduceMotion = prefersReducedMotion();
    let index = 0;
    let timer: ReturnType<typeof setInterval> | null = null;
    let hovered = false;
    let focused = false;
    let inView = true;
    const bullets: HTMLElement[] = [];

    // One bullet per slide, cloned from the first bullet in the markup.
    if (bulletList?.firstElementChild) {
      const original = bulletList.innerHTML;
      const template = bulletList.firstElementChild.cloneNode(true) as HTMLElement;
      template.classList.remove('is-active');
      bulletList.innerHTML = '';
      slides.forEach((_, i) => {
        const bullet = template.cloneNode(true) as HTMLElement;
        bullet.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        d.on(bullet, 'click', () => {
          goTo(i);
          play();
        });
        bulletList.appendChild(bullet);
        bullets.push(bullet);
      });
      d.add(() => {
        bulletList.innerHTML = original;
      });
    }

    slides.forEach((slide, i) => {
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', i + 1 + ' of ' + slides.length);
    });
    if (reduceMotion) track.style.transitionDuration = '0ms';

    // After the last slide it goes back to the first, and before the first to the last.
    function goTo(i: number) {
      index = (i + slides.length) % slides.length;
      track!.style.transform = 'translateX(' + index * -100 + '%)';
      slides.forEach((slide, n) => {
        const active = n === index;
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        if (active) slide.removeAttribute('inert');
        else slide.setAttribute('inert', '');
      });
      bullets.forEach((bullet, n) => {
        bullet.classList.toggle('is-active', n === index);
        if (n === index) bullet.setAttribute('aria-current', 'true');
        else bullet.removeAttribute('aria-current');
      });
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
    }
    function play() {
      stop();
      if (delay > 0 && !reduceMotion && !hovered && !focused && inView && !document.hidden) {
        timer = setInterval(() => goTo(index + 1), delay);
      }
      track!.setAttribute('aria-live', timer ? 'off' : 'polite');
    }
    d.add(stop);

    if (prevBtn) d.on(prevBtn, 'click', () => { goTo(index - 1); play(); });
    if (nextBtn) d.on(nextBtn, 'click', () => { goTo(index + 1); play(); });
    d.on<KeyboardEvent>(el, 'keydown', (e) => {
      if (e.key === 'ArrowLeft') { goTo(index - 1); play(); }
      if (e.key === 'ArrowRight') { goTo(index + 1); play(); }
    });

    let startX: number | null = null;
    let startY = 0;
    d.on<TouchEvent>(mask, 'touchstart', (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    d.on<TouchEvent>(mask, 'touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        goTo(index + (dx < 0 ? 1 : -1));
        play();
      }
    }, { passive: true });

    d.on(el, 'mouseenter', () => { hovered = true; play(); });
    d.on(el, 'mouseleave', () => { hovered = false; play(); });
    // Only keyboard focus pauses autoplay; a mouse click on an arrow shouldn't stop it for good.
    d.on<FocusEvent>(el, 'focusin', (e) => { focused = isKeyboardFocus(e); play(); });
    d.on<FocusEvent>(el, 'focusout', (e) => {
      if (!el.contains(e.relatedTarget as Node | null)) { focused = false; play(); }
    });
    d.on(document, 'visibilitychange', play);
    d.observe(
      new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; play(); }, { threshold: 0.25 }),
      el,
    );

    goTo(0);
    play();
  });
  return d;
}

/** Card rows ([data-swiper-group]): Swiper with arrows, bullets, wheel, keyboard and drag. */
export function initSwipers(root: HTMLElement): Disposer {
  const d = new Disposer();
  root.querySelectorAll<HTMLElement>('[data-swiper-group]').forEach((group) => {
    const wrap = group.querySelector<HTMLElement>('[data-swiper-wrap]');
    if (!wrap) return;
    const swiper = new Swiper(wrap, {
      modules: [Navigation, Pagination, Keyboard, Mousewheel, A11y],
      // After the last card it returns to card 1, and before card 1 it goes to the end.
      rewind: true,
      slidesPerView: 1.1,
      speed: 600,
      mousewheel: true,
      grabCursor: true,
      breakpoints: {
        480: { slidesPerView: 1.8 },
        992: { slidesPerView: 3.5 },
      },
      navigation: {
        nextEl: group.querySelector<HTMLElement>('[data-swiper-next]'),
        prevEl: group.querySelector<HTMLElement>('[data-swiper-prev]'),
      },
      pagination: { el: '.swiper-pagination', type: 'bullets', clickable: true },
      keyboard: { enabled: true, onlyInViewport: false },
    });
    d.add(() => swiper.destroy(true, true));
  });

  // Swiper's a11y module marks slides role="group"; inside a role="list" they must be list items.
  root.querySelectorAll('[role="list"]').forEach((list) => {
    list.querySelectorAll('[role="group"]').forEach((item) => item.setAttribute('role', 'listitem'));
  });
  return d;
}
