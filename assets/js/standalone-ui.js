/* Rayyan standalone UI: Vanilla JavaScript replacement for required theme/form runtime. */
(() => {
  'use strict';

  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => Array.from(r.querySelectorAll(s));

  function setMobileMenu(open) {
    const trigger = q('.wd-header-mobile-nav');
    const menu = q('.mobile-nav');
    const backdrop = q('.wd-close-side');
    if (trigger) trigger.classList.toggle('wd-opened', open);
    if (menu) menu.classList.toggle('wd-opened', open);
    if (backdrop) backdrop.classList.toggle('wd-close-side-opened', open);
    const link = q('.wd-header-mobile-nav a');
    if (link) link.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('mobile-menu-open', open);
  }

  function setupMobileMenu() {
    const nav = q('.mobile-nav');
    if (!nav) return;

    // Add accessible submenu openers where the exported markup lacks a theme-generated opener.
    qa('.menu-item-has-children', nav).forEach((item) => {
      let opener = q(':scope > .wd-nav-opener', item);
      if (!opener) {
        opener = document.createElement('button');
        opener.type = 'button';
        opener.className = 'wd-nav-opener';
        opener.setAttribute('aria-label', 'Open submenu');
        opener.setAttribute('aria-expanded', 'false');
        item.appendChild(opener);
      }
    });

    document.addEventListener('click', (event) => {
      const menuToggle = event.target.closest('.wd-header-mobile-nav a');
      if (menuToggle) {
        event.preventDefault();
        setMobileMenu(!nav.classList.contains('wd-opened'));
        return;
      }

      if (event.target.closest('.wd-close-side, .mobile-nav .close-side-widget')) {
        event.preventDefault();
        setMobileMenu(false);
        return;
      }

      const opener = event.target.closest('.mobile-nav .menu-item-has-children > .wd-nav-opener');
      if (opener) {
        event.preventDefault();
        const item = opener.parentElement;
        const expanded = opener.getAttribute('aria-expanded') === 'true';
        opener.setAttribute('aria-expanded', String(!expanded));
        item.classList.toggle('opener-page', !expanded);
        const submenu = q(':scope > ul, :scope > .wd-sub-menu', item);
        if (submenu) submenu.hidden = expanded;
        return;
      }

      const menuLink = event.target.closest('.mobile-nav a.woodmart-nav-link');
      if (menuLink && menuLink.getAttribute('href') && menuLink.getAttribute('href') !== '#') {
        setMobileMenu(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMobileMenu(false);
      const opener = event.target.closest('.mobile-nav .wd-nav-opener');
      if (opener && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        opener.click();
      }
    });
  }

  function setupMultiPageForms() {
    qa('form[id^="wpforms-form-"]').forEach((form) => {
      const pages = qa(':scope > .wpforms-page, .wpforms-page', form);
      if (pages.length < 2) return;
      form.noValidate = true;
      let active = Math.max(0, pages.findIndex((p) => p.classList.contains('wpforms-page-active')));
      if (active < 0) active = 0;

      const indicators = qa('.wpforms-page-indicator-page', form);
      const showPage = (index) => {
        active = Math.max(0, Math.min(pages.length - 1, index));
        pages.forEach((page, i) => {
          const visible = i === active;
          page.hidden = !visible;
          page.style.display = visible ? '' : 'none';
          page.classList.toggle('wpforms-page-active', visible);
        });
        indicators.forEach((indicator, i) => {
          indicator.classList.toggle('active', i === active);
          const number = q('.wpforms-page-indicator-page-number', indicator);
          if (number) {
            number.style.backgroundColor = i <= active ? '#0a9775' : '';
            const triangle = q('.wpforms-page-indicator-page-triangle', number);
            if (triangle) triangle.style.borderTopColor = i <= active ? '#0a9775' : '';
          }
        });
        const indicator = q('.wpforms-page-indicator', form);
        if (indicator) indicator.setAttribute('aria-label', `Step ${active + 1} of ${pages.length}`);
      };

      const visibleRequiredFieldsValid = (page) => {
        const required = qa('input[required], select[required], textarea[required]', page);
        for (const field of required) {
          if (field.disabled || field.type === 'hidden') continue;
          if (field.closest('[hidden]')) continue;
          const style = window.getComputedStyle(field);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          if (!field.checkValidity()) {
            field.reportValidity();
            return false;
          }
        }
        return true;
      };

      // Preserve the page-specific validation handlers, then perform the page transition.
      form.addEventListener('click', (event) => {
        const next = event.target.closest('.wpforms-page-next');
        const prev = event.target.closest('.wpforms-page-prev');
        if (next) {
          event.preventDefault();
          const current = pages[active];
          if (!visibleRequiredFieldsValid(current)) return;
          const visibleCustomError = qa('[id^="error-"]', current).some((el) => {
            const st = window.getComputedStyle(el);
            return st.display !== 'none' && st.visibility !== 'hidden' && el.textContent.trim() !== '';
          });
          if (visibleCustomError) return;
          showPage(active + 1);
        } else if (prev) {
          event.preventDefault();
          showPage(active - 1);
        }
      });

      // WPForms previously performed pagination and server submission. Pagination is native now;
      // the custom page-level scripts still send forms to their configured Google Apps Script.
      if (form.id === 'wpforms-form-62') {
        const submitButton = q('[type="submit"]', form);
        // The original WPForms AJAX handler is intentionally removed. Keep the custom
        // submit-button handler (which sends to the configured Apps Script), but stop
        // the browser from navigating to the obsolete WordPress form action.
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          if (event.submitter !== submitButton && submitButton) submitButton.click();
        });
      }

      showPage(active);
    });
  }

  function setupWhatsAppWidget() {
    const widget = q('#ht-ctc-chat');
    const dataNode = q('.ht_ctc_chat_data');
    if (!widget || !dataNode) return;

    let settings = {};
    try { settings = JSON.parse(dataNode.getAttribute('data-settings') || '{}'); }
    catch { return; }

    const phone = String(settings.number || '').replace(/[^0-9]/g, '');
    if (!phone) return;

    const message = String(settings.pre_filled || '').trim();
    const target = `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    widget.style.display = 'block';
    widget.style.cursor = 'pointer';
    widget.setAttribute('role', 'link');
    widget.setAttribute('tabindex', '0');
    widget.setAttribute('aria-label', 'تواصل معنا عبر WhatsApp');
    widget.setAttribute('title', 'WhatsApp');

    const openChat = () => window.open(target, '_blank', 'noopener,noreferrer');
    widget.addEventListener('click', openChat);
    widget.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openChat();
      }
    });
  }

  function setupStickyHeader() {
    const header = q('.whb-header.whb-scroll-stick');
    if (!header) return;
    let ticking = false;
    const update = () => {
      header.classList.toggle('whb-sticked', window.scrollY > 80);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  setupMobileMenu();
  setupMultiPageForms();
  setupWhatsAppWidget();
  setupStickyHeader();
})();
