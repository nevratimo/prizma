/* =========================================================
   ПРИЗМА ВОЗМОЖНОСТЕЙ — main.js
   GSAP + ScrollTrigger + Lenis (all optional: graceful fallback)
   ========================================================= */
(function () {
  'use strict';

  // Куда отправлять заявки. Пусто = только показываем подтверждение на странице.
  // Подставьте свой endpoint (Formspree, Telegram-бот, Google Apps Script и т.п.).
  const FORM_ENDPOINT = '';
  // Пока endpoint пуст: после отправки открывается чат Telegram с готовым текстом заявки.
  const TG_USERNAME = 'siayai';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const anim = hasGSAP && !reduced;
  const docEl = document.documentElement;

  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  if (anim) docEl.classList.add('js-anim');

  /* ---------------- Lenis smooth scroll ---------------- */
  let lenis = null;
  if (anim && window.Lenis) {
    try {
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } catch (e) { lenis = null; }
  }
  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (typeof target === 'number' ? window.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' }) : target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
  };

  /* ---------------- Prism (hero canvas) ---------------- */
  let prism = null;
  try { if (window.initPrism) prism = window.initPrism($('#prism')); } catch (e) { console.warn('prism', e); }

  /* ---------------- Clock ---------------- */
  const clock = $('#clock');
  const tick = () => {
    try { clock.textContent = new Date().toLocaleTimeString('ru-RU', { timeZone: 'Asia/Tashkent', hour12: false }); }
    catch (e) { clock.textContent = new Date().toLocaleTimeString('ru-RU'); }
  };
  if (clock) { tick(); setInterval(tick, 1000); }

  /* ---------------- Split words ---------------- */
  function splitWords(el) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = p;
            w.appendChild(wi); frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
    return $$('.wi', el);
  }

  /* ---------------- Marquee duplication ---------------- */
  $$('[data-marquee]').forEach((t) => { t.innerHTML += t.innerHTML; });

  /* ---------------- Jump bar ---------------- */
  const jump = $('#jump');
  const jumpSections = $$('[data-jump]');
  if (jump) jump.innerHTML = jumpSections.map((s) => `<a href="#${s.id}" data-for="${s.id}">${s.dataset.jump}</a>`).join('');

  /* ---------------- Anchors ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2 && id !== '#') return;
    const target = id === '#top' || id === '#' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (docEl.classList.contains('menu-open')) toggleMenu(false);
    scrollToTarget(target);
  });

  /* ---------------- Menu ---------------- */
  const burger = $('#burger');
  const menu = $('#menu');
  let menuTl = null;
  function toggleMenu(force) {
    const open = typeof force === 'boolean' ? force : !docEl.classList.contains('menu-open');
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    if (open) { docEl.classList.add('menu-open'); lenis && lenis.stop(); }
    if (!hasGSAP) { if (!open) docEl.classList.remove('menu-open'); $$('.menu__links a, .menu__meta').forEach((x) => { x.style.opacity = open ? 1 : 0; x.style.transform = 'none'; }); $$('.menu__bg i').forEach((x) => (x.style.transform = open ? 'none' : '')); return; }
    menuTl && menuTl.kill();
    if (open) {
      menuTl = gsap.timeline()
        .to('.menu__bg i', { scaleY: 1, duration: 0.7, stagger: 0.06, ease: 'expo.inOut', transformOrigin: 'top' })
        .to('.menu__links a', { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'expo.out' }, '-=.3')
        .to('.menu__meta', { opacity: 1, duration: 0.6 }, '-=.5');
    } else {
      menuTl = gsap.timeline({ onComplete: () => { docEl.classList.remove('menu-open'); lenis && lenis.start(); } })
        .to('.menu__links a, .menu__meta', { opacity: 0, y: 20, duration: 0.3, stagger: 0.02 })
        .to('.menu__bg i', { scaleY: 0, duration: 0.6, stagger: 0.05, ease: 'expo.inOut', transformOrigin: 'bottom' }, '-=.1')
        .set('.menu__links a', { y: 40 });
    }
  }
  burger && burger.addEventListener('click', () => toggleMenu());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && docEl.classList.contains('menu-open')) toggleMenu(false); });

  /* ---------------- To top ---------------- */
  $('#toTop') && $('#toTop').addEventListener('click', () => scrollToTarget(0));

  /* ---------------- Nav state, active link, jump, progress ---------------- */
  const nav = $('#nav');
  const themed = $$('[data-theme]');
  const navLinks = $$('.nav__links a');
  const progressBar = $('.progress i');
  let lastY = window.scrollY;
  function onScrollUI() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    nav.classList.toggle('is-scrolled', y > 40);
    if (!docEl.classList.contains('menu-open')) nav.classList.toggle('is-hidden', y > lastY && y > vh * 0.8 && y - lastY > 2);
    if (y < lastY - 2) nav.classList.remove('is-hidden');
    lastY = y;
    // theme under nav
    let theme = 'dark';
    for (const s of themed) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { theme = s.dataset.theme; } }
    nav.classList.toggle('is-light', theme === 'light');
    // active section (mid viewport)
    let current = null;
    for (const s of jumpSections) { const r = s.getBoundingClientRect(); if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) current = s.id; }
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + current));
    if (jump) {
      $$('a', jump).forEach((a) => a.classList.toggle('is-active', a.dataset.for === current));
      const finalTop = $('#final').getBoundingClientRect().top;
      jump.classList.toggle('is-visible', y > vh * 0.9 && finalTop > vh * 0.6);
    }
    const max = document.documentElement.scrollHeight - vh;
    if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  }
  let scrollRaf = 0;
  window.addEventListener('scroll', () => { if (!scrollRaf) scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; onScrollUI(); }); }, { passive: true });
  window.addEventListener('resize', onScrollUI);
  onScrollUI();

  /* ---------------- Cursor + magnetic ---------------- */
  if (finePointer && !reduced) {
    const cur = $('.cursor'), ring = $('.cursor__ring'), dot = $('.cursor__dot'), label = $('.cursor__label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    const loop = () => { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('mouseover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('a, button, label, summary, .module, .role, .step, .result');
      if (lab && !lab.classList.contains('is-playing')) { cur.classList.add('is-label'); label.textContent = lab.dataset.cursor; cur.classList.remove('is-hover'); }
      else { cur.classList.remove('is-label'); cur.classList.toggle('is-hover', !!hov); }
    });
    document.addEventListener('mouseleave', () => { cur.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { cur.style.opacity = 1; });

    $$('.magnetic').forEach((el) => {
      const strength = el.classList.contains('totop') ? 0.45 : 0.28;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        if (hasGSAP) gsap.to(el, { x, y, duration: 0.5, ease: 'power3.out' }); else el.style.transform = `translate(${x}px,${y}px)`;
      });
      el.addEventListener('mouseleave', () => { if (hasGSAP) gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.35)' }); else el.style.transform = ''; });
    });
  }

  /* ---------------- Chip icon cycling (statement) ---------------- */
  $$('[data-cycle]').forEach((chip, ci) => {
    const icons = chip.dataset.cycle.split(',');
    const use = $('use', chip);
    let i = 0;
    setInterval(() => {
      i = (i + 1) % icons.length;
      const svg = $('svg', chip);
      if (hasGSAP && !reduced) {
        gsap.timeline()
          .to(svg, { yPercent: -160, duration: 0.35, ease: 'power3.in' })
          .call(() => use.setAttribute('href', '#i-' + icons[i]))
          .fromTo(svg, { yPercent: 160 }, { yPercent: 0, duration: 0.5, ease: 'back.out(2)' });
      } else use.setAttribute('href', '#i-' + icons[i]);
    }, 2200 + ci * 350);
  });

  /* ---------------- Platform modules ---------------- */
  const POPS = [
    `<p class="pop__k">Business Experience</p><p class="pop__t">Задачи от компаний</p>
     <div class="pop__row"><span class="pop__av" style="background:#1E5BE6">N</span><div><b>Nordline Logistics</b><small>Время доставки последней мили</small></div><span class="pop__tag">4 недели</span></div>
     <div class="pop__row"><span class="pop__av" style="background:#FF2E93">B</span><div><b>Bloom Retail</b><small>Маркетинговая стратегия</small></div><span class="pop__tag pop__tag--pink">Стажировка</span></div>
     <div class="pop__row"><span class="pop__av" style="background:#C9922E">A</span><div><b>AgroTech Lab</b><small>Сервис учёта урожая</small></div><span class="pop__tag pop__tag--green">Оплачивается</span></div>`,
    `<p class="pop__k">AI Business Navigator</p><p class="pop__t">Проработка идеи · EcoBox</p>
     <div class="pop__row"><div><b>Целевая аудитория</b></div><span class="pop__tag pop__tag--green">Готово</span></div>
     <div class="pop__row"><div><b>Рынок и конкуренты</b></div><span class="pop__tag pop__tag--green">Готово</span></div>
     <div class="pop__row"><div><b>Бизнес-модель</b></div><span class="pop__tag pop__tag--pink">В работе</span></div>
     <div class="pop__progress"><i style="width:58%"></i></div>`,
    `<p class="pop__k">Mentor Marketplace</p><p class="pop__t">Dual Mentorship для команды</p>
     <div class="pop__row"><span class="pop__av" style="background:#3F7BFF">Т</span><div><b>Тимур, 27</b><small>ИИ и цифровой маркетинг</small></div><span class="pop__tag">Цифра</span></div>
     <div class="pop__row"><span class="pop__av" style="background:#FF2E93">Е</span><div><b>Елена Викторовна, 54</b><small>Финансы и управление</small></div><span class="pop__tag pop__tag--pink">Бизнес</span></div>
     <span class="pop__btn">Назначить встречу</span>`,
    `<p class="pop__k">Open Table · 12 декабря</p><p class="pop__t">Как найти первого клиента</p>
     <div class="pop__row"><span class="pop__av" style="background:#1B1F5E">★</span><div><b>Встреча с предпринимателем</b><small>Розничная сеть, 25 лет в бизнесе</small></div></div>
     <div class="pop__row"><div><b>Осталось мест</b><small>Студенты 6 вузов</small></div><span class="pop__tag">14 / 40</span></div>
     <span class="pop__btn">Записаться</span>`,
    `<p class="pop__k">Startup Lab</p><p class="pop__t">Команда EcoBox</p>
     <div class="pop__row"><div><b>Межвузовская команда</b><small>4 вуза · 5 участников</small></div><span class="pop__tag">Команда</span></div>
     <div class="pop__row"><div><b>Проверено гипотез</b><small>интервью с кофейнями</small></div><span class="pop__tag pop__tag--pink">3 / 5</span></div>
     <div class="pop__progress"><i style="width:60%"></i></div>`,
    `<p class="pop__k">Corporate Challenge · Investor Gate</p><p class="pop__t">Nordline Logistics</p>
     <div class="pop__row"><div><b>Цифровой инструмент</b><small>для клиентов последней мили</small></div><span class="pop__tag pop__tag--green">Пилот</span></div>
     <div class="pop__row"><div><b>Demo Day</b><small>презентация инвесторам</small></div><span class="pop__tag pop__tag--pink">Весна</span></div>`
  ];
  const pop = $('#devicePop');
  const shots = $$('.device__img');
  const modules = $$('.module');
  let activeModule = -1;
  function setModule(i) {
    if (i === activeModule) return;
    activeModule = i;
    modules.forEach((m, k) => m.classList.toggle('is-active', k === i));
    const shot = modules[i].dataset.shot;
    shots.forEach((s) => s.classList.toggle('is-active', s.dataset.shot === shot));
    if (!pop) return;
    if (hasGSAP && !reduced) {
      gsap.timeline()
        .to(pop, { y: 20, opacity: 0, duration: 0.25, ease: 'power2.in' })
        .call(() => { pop.innerHTML = POPS[i]; })
        .to(pop, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' })
        .from(pop.children, { y: 12, opacity: 0, stagger: 0.05, duration: 0.5, ease: 'power3.out' }, '<.05');
    } else pop.innerHTML = POPS[i];
  }
  setModule(0);
  modules.forEach((m, i) => m.addEventListener('mouseenter', () => { if (!anim) setModule(i); }));

  /* ---------------- Mentorship wires (geometry from layout) ---------------- */
  const duo = $('.duo');
  const wires = $('.duo__wires');
  function layoutWires() {
    if (!duo || !wires) return;
    const d = duo.getBoundingClientRect();
    wires.setAttribute('viewBox', `0 0 ${d.width} ${d.height}`);
    const yA = $('.duo__person--young .avatar').getBoundingClientRect();
    const sA = $('.duo__person--senior .avatar').getBoundingClientRect();
    const ph = $('.duo__photo').getBoundingClientRect();
    const L = { x: yA.right - d.left - yA.width * 0.12, y: yA.top - d.top + yA.height * 0.72 };
    const R = { x: sA.left - d.left + sA.width * 0.12, y: sA.top - d.top + sA.height * 0.72 };
    const PL = { x: ph.left - d.left + 6, y: ph.top - d.top + ph.height * 0.5 };
    const PR = { x: ph.right - d.left - 6, y: ph.top - d.top + ph.height * 0.5 };
    const c1 = (PL.x - L.x) * 0.55, c2 = (R.x - PR.x) * 0.55;
    $('.wire--blue', wires).setAttribute('d', `M${L.x} ${L.y} C ${L.x + c1} ${L.y}, ${PL.x - c1} ${PL.y}, ${PL.x} ${PL.y}`);
    $('.wire--pink', wires).setAttribute('d', `M${R.x} ${R.y} C ${R.x - c2} ${R.y}, ${PR.x + c2} ${PR.y}, ${PR.x} ${PR.y}`);
  }
  layoutWires();
  window.addEventListener('resize', layoutWires);

  /* ---------------- Reel ---------------- */
  const reelFrame = $('#reelFrame'), reelVideo = $('#reelVideo');
  function playReel() {
    if (!reelVideo || reelFrame.classList.contains('is-playing')) return;
    reelFrame.classList.add('is-playing');
    reelVideo.controls = true;
    const p = reelVideo.play();
    p && p.catch(() => {});
    $('.cursor') && $('.cursor').classList.remove('is-label');
  }
  if (reelFrame) {
    reelFrame.addEventListener('click', (e) => { if (!reelFrame.classList.contains('is-playing')) { e.preventDefault(); playReel(); } });
    reelVideo.addEventListener('ended', () => { reelFrame.classList.remove('is-playing'); reelVideo.controls = false; reelVideo.currentTime = 0; });
  }

  /* ---------------- Form ---------------- */
  const form = $('#joinForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const contact = form.contact.value.trim();
      $$('.field', form).forEach((f) => f.classList.remove('is-error'));
      let ok = true;
      if (!name) { form.name.closest('.field').classList.add('is-error'); ok = false; }
      if (!contact) { form.contact.closest('.field').classList.add('is-error'); ok = false; }
      if (!ok) { (name ? form.contact : form.name).focus(); return; }
      if (form.website && form.website.value) return; // honeypot: bots fill hidden field
      const data = {
        role: (form.querySelector('[name=role]:checked') || {}).value,
        interests: $$('[name=interest]:checked', form).map((i) => i.value),
        name, contact, message: form.message.value.trim()
      };
      const okEl = $('#formOk');
      const btn = $('button[type=submit]', form);

      if (!FORM_ENDPOINT && TG_USERNAME) {
        const text = [
          'Здравствуйте! Заявка с сайта «Призма возможностей»',
          '',
          `Имя: ${data.name}`,
          `Контакт: ${data.contact}`,
          `Роль: ${data.role || '—'}`,
          data.interests.length ? `Интересы: ${data.interests.join(', ')}` : '',
          data.message ? `Сообщение: ${data.message}` : ''
        ].filter(Boolean).join('\n');
        const url = `https://t.me/${TG_USERNAME}?text=${encodeURIComponent(text)}`;
        const win = window.open(url, '_blank'); // synchronous in the submit handler: not blocked as popup
        if (win) win.opener = null;
        okEl.innerHTML = '';
        okEl.append(`Спасибо, ${name}! Открылся Telegram с готовой заявкой — нажмите «Отправить». `);
        const a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = win ? 'Не открылось? Нажмите здесь' : 'Открыть Telegram';
        okEl.append(a);
        okEl.hidden = false;
        form.reset();
        if (hasGSAP) gsap.fromTo(okEl, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
        return;
      }

      btn.disabled = true;
      try {
        if (FORM_ENDPOINT) {
          // text/plain body = "simple" request: no CORS preflight, works with Google Apps Script
          const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
          const res = await r.json().catch(() => ({ ok: true }));
          if (res.ok === false) throw new Error(res.error || 'send failed');
        }
        okEl.textContent = `Спасибо, ${name}! Заявка принята — мы свяжемся с вами.`;
        okEl.hidden = false;
        form.reset();
      } catch (err) {
        okEl.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.';
        okEl.hidden = false;
      } finally { btn.disabled = false; }
      if (hasGSAP) gsap.fromTo(okEl, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
    });
  }

  /* ---------------- Journey: role switcher ---------------- */
  const JOURNEY = {
    student: {
      color: '#3F7BFF', avatar: 'young1', kicker: 'ДЛЯ СТУДЕНТА',
      title: 'От идеи — к своему делу',
      text: 'Знания и идеи превращаются в опыт, портфолио, первый доход и, возможно, собственную компанию.',
      chips: ['Реальный опыт', 'Команда', 'Оплачиваемые задания', 'Свой стартап'],
      steps: [
        ['Профиль и интересы', 'Навыки, идеи и цели — платформа подбирает возможности под вас.'],
        ['Межвузовская команда', 'Находите единомышленников из других университетов.'],
        ['Задача и два наставника', 'Реальная бизнес-задача и Dual Mentorship: цифра + опыт.'],
        ['Прототип → Demo Day', 'Стажировка, оплачиваемый проект, работа или свой стартап.']
      ]
    },
    mentor: {
      color: '#FF2E93', avatar: 'senior1', kicker: 'ДЛЯ НАСТАВНИКА И ЭКСПЕРТА',
      title: 'Опыт становится профессией',
      text: 'Предприниматели, руководители и специалисты, в том числе пенсионного и предпенсионного возраста, продолжают работать и передают знания.',
      chips: ['Возмездная занятость', 'Востребованность', 'Передача опыта'],
      steps: [
        ['Профиль эксперта', 'Отрасль, компетенции и формат участия.'],
        ['Подбор команд', 'Платформа предлагает команды, которым нужен именно ваш опыт.'],
        ['Консультации и обучение', 'Сопровождение проектов на возмездной основе.'],
        ['Решения во внедрении', 'Видите, как ваш опыт превращается в работающий бизнес.']
      ]
    },
    company: {
      color: '#F5CF96', avatar: 'senior2', kicker: 'ДЛЯ КОМПАНИИ',
      title: 'Свежие решения реальных задач',
      text: 'Компании получают взгляд нового поколения, пилотные решения и кадровый резерв — без долгого найма.',
      chips: ['Решения', 'Пилоты', 'Кадровый резерв'],
      steps: [
        ['Задача в Corporate Challenge', 'Опишите вызов: процесс, продукт, рынок.'],
        ['Команды предлагают решения', 'Межвузовские команды берут задачу в работу.'],
        ['Прототип с наставниками', 'Dual Mentorship доводит идею до проверяемого решения.'],
        ['Пилот и внедрение', 'Лучшие решения тестируются и внедряются в работу.']
      ]
    },
    uni: {
      color: '#8B7CFF', avatar: 'young2', kicker: 'ДЛЯ УНИВЕРСИТЕТА',
      title: 'Практика вместо теории',
      text: 'Вузы становятся частью предпринимательской экосистемы и работают с бизнесом над общими задачами.',
      chips: ['Практика', 'Партнёрства с бизнесом', 'Студенческие стартапы'],
      steps: [
        ['Подключение вуза', 'Студенты и преподаватели получают доступ к платформе.'],
        ['Межвузовские команды', 'Студенты объединяются с ребятами из других вузов.'],
        ['Проекты с бизнесом', 'Реальные кейсы компаний вместо учебных заданий.'],
        ['Трудоустройство и стартапы', 'Выпускники выходят с опытом, связями и своими проектами.']
      ]
    }
  };
  (function journey() {
    const sec = $('#journey');
    if (!sec) return;
    const tabs = $$('.jr__tab', sec), ind = $('.jr__ind', sec), list = $('.jr__steps', sec), rail = $('.jr__rail i', sec);
    const field = (k) => $(`[data-jr="${k}"]`, sec);
    const av = $('[data-jr-avatar]', sec);
    const moveInd = (tab) => { ind.style.left = tab.offsetLeft + 'px'; ind.style.width = tab.offsetWidth + 'px'; ind.style.top = tab.offsetTop + 'px'; ind.style.height = tab.offsetHeight + 'px'; };
    let current = null;
    function render(role, animate) {
      if (role === current) return;
      current = role;
      const d = JOURNEY[role];
      sec.dataset.role = role;
      sec.style.setProperty('--jc', d.color);
      tabs.forEach((t) => { const on = t.dataset.role === role; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); if (on) moveInd(t); });
      const apply = () => {
        field('kicker').textContent = d.kicker;
        field('title').textContent = d.title;
        field('text').textContent = d.text;
        field('chips').innerHTML = d.chips.map((c) => `<span>${c}</span>`).join('');
        if (av && window.Brand) av.innerHTML = Brand.avatarSVG(d.avatar);
        $$('.jr__step', list).forEach((s) => s.remove());
        list.insertAdjacentHTML('beforeend', d.steps.map((s, i) => `<li class="jr__step" data-n="0${i + 1}"><h4>${s[0]}</h4><p>${s[1]}</p></li>`).join(''));
      };
      if (animate && hasGSAP && !reduced) {
        gsap.timeline()
          .to('.jr__card > :not(.jr__glow), .jr__step', { opacity: 0, y: -14, duration: 0.25, stagger: 0.02, ease: 'power2.in' })
          .call(apply)
          .fromTo('.jr__avatar', { scale: 0.6, rotate: -8, opacity: 0, y: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.8, ease: 'back.out(2)' })
          .fromTo('.jr__card > :not(.jr__glow):not(.jr__avatar)', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out' }, '<.05')
          .fromTo('.jr__step', { opacity: 0, x: 30 }, { opacity: 1, x: 0, y: 0, duration: 0.7, stagger: 0.08, ease: 'expo.out' }, '<.05')
          .fromTo(rail, { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'expo.out' }, '<');
      } else { apply(); rail.style.transform = 'scaleY(1)'; }
    }
    tabs.forEach((t) => t.addEventListener('click', () => { render(t.dataset.role, true); auto && auto.kill && auto.kill(); autoOn = false; }));
    // keyboard arrows between tabs
    $('.jr__tabs', sec).addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const i = tabs.findIndex((t) => t.classList.contains('is-active'));
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
    render('student', false);
    window.addEventListener('resize', () => { const a = tabs.find((t) => t.classList.contains('is-active')); a && moveInd(a); });
    if (document.fonts) document.fonts.ready.then(() => { const a = tabs.find((t) => t.classList.contains('is-active')); a && moveInd(a); });
    // auto-advance while visible until the user interacts
    let auto = null, autoOn = !reduced;
    if (hasGSAP && autoOn) {
      const order = Object.keys(JOURNEY);
      auto = gsap.delayedCall(6, function step() {
        if (!autoOn) return;
        render(order[(order.indexOf(current) + 1) % order.length], true);
        auto = gsap.delayedCall(6, step);
      });
      auto.pause();
      ScrollTrigger.create({ trigger: sec, start: 'top 60%', end: 'bottom 40%', onToggle: (self) => { if (!autoOn) return; self.isActive ? auto.resume() : auto.pause(); } });
      gsap.fromTo(rail, { scaleY: 0 }, { scaleY: 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 60%' } });
    }
  })();

  /* ---------------- SFX: synthesized UI sounds (off by default) ---------------- */
  const sfx = (function () {
    let ctx = null, on = false, master = null, lastTick = 0;
    try { on = localStorage.getItem('prism-sfx') === '1'; } catch (e) {}
    const ensure = () => {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
      return ctx;
    };
    const tone = (freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo) => {
      if (!on || !ensure()) return;
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (dur, vol = 0.08) => {
      if (!on || !ensure()) return;
      const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(400, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(3200, ctx.currentTime + dur);
      g.gain.value = vol; src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start();
    };
    return {
      get on() { return on; },
      set(v) { on = v; try { localStorage.setItem('prism-sfx', v ? '1' : '0'); } catch (e) {} if (v && ensure() && ctx.state === 'suspended') ctx.resume(); },
      tick() { const n = performance.now(); if (n - lastTick < 60) return; lastTick = n; tone(2400, 0.03, 'sine', 0.03); },
      click() { tone(880, 0.08, 'triangle', 0.09, 0, 1320); },
      pop() { tone(520, 0.12, 'sine', 0.1, 0, 980); },
      drop() { tone(660, 0.1, 'triangle', 0.08, 0, 330); },
      whoosh() { noise(0.6, 0.12); },
      success() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, i * 0.09)); }
    };
  })();
  (function sfxUI() {
    const btn = $('#sfxToggle');
    if (!btn) return;
    const sync = () => { btn.classList.toggle('is-on', sfx.on); btn.setAttribute('aria-pressed', sfx.on); };
    sync();
    btn.addEventListener('click', () => { sfx.set(!sfx.on); sync(); sfx.success(); });
    document.addEventListener('mouseover', (e) => { if (e.target.closest('a, button, .tbc, .jr__tab, summary, label')) sfx.tick(); });
    document.addEventListener('click', (e) => { if (e.target.closest('a, button:not(#sfxToggle), summary, .chipr')) sfx.click(); });
  })();

  /* ---------------- Team builder ---------------- */
  (function teamBuilder() {
    const root = $('#team');
    if (!root) return;
    const PEOPLE = [
      { id: 's1', type: 'student', av: 'student', name: 'Айгерим, 20', role: 'UX/UI-дизайн', skill: 'product', gen: 'young' },
      { id: 's2', type: 'student', av: 'young2', name: 'Тимур, 21', role: 'Разработка', skill: 'tech', gen: 'young' },
      { id: 's3', type: 'student', av: 'young1', name: 'Мадина, 19', role: 'Маркетинг', skill: 'market', gen: 'young' },
      { id: 's4', type: 'student', av: 'young3', name: 'Камила, 20', role: 'Данные и ИИ', skill: 'tech', gen: 'young' },
      { id: 'm1', type: 'mentor', av: 'mentorYoung', name: 'Дильноза, 28', role: 'ИИ и цифровые продукты', gen: 'young', tag: 'Цифра' },
      { id: 'm2', type: 'mentor', av: 'mentorSenior', name: 'Елена Викторовна, 56', role: 'Финансы и управление', gen: 'senior', tag: 'Опыт' },
      { id: 'm3', type: 'mentor', av: 'senior2', name: 'Бахтиёр ака, 61', role: 'Производство и переговоры', gen: 'senior', tag: 'Опыт' }
    ];
    const byId = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));
    const avatar = (k) => (window.Brand ? Brand.avatarSVG(k) : '');
    PEOPLE.forEach((p) => {
      $(`[data-pool="${p.type}"]`, root).insertAdjacentHTML('beforeend',
        `<button type="button" class="tbc" data-id="${p.id}" data-gen="${p.gen}" aria-label="Добавить: ${p.name}, ${p.role}">
          <span class="avatar">${avatar(p.av)}</span><b>${p.name}</b><small>${p.role}</small>${p.type === 'mentor' ? `<em>${p.tag}</em>` : `<em>Студент</em>`}
        </button>`);
    });
    const slots = $$('.tb__slot', root);
    const hint = $('#tbHint'), go = $('#tbGo');
    const team = { student: [], mentor: [] };
    let celebrated = false;

    function setMeter(k, v) { $(`[data-meter="${k}"]`, root).style.width = v + '%'; $(`[data-val="${k}"]`, root).textContent = Math.round(v) + '%'; }
    function update() {
      // fill slots
      ['student', 'mentor'].forEach((type) => {
        const s = slots.filter((x) => x.dataset.slot === type);
        s.forEach((slot, i) => {
          const id = team[type][i];
          if (slot.dataset.id === (id || '')) return;
          slot.dataset.id = id || '';
          slot.classList.toggle('is-filled', !!id);
          if (id) {
            const p = byId[id];
            slot.innerHTML = `<div class="tb__member"><span class="avatar">${avatar(p.av)}</span><b>${p.name.split(',')[0]}</b><small>${p.role}</small></div>`;
            slot.setAttribute('title', 'Убрать из команды');
            if (hasGSAP && !reduced) gsap.from(slot.firstElementChild, { scale: 0.4, y: 20, opacity: 0, duration: 0.6, ease: 'back.out(2.2)' });
          } else { slot.innerHTML = `<span>${type === 'student' ? 'Студент' : 'Наставник'}</span>`; slot.removeAttribute('title'); }
        });
      });
      $$('.tbc', root).forEach((c) => c.classList.toggle('is-picked', team.student.includes(c.dataset.id) || team.mentor.includes(c.dataset.id)));
      // scores
      const skills = new Set(team.student.map((id) => byId[id].skill)).size;
      const gens = new Set(team.mentor.map((id) => byId[id].gen));
      const filled = team.student.length + team.mentor.length;
      setMeter('skills', (skills / 3) * 100);
      setMeter('gen', team.mentor.length === 0 ? 0 : gens.size === 2 ? 100 : 50);
      setMeter('ready', (filled / 5) * 100);
      // hint
      hint.classList.remove('is-ok', 'is-warn');
      const dual = gens.has('young') && gens.has('senior');
      if (filled === 0) hint.textContent = 'Нажмите на участника, чтобы добавить его в команду.';
      else if (filled < 5) {
        if (team.mentor.length === 2 && !dual) { hint.classList.add('is-warn'); hint.textContent = 'Оба наставника из одного поколения. Dual Mentorship — это цифровые технологии + опыт управления.'; }
        else if (team.student.length === 3 && skills < 3) { hint.classList.add('is-warn'); hint.textContent = 'У двух студентов похожие навыки. Попробуйте собрать продукт, технологии и маркетинг.'; }
        else hint.textContent = `В команде ${filled} из 5. ${team.student.length < 3 ? 'Нужны ещё студенты.' : 'Осталось выбрать наставников.'}`;
      } else if (dual && skills === 3) { hint.classList.add('is-ok'); hint.textContent = '✦ Dual Mentorship! Цифровой наставник + опытный предприниматель и команда с разными навыками. Готовы к Corporate Challenge.'; }
      else if (dual) { hint.classList.add('is-warn'); hint.textContent = 'Наставники идеальны! Но у студентов повторяются навыки — замените одного, чтобы закрыть продукт, технологии и маркетинг.'; }
      else { hint.classList.add('is-warn'); hint.textContent = 'Команда собрана, но не хватает второго поколения среди наставников. Замените одного — так работает Dual Mentorship.'; }
      const perfect = filled === 5 && dual && skills === 3;
      go.hidden = !perfect;
      if (perfect && !celebrated) { celebrated = true; burst(); sfx.success(); }
      if (!perfect) celebrated = false;
    }
    function burst() {
      if (!hasGSAP || reduced) return;
      const box = $('.tb__burst', root);
      const colors = ['#FF2E93', '#1E5BE6', '#F5CF96', '#3F7BFF', '#FF5AAE', '#1B1F5E'];
      for (let i = 0; i < 46; i++) {
        const s = document.createElement('i');
        s.style.background = colors[i % colors.length];
        box.appendChild(s);
        const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 260;
        gsap.fromTo(s, { x: 0, y: 0, rotate: 0, scale: 0.4 + Math.random() }, {
          x: Math.cos(a) * d, y: Math.sin(a) * d - 60, rotate: gsap.utils.random(-540, 540), opacity: 0,
          duration: 1.4 + Math.random() * 0.8, ease: 'expo.out', onComplete: () => s.remove()
        });
      }
      gsap.fromTo('.tb__board', { scale: 0.97 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, .4)' });
    }
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.tbc');
      if (card) {
        const p = byId[card.dataset.id];
        const list = team[p.type], max = p.type === 'student' ? 3 : 2;
        if (list.includes(p.id)) return;
        if (list.length >= max) list.shift();
        list.push(p.id); sfx.pop(); update(); return;
      }
      const slot = e.target.closest('.tb__slot.is-filled');
      if (slot) { const t = slot.dataset.slot; team[t] = team[t].filter((x) => x !== slot.dataset.id); sfx.drop(); update(); }
    });
    $('#tbReset').addEventListener('click', () => { team.student = []; team.mentor = []; update(); });
    update();
  })();

  /* ---------------- Eco node layout ---------------- */
  const ecoStage = $('.eco__stage');
  const ecoNodes = $$('.eco__node');
  const ecoLinesSvg = $('.eco__lines');
  const R = window.matchMedia('(max-width: 640px)').matches ? 33 : 40;
  const nodePos = ecoNodes.map((_, i) => {
    const a = (-90 + i * 60) * Math.PI / 180;
    return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a) };
  });
  ecoNodes.forEach((n, i) => { n.style.left = nodePos[i].x + '%'; n.style.top = nodePos[i].y + '%'; });
  if (ecoLinesSvg) {
    const hex = nodePos.map((p) => `${p.x},${p.y}`).join(' ');
    ecoLinesSvg.innerHTML =
      `<defs><radialGradient id="ecoGlow"><stop offset="0" stop-color="#FF2E93" stop-opacity=".5"/><stop offset="1" stop-color="#FF2E93" stop-opacity="0"/></radialGradient></defs>` +
      `<circle class="eco__glow" cx="50" cy="50" r="22" fill="url(#ecoGlow)" opacity="0"/>` +
      `<polygon class="eco__hex" points="${hex}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width=".25" stroke-dasharray="1 1.2" opacity="0"/>` +
      nodePos.map((p, i) => `<line class="eco__line" x1="50" y1="50" x2="${p.x}" y2="${p.y}" stroke="${i % 2 ? '#FF2E93' : '#3F7BFF'}" stroke-width=".35" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('') +
      nodePos.map((p, i) => `<circle class="eco__pulse" r=".9" fill="#fff" opacity="0"><animateMotion dur="${2.4 + i * 0.25}s" repeatCount="indefinite" path="M50 50 L${p.x} ${p.y}"/></circle>`).join('');
  }

  /* =========================================================
     Without animation libs → static, everything visible
     ========================================================= */
  if (!anim) {
    $('#loader') && $('#loader').remove();
    // show the ecosystem's final state (more informative)
    if (ecoLinesSvg) {
      $$('.eco__line', ecoLinesSvg).forEach((l) => l.setAttribute('stroke-dashoffset', '0'));
      $$('.eco__hex, .eco__glow, .eco__pulse', ecoLinesSvg).forEach((l) => l.setAttribute('opacity', '1'));
    }
    $$('.eco__gap, .eco__student').forEach((x) => (x.style.display = 'none'));
    $$('.eco__node, .eco__prism, .eco__ring, .eco__cap-b').forEach((x) => (x.style.opacity = 1));
    $('.eco__t--a') && ($('.eco__t--a').style.visibility = 'hidden');
    $('.eco__t--b') && ($('.eco__t--b').style.cssText = 'opacity:1;visibility:visible');
    $('.eco__cap-a') && ($('.eco__cap-a').style.opacity = 0);
    $('.eco__tag-a') && ($('.eco__tag-a').style.display = 'none');
    $('.eco__tag-b') && ($('.eco__tag-b').style.display = 'inline');
    $$('[data-count]').forEach((el) => { const v = parseFloat(el.dataset.count); const d = +(el.dataset.decimals || 0); el.textContent = v.toFixed(d).replace('.', ','); });
    $$('.statement__text').forEach((el) => (el.style.color = '#fff'));
    if (prism) { prism.intro && prism.intro(); }
    if (reduced && document.querySelector('.impact__viewport')) { const v = $('.impact__viewport'); v.style.overflowX = 'auto'; v.style.paddingBottom = '20px'; }
    return;
  }

  /* =========================================================
     ANIMATED
     ========================================================= */
  document.body.classList.add('is-loading');
  lenis && lenis.stop();

  // --- initial states
  gsap.set('.hero__title .line__in', { yPercent: 110 });
  gsap.set('.hero__eyebrow, .hero__lead, .hero__ctas, .hud, .hero__slogan', { opacity: 0, y: 20 });
  gsap.set('.nav', { yPercent: -120 });
  gsap.set('.eco__gap, .eco__node', { xPercent: -50, yPercent: -50 });

  // --- split headings
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, { yPercent: 115, rotate: 3, duration: 1.1, ease: 'power4.out', stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 86%' } });
  });

  /* ---------------- LOADER ---------------- */
  const loader = $('#loader');
  const pctEl = $('#loaderPct'), barEl = $('#loaderBar'), logEl = $('#loaderLog');
  const logs = ['ИНИЦИАЛИЗАЦИЯ ПРИЗМЫ…', 'ПОДКЛЮЧЕНИЕ ДВУХ ПОКОЛЕНИЙ…', 'СБОРКА ЭКОСИСТЕМЫ…', 'ПРЕЛОМЛЕНИЕ ВОЗМОЖНОСТЕЙ…', 'ГОТОВО ✦'];
  const loadShards = $$('.loader__mark .shard');
  const counter = { v: 0 };
  let pageLoaded = document.readyState === 'complete';
  window.addEventListener('load', () => { pageLoaded = true; });

  const loaderTl = gsap.timeline();
  loaderTl
    .fromTo(loadShards, { opacity: 0, scale: 0.2, rotate: () => gsap.utils.random(-90, 90), x: () => gsap.utils.random(-80, 80), y: () => gsap.utils.random(-60, 60) },
      { opacity: 1, scale: 1, rotate: 0, x: 0, y: 0, duration: 1.1, ease: 'expo.out', stagger: { each: 0.05, from: 'random' } }, 0.1)
    .to('.loader__word', { opacity: 1, duration: 0.6 }, 0.6)
    .to(counter, {
      v: 100, duration: 2.1, ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(counter.v);
        pctEl.textContent = String(v).padStart(3, '0');
        barEl.style.width = v + '%';
        logEl.textContent = logs[Math.min(logs.length - 1, Math.floor(v / 100 * (logs.length - 1) + 0.0001))];
      }
    }, 0.2);

  const waitLoad = new Promise((res) => {
    const t0 = performance.now();
    // ждём завершения анимации счётчика; полную загрузку страницы — не дольше ~1 c сверху
    const check = () => {
      const done = loaderTl.progress() === 1;
      if ((done && pageLoaded) || (done && performance.now() - t0 > 3400) || performance.now() - t0 > 5000) res();
      else requestAnimationFrame(check);
    };
    check();
  });
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, 3500))]);

  Promise.all([waitLoad, fontsReady]).then(() => {
    logEl.textContent = logs[logs.length - 1];
    const out = gsap.timeline({
      onComplete: () => {
        loader.remove();
        document.body.classList.remove('is-loading');
        lenis && lenis.start();
        ScrollTrigger.refresh();
      }
    });
    out
      .to('.loader__center, .loader__hud, .loader__bottom', { opacity: 0, y: -30, duration: 0.5, ease: 'power2.in' })
      .to('.loader__shutter i', { yPercent: -101, duration: 0.8, ease: 'expo.inOut', stagger: 0.07 }, '-=.2')
      .set(loader, { background: 'transparent' })
      .to('.loader__shutter i', { yPercent: -202, duration: 0.8, ease: 'expo.inOut', stagger: 0.07 })
      .add(heroIntro, '-=.65');
  });

  function heroIntro() {
    prism && prism.intro && prism.intro();
    gsap.timeline()
      .to('.hero__title .line__in', { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, 0.15)
      .to('.hero__eyebrow', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.1)
      .to('.hero__lead, .hero__ctas', { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }, 0.55)
      .to('.hud, .hero__slogan', { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.7)
      .to('.nav', { yPercent: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform' }, 0.5);
  }

  /* ---------------- HERO scroll ---------------- */
  ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: 'bottom top',
    onUpdate: (self) => prism && prism.setProgress && prism.setProgress(self.progress)
  });
  gsap.to('.hero__content', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* ---------------- Ribbons ---------------- */
  const ribbonTweens = [];
  $$('.ribbon__track').forEach((t) => {
    const rev = t.classList.contains('ribbon__track--rev');
    ribbonTweens.push(gsap.fromTo(t, { xPercent: rev ? -50 : 0 }, { xPercent: rev ? 0 : -50, duration: 38, ease: 'none', repeat: -1 }));
  });
  if (lenis) {
    let boost = 1;
    lenis.on('scroll', (e) => {
      boost = 1 + Math.min(Math.abs(e.velocity) / 6, 5);
      ribbonTweens.forEach((tw) => gsap.to(tw, { timeScale: boost, duration: 0.2, overwrite: true, onComplete: () => gsap.to(tw, { timeScale: 1, duration: 1.2 }) }));
    });
  }
  gsap.fromTo('.ribbon--pink', { rotate: -5 }, { rotate: -1.5, ease: 'none', scrollTrigger: { trigger: '.ribbons', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.ribbon--cobalt', { rotate: 4.5 }, { rotate: 1, ease: 'none', scrollTrigger: { trigger: '.ribbons', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------------- Statement word lighting ---------------- */
  $$('[data-reveal-words]').forEach((el) => {
    // wrap words (skip chip icons)
    Array.from(el.childNodes).forEach((n) => {
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span'); s.className = 'sw'; s.textContent = p; frag.appendChild(s);
      });
      n.replaceWith(frag);
    });
    const words = $$('.sw', el);
    const chips = $$('.chip-icon', el);
    gsap.set(chips, { scale: 0, rotate: -30 });
    const chipShown = chips.map(() => false);
    ScrollTrigger.create({
      trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: true,
      onUpdate: (self) => {
        const n = Math.round(self.progress * words.length);
        words.forEach((w, i) => w.classList.toggle('is-on', i < n));
        chips.forEach((c, ci) => {
          // chip appears when the word before it lights up
          const prev = c.previousElementSibling;
          const on = prev && prev.classList.contains('is-on');
          if (on !== chipShown[ci]) {
            chipShown[ci] = on;
            gsap.to(c, { scale: on ? 1 : 0, rotate: on ? (ci % 2 ? 3 : -4) : -30, duration: 0.6, ease: on ? 'back.out(2.2)' : 'power2.in' });
          }
        });
      }
    });
  });

  /* ---------------- Reveal batch ---------------- */
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%', once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.2, ease: 'power4.out', stagger: 0.09, overwrite: true })
  });

  /* ---------------- Counters & charts ---------------- */
  const fmt = (v, d) => v.toFixed(d).replace('.', ',');
  $$('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count), d = +(el.dataset.decimals || 0);
    const o = { v: 0 };
    el.textContent = fmt(0, d);
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: target, duration: 2.2, ease: 'power3.out', onUpdate: () => (el.textContent = fmt(o.v, d)) }) });
  });
  gsap.from('.bar i', { scaleY: 0, duration: 1.4, ease: 'power4.out', stagger: 0.12, scrollTrigger: { trigger: '.bars', start: 'top 80%' } });
  gsap.from('.bar b', { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out', stagger: 0.12, delay: 0.5, scrollTrigger: { trigger: '.bars', start: 'top 80%' } });
  $$('.cmp').forEach((c) => gsap.from($$('.cmp__bar i', c), { scaleX: 0, duration: 1.3, ease: 'power4.out', stagger: 0.15, scrollTrigger: { trigger: c, start: 'top 88%' } }));
  gsap.fromTo('.stat__bg', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.stat--main', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.nchip', { y: 40, opacity: 0, rotate: () => gsap.utils.random(-12, 12), duration: 1, ease: 'back.out(1.8)', stagger: 0.08, scrollTrigger: { trigger: '.needs', start: 'top 85%' } });
  gsap.from('.needs__lead', { opacity: 0, x: -30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.needs', start: 'top 85%' } });

  /* ---------------- ECOSYSTEM scene ---------------- */
  (function eco() {
    const gaps = $$('.eco__gap');
    // idle float
    gaps.forEach((g, i) => gsap.to(g, { y: i % 2 ? 10 : -10, duration: 2 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    gsap.from(gaps, { opacity: 0, scale: 0.6, duration: 0.9, ease: 'back.out(2)', stagger: 0.1, scrollTrigger: { trigger: '.problem', start: 'top 60%' } });
    gsap.from('.eco__student', { opacity: 0, y: 40, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.problem', start: 'top 60%' } });

    const scatter = ecoNodes.map((_, i) => {
      const a = (i * 60 + 20) * Math.PI / 180;
      return { x: Math.cos(a) * 520, y: Math.sin(a) * 420, r: (i % 2 ? 1 : -1) * 25 };
    });
    const lines = ecoLinesSvg ? $$('.eco__line', ecoLinesSvg) : [];

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: '.problem', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.2), pin: true, scrub: 1, anticipatePin: 1 }
    });
    tl.to({}, { duration: 0.35 })
      .to(gaps, { scale: 0.3, opacity: 0, x: (i) => (i % 2 ? 80 : -80), stagger: 0.06, duration: 0.6, ease: 'power3.in' })
      .to('.eco__have', { opacity: 0, y: 20, duration: 0.35 }, '<')
      .to('.eco__student', { scale: 0.5, opacity: 0, duration: 0.55 }, '-=.25')
      .fromTo('.eco__prism', { scale: 0.2, opacity: 0, rotate: -40 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.8, ease: 'expo.out' }, '-=.2')
      .to('.eco__t--a', { autoAlpha: 0, y: -40, duration: 0.45 }, '<')
      .fromTo('.eco__t--b', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.5 }, '<.15')
      .set('.eco__tag-a', { display: 'none' }, '<')
      .set('.eco__tag-b', { display: 'inline' }, '<')
      .fromTo(ecoNodes, { opacity: 0, x: (i) => scatter[i].x, y: (i) => scatter[i].y, rotate: (i) => scatter[i].r, scale: 0.6 },
        { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, duration: 1, stagger: 0.07, ease: 'expo.out' }, '-=.2')
      .to('.eco__ring', { opacity: 1, duration: 0.5 }, '<.3')
      .to(lines, { attr: { 'stroke-dashoffset': 0 }, duration: 0.6, stagger: 0.06 }, '-=.6')
      .to('.eco__hex, .eco__glow', { attr: { opacity: 1 }, duration: 0.5 }, '<.2')
      .to('.eco__pulse', { attr: { opacity: 0.9 }, duration: 0.3 }, '<.2')
      .to('.eco__cap-a', { opacity: 0, duration: 0.3 }, '<')
      .to('.eco__cap-b', { opacity: 1, duration: 0.4 }, '<.1')
      .to({}, { duration: 0.5 });
    // gentle rotation of the ring
    gsap.to('.eco__ring', { rotate: 360, duration: 60, ease: 'none', repeat: -1 });
  })();

  /* ---------------- PLATFORM ---------------- */
  modules.forEach((m, i) => {
    ScrollTrigger.create({ trigger: m, start: 'top 62%', end: 'bottom 62%', onToggle: (self) => { if (self.isActive) setModule(i); } });
  });
  gsap.from('.platform__sticky', { y: 80, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.platform__grid', start: 'top 80%' } });
  modules.forEach((m) => gsap.from(m.children, { x: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: m, start: 'top 88%' } }));

  /* ---------------- STRIPES ---------------- */
  const stripes = $$('.stripes i');
  gsap.set(stripes, { skewX: -24, scaleX: 1.35 });
  gsap.fromTo(stripes, { yPercent: (i) => (i % 2 ? 100 : -100) }, { yPercent: (i) => (i % 2 ? -40 : 40), ease: 'none', scrollTrigger: { trigger: '.stripes', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------------- GENERATIONS ---------------- */
  gsap.from('.gen__art .avatar', { y: 120, duration: 1.2, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.gens', start: 'top 75%' } });
  gsap.from('.gen__list li', { x: -20, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05, scrollTrigger: { trigger: '.gens', start: 'top 60%' } });
  gsap.from('.gens__plus', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)', scrollTrigger: { trigger: '.gens', start: 'top 70%' } });

  /* ---------------- DUAL MENTORSHIP ---------------- */
  (function mentor() {
    const blue = $('.wire--blue'), pink = $('.wire--pink');
    const sparkB = $('.spark--blue'), sparkP = $('.spark--pink');
    const prep = () => { [blue, pink].forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.dataset.len = L; }); };
    prep();
    const st = { p: 0 };
    const draw = () => { [blue, pink].forEach((p) => { p.style.strokeDashoffset = (1 - st.p) * p.dataset.len; }); };
    draw();
    window.addEventListener('resize', () => { layoutWires(); prep(); draw(); });
    const narrow = window.matchMedia('(max-width: 980px)').matches;
    const tl = gsap.timeline(narrow
      ? { scrollTrigger: { trigger: '.mentor', start: 'top 65%' }, defaults: { duration: 0.8, ease: 'expo.out' } }
      : { scrollTrigger: { trigger: '.duo', start: 'top 70%', end: 'center 45%', scrub: 1 } });
    tl.from('.mentor__title span, .mentor__title em', { yPercent: 60, opacity: 0, stagger: 0.15, duration: 0.6 }, 0)
      .from('.duo__person--young', { x: -80, opacity: 0, duration: 0.6 }, 0.1)
      .from('.duo__person--senior', { x: 80, opacity: 0, duration: 0.6 }, 0.1)
      .from('.duo__photo', { y: 60, opacity: 0, rotate: 6, duration: 0.6 }, 0.25)
      .to(st, { p: 1, duration: 0.8, onUpdate: draw }, 0.45)
      .from('.duo__bulb', { scale: 0, duration: 0.4, ease: 'back.out(3)' }, 1.0)
      .from('.duo__steps', { opacity: 0, y: 20, duration: 0.3 }, 1.1)
      .from('.duo__badge', { scale: 0.6, opacity: 0, duration: 0.4, ease: 'back.out(2)' }, 1.25);
    gsap.to('.duo__bulb', { boxShadow: '0 0 0 18px rgba(245,207,150,0), 0 0 90px rgba(245,207,150,.9)', duration: 1.4, repeat: -1, ease: 'sine.out' });
    // sparks travelling along wires
    let t = 0;
    gsap.ticker.add(() => {
      if (st.p < 0.98) { sparkB.style.opacity = 0; sparkP.style.opacity = 0; return; }
      t += 0.006;
      [[blue, sparkB, 0], [pink, sparkP, 0.5]].forEach(([path, sp, off]) => {
        const L = +path.dataset.len; const k = (t + off) % 1;
        const pt = path.getPointAtLength(k * L);
        sp.setAttribute('cx', pt.x); sp.setAttribute('cy', pt.y);
        sp.style.opacity = Math.sin(k * Math.PI);
      });
    });
    // slogan lines slide
    $$('.slogan__line span').forEach((s, i) => {
      gsap.fromTo(s, { xPercent: i % 2 ? -7 : 7 }, { xPercent: i % 2 ? 3 : -3, ease: 'none', scrollTrigger: { trigger: '.slogan', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.slogan__line span', { yPercent: 100, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.slogan', start: 'top 80%' } });
  })();

  /* ---------------- IMPACT horizontal ---------------- */
  (function impact() {
    const track = $('.impact__track');
    const bar = $('.impact__bar i');
    const count = $('#impactCount');
    const steps = $$('.step', track);
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.impact__pin', start: 'top top', end: () => '+=' + Math.max(dist(), window.innerHeight * 0.6), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => {
          bar.style.transform = `scaleX(${self.progress})`;
          const idx = Math.min(steps.length, 1 + Math.floor(self.progress * steps.length * 0.999));
          count.textContent = String(idx).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0');
        }
      }
    });
    gsap.from(steps, { y: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.impact__pin', start: 'top 70%' } });
  })();

  /* ---------------- REEL ---------------- */
  gsap.fromTo('.reel__frame', { scale: 0.82, rotateX: 18, transformPerspective: 1400 }, { scale: 1, rotateX: 0, ease: 'none', scrollTrigger: { trigger: '.reel__frame', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.from('.reel__meta div', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: '.reel__meta', start: 'top 92%' } });

  /* ---------------- JOIN ---------------- */
  gsap.from('.chipr', { y: 16, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.03, scrollTrigger: { trigger: '.form', start: 'top 75%' } });

  /* ---------------- FINAL ---------------- */
  (function finalScene() {
    const shards = $$('.final__mark .shard');
    if (shards.length) {
      gsap.fromTo(shards,
        { x: () => gsap.utils.random(-260, 260), y: () => gsap.utils.random(-200, 200), rotate: () => gsap.utils.random(-120, 120), scale: () => gsap.utils.random(0.3, 1.4), opacity: 0 },
        { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, ease: 'power3.out', stagger: { each: 0.03, from: 'random' }, scrollTrigger: { trigger: '.final', start: 'top 85%', end: 'top 15%', scrub: 1 } });
    }
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.final__inner', start: 'top 45%' } });
    tl.from('.final__kicker', { opacity: 0, letterSpacing: '0.6em', duration: 1.2, ease: 'expo.out' })
      .from('.final__platform', { opacity: 0, y: 10, duration: 0.6 }, '-=.8')
      .from('.final__word span, .final__word em', { yPercent: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12 }, '-=.6')
      .from('.final__slogan', { opacity: 0, y: 10, duration: 0.8 }, '-=.6')
      .from('.final__slogan i', { scaleX: 0, duration: 0.8, ease: 'expo.out' }, '<')
      .from('.final__eq > *', { y: 30, opacity: 0, duration: 0.7, ease: 'back.out(1.8)', stagger: 0.08 }, '-=.4')
      .from('.final__quote', { opacity: 0, y: 20, duration: 1 }, '-=.3')
      .from('.final .btn', { scale: 0.8, opacity: 0, duration: 0.8, ease: 'back.out(2)' }, '-=.6');
  })();

  /* ---------------- FOOTER word ---------------- */
  gsap.from('.footer__word > *', { yPercent: 100, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.footer__word', start: 'top 95%' } });

  /* ---------------- TEAM section entrance ---------------- */
  gsap.from('.tbc > *', { y: 30, opacity: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.02, scrollTrigger: { trigger: '.tb', start: 'top 80%' } });
  gsap.from('.tb__group', { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.tb', start: 'top 80%' } });
  gsap.from('.tb__board', { y: 60, opacity: 0, rotate: 2, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.tb', start: 'top 75%' } });

  /* ---------------- 3D tilt + glare ---------------- */
  if (finePointer) {
    $$('.stat--card, .result, .jr__card, .step, .duo__photo, .gen').forEach((el) => {
      el.setAttribute('data-tilt', '');
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      gsap.set(el, { transformPerspective: 900 });
      const max = el.classList.contains('gen') ? 3 : 7;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        rx((0.5 - py) * max * 2); ry((px - 0.5) * max * 2);
        el.style.setProperty('--gx', px * 100 + '%'); el.style.setProperty('--gy', py * 100 + '%');
      });
      el.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
  }

  /* ---------------- Text scramble on section tags & HUD ---------------- */
  const GLYPHS = '▲◆✦#%&01АБВГДЖЗИКЛМНПРСТФXYZ<>/';
  function scramble(el) {
    const nodes = [];
    const walk = (n) => n.childNodes.forEach((c) => { if (c.nodeType === 3 && c.textContent.trim()) nodes.push(c); else if (c.nodeType === 1 && c.tagName !== 'SPAN') walk(c); });
    walk(el);
    nodes.forEach((node) => {
      const final = node.textContent;
      const o = { p: 0 };
      gsap.to(o, {
        p: 1, duration: 0.9, ease: 'none',
        onUpdate: () => {
          const n = Math.floor(o.p * final.length);
          let out = final.slice(0, n);
          for (let i = n; i < final.length; i++) out += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          node.textContent = out;
        },
        onComplete: () => { node.textContent = final; }
      });
    });
  }
  $$('.section-tag').forEach((el) => { if (el.closest('.eco')) return; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => scramble(el) }); });
  $$('.hud, .reel__hud').forEach((el) => { if (el.querySelector('#clock')) return; ScrollTrigger.create({ trigger: el, start: 'top 95%', once: true, onEnter: () => gsap.delayedCall(0.8, () => scramble(el)) }); });

  /* ---------------- Final & nav marks: fan out on hover ---------------- */
  [['.final__mark', 26], ['.nav__logo', 10]].forEach(([sel, dist]) => {
    const host = $(sel);
    if (!host) return;
    const shards = $$('.shard', host);
    host.addEventListener('mouseenter', () => {
      shards.forEach((s) => {
        const b = s.getBBox(); const cx = b.x + b.width / 2 - 545, cy = b.y + b.height / 2 - 450;
        const len = Math.hypot(cx, cy) || 1;
        s.style.translate = `${(cx / len) * dist}px ${(cy / len) * dist}px`;
      });
      sfx.pop();
    });
    host.addEventListener('mouseleave', () => shards.forEach((s) => { s.style.translate = '0 0'; }));
  });

  /* ---------------- Velocity skew on the slogan ---------------- */
  if (lenis) {
    const skewSet = gsap.quickTo('.slogan__line', 'skewX', { duration: 0.5, ease: 'power3.out' });
    lenis.on('scroll', (e) => skewSet(gsap.utils.clamp(-8, 8, -e.velocity * 0.35)));
  }

  /* ---------------- 3D glass renders: parallax + slow drift ---------------- */
  const gPrism = $('.glass--prism');
  if (gPrism) {
    gsap.fromTo(gPrism, { yPercent: 14, rotation: -4, scale: 1.08 }, {
      yPercent: -14, rotation: 3, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }
  const gShards = $('.glass--shards');
  if (gShards) {
    gsap.fromTo(gShards, { scale: .7, opacity: 0, rotation: -25 }, {
      scale: 1, opacity: .85, rotation: 0, ease: 'none',
      scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'center center', scrub: 1 }
    });
  }

  /* ---------------- Order triggers by page position (pins first) ---------------- */
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  /* ---------------- Refresh on late layout changes ---------------- */
  window.addEventListener('load', () => { layoutWires(); ScrollTrigger.refresh(); });
  if (document.fonts) document.fonts.ready.then(() => { layoutWires(); ScrollTrigger.refresh(); });
})();
