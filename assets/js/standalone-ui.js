/* Rayyan standalone UI runtime — pure browser APIs, no CMS/theme/plugin runtime. */
(() => {
  'use strict';

  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function initMobileMenu() {
    const trigger = one('[data-menu-trigger]');
    // The trigger element also carries data-mobile-menu for legacy markup.
    // Select the actual off-canvas panel, never the trigger itself.
    const menu = one('.mobile-nav[data-mobile-menu]') || one('[data-mobile-menu]:not([data-menu-trigger])');
    const backdrop = one('[data-menu-backdrop]');
    if (!trigger || !menu) return;

    const triggerLink = one('a', trigger);
    if (!menu.id) menu.id = 'rayyan-mobile-menu';
    trigger.setAttribute('aria-controls', menu.id);
    trigger.setAttribute('aria-expanded', 'false');
    if (triggerLink) {
      triggerLink.setAttribute('aria-controls', menu.id);
      triggerLink.setAttribute('aria-expanded', 'false');
    }
    menu.setAttribute('aria-hidden', 'true');

    const setOpen = (open) => {
      menu.classList.toggle('ry-opened', open);
      if (backdrop) backdrop.classList.toggle('ry-close-side-opened', open);
      trigger.classList.toggle('ry-opened', open);
      trigger.setAttribute('aria-expanded', String(open));
      if (triggerLink) triggerLink.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
      document.documentElement.classList.toggle('mobile-menu-open', open);
    };

    all('.menu-item-has-children', menu).forEach((item) => {
      if (one(':scope > [data-submenu-toggle]', item)) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.submenuToggle = 'true';
      button.className = 'ry-nav-opener';
      button.setAttribute('aria-label', 'Open submenu');
      button.setAttribute('aria-expanded', 'false');
      item.appendChild(button);
    });

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-menu-trigger]')) {
        event.preventDefault();
        setOpen(!menu.classList.contains('ry-opened'));
        return;
      }
      if (target.closest('[data-menu-backdrop], .mobile-nav .close-side-widget')) {
        event.preventDefault();
        setOpen(false);
        return;
      }
      const submenuToggle = target.closest('[data-submenu-toggle]');
      if (submenuToggle && menu.contains(submenuToggle)) {
        event.preventDefault();
        const item = submenuToggle.parentElement;
        const expanded = submenuToggle.getAttribute('aria-expanded') === 'true';
        submenuToggle.setAttribute('aria-expanded', String(!expanded));
        if (item) item.classList.toggle('opener-page', !expanded);
        const submenu = item && one(':scope > ul, :scope > .ry-sub-menu', item);
        if (submenu) submenu.hidden = expanded;
        return;
      }
      const link = target.closest('[data-nav-link]');
      if (link && menu.contains(link) && link.getAttribute('href') && link.getAttribute('href') !== '#') {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
      const target = event.target;
      if (target instanceof Element && target.matches('[data-submenu-toggle]') && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        target.click();
      }
    });
  }

  function initMultiStepForms() {
    all('form[data-independent-form]').forEach((form) => {
      const pages = all('[data-form-page]', form);
      if (pages.length < 2) return;
      form.noValidate = true;
      let active = pages.findIndex((page) => page.classList.contains('rayyanform-page-active'));
      if (active < 0) active = 0;
      const indicators = all('.rayyanform-page-indicator-page', form);
      const submitContainer = one('.rayyanform-submit-container', form);

      const requiredFieldsValid = (page, showMessage = false) => {
        const required = all('input[required], select[required], textarea[required]', page);
        for (const field of required) {
          if (field.disabled || field.type === 'hidden' || field.closest('[hidden]')) continue;
          const style = window.getComputedStyle(field);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          if (!field.checkValidity()) {
            if (showMessage) field.reportValidity();
            return false;
          }
        }
        return true;
      };

      const updateControls = () => {
        const nextButton = one('[data-form-next]', pages[active]);
        if (nextButton) nextButton.disabled = !requiredFieldsValid(pages[active]);
        all('[data-form-prev]', form).forEach((button) => {
          button.disabled = active === 0;
        });
        if (submitContainer) submitContainer.style.display = active === pages.length - 1 ? '' : 'none';
      };

      const showPage = (index) => {
        active = Math.max(0, Math.min(pages.length - 1, index));
        pages.forEach((page, i) => {
          const visible = i === active;
          page.hidden = !visible;
          page.style.display = visible ? '' : 'none';
          page.classList.toggle('rayyanform-page-active', visible);
        });
        indicators.forEach((indicator, i) => {
          indicator.classList.toggle('active', i === active);
          const number = one('.rayyanform-page-indicator-page-number', indicator);
          if (number) {
            number.style.backgroundColor = i <= active ? '#0a9775' : '';
            const triangle = one('.rayyanform-page-indicator-page-triangle', number);
            if (triangle) triangle.style.borderTopColor = i <= active ? '#0a9775' : '';
          }
        });
        const indicator = one('.rayyanform-page-indicator', form);
        if (indicator) indicator.setAttribute('aria-label', `Step ${active + 1} of ${pages.length}`);
        updateControls();
      };

      // The exported pages had disabled next-step buttons. This handler replaces that behavior.
      // This small native validator replaces that behavior without any plugin runtime.
      form.addEventListener('input', updateControls);
      form.addEventListener('change', updateControls);

      form.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const next = target.closest('[data-form-next]');
        const previous = target.closest('[data-form-prev]');
        if (next) {
          event.preventDefault();
          if (requiredFieldsValid(pages[active], true)) showPage(active + 1);
        } else if (previous) {
          event.preventDefault();
          showPage(active - 1);
        }
      });

      // Validate the required payment method before the Western Union upload handler runs.
      if (form.dataset.formKind === 'western-union-transfer') {
        form.addEventListener('click', (event) => {
          const target = event.target;
          if (!(target instanceof Element) || !target.closest('button[type="submit"]')) return;
          const paymentMethod = one('#rayyanform-62-field_13', pages[active]);
          if (paymentMethod && !paymentMethod.checkValidity()) {
            event.preventDefault();
            event.stopImmediatePropagation();
            paymentMethod.reportValidity();
          }
        }, true);
        form.addEventListener('submit', (event) => event.preventDefault());
      }

      if (form.dataset.formKind === 'traveler-dollar-reservation') {
        // Validate required non-file fields before the locale-specific upload workflow runs.
        // File requirements keep their localized messages in the form workflow bundle.
        form.addEventListener('click', (event) => {
          const target = event.target;
          if (!(target instanceof Element) || !target.closest('button[type="submit"]')) return;
          const required = all('input[required]:not([type="file"]), select[required], textarea[required]', pages[active]);
          for (const field of required) {
            if (field.disabled || field.type === 'hidden' || field.closest('[hidden]')) continue;
            if (!field.checkValidity()) {
              event.preventDefault();
              event.stopImmediatePropagation();
              field.reportValidity();
              break;
            }
          }
        }, true);
      }

      showPage(active);
    });
  }

  function initWhatsAppWidgets() {
    all('[data-whatsapp-widget]').forEach((widget) => {
      const phone = String(widget.dataset.phone || '').replace(/[^0-9]/g, '');
      if (!phone || widget.dataset.whatsappReady === 'true') return;
      widget.dataset.whatsappReady = 'true';
      widget.style.display = 'block';
      widget.style.cursor = 'pointer';
      widget.setAttribute('role', 'link');
      widget.setAttribute('tabindex', '0');
      widget.setAttribute('aria-label', 'Contact us on WhatsApp');
      widget.setAttribute('title', 'WhatsApp');
      const message = String(widget.dataset.message || '').trim();
      const url = `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
      const openChat = () => window.open(url, '_blank', 'noopener,noreferrer');
      widget.addEventListener('click', openChat);
      widget.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openChat();
        }
      });
    });
  }

  function initStickyHeader() {
    const header = one('[data-sticky-header]');
    if (!header) return;
    let scheduled = false;
    const update = () => {
      header.classList.toggle('ryh-sticked', window.scrollY > 80);
      scheduled = false;
    };
    window.addEventListener('scroll', () => {
      if (!scheduled) {
        window.requestAnimationFrame(update);
        scheduled = true;
      }
    }, { passive: true });
    update();
  }

  initMobileMenu();
  initMultiStepForms();
  initWhatsAppWidgets();
  initStickyHeader();
})();
