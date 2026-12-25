// [EVENT NAME] — Coming Soon interactions
// Target: 15 March 2027, 00:00:00 IST (UTC+05:30)

(() => {
  'use strict';

  const TARGET_ISO = '2027-03-15T00:00:00+05:30';
  const TARGET_MS = Date.parse(TARGET_ISO);
  const STORAGE_WAITLIST_KEY = 'trishaweb_waitlist_v1';
  const STORAGE_CREST_KEY = 'trishaweb_show_crest_v1';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ── 1. Live Reverse Timer ───────────────────────────────────────────── */
  const elDays = document.getElementById('t-days');
  const elHours = document.getElementById('t-hours');
  const elMins = document.getElementById('t-mins');
  const elSecs = document.getElementById('t-secs');
  const elStatus = document.getElementById('timer-status');
  const elTimer = document.getElementById('reverse-timer');

  const pad = (n, len = 2) => String(Math.max(0, n)).padStart(len, '0');

  let timerHandle = null;

  function renderCountdown() {
    const diff = TARGET_MS - Date.now();

    if (diff <= 0) {
      elDays.textContent = '00';
      elHours.textContent = '00';
      elMins.textContent = '00';
      elSecs.textContent = '00';
      if (elStatus) {
        elStatus.textContent = '15 March 2027 has arrived (IST).';
        elStatus.hidden = false;
      }
      if (elTimer) {
        elTimer.setAttribute('aria-label', 'Countdown reached zero: 15 March 2027 has arrived.');
      }
      if (timerHandle) {
        clearTimeout(timerHandle);
        timerHandle = null;
      }
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    elDays.textContent = days >= 100 ? String(days) : pad(days);
    elHours.textContent = pad(hours);
    elMins.textContent = pad(mins);
    elSecs.textContent = pad(secs);

    const nextTick = 1000 - (Date.now() % 1000) + 12;
    timerHandle = window.setTimeout(renderCountdown, nextTick);
  }

  renderCountdown();

  /* ── 2. Scroll Parallax & Subtle Pointer Drift ───────────────────────── */
  const depthItems = Array.from(document.querySelectorAll('[data-depth]'));
  let rafId = null;
  let pointerX = 0;
  let pointerY = 0;

  function applyDepth() {
    rafId = null;
    if (prefersReducedMotion.matches) return;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const clampedScroll = Math.min(scrollY, 900);

    for (const item of depthItems) {
      const depth = parseFloat(item.getAttribute('data-depth') || '0');
      const sy = (clampedScroll * depth * 1.45).toFixed(2);
      const px = (pointerX * depth * 180).toFixed(2);
      const py = (pointerY * depth * 140).toFixed(2);
      item.style.setProperty('--scroll-y', `${sy}px`);
      item.style.setProperty('--px', `${px}px`);
      item.style.setProperty('--py', `${py}px`);
    }
  }

  function scheduleDepth() {
    if (prefersReducedMotion.matches || rafId !== null) return;
    rafId = window.requestAnimationFrame(applyDepth);
  }

  window.addEventListener('scroll', scheduleDepth, { passive: true });

  if (finePointer.matches) {
    const heroStage = document.querySelector('.hero-stage');
    if (heroStage) {
      heroStage.addEventListener('pointermove', (e) => {
        const rect = heroStage.getBoundingClientRect();
        pointerX = (e.clientX - rect.left) / rect.width - 0.5;
        pointerY = (e.clientY - rect.top) / rect.height - 0.5;
        scheduleDepth();
      }, { passive: true });

      heroStage.addEventListener('pointerleave', () => {
        pointerX = 0;
        pointerY = 0;
        scheduleDepth();
      });
    }
  }

  prefersReducedMotion.addEventListener('change', () => {
    if (prefersReducedMotion.matches) {
      for (const item of depthItems) {
        item.style.removeProperty('--scroll-y');
        item.style.removeProperty('--px');
        item.style.removeProperty('--py');
      }
    } else {
      scheduleDepth();
    }
  });

  /* ── 3. Optional [INSTITUTION / CREST] Toggle ────────────────────────── */
  const crestEl = document.getElementById('crest-sticker');
  const toggleBtn = document.getElementById('toggle-crest');

  function setCrestVisible(visible) {
    if (!crestEl || !toggleBtn) return;
    crestEl.classList.toggle('is-hidden', !visible);
    toggleBtn.setAttribute('aria-pressed', String(visible));
    toggleBtn.textContent = visible ? 'Hide optional crest' : 'Show optional crest';
    try {
      localStorage.setItem(STORAGE_CREST_KEY, visible ? '1' : '0');
    } catch {
      // Ignore storage errors (private browsing / restricted environments).
    }
  }

  if (crestEl && toggleBtn) {
    try {
      const saved = localStorage.getItem(STORAGE_CREST_KEY);
      if (saved === '0') setCrestVisible(false);
    } catch {
      // Default visible.
    }

    toggleBtn.addEventListener('click', () => {
      const currentlyHidden = crestEl.classList.contains('is-hidden');
      setCrestVisible(currentlyHidden);
    });
  }

  /* ── 4. Waitlist Form (Email or WhatsApp, local preview) ─────────────── */
  const form = document.getElementById('waitlist');
  const input = document.getElementById('waitlist-input');
  const msg = document.getElementById('waitlist-msg');

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_CLEAN_RE = /[\s().-]/g;
  const PHONE_RE = /^\+?\d{7,15}$/;

  function classifyContact(raw) {
    const value = raw.trim();
    if (!value) return null;
    if (EMAIL_RE.test(value)) return { type: 'email', value };
    const cleaned = value.replace(PHONE_CLEAN_RE, '');
    if (PHONE_RE.test(cleaned)) return { type: 'WhatsApp', value };
    return null;
  }

  function showSavedMessage(entry) {
    msg.className = 'waitlist-msg is-saved';
    msg.textContent = `Saved locally as ${entry.type}: ${entry.value}. Local preview only — nothing was sent.`;
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'waitlist-clear';
    clearBtn.textContent = 'Remove';
    clearBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_WAITLIST_KEY);
      } catch {
        // Ignore storage errors.
      }
      input.value = '';
      msg.className = 'waitlist-msg';
      msg.textContent = 'Local preview: entries stay saved in this browser until connected to a form backend.';
      input.focus();
    });
    msg.appendChild(clearBtn);
  }

  if (form && input && msg) {
    try {
      const savedRaw = localStorage.getItem(STORAGE_WAITLIST_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed && parsed.value && parsed.type) {
          input.value = parsed.value;
          showSavedMessage(parsed);
        }
      }
    } catch {
      // Ignore malformed storage.
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const contact = classifyContact(input.value);
      if (!contact) {
        msg.className = 'waitlist-msg is-error';
        msg.textContent = 'Enter a valid email address or WhatsApp number (7–15 digits).';
        input.focus();
        return;
      }

      try {
        localStorage.setItem(STORAGE_WAITLIST_KEY, JSON.stringify({
          ...contact,
          savedAt: new Date().toISOString()
        }));
      } catch {
        // Still confirm validation in memory when storage is disabled.
      }
      showSavedMessage(contact);
    });
  }
})();
