/* Avtomatik yaradılıb: js/src/contact-widget.ts → node tools/build-widget.mjs. Bu faylı əllə dəyişməyin. */
/**
 * Əlaqə widget-i: müştəri saytdan çıxmadan bizimlə əlaqəyə keçsin.
 *   - masaüstündə üzən düymələr: "Sizə zəng edək", "Zəng et", WhatsApp;
 *   - mobildə ekranın altında "Zəng et | WhatsApp | Mesaj yaz" paneli;
 *   - "Sizə zəng edək" pəncərəsi (ad + telefon), sorğu /api/contact-a gedir;
 *   - 30 saniyədən sonra bir dəfə çıxan kiçik xatırlatma kartı.
 *
 * Mənbə bu fayldır. Brauzerə gedən js/contact-widget.js-i qurmaq üçün:
 *   node tools/build-widget.mjs
 * (Node yalnız tipləri silir, ona görə yalnız "silinə bilən" TypeScript sintaksisi: enum və
 * constructor parametr xassələri yoxdur.)
 */
(() => {
                                 

                  
                         
                 
                     
                    
                  
                       
                      
                      
                       
                      
                            
                   
                    
                  
                    
                     
                    
                         
                        
                       
                       
                      
                     
                         
                        
   

  const COPY                     = {
    az: {
      dockCallback: 'Sizə zəng edək',
      call: 'Zəng et',
      whatsapp: 'WhatsApp',
      writeUs: 'Mesaj yaz',
      group: 'Əlaqə yolları',
      sheetTitle: 'Sizə zəng edək',
      sheetLead: 'Adınızı və nömrənizi yazın, sizinlə əlaqə saxlayaq.',
      nameLabel: 'Adınız',
      phoneLabel: 'Telefon nömrəniz',
      noteLabel: 'Nə lazımdır? (istəyə görə)',
      notePlaceholder: 'Məsələn: onlayn mağaza',
      submit: 'Göndər',
      sending: 'Göndərilir…',
      close: 'Bağla',
      errName: 'Adınızı yazın',
      errPhone: 'Düzgün telefon nömrəsi yazın',
      errSend: 'Sorğu göndərilmədi. Zəhmət olmasa zəng edin və ya WhatsApp-dan yazın.',
      successTitle: 'Təşəkkür edirik!',
      successText: 'Sorğunuz bizə çatdı. Tezliklə sizinlə əlaqə saxlayacağıq.',
      successAlt: 'Gözləmək istəmirsinizsə, birbaşa əlaqə saxlayın:',
      nudgeTitle: 'Sualınız var?',
      nudgeText: 'Nömrənizi yazın, sizə zəng edək.',
      nudgeCta: 'Zəng sifariş et',
      numberCopied: 'Nömrə köçürüldü',
      numberShown: 'Zəng üçün nömrə',
    },
    en: {
      dockCallback: 'Request a call',
      call: 'Call us',
      whatsapp: 'WhatsApp',
      writeUs: 'Message us',
      group: 'Contact options',
      sheetTitle: 'We will call you',
      sheetLead: 'Leave your name and number and we will get back to you.',
      nameLabel: 'Your name',
      phoneLabel: 'Your phone number',
      noteLabel: 'What do you need? (optional)',
      notePlaceholder: 'e.g. an online store',
      submit: 'Send',
      sending: 'Sending…',
      close: 'Close',
      errName: 'Please enter your name',
      errPhone: 'Please enter a valid phone number',
      errSend: 'Your request was not sent. Please call us or message us on WhatsApp.',
      successTitle: 'Thank you!',
      successText: 'We received your request and will contact you soon.',
      successAlt: 'If you prefer not to wait, reach us directly:',
      nudgeTitle: 'Have a question?',
      nudgeText: 'Leave your number and we will call you.',
      nudgeCta: 'Request a call',
      numberCopied: 'Number copied',
      numberShown: 'Call us at',
    },
    ru: {
      dockCallback: 'Закажите звонок',
      call: 'Позвонить',
      whatsapp: 'WhatsApp',
      writeUs: 'Написать',
      group: 'Способы связи',
      sheetTitle: 'Мы вам перезвоним',
      sheetLead: 'Оставьте имя и номер, и мы свяжемся с вами.',
      nameLabel: 'Ваше имя',
      phoneLabel: 'Ваш телефон',
      noteLabel: 'Что нужно? (по желанию)',
      notePlaceholder: 'Например: интернет-магазин',
      submit: 'Отправить',
      sending: 'Отправляем…',
      close: 'Закрыть',
      errName: 'Укажите имя',
      errPhone: 'Укажите корректный номер телефона',
      errSend: 'Не удалось отправить заявку. Позвоните нам или напишите в WhatsApp.',
      successTitle: 'Спасибо!',
      successText: 'Заявка получена. Мы свяжемся с вами в ближайшее время.',
      successAlt: 'Если не хотите ждать, свяжитесь с нами напрямую:',
      nudgeTitle: 'Есть вопросы?',
      nudgeText: 'Оставьте номер, и мы вам перезвоним.',
      nudgeCta: 'Заказать звонок',
      numberCopied: 'Номер скопирован',
      numberShown: 'Позвоните нам',
    },
  };

  const CONFIG = {
    phoneHref: 'tel:+994104516373',
    phoneLabel: '+994 10 451 63 73',
    toastMs: 4500,
    whatsappHref: 'https://wa.me/994104516373',
    whatsappIcon: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/whatsapp.svg',
    endpoint: '/api/contact',
    requestTimeoutMs: 15000,
    nudgeDelayMs: 30000,
    nudgeCooldownMs: 3 * 24 * 60 * 60 * 1000,
    doneCooldownMs: 30 * 24 * 60 * 60 * 1000,
    nudgeKey: 'wfy.nudge',
    doneKey: 'wfy.callback.done',
    noNudgePaths: ['/contact'],
  }         ;

  const PHONE_RE = /^[+()\d\s-]{7,40}$/;

  // Feather ikonları (MIT)
  const ICON_PHONE =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  const ICON_MESSAGE =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  const ICON_CLOSE =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const ICON_CHECK =
    '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  /** localStorage bağlı ola bilər (məxfi rejim), ona görə hər çağırış qorunur. */
  class SafeStorage {
    get(key        )         {
      try {
        return Number(window.localStorage.getItem(key)) || 0;
      } catch {
        return 0;
      }
    }

    set(key        , value        )       {
      try {
        window.localStorage.setItem(key, String(value));
      } catch {
        /* yaddaş yoxdur, problem deyil */
      }
    }

    /** `cooldown` müddəti içində yazılıbsa true. */
    isFresh(key        , cooldown        )          {
      const at = this.get(key);
      return at > 0 && Date.now() - at < cooldown;
    }
  }

  /** Səhifənin dilini (az/en/ru) oxuyur; translate_page.js dili dəyişəndə abunələrə xəbər verir. */
  class Translator {
                     listeners                    = [];

    constructor() {
      new MutationObserver(() => this.listeners.forEach((fn) => fn())).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang'],
      });
    }

    get lang()       {
      const raw = (document.documentElement.lang || 'az').slice(0, 2).toLowerCase();
      return raw === 'ru' || raw === 'en' ? raw : 'az';
    }

    get copy()       {
      return COPY[this.lang];
    }

    subscribe(listener            )       {
      this.listeners.push(listener);
    }
  }

  function el                                       (
    tag   ,
    className        ,
    attrs                         = {}
  )                           {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  }

                  
                 
                  
                 
                    
   

                      
                                                     
   

  class FetchLeadApi                     {
    async submit(lead      , lang      )                   {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), CONFIG.requestTimeoutMs);
      try {
        const response = await fetch(CONFIG.endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            type: 'callback',
            fname: lead.name,
            phone: lead.phone,
            message: lead.note,
            website: lead.website,
            page: window.location.pathname,
            lang,
          }),
        });
        if (!response.ok) return false;
        const body          = await response.json();
        return typeof body === 'object' && body !== null && (body                    ).ok === true;
      } catch {
        return false;
      } finally {
        window.clearTimeout(timer);
      }
    }
  }

  /**
   * `tel:` linki telefonda dialer açır, amma kompüterdə (zəng edəcək tətbiq yoxdur) heç nə etmir və
   * düymə "sınıq" görünür. Zəng edə bilməyən cihazda klikdə nömrəni göstərib panoya köçürürük.
   */
  class CallLinks {
                     i18n            ;
            toast                     = null;
            toastTimer = 0;

    constructor(i18n            ) {
      this.i18n = i18n;
    }

    bind(anchor                   )       {
      anchor.addEventListener('click', (event) => {
        if (this.canDial()) return;
        event.preventDefault();
        void this.showNumber();
      });
    }

            canDial()          {
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.matchMedia('(any-pointer: coarse)').matches;
    }

            async copy()                   {
      try {
        await navigator.clipboard.writeText(CONFIG.phoneLabel);
        return true;
      } catch {
        return false;
      }
    }

            async showNumber()                {
      const copied = await this.copy();
      const c = this.i18n.copy;
      this.toast?.remove();
      window.clearTimeout(this.toastTimer);
      const toast = el('div', 'wfy-toast', { role: 'status' });
      toast.appendChild(el('span', 'wfy-toast-label')).textContent = copied ? c.numberCopied : c.numberShown;
      toast.appendChild(el('strong', 'wfy-toast-number')).textContent = CONFIG.phoneLabel;
      document.body.appendChild(toast);
      this.toast = toast;
      window.requestAnimationFrame(() => toast.classList.add('is-open'));
      this.toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-open');
        window.setTimeout(() => toast.remove(), 260);
      }, CONFIG.toastMs);
    }
  }

  /** "Sizə zəng edək" pəncərəsi: mobildə aşağıdan çıxan sheet, masaüstündə mərkəzdə kart. */
  class CallbackSheet {
                     i18n            ;
                     api          ;
                     storage             ;
                     onOpen            ;
                     calls           ;

            overlay                        = null;
            sheet                        = null;
            form                         = null;
            doneView                        = null;
            opener                     = null;
            busy = false;
            opened = false;
            closeTimer = 0;
                     keydownHandler = (event               )       => this.onKeydown(event);

    constructor(i18n            , api          , storage             , calls           , onOpen            ) {
      this.i18n = i18n;
      this.api = api;
      this.storage = storage;
      this.calls = calls;
      this.onOpen = onOpen;
      i18n.subscribe(() => this.applyCopy());
    }

    get isOpen()          {
      return this.opened;
    }

    open(opener                    )       {
      if (this.opened) return;
      this.build();
      const overlay = this.overlay;
      if (!overlay) return;
      window.clearTimeout(this.closeTimer);
      this.opener = opener;
      this.opened = true;
      this.showForm();
      this.applyCopy();
      overlay.hidden = false;
      document.documentElement.classList.add('wfy-lock');
      // Fokus pəncərədən çıxsa da (məs. uğur görünüşündə) Esc və Tab işləsin deyə sənəd səviyyəsində dinləyirik
      document.addEventListener('keydown', this.keydownHandler);
      this.onOpen();
      // hidden götürüləndən sonra bir kadr gözləyirik ki, keçid animasiyası işləsin
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => overlay.classList.add('is-open')));
      window.setTimeout(() => this.field('fname')?.focus(), 260);
    }

    close()       {
      const overlay = this.overlay;
      if (!this.opened || !overlay) return;
      this.opened = false;
      overlay.classList.remove('is-open');
      if (this.sheet) this.sheet.style.transform = '';
      document.documentElement.classList.remove('wfy-lock');
      document.removeEventListener('keydown', this.keydownHandler);
      this.closeTimer = window.setTimeout(() => {
        overlay.hidden = true;
      }, 280);
      this.opener?.focus();
      this.opener = null;
    }

            field(name        )                                                {
      return this.form?.querySelector                                        (`[name="${name}"]`) ?? null;
    }

            build()       {
      if (this.overlay) return;
      const overlay = el('div', 'wfy-overlay');
      overlay.hidden = true;

      const backdrop = el('div', 'wfy-backdrop');
      backdrop.addEventListener('click', () => this.close());

      const sheet = el('div', 'wfy-sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'wfy-title' });
      const grab = el('div', 'wfy-grab');
      grab.appendChild(el('span', 'wfy-grab-bar'));
      const closeBtn = el('button', 'wfy-x', { type: 'button' });
      closeBtn.innerHTML = ICON_CLOSE;
      closeBtn.addEventListener('click', () => this.close());

      const formView = el('div', 'wfy-view wfy-view-form');
      formView.appendChild(el('h2', 'wfy-title', { id: 'wfy-title' }));
      formView.appendChild(el('p', 'wfy-lead'));

      const form = el('form', 'wfy-form', { novalidate: '' });
      form.appendChild(this.row('fname', 'text', 'given-name', 'name'));
      form.appendChild(this.row('phone', 'tel', 'tel', 'phone'));
      form.appendChild(this.row('message', 'textarea', 'off', 'note'));
      const honey = el('input', 'wfy-hp', { name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
      form.appendChild(honey);
      form.appendChild(el('button', 'wfy-submit', { type: 'submit' }));
      form.appendChild(el('p', 'wfy-send-error', { role: 'alert' }));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        void this.submit();
      });
      formView.appendChild(form);

      const doneView = el('div', 'wfy-view wfy-view-done');
      doneView.hidden = true;
      const badge = el('div', 'wfy-done-badge');
      badge.innerHTML = ICON_CHECK;
      doneView.appendChild(badge);
      doneView.appendChild(el('h2', 'wfy-title wfy-done-title', { tabindex: '-1' }));
      doneView.appendChild(el('p', 'wfy-lead wfy-done-text'));
      doneView.appendChild(el('p', 'wfy-alt-label'));
      const alt = el('div', 'wfy-alt');
      const altCall = el('a', 'wfy-alt-btn', { href: CONFIG.phoneHref });
      altCall.innerHTML = ICON_PHONE;
      altCall.appendChild(el('span', 'wfy-alt-call'));
      this.calls.bind(altCall);
      const altWa = el('a', 'wfy-alt-btn wfy-alt-wa', { href: CONFIG.whatsappHref, target: '_blank', rel: 'noopener' });
      altWa.appendChild(el('span', 'wfy-alt-wa-text'));
      alt.append(altCall, altWa);
      doneView.appendChild(alt);

      sheet.append(grab, closeBtn, formView, doneView);
      overlay.append(backdrop, sheet);
      document.body.appendChild(overlay);

      // SmoothScroll kitabxanası wheel hadisəsini tutub fon səhifəni sürüşdürməsin
      overlay.addEventListener('wheel', (event) => event.stopPropagation(), { passive: true });
      this.enableDragToClose(grab, sheet);

      this.overlay = overlay;
      this.sheet = sheet;
      this.form = form;
      this.doneView = doneView;
    }

            row(name        , type        , autocomplete        , labelKey                           )              {
      const wrap = el('div', 'wfy-field');
      const id = `wfy-${name}`;
      const label = el('label', 'wfy-label', { for: id, 'data-label': labelKey });
      const input =
        type === 'textarea'
          ? el('textarea', 'wfy-input', { id, name, rows: '2', maxlength: '500' })
          : el('input', 'wfy-input', { id, name, type, autocomplete, maxlength: name === 'phone' ? '40' : '80' });
      if (type === 'tel') input.setAttribute('inputmode', 'tel');
      const error = el('p', 'wfy-field-error', { 'data-error-for': name, role: 'alert' });
      wrap.append(label, input, error);
      return wrap;
    }

            applyCopy()       {
      if (!this.overlay) return;
      const c = this.i18n.copy;
      const set = (selector        , value        )       => {
        const node = this.overlay?.querySelector(selector);
        if (node) node.textContent = value;
      };
      set('.wfy-view-form .wfy-title', c.sheetTitle);
      set('.wfy-view-form .wfy-lead', c.sheetLead);
      set('[data-label="name"]', c.nameLabel);
      set('[data-label="phone"]', c.phoneLabel);
      set('[data-label="note"]', c.noteLabel);
      set('.wfy-submit', this.busy ? c.sending : c.submit);
      set('.wfy-done-title', c.successTitle);
      set('.wfy-done-text', c.successText);
      set('.wfy-alt-label', c.successAlt);
      set('.wfy-alt-call', c.call);
      set('.wfy-alt-wa-text', c.whatsapp);
      this.field('message')?.setAttribute('placeholder', c.notePlaceholder);
      this.overlay.querySelector('.wfy-x')?.setAttribute('aria-label', c.close);
    }

            showForm()       {
      const formView = this.overlay?.querySelector             ('.wfy-view-form');
      if (formView) formView.hidden = false;
      if (this.doneView) this.doneView.hidden = true;
      this.clearErrors();
    }

            clearErrors()       {
      this.overlay?.querySelectorAll             ('.wfy-field-error, .wfy-send-error').forEach((node) => {
        node.textContent = '';
      });
      this.overlay?.querySelectorAll('.wfy-input.is-invalid').forEach((node) => node.classList.remove('is-invalid'));
    }

            setFieldError(name        , message        )       {
      const note = this.overlay?.querySelector             (`[data-error-for="${name}"]`);
      if (note) note.textContent = message;
      this.field(name)?.classList.toggle('is-invalid', message !== '');
    }

            validate(lead      )          {
      const c = this.i18n.copy;
      this.clearErrors();
      const nameOk = lead.name.length > 0;
      const phoneOk = PHONE_RE.test(lead.phone) && lead.phone.replace(/\D/g, '').length >= 7;
      if (!nameOk) this.setFieldError('fname', c.errName);
      if (!phoneOk) this.setFieldError('phone', c.errPhone);
      if (!nameOk) this.field('fname')?.focus();
      else if (!phoneOk) this.field('phone')?.focus();
      return nameOk && phoneOk;
    }

            async submit()                {
      if (this.busy) return;
      const value = (name        )         => this.field(name)?.value.trim() ?? '';
      const lead       = { name: value('fname'), phone: value('phone'), note: value('message'), website: value('website') };
      if (!this.validate(lead)) return;

      this.setBusy(true);
      const ok = await this.api.submit(lead, this.i18n.lang);
      this.setBusy(false);
      if (!ok) {
        const note = this.overlay?.querySelector             ('.wfy-send-error');
        if (note) note.textContent = this.i18n.copy.errSend;
        return;
      }
      this.storage.set(CONFIG.doneKey, Date.now());
      this.form?.reset();
      const formView = this.overlay?.querySelector             ('.wfy-view-form');
      if (formView) formView.hidden = true;
      if (this.doneView) this.doneView.hidden = false;
      // Form gizləndi, fokus itməsin: ekran oxuyucu da nəticəni oxusun
      this.doneView?.querySelector             ('.wfy-done-title')?.focus();
    }

            setBusy(busy         )       {
      this.busy = busy;
      const button = this.form?.querySelector                   ('.wfy-submit');
      if (button) {
        button.disabled = busy;
        button.textContent = busy ? this.i18n.copy.sending : this.i18n.copy.submit;
      }
    }

            onKeydown(event               )       {
      if (!this.opened) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        this.close();
        return;
      }
      if (event.key !== 'Tab' || !this.sheet) return;
      const focusable = Array.from(
        this.sheet.querySelectorAll             ('a[href], button:not([disabled]), input:not(.wfy-hp), textarea')
      ).filter((node) => node.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    /** Mobildə tutacaqdan aşağı çəkərək bağlamaq. */
            enableDragToClose(handle             , sheet             )       {
      let startY = 0;
      let delta = 0;
      let dragging = false;
      handle.addEventListener('pointerdown', (event) => {
        dragging = true;
        startY = event.clientY;
        delta = 0;
        sheet.classList.add('is-dragging');
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        delta = Math.max(0, event.clientY - startY);
        sheet.style.transform = `translateY(${delta}px)`;
      });
      const end = ()       => {
        if (!dragging) return;
        dragging = false;
        sheet.classList.remove('is-dragging');
        if (delta > 110) this.close();
        else sheet.style.transform = '';
      };
      handle.addEventListener('pointerup', end);
      handle.addEventListener('pointercancel', end);
    }
  }

  /** Üzən düymələr (masaüstü) və alt panel (mobil). Mövcud WhatsApp düyməsini də özünə qatır. */
  class ContactDock {
                     i18n            ;
                     sheet               ;
                     calls           ;
                     root                = [];

    constructor(i18n            , sheet               , calls           ) {
      this.i18n = i18n;
      this.sheet = sheet;
      this.calls = calls;
      i18n.subscribe(() => this.applyCopy());
    }

    mount()       {
      const dock = el('div', 'wfy-dock', { role: 'group' });
      const pill = el('button', 'wfy-pill', { type: 'button' });
      pill.innerHTML = ICON_PHONE;
      pill.appendChild(el('span', 'wfy-pill-text'));
      pill.addEventListener('click', () => this.sheet.open(pill));

      const call = el('a', 'wfy-fab wfy-fab-call', { href: CONFIG.phoneHref });
      call.innerHTML = ICON_PHONE;
      this.calls.bind(call);

      const wa = this.adoptWhatsapp();
      dock.append(pill, call, wa);

      const bar = el('nav', 'wfy-bar');
      const barCall = el('a', 'wfy-bar-btn', { href: CONFIG.phoneHref });
      barCall.innerHTML = ICON_PHONE;
      barCall.appendChild(el('span', 'wfy-bar-call'));
      this.calls.bind(barCall);
      const barWa = el('a', 'wfy-bar-btn wfy-bar-wa', { href: CONFIG.whatsappHref, target: '_blank', rel: 'noopener' });
      const waIcon = el('img', '', { src: CONFIG.whatsappIcon, alt: '', width: '22', height: '22', 'aria-hidden': 'true' });
      barWa.append(waIcon, el('span', 'wfy-bar-wa-text'));
      const barMsg = el('button', 'wfy-bar-btn wfy-bar-primary', { type: 'button' });
      barMsg.innerHTML = ICON_MESSAGE;
      barMsg.appendChild(el('span', 'wfy-bar-msg'));
      barMsg.addEventListener('click', () => this.sheet.open(barMsg));
      bar.append(barCall, barWa, barMsg);

      document.body.append(dock, bar);
      document.body.classList.add('wfy-has-bar');
      this.root.push(dock, bar);
      this.applyCopy();
    }

    /** Səhifədəki köhnə üzən WhatsApp düyməsi yeni yığının içinə köçürülür (flicker olmasın). */
            adoptWhatsapp()                    {
      const existing = document.querySelector                   ('a.whatsapp-float');
      const anchor =
        existing ??
        Object.assign(el('a', '', { href: CONFIG.whatsappHref, target: '_blank', rel: 'noopener' }), {});
      if (!existing) {
        anchor.appendChild(el('img', '', { src: CONFIG.whatsappIcon, alt: 'WhatsApp', width: '30', height: '30' }));
      }
      anchor.classList.remove('whatsapp-float');
      anchor.classList.add('wfy-fab', 'wfy-fab-wa');
      return anchor;
    }

            applyCopy()       {
      const c = this.i18n.copy;
      const set = (selector        , value        )       => {
        document.querySelectorAll(selector).forEach((node) => {
          node.textContent = value;
        });
      };
      set('.wfy-pill-text', c.dockCallback);
      set('.wfy-bar-call', c.call);
      set('.wfy-bar-wa-text', c.whatsapp);
      set('.wfy-bar-msg', c.writeUs);
      this.root.forEach((node) => node.setAttribute('aria-label', c.group));
      document.querySelector('.wfy-fab-call')?.setAttribute('aria-label', c.call);
      document.querySelector('.wfy-fab-wa')?.setAttribute('aria-label', c.whatsapp);
    }
  }

  /** 30 saniyədən sonra bir dəfə çıxan kiçik kart. Səhifəni örtmür, bağlana bilər, 3 gün təkrarlanmır. */
  class CallbackNudge {
                     i18n            ;
                     sheet               ;
                     storage             ;
            card                     = null;

    constructor(i18n            , sheet               , storage             ) {
      this.i18n = i18n;
      this.sheet = sheet;
      this.storage = storage;
      i18n.subscribe(() => this.applyCopy());
    }

    schedule()       {
      if (this.suppressed()) return;
      window.setTimeout(() => this.whenVisible(), CONFIG.nudgeDelayMs);
    }

    hide()       {
      this.card?.classList.remove('is-open');
      const card = this.card;
      if (card) window.setTimeout(() => card.remove(), 260);
      this.card = null;
    }

            suppressed()          {
      const path = window.location.pathname;
      return (
        CONFIG.noNudgePaths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) ||
        this.storage.isFresh(CONFIG.nudgeKey, CONFIG.nudgeCooldownMs) ||
        this.storage.isFresh(CONFIG.doneKey, CONFIG.doneCooldownMs)
      );
    }

            whenVisible()       {
      if (document.hidden) {
        document.addEventListener('visibilitychange', () => this.whenVisible(), { once: true });
        return;
      }
      if (this.sheet.isOpen || this.suppressed()) return;
      this.show();
    }

            show()       {
      const card = el('aside', 'wfy-nudge');
      card.appendChild(el('strong', 'wfy-nudge-title'));
      card.appendChild(el('p', 'wfy-nudge-text'));
      const cta = el('button', 'wfy-nudge-cta', { type: 'button' });
      cta.addEventListener('click', () => {
        this.hide();
        this.sheet.open(cta);
      });
      const close = el('button', 'wfy-nudge-x', { type: 'button' });
      close.innerHTML = ICON_CLOSE;
      close.addEventListener('click', () => this.hide());
      card.append(cta, close);
      document.body.appendChild(card);
      this.card = card;
      this.applyCopy();
      this.storage.set(CONFIG.nudgeKey, Date.now());
      window.requestAnimationFrame(() => card.classList.add('is-open'));
    }

            applyCopy()       {
      if (!this.card) return;
      const c = this.i18n.copy;
      const set = (selector        , value        )       => {
        const node = this.card?.querySelector(selector);
        if (node) node.textContent = value;
      };
      set('.wfy-nudge-title', c.nudgeTitle);
      set('.wfy-nudge-text', c.nudgeText);
      set('.wfy-nudge-cta', c.nudgeCta);
      this.card.querySelector('.wfy-nudge-x')?.setAttribute('aria-label', c.close);
    }
  }

  class ContactWidget {
    start()       {
      const marker = window                                    ;
      if (marker.__wfyContactWidget) return;
      marker.__wfyContactWidget = true;

      const script = document.currentScript;
      const styleHref = script instanceof HTMLScriptElement ? new URL('../css/contact-widget.css?v=2', script.src).href : '/css/contact-widget.css?v=1';
      const link = el('link', '', { rel: 'stylesheet', href: styleHref });
      document.head.appendChild(link);

      const run = ()       => {
        const i18n = new Translator();
        const storage = new SafeStorage();
        let nudge                       = null;
        const calls = new CallLinks(i18n);
        const sheet = new CallbackSheet(i18n, new FetchLeadApi(), storage, calls, () => nudge?.hide());
        nudge = new CallbackNudge(i18n, sheet, storage);
        new ContactDock(i18n, sheet, calls).mount();
        nudge.schedule();
      };
      // Stil gəlməmiş düymələr çılpaq görünməsin
      let started = false;
      const go = ()       => {
        if (started) return;
        started = true;
        run();
      };
      link.addEventListener('load', go);
      link.addEventListener('error', go);
      window.setTimeout(go, 1500);
    }
  }

  const boot = ()       => new ContactWidget().start();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
