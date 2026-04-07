/**
 * ================================================================
 * script.js  —  3Works Strategic Partners
 * ================================================================
 * Pure vanilla JavaScript. Zero dependencies, zero frameworks.
 *
 * Responsibilities:
 *   1. Mobile navigation toggle (hamburger menu)
 *   2. Scroll-triggered animations via IntersectionObserver API
 *   3. Active nav-link highlighting on scroll (Scrollspy)
 *   4. Stat counter animation (count-up on first viewport entry)
 *   5. Navbar shadow on scroll
 *   6. Smooth close of mobile menu when an anchor link is clicked
 *
 * Performance notes:
 *   - All observers call .unobserve() after triggering (fire once)
 *   - requestAnimationFrame used for counter to prevent layout thrash
 *   - prefers-reduced-motion respected before attaching any animation
 * ================================================================
 */

/* ──────────────────────────────────────────────────────────────
   Utility: run after full DOM parse
   ────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     1. MOBILE NAVIGATION TOGGLE
     Toggles .is-open on the dropdown menu and updates
     aria-expanded on the hamburger button for accessibility.
     ============================================================ */
  const hamburgerBtn  = document.getElementById('hamburger-btn');
  const mobileMenu    = document.getElementById('mobile-menu');

  if (hamburgerBtn && mobileMenu) {

    /* Toggle open/close */
    hamburgerBtn.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('is-open');

      /* Keep aria-expanded in sync so screen readers announce state */
      hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
      hamburgerBtn.setAttribute(
        'aria-label',
        isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'
      );
    });

    /* Close menu when any anchor link inside it is clicked */
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('is-open');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
        hamburgerBtn.setAttribute('aria-label', 'Abrir menu de navegação');
      });
    });

    /* Close menu on Escape key — keyboard accessibility */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        mobileMenu.classList.remove('is-open');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
        hamburgerBtn.focus(); /* Return focus to trigger element */
      }
    });
  }


  /* ============================================================
     2. NAVBAR SHADOW ON SCROLL
     Adds a stronger shadow once the user scrolls past the fold,
     giving a visual depth cue that the nav is floating.
     ============================================================ */
  const nav = document.querySelector('.nav');

  if (nav) {
    const toggleNavShadow = () => {
      /* Add class when scrolled more than 8px */
      nav.style.boxShadow = window.scrollY > 8
        ? '0 2px 20px rgba(0, 0, 0, 0.10)'
        : 'none';
    };

    /* Throttle to every animation frame */
    let navScrollFrame;
    window.addEventListener('scroll', () => {
      cancelAnimationFrame(navScrollFrame);
      navScrollFrame = requestAnimationFrame(toggleNavShadow);
    }, { passive: true });
  }


  /* ============================================================
     3. SCROLL-TRIGGERED ANIMATIONS  (IntersectionObserver)
     ============================================================
     Strategy:
       - Query all elements with animation classes.
       - Observe each. When ≥12% of element is in viewport,
         add .is-visible which triggers the CSS transition.
       - Immediately unobserve to avoid re-triggering and to
         free up observer memory (performance best practice).
       - Respect prefers-reduced-motion: if user opts out of
         animation, skip observer setup entirely — CSS already
         makes content visible via the @media rule in styles.css.
   ============================================================ */

  /* Honour the user's OS motion preference */
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (!prefersReducedMotion) {

    /* Selector covers all animation variant classes */
    const ANIM_SELECTOR = [
      '.anim-fade-up',
      '.anim-slide-left',
      '.anim-slide-right',
      '.anim-fade',
      '.anim-stagger',
    ].join(', ');

    const animElements = document.querySelectorAll(ANIM_SELECTOR);

    /* Create a single shared observer for efficiency */
    const scrollObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            /* Add visible class — CSS handles the actual transition */
            entry.target.classList.add('is-visible');

            /* Unobserve immediately: animations fire ONCE only */
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold:   0.12,         /* 12% of element must be visible */
        rootMargin:  '0px 0px -40px 0px', /* slight bottom pull-in  */
      }
    );

    animElements.forEach(el => scrollObserver.observe(el));
  }


  /* ============================================================
     4. STAT COUNTER ANIMATION  (Count-Up Effect)
     ============================================================
     Each .stat__value is observed once. When it enters the
     viewport the numeric value animates from 0 to its target
     using requestAnimationFrame for smooth, jank-free rendering.

     Parsing logic handles suffixes like "M+", "%", "+" so the
     final rendered value always matches the original text.
   ============================================================ */
  const statValues = document.querySelectorAll('.stat__value');

  /**
   * Animates a numeric counter from 0 → target.
   * @param {HTMLElement} el      - The element to update
   * @param {number}      target  - Destination numeric value
   * @param {string}      prefix  - Text before the number (e.g. "")
   * @param {string}      suffix  - Text after the number (e.g. "M+")
   * @param {number}      duration - Animation duration in ms
   */
  function animateCounter(el, target, prefix, suffix, duration = 1600) {
    const startTime = performance.now();

    /* Easing: ease-out cubic — fast start, slows to finish */
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    const update = (currentTime) => {
      const elapsed  = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1); /* clamp 0–1 */
      const eased    = easeOut(progress);
      const current  = Math.round(eased * target);

      /* Write text — suffix includes the "+" or "%" character */
      el.textContent = prefix + current + suffix;

      /* Keep animating until progress reaches 1 */
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        /* Ensure exact final value (avoids rounding edge cases) */
        el.textContent = prefix + target + suffix;
      }
    };

    requestAnimationFrame(update);
  }

  /**
   * Parse a string like "80M+", "99.9%", "140+" into parts:
   * returns { value, suffix }
   */
  function parseStat(text) {
    /* Match: optional integer/decimal, then any trailing non-digit suffix */
    const match = text.match(/^([\d.]+)(.*)$/);
    if (!match) return { value: 0, suffix: text };
    return {
      value:  parseFloat(match[1]),
      suffix: match[2], /* e.g. "M+", "%", "+" */
    };
  }

  if (!prefersReducedMotion && statValues.length) {

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const el            = entry.target;
            const originalText  = el.dataset.value || el.textContent.trim();

            /* Store original for reference */
            el.dataset.value = originalText;

            const { value, suffix } = parseStat(originalText);

            animateCounter(el, value, '', suffix, 1800);
            observer.unobserve(el); /* Run once */
          }
        });
      },
      { threshold: 0.5 } /* Counter triggers when 50% in view */
    );

    statValues.forEach(el => counterObserver.observe(el));
  }


  /* ============================================================
     5. SCROLLSPY — Active nav link highlighting
     ============================================================
     Watches section elements. When a section scrolls into the
     top-third of the viewport, the corresponding nav link gets
     an .active class for visual feedback.
   ============================================================ */
  const navLinks = document.querySelectorAll('.nav__link[href^="#"]');
  const sections = document.querySelectorAll('section[id], article[id]');

  if (navLinks.length && sections.length) {

    /* CSS for active nav link — injected once dynamically */
    const styleTag = document.createElement('style');
    styleTag.textContent = `
      .nav__link.active {
        color: var(--clr-primary) !important;
      }
      .nav__link.active::after {
        width: 100% !important;
      }
    `;
    document.head.appendChild(styleTag);

    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.id;

            /* Remove active from all, then set it on the matching link */
            navLinks.forEach(link => {
              link.classList.toggle(
                'active',
                link.getAttribute('href') === `#${id}`
              );
            });
          }
        });
      },
      {
        /* Trigger when section enters the top 35% of the viewport */
        rootMargin: '0px 0px -65% 0px',
        threshold:  0,
      }
    );

    sections.forEach(section => spyObserver.observe(section));
  }


  /* ============================================================
     6. SMOOTH SCROLL POLYFILL (for older browsers)
     ============================================================
     Native scroll-behavior: smooth handles this in modern
     browsers (set in CSS). This JS fallback handles edge cases
     and ensures anchor clicks feel instant on all targets.
   ============================================================ */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');

      /* Skip if href is just "#" */
      if (targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();

      /* Account for sticky navbar height when scrolling to target */
      const navHeight = nav ? nav.offsetHeight : 0;
      const targetTop = targetEl.getBoundingClientRect().top
                      + window.scrollY
                      - navHeight
                      - 16; /* 16px extra breathing room */

      window.scrollTo({
        top:      targetTop,
        behavior: 'smooth',
      });

      /* Move keyboard focus to the section for accessibility */
      targetEl.setAttribute('tabindex', '-1');
      targetEl.focus({ preventScroll: true });
    });
  });

  /* ============================================================
     7. UTILITY — Console branding
     ============================================================ */
  console.log(
    '%c3Works Strategic Partners\n%cTransformando complexidade tecnológica em vantagem competitiva.',
    'color: #005eb8; font-size: 16px; font-weight: 800;',
    'color: #43474e; font-size: 12px;'
  );

}); /* end DOMContentLoaded */
