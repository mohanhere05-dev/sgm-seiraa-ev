/* =========================================================
   SGM – Sierra.ev scripts (Landing page + Thank you page)
   ---------------------------------------------------------
   SETTINGS
   1. AOS init
   2. Lead forms  → Google Sheet → redirect to thank-you page
   3. Count-up numbers in spec card
   4. Exterior / Interior toggle
   5. Key features carousel
   6. Take a tour – colour picker
   7. THANK YOU PAGE (runs only on thankyou.html)
========================================================= */

/* ---------- SETTINGS ---------- */
// Google Apps Script URL that saves leads to your Google Sheet
const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbz4gAiFFy1jgFF4Lw7Lja8-SuRSxpJrQxrLRIGJUufvx4UrXh9yH7HD7EZ81rMJ39a6/exec';

// Page to open after a successful submit
const THANK_YOU_PAGE = 'thankyou.html';


document.addEventListener('DOMContentLoaded', () => {

  /* ---------- 1. AOS INIT ---------- */
  if (window.AOS) {
    AOS.init({
      duration: 900,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60,
    });
  }

  /* ---------- 2. LEAD FORMS ---------- */
  const setupLeadForm = (form) => {
    const nameInput = form.querySelector('[name="name"]');
    const mobileInput = form.querySelector('[name="mobile"]');
    const dealerSelect = form.querySelector('[name="dealer"]');
    const modelSelect = form.querySelector('[name="model"]');
    const submitBtn = form.querySelector('.booking-form__btn');
    const btnText = submitBtn.querySelector('.btn-text');
    const successMsg = form.querySelector('.booking-form__success');
    const fields = [nameInput, mobileInput, dealerSelect, modelSelect];

    // Digits only in mobile field
    mobileInput.addEventListener('input', () => {
      mobileInput.value = mobileInput.value.replace(/\D/g, '').slice(0, 10);
    });

    const showError = (field, message) => {
      field.classList.add('is-error');
      field.parentElement.querySelector('.booking-form__error').textContent = message;
    };

    const clearError = (field) => {
      field.classList.remove('is-error');
      field.parentElement.querySelector('.booking-form__error').textContent = '';
    };

    fields.forEach((field) => {
      field.addEventListener('input', () => clearError(field));
      field.addEventListener('change', () => clearError(field));
    });

    const validate = () => {
      let valid = true;
      const name = nameInput.value.trim();

      if (name.length < 3 || !/^[a-zA-Z\s.]+$/.test(name)) {
        showError(nameInput, 'Please enter a valid name');
        valid = false;
      }
      if (!/^[6-9]\d{9}$/.test(mobileInput.value)) {         // Indian mobile
        showError(mobileInput, 'Enter a valid 10-digit mobile number');
        valid = false;
      }
      if (!dealerSelect.value) {
        showError(dealerSelect, 'Please select a dealer');
        valid = false;
      }
      if (!modelSelect.value) {
        showError(modelSelect, 'Please select a model');
        valid = false;
      }
      return valid;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      successMsg.textContent = '';
      if (!validate()) return;                       // stop if any field is wrong

      submitBtn.disabled = true;
      btnText.textContent = 'Submitting...';

      const selectedText = (select) => select.options[select.selectedIndex].text;
      const lead = {
        formType: form.id === 'enquireForm' ? 'Sierra.ev Enquiry' : 'Sierra.ev Booking',
        name: nameInput.value.trim(),
        mobile: mobileInput.value,
        model: modelSelect.value,
        modelLabel: selectedText(modelSelect),
        outlet: selectedText(dealerSelect),          // same field name as your Google Sheet
        dealerLabel: selectedText(dealerSelect),
      };

      // 1. Send to Google Sheet
      fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(lead),
      })
        .then(() => {
          // 2. Save details for the thank-you page
          sessionStorage.setItem('sierraLead', JSON.stringify(lead));
          // 3. Redirect to the thank-you page
          window.location.href = THANK_YOU_PAGE;
        })
        .catch(() => {
          submitBtn.disabled = false;
          btnText.textContent = 'Submit';
          successMsg.textContent = 'Submission failed. Please check your internet and try again.';
        });
    });
  };

  document.querySelectorAll('.js-lead-form').forEach(setupLeadForm);

  /* ---------- 3. COUNT-UP NUMBERS ---------- */
  const counters = document.querySelectorAll('.count');

  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const duration = 1500;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window && counters.length) {
    const counterObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach((el) => counterObserver.observe(el));
  }

  /* ---------- 4. EXTERIOR / INTERIOR TOGGLE ---------- */
  const viewButtons = document.querySelectorAll('.view360__btn');
  const viewImages = document.querySelectorAll('.view360__img');

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;

      viewButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active);
      });
      viewImages.forEach((img) => {
        img.classList.toggle('is-active', img.dataset.view === view);
      });
    });
  });

  /* ---------- 5. KEY FEATURES CAROUSEL ---------- */
  document.querySelectorAll('.feature-carousel').forEach((carousel) => {
    const track = carousel.querySelector('.feature-carousel__track');
    const cards = [...track.children];
    const prevBtn = carousel.querySelector('[data-dir="prev"]');
    const nextBtn = carousel.querySelector('[data-dir="next"]');
    const dotsWrap = carousel.querySelector('.feature-carousel__dots');
    const AUTOPLAY_MS = 5000;      // time per page
    let autoplayTimer = null;

    // one card + gap
    const getStep = () => {
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return cards[0].getBoundingClientRect().width + gap;
    };
    // whole cards fully visible (4 / 3 / 2 / 1)
    const getPerView = () => {
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return Math.max(1, Math.round((track.clientWidth + gap) / getStep()));
    };
    const getMaxScroll = () => track.scrollWidth - track.clientWidth;
    const getPageCount = () => Math.ceil((cards.length - getPerView()) / getPerView()) + 1;

    const getPage = () => {
      if (track.scrollLeft >= getMaxScroll() - 4) return getPageCount() - 1;   // at the end
      return Math.round(track.scrollLeft / (getStep() * getPerView()));
    };

    const goToPage = (page) => {
      const total = getPageCount();
      const p = (page + total) % total;                                       // loop both ways
      const left = Math.min(p * getPerView() * getStep(), getMaxScroll());
      track.scrollTo({ left, behavior: 'smooth' });
    };

    const update = () => {
      const page = getPage();
      [...dotsWrap.children].forEach((d, i) => d.classList.toggle('is-active', i === page));
    };

    const buildDots = () => {
      dotsWrap.innerHTML = '';
      for (let i = 0; i < getPageCount(); i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'feature-carousel__dot';
        dot.setAttribute('aria-label', `Go to page ${i + 1}`);
        dot.addEventListener('click', () => { goToPage(i); restartAutoplay(); });
        dotsWrap.appendChild(dot);
      }
      update();
    };

    prevBtn.addEventListener('click', () => { goToPage(getPage() - 1); restartAutoplay(); });
    nextBtn.addEventListener('click', () => { goToPage(getPage() + 1); restartAutoplay(); });

    let scrollRaf;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(update);
    });

    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goToPage(getPage() + 1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); goToPage(getPage() - 1); }
    });

    // Autoplay – pauses on hover / touch / keyboard focus
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startAutoplay = () => {
      if (reduceMotion || autoplayTimer) return;
      autoplayTimer = setInterval(() => goToPage(getPage() + 1), AUTOPLAY_MS);
    };
    const stopAutoplay = () => { clearInterval(autoplayTimer); autoplayTimer = null; };
    function restartAutoplay() { stopAutoplay(); startAutoplay(); }

    carousel.addEventListener('mouseenter', stopAutoplay);
    carousel.addEventListener('mouseleave', startAutoplay);
    carousel.addEventListener('focusin', stopAutoplay);
    carousel.addEventListener('focusout', startAutoplay);
    track.addEventListener('touchstart', stopAutoplay, { passive: true });
    track.addEventListener('touchend', () => setTimeout(startAutoplay, 3000));

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildDots, 150);
    });

    buildDots();
    startAutoplay();
  });

  /* ---------- 6. TAKE A TOUR – COLOUR PICKER ---------- */
  document.querySelectorAll('.car-colors').forEach((box) => {
    const swatches = [...box.querySelectorAll('.car-colors__swatch')];
    const images = box.querySelectorAll('.car-colors__img');

    const selectColor = (btn) => {
      const color = btn.dataset.color;
      swatches.forEach((s) => {
        const on = s === btn;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-checked', on);
      });
      images.forEach((img) => img.classList.toggle('is-active', img.dataset.color === color));
    };

    swatches.forEach((btn, i) => {
      btn.addEventListener('click', () => selectColor(btn));

      // keyboard: ← → move between colours
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = swatches[(i + (e.key === 'ArrowRight' ? 1 : -1) + swatches.length) % swatches.length];
        next.focus();
        selectColor(next);
      });
    });

    // Book Now → scroll to hero form and put cursor in "Your Name"
    const bookBtn = box.querySelector('.car-colors__btn');
    if (bookBtn) {
      bookBtn.addEventListener('click', () => {
        const nameField = document.querySelector('#bookingForm [name="name"]');
        if (nameField) setTimeout(() => nameField.focus({ preventScroll: true }), 700);
      });
    }
  });

  /* ---------- 7. THANK YOU PAGE (only runs on thankyou.html) ---------- */
  if (document.querySelector('.ty-hero')) {
    /* 7a. Show submitted details */
    // Saved by script.js on the landing page just before redirecting here
    let lead = null;
    try {
      lead = JSON.parse(sessionStorage.getItem('sierraLead'));
    } catch (e) { lead = null; }

    if (lead) {
      // "Thank You, Rajesh!"
      const firstName = (lead.name || '').trim().split(/\s+/)[0];
      const nameEl = document.querySelector('.ty-hero__name');
      if (firstName && nameEl) nameEl.textContent = `, ${firstName}`;

      // Chips: model / dealer / mobile (masked)
      const summary = document.querySelector('.ty-summary');
      const values = {
        model: lead.modelLabel || lead.model,
        dealer: lead.dealerLabel || lead.dealer,
        mobile: lead.mobile ? `+91 ${lead.mobile.slice(0, 2)}xxxxxx${lead.mobile.slice(-2)}` : '',
      };
      let shown = 0;
      summary.querySelectorAll('.ty-summary__item').forEach((item) => {
        const value = values[item.dataset.field];
        if (value) {
          item.querySelector('span').textContent = value;
          shown++;
        } else {
          item.hidden = true;
        }
      });
      if (shown) summary.hidden = false;
    }

    /* 7b. Footer year */
    const yearEl = document.querySelector('.ty-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* 7c. Reviews carousel */
    document.querySelectorAll('.ty-carousel').forEach((carousel) => {
      const track = carousel.querySelector('.ty-carousel__track');
      const cards = [...track.children];
      const dotsWrap = carousel.querySelector('.ty-carousel__dots');
      const AUTOPLAY_MS = 4500;
      let timer = null;

      const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = () => cards[0].getBoundingClientRect().width + gap();
      const perView = () => Math.max(1, Math.round((track.clientWidth + gap()) / step()));
      const maxScroll = () => track.scrollWidth - track.clientWidth;
      const pageCount = () => Math.ceil((cards.length - perView()) / perView()) + 1;

      const currentPage = () => {
        if (track.scrollLeft >= maxScroll() - 4) return pageCount() - 1;
        return Math.round(track.scrollLeft / (step() * perView()));
      };

      const goTo = (page) => {
        const total = pageCount();
        const p = (page + total) % total;                       // loops both ways
        track.scrollTo({ left: Math.min(p * perView() * step(), maxScroll()), behavior: 'smooth' });
      };

      const updateDots = () => {
        const page = currentPage();
        [...dotsWrap.children].forEach((d, i) => d.classList.toggle('is-active', i === page));
      };

      const buildDots = () => {
        dotsWrap.innerHTML = '';
        for (let i = 0; i < pageCount(); i++) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'ty-carousel__dot';
          dot.setAttribute('aria-label', `Go to page ${i + 1}`);
          dot.addEventListener('click', () => { goTo(i); restart(); });
          dotsWrap.appendChild(dot);
        }
        updateDots();
      };

      carousel.querySelector('[data-dir="prev"]').addEventListener('click', () => { goTo(currentPage() - 1); restart(); });
      carousel.querySelector('[data-dir="next"]').addEventListener('click', () => { goTo(currentPage() + 1); restart(); });

      let raf;
      track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateDots); });

      track.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(currentPage() + 1); }
        if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(currentPage() - 1); }
      });

      // Autoplay (pauses on hover / touch / focus)
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const start = () => { if (!reduce && !timer) timer = setInterval(() => goTo(currentPage() + 1), AUTOPLAY_MS); };
      const stop = () => { clearInterval(timer); timer = null; };
      function restart() { stop(); start(); }

      carousel.addEventListener('mouseenter', stop);
      carousel.addEventListener('mouseleave', start);
      carousel.addEventListener('focusin', stop);
      carousel.addEventListener('focusout', start);
      track.addEventListener('touchstart', stop, { passive: true });
      track.addEventListener('touchend', () => setTimeout(start, 3000));

      let resizeTimer;
      window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(buildDots, 150); });

      buildDots();
      start();
    });
  }

});