/* ==========================================================================
   AS Adrian Stefanczyk — main.js
   --------------------------------------------------------------------------
   Struktura: kazda funkcjonalnosc to osobny modul (IIFE) z wlasnym initem.
   Wszystkie moduly sa odporne na brak elementu w DOM oraz na nieudane
   zaladowanie bibliotek z CDN (GSAP / AOS / Swiper) — strona dziala dalej.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Narzedzia wspolne
     ------------------------------------------------------------------ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Czy uzytkownik prosi o ograniczenie animacji
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Throttle oparty o requestAnimationFrame — dla zdarzen scroll/mousemove
  function rafThrottle(fn) {
    let ticking = false;
    return function (...args) {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        fn.apply(this, args);
        ticking = false;
      });
    };
  }

  const hasGSAP = () => typeof window.gsap !== 'undefined';

  /* ==================================================================
     1. PRELOADER
     Pasek postepu odzwierciedla realny stan ladowania zasobow,
     a nie sztuczny timer — dzieki czemu nie blokuje szybkich polaczen.
     ================================================================== */
  const Preloader = (() => {
    const el = $('#preloader');
    const fill = $('#preloaderFill');
    const pct = $('#preloaderPct');
    if (!el) return { init() {} };

    let progress = 0;
    let timer = null;

    function render(value) {
      const v = Math.min(100, Math.round(value));
      if (fill) fill.style.width = v + '%';
      if (pct) pct.textContent = v + '%';
    }

    // Do 90% idziemy „na oko", ostatnie 10% dopina zdarzenie load
    function creep() {
      timer = window.setInterval(() => {
        const step = progress < 50 ? 6 : progress < 80 ? 3 : 1;
        progress = Math.min(90, progress + Math.random() * step);
        render(progress);
      }, 90);
    }

    function finish() {
      window.clearInterval(timer);
      progress = 100;
      render(progress);

      window.setTimeout(() => {
        el.classList.add('is-done');
        document.body.classList.remove('is-locked');
        // Sygnal dla animacji hero
        document.dispatchEvent(new CustomEvent('preloader:done'));
        // Element znika z drzewa dostepnosci
        window.setTimeout(() => el.setAttribute('aria-hidden', 'true'), 600);
      }, 260);
    }

    return {
      init() {
        document.body.classList.add('is-locked');
        render(0);
        creep();

        if (document.readyState === 'complete') {
          finish();
        } else {
          window.addEventListener('load', finish, { once: true });
        }

        // Bezpiecznik: nawet gdy jakis zasob wisi, po 4 s wpuszczamy uzytkownika
        window.setTimeout(finish, 4000);
      },
    };
  })();

  /* ==================================================================
     2. NAVBAR — sticky, chowanie, menu mobilne, aktywna sekcja
     ================================================================== */
  const Navbar = (() => {
    const nav = $('#navbar');
    const burger = $('#burger');
    const menu = $('#mobileMenu');
    if (!nav) return { init() {} };

    let lastY = 0;

    function onScroll() {
      const y = window.scrollY;

      nav.classList.toggle('is-scrolled', y > 20);

      // Chowamy navbar przy scrollu w dol (poza obszarem hero i menu mobilnym)
      const menuOpen = burger && burger.getAttribute('aria-expanded') === 'true';
      if (!menuOpen && y > 400) {
        nav.classList.toggle('is-hidden', y > lastY && y - lastY > 4);
      } else {
        nav.classList.remove('is-hidden');
      }

      lastY = y;
    }

    function closeMenu() {
      if (!burger || !menu) return;
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Otwórz menu');
      menu.hidden = true;
      document.body.classList.remove('is-locked');
    }

    function openMenu() {
      if (!burger || !menu) return;
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Zamknij menu');
      menu.hidden = false;
      document.body.classList.add('is-locked');
    }

    function toggleMenu() {
      const open = burger.getAttribute('aria-expanded') === 'true';
      open ? closeMenu() : openMenu();
    }

    // Podswietlanie aktywnej pozycji menu wzgledem widocznej sekcji
    function initScrollSpy() {
      const links = $$('#navList a[href^="#"]');
      if (!links.length || !('IntersectionObserver' in window)) return;

      const map = new Map();
      links.forEach((link) => {
        const id = link.getAttribute('href').slice(1);
        const section = document.getElementById(id);
        if (section) map.set(section, link);
      });

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const link = map.get(entry.target);
            if (!link) return;
            if (entry.isIntersecting) {
              links.forEach((l) => l.removeAttribute('aria-current'));
              link.setAttribute('aria-current', 'true');
            }
          });
        },
        // Aktywujemy sekcje, gdy przecina srodek ekranu
        { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
      );

      map.forEach((_, section) => observer.observe(section));
    }

    return {
      init() {
        window.addEventListener('scroll', rafThrottle(onScroll), {
          passive: true,
        });
        onScroll();

        if (burger) burger.addEventListener('click', toggleMenu);

        // Klik w link menu — zamykamy
        if (menu) {
          menu.addEventListener('click', (e) => {
            if (e.target.closest('a')) closeMenu();
          });
        }

        // Escape zamyka menu
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') closeMenu();
        });

        // Powrot do desktopu — czyscimy stan menu
        window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
          if (e.matches) closeMenu();
        });

        initScrollSpy();
      },
    };
  })();

  /* ==================================================================
     3. PASEK POSTEPU CZYTANIA
     ================================================================== */
  const ReadProgress = (() => {
    const bar = $('#readProgress');
    if (!bar) return { init() {} };

    function update() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
    }

    return {
      init() {
        window.addEventListener('scroll', rafThrottle(update), { passive: true });
        window.addEventListener('resize', rafThrottle(update));
        update();
      },
    };
  })();

  /* ==================================================================
     4. ANIMACJE (AOS + GSAP)
     ================================================================== */
  const Animations = (() => {
    function initAOS() {
      if (typeof window.AOS === 'undefined') return;
      window.AOS.init({
        duration: 750,
        easing: 'ease-out-cubic',
        once: true, // animujemy raz — mniej pracy przy scrollu
        offset: 90,
        disable: prefersReducedMotion,
      });
    }

    // Wejscie tresci hero — odpalane po zniknieciu preloadera
    function initHero() {
      const title = $('[data-hero-title]');
      const els = $$('[data-hero-el]');

      if (prefersReducedMotion || !hasGSAP()) return;

      const lines = $$('.split-line__inner');
      const tl = window.gsap.timeline({
        defaults: { ease: 'power3.out', duration: 0.95 },
      });

      if (lines.length && title) {
        window.gsap.set(lines, { yPercent: 110 });
        tl.to(lines, { yPercent: 0, stagger: 0.09 });
      }

      if (els.length) {
        window.gsap.set(els, { y: 22, opacity: 0 });
        tl.to(els, { y: 0, opacity: 1, duration: 0.8, stagger: 0.09 }, '-=0.55');
      }
    }

    // Parallax tla — GSAP ScrollTrigger, z fallbackiem na zwykly scroll
    function initParallax() {
      const layers = $$('[data-parallax]');
      if (!layers.length || prefersReducedMotion) return;

      if (hasGSAP() && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);

        layers.forEach((layer) => {
          const speed = parseFloat(layer.dataset.parallaxSpeed) || 0.2;
          window.gsap.to(layer, {
            yPercent: speed * 100,
            ease: 'none',
            scrollTrigger: {
              trigger: layer.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          });
        });
        return;
      }

      // Fallback bez GSAP
      const onScroll = rafThrottle(() => {
        layers.forEach((layer) => {
          const parent = layer.parentElement;
          if (!parent) return;
          const rect = parent.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          const speed = parseFloat(layer.dataset.parallaxSpeed) || 0.2;
          layer.style.transform = `translate3d(0, ${rect.top * -speed}px, 0)`;
        });
      });

      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Linia laczaca kroki procesu — rysuje sie przy wejsciu w viewport
    function initStepsLine() {
      const line = $('#stepsLine');
      if (!line || prefersReducedMotion || !hasGSAP() || !window.ScrollTrigger) {
        if (line) line.style.transform = 'scaleX(1)';
        return;
      }

      window.gsap.to(line, {
        scaleX: 1,
        ease: 'power2.out',
        duration: 1.4,
        scrollTrigger: { trigger: line, start: 'top 85%' },
      });
    }

    // Swiatlo podazajace za kursorem na kartach uslug
    function initSpotlight() {
      const cards = $$('.spotlight');
      if (!cards.length || window.matchMedia('(hover: none)').matches) return;

      cards.forEach((card) => {
        card.addEventListener(
          'mousemove',
          rafThrottle((e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - r.left}px`);
            card.style.setProperty('--my', `${e.clientY - r.top}px`);
          })
        );
      });
    }

    return {
      init() {
        initAOS();
        initParallax();
        initStepsLine();
        initSpotlight();

        // Hero czeka na koniec preloadera
        document.addEventListener('preloader:done', initHero, { once: true });
      },
    };
  })();

  /* ==================================================================
     5. LICZNIKI
     Startuja dopiero, gdy element wejdzie w viewport.
     ================================================================== */
  const Counters = (() => {
    const els = $$('.counter');
    if (!els.length) return { init() {} };

    function animate(el) {
      const target = parseFloat(el.dataset.counterTo || '0');
      const suffix = el.dataset.counterSuffix || '';
      // data-counter-plain: bez separatora tysiecy (np. rok 2023)
      const plain = el.dataset.counterPlain === 'true';
      const duration = 1900;

      if (prefersReducedMotion) {
        el.textContent = (plain ? target : target.toLocaleString('pl-PL')) + suffix;
        return;
      }

      const start = performance.now();

      function frame(now) {
        const elapsed = now - start;
        const p = Math.min(1, elapsed / duration);
        // easeOutExpo — szybki start, miekkie wyhamowanie
        const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        const value = Math.round(target * eased);

        el.textContent = (plain ? value : value.toLocaleString('pl-PL')) + suffix;

        if (p < 1) window.requestAnimationFrame(frame);
      }

      window.requestAnimationFrame(frame);
    }

    return {
      init() {
        if (!('IntersectionObserver' in window)) {
          els.forEach(animate);
          return;
        }

        const observer = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              animate(entry.target);
              obs.unobserve(entry.target); // liczymy tylko raz
            });
          },
          { threshold: 0.4 }
        );

        els.forEach((el) => observer.observe(el));
      },
    };
  })();

  /* ==================================================================
     6. GALERIA + LIGHTBOX
     Pelna obsluga klawiatury i pulapka focusu (WCAG).
     ================================================================== */
  const Lightbox = (() => {
    const box = $('#lightbox');
    const img = $('#lbImg');
    const figure = $('#lbFigure');
    const caption = $('#lbCaption');
    const counter = $('#lbCounter');
    const btnClose = $('#lbClose');
    const btnPrev = $('#lbPrev');
    const btnNext = $('#lbNext');
    const triggers = $$('[data-lightbox]');

    if (!box || !img || !triggers.length) return { init() {} };

    let index = 0;
    let lastFocused = null;

    const items = triggers.map((t) => ({
      full: t.dataset.full,
      caption: t.dataset.caption || '',
      alt: t.querySelector('img') ? t.querySelector('img').alt : '',
    }));

    function show(i) {
      index = (i + items.length) % items.length;
      const item = items[index];

      if (figure) figure.classList.add('is-loading');

      const loader = new Image();
      loader.onload = () => {
        img.src = item.full;
        img.alt = item.alt;
        if (figure) figure.classList.remove('is-loading');
      };
      loader.onerror = () => {
        if (figure) figure.classList.remove('is-loading');
      };
      loader.src = item.full;

      if (caption) caption.textContent = item.caption;
      if (counter) counter.textContent = `${index + 1} / ${items.length}`;

      // Wstepne pobranie sasiednich zdjec — plynniejsza nawigacja
      [index + 1, index - 1].forEach((n) => {
        const nb = items[(n + items.length) % items.length];
        if (nb) new Image().src = nb.full;
      });
    }

    function open(i) {
      lastFocused = document.activeElement;
      box.hidden = false;
      // Wymuszenie reflow, by transition zadzialalo po zdjeciu [hidden]
      void box.offsetWidth;
      box.classList.add('is-open');
      document.body.classList.add('is-locked');
      show(i);

      // Focus dopiero po przeliczeniu stylow — dopoki lightbox ma
      // visibility:hidden, przegladarka odrzuca focus() po cichu.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (btnClose) btnClose.focus();
        });
      });
    }

    function close() {
      box.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      window.setTimeout(() => {
        box.hidden = true;
        img.src = '';
      }, 400);
      if (lastFocused) lastFocused.focus();
    }

    // Utrzymanie focusu wewnatrz modala (Tab / Shift+Tab)
    function trapFocus(e) {
      if (e.key !== 'Tab') return;
      const focusables = $$('button', box).filter((b) => !b.disabled);
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    return {
      init() {
        triggers.forEach((t, i) => t.addEventListener('click', () => open(i)));

        if (btnClose) btnClose.addEventListener('click', close);
        if (btnPrev) btnPrev.addEventListener('click', () => show(index - 1));
        if (btnNext) btnNext.addEventListener('click', () => show(index + 1));

        // Klik w tlo zamyka
        box.addEventListener('click', (e) => {
          if (e.target === box) close();
        });

        document.addEventListener('keydown', (e) => {
          if (box.hidden) return;
          if (e.key === 'Escape') close();
          else if (e.key === 'ArrowRight') show(index + 1);
          else if (e.key === 'ArrowLeft') show(index - 1);
          else trapFocus(e);
        });

        // Gesty swipe na urzadzeniach dotykowych
        let startX = 0;
        box.addEventListener(
          'touchstart',
          (e) => (startX = e.changedTouches[0].clientX),
          { passive: true }
        );
        box.addEventListener(
          'touchend',
          (e) => {
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 55) show(dx < 0 ? index + 1 : index - 1);
          },
          { passive: true }
        );
      },
    };
  })();

  /* ==================================================================
     7. SLIDER OPINII (Swiper)
     ================================================================== */
  const Testimonials = (() => {
    const el = $('#testimonialsSwiper');
    if (!el) return { init() {} };

    return {
      init() {
        if (typeof window.Swiper === 'undefined') return;

        new window.Swiper(el, {
          slidesPerView: 1,
          spaceBetween: 24,
          grabCursor: true,
          watchSlidesProgress: true,
          autoHeight: false,
          a11y: {
            enabled: true,
            prevSlideMessage: 'Poprzednia opinia',
            nextSlideMessage: 'Następna opinia',
            paginationBulletMessage: 'Przejdź do opinii {{index}}',
          },
          keyboard: { enabled: true, onlyInViewport: true },
          autoplay: prefersReducedMotion
            ? false
            : { delay: 5200, disableOnInteraction: false, pauseOnMouseEnter: true },
          speed: 650,
          pagination: {
            el: '#testiPagination',
            clickable: true,
          },
          navigation: {
            prevEl: '#testiPrev',
            nextEl: '#testiNext',
          },
          breakpoints: {
            640: { slidesPerView: 2, spaceBetween: 24 },
            1024: { slidesPerView: 3, spaceBetween: 28 },
          },
        });
      },
    };
  })();

  /* ==================================================================
     8. FAQ — akordeon
     ================================================================== */
  const Faq = (() => {
    const root = $('#faqAccordion');
    if (!root) return { init() {} };

    const triggers = $$('.faq__trigger', root);

    function toggle(trigger) {
      const item = trigger.closest('.faq__item');
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';

      // Tryb „jedno otwarte na raz" — zamykamy pozostale
      triggers.forEach((t) => {
        if (t === trigger) return;
        t.setAttribute('aria-expanded', 'false');
        const other = t.closest('.faq__item');
        if (other) other.classList.remove('is-open');
      });

      trigger.setAttribute('aria-expanded', String(!isOpen));
      if (item) item.classList.toggle('is-open', !isOpen);
    }

    return {
      init() {
        triggers.forEach((trigger) => {
          trigger.addEventListener('click', () => toggle(trigger));
        });

        // Nawigacja strzalkami miedzy pytaniami
        root.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          const current = document.activeElement;
          const i = triggers.indexOf(current);
          if (i === -1) return;

          e.preventDefault();
          const next =
            e.key === 'ArrowDown'
              ? triggers[(i + 1) % triggers.length]
              : triggers[(i - 1 + triggers.length) % triggers.length];
          next.focus();
        });
      },
    };
  })();

  /* ==================================================================
     9. TOASTY
     ================================================================== */
  const Toast = (() => {
    const stack = $('#toastStack');

    const ICONS = {
      success: 'fa-solid fa-check',
      error: 'fa-solid fa-triangle-exclamation',
      info: 'fa-solid fa-circle-info',
    };

    function show(message, type = 'success', title = '', duration = 5200) {
      if (!stack) return;

      const toast = document.createElement('div');
      toast.className = `toast toast--${type} relative overflow-hidden`;
      toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

      toast.innerHTML = `
        <span class="toast__icon" aria-hidden="true"><i class="${ICONS[type] || ICONS.info}"></i></span>
        <div class="min-w-0 flex-1">
          ${title ? `<p class="font-display text-sm font-bold text-white">${title}</p>` : ''}
          <p class="${title ? 'mt-1 ' : ''}text-[0.82rem] leading-relaxed text-white/70">${message}</p>
        </div>
        <button type="button" class="ml-1 grid h-7 w-7 flex-none place-items-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-white" aria-label="Zamknij powiadomienie">
          <i class="fa-solid fa-xmark text-xs" aria-hidden="true"></i>
        </button>
        <span class="toast__timer" style="animation-duration:${duration}ms" aria-hidden="true"></span>
      `;

      stack.appendChild(toast);
      void toast.offsetWidth;
      toast.classList.add('is-visible');

      let timer = window.setTimeout(dismiss, duration);

      function dismiss() {
        window.clearTimeout(timer);
        toast.classList.add('is-leaving');
        toast.addEventListener('transitionend', () => toast.remove(), {
          once: true,
        });
      }

      const closeBtn = toast.querySelector('button');
      if (closeBtn) closeBtn.addEventListener('click', dismiss);

      // Najechanie kursorem wstrzymuje odliczanie
      toast.addEventListener('mouseenter', () => {
        window.clearTimeout(timer);
        const bar = toast.querySelector('.toast__timer');
        if (bar) bar.style.animationPlayState = 'paused';
      });
      toast.addEventListener('mouseleave', () => {
        timer = window.setTimeout(dismiss, 1800);
        const bar = toast.querySelector('.toast__timer');
        if (bar) bar.style.animationPlayState = 'running';
      });
    }

    return { show };
  })();

  /* ==================================================================
     10. FORMULARZ — walidacja + wysylka
     ================================================================== */
  const ContactForm = (() => {
    const form = $('#contactForm');
    if (!form) return { init() {} };

    const btn = $('#submitBtn');
    const status = $('#formStatus');

    // Regexy dopasowane do polskich realiow
    const RE_PHONE = /^(?:\+?48)?[\s-]?(?:\d[\s-]?){9}$/;
    const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

    const RULES = {
      name: {
        test: (v) => v.trim().length >= 2,
        msg: 'Proszę podać imię (min. 2 znaki).',
      },
      phone: {
        test: (v) => RE_PHONE.test(v.trim()),
        msg: 'Proszę podać poprawny numer telefonu (9 cyfr).',
      },
      email: {
        test: (v) => RE_EMAIL.test(v.trim()),
        msg: 'Proszę podać poprawny adres e-mail.',
      },
      message: {
        test: (v) => v.trim().length >= 10,
        msg: 'Proszę opisać zakres prac (min. 10 znaków).',
      },
      consent: {
        test: (_, el) => el.checked,
        msg: 'Zgoda jest niezbędna, aby przygotować ofertę.',
      },
    };

    function setError(field, message) {
      const box = document.getElementById(`${field.name}-error`);
      const hasError = Boolean(message);

      field.setAttribute('aria-invalid', String(hasError));

      if (!box) return;
      box.classList.toggle('hidden', !hasError);
      const span = box.querySelector('span');
      if (span) span.textContent = message || '';
    }

    function validateField(field) {
      const rule = RULES[field.name];
      if (!rule) return true;

      const ok = rule.test(field.value, field);
      setError(field, ok ? '' : rule.msg);
      return ok;
    }

    function validateAll() {
      let firstInvalid = null;
      let valid = true;

      Object.keys(RULES).forEach((name) => {
        const field = form.elements[name];
        if (!field) return;
        if (!validateField(field)) {
          valid = false;
          if (!firstInvalid) firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }

      return valid;
    }

    function setLoading(isLoading) {
      if (!btn) return;
      btn.disabled = isLoading;
      btn.classList.toggle('opacity-70', isLoading);
      btn.classList.toggle('cursor-not-allowed', isLoading);

      const label = btn.querySelector('.btn__label');
      const icon = btn.querySelector('i');

      if (isLoading) {
        if (label) label.textContent = 'Wysyłanie…';
        if (icon) {
          icon.classList.add('hidden');
          const spinner = document.createElement('span');
          spinner.className = 'btn__spinner';
          spinner.setAttribute('aria-hidden', 'true');
          btn.appendChild(spinner);
        }
      } else {
        if (label) label.textContent = 'Wyślij zapytanie';
        if (icon) icon.classList.remove('hidden');
        const spinner = btn.querySelector('.btn__spinner');
        if (spinner) spinner.remove();
      }
    }

    async function handleSubmit(e) {
      e.preventDefault();

      // Honeypot: wypelnione = bot. Udajemy sukces, nic nie wysylamy.
      if (form.elements.company && form.elements.company.value) {
        Toast.show('Dziękujemy za wiadomość.', 'success');
        return;
      }

      if (!validateAll()) {
        Toast.show(
          'Proszę poprawić zaznaczone pola i spróbować ponownie.',
          'error',
          'Formularz niekompletny'
        );
        if (status) status.textContent = 'Formularz zawiera błędy.';
        return;
      }

      setLoading(true);
      if (status) status.textContent = 'Wysyłanie zapytania…';

      try {
        // ============================================================
        // TODO (backend): podepnij realny endpoint, np.:
        //
        // const res = await fetch('/api/kontakt.php', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(Object.fromEntries(new FormData(form))),
        // });
        // if (!res.ok) throw new Error('Blad odpowiedzi serwera');
        //
        // Ponizsza linia to atrapa (demo) — usun ja po podpieciu API.
        // ============================================================
        await new Promise((resolve) => window.setTimeout(resolve, 1200));

        form.reset();
        Object.keys(RULES).forEach((name) => {
          const field = form.elements[name];
          if (field) field.removeAttribute('aria-invalid');
        });

        Toast.show(
          'Odezwiemy się najpóźniej następnego dnia roboczego, aby umówić bezpłatny pomiar.',
          'success',
          'Zapytanie wysłane!',
          6500
        );
        if (status) status.textContent = 'Zapytanie zostało wysłane.';
      } catch (err) {
        Toast.show(
          'Nie udało się wysłać wiadomości. Proszę zadzwonić lub spróbować ponownie za chwilę.',
          'error',
          'Wystąpił błąd'
        );
        if (status) status.textContent = 'Wysyłka nie powiodła się.';
      } finally {
        setLoading(false);
      }
    }

    return {
      init() {
        form.addEventListener('submit', handleSubmit);

        Object.keys(RULES).forEach((name) => {
          const field = form.elements[name];
          if (!field) return;

          // Walidujemy po opuszczeniu pola…
          field.addEventListener('blur', () => {
            if (field.type === 'checkbox' || field.value) validateField(field);
          });

          // …a bledy czyscimy juz podczas poprawiania
          const liveEvent = field.type === 'checkbox' ? 'change' : 'input';
          field.addEventListener(liveEvent, () => {
            if (field.getAttribute('aria-invalid') === 'true') validateField(field);
          });
        });
      },
    };
  })();

  /* ==================================================================
     11. PRZYCISK „WROC DO GORY" + pierscien postepu
     ================================================================== */
  const ToTop = (() => {
    const btn = $('#toTop');
    if (!btn) return { init() {} };

    const ring = btn.querySelector('circle');
    const CIRC = 2 * Math.PI * 26; // r = 26

    function update() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;

      btn.classList.toggle('is-visible', window.scrollY > 600);

      if (ring) {
        ring.style.setProperty('--circ', CIRC);
        ring.style.setProperty('--offset', CIRC * (1 - ratio));
      }
    }

    return {
      init() {
        if (ring) {
          ring.style.strokeDasharray = CIRC;
          ring.style.strokeDashoffset = CIRC;
        }

        window.addEventListener('scroll', rafThrottle(update), { passive: true });
        update();

        btn.addEventListener('click', () => {
          window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        });
      },
    };
  })();

  /* ==================================================================
     12. DROBIAZGI
     ================================================================== */
  const Misc = (() => {
    return {
      init() {
        // Rok w stopce — zawsze aktualny
        const year = $('#year');
        if (year) year.textContent = new Date().getFullYear();

        // Plynne przewijanie z korekta o wysokosc navbara
        $$('a[href^="#"]').forEach((link) => {
          link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (!href || href === '#') return;

            const target = document.querySelector(href);
            if (!target) return;

            e.preventDefault();

            const nav = $('#navbar');
            const offset = nav ? nav.offsetHeight + 12 : 0;
            const top =
              target.getBoundingClientRect().top + window.scrollY - offset;

            window.scrollTo({
              top,
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
            });

            // Adres URL zostaje spojny z pozycja na stronie
            if (history.pushState) history.pushState(null, '', href);
          });
        });
      },
    };
  })();

  /* ==================================================================
     START
     ================================================================== */
  function init() {
    Preloader.init();
    Navbar.init();
    ReadProgress.init();
    Animations.init();
    Counters.init();
    Lightbox.init();
    Testimonials.init();
    Faq.init();
    ContactForm.init();
    ToTop.init();
    Misc.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
