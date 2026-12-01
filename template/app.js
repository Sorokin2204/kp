/* Layouts consume editable content from proposal-data.js; no external services. */
(() => {
  'use strict';

  const proposal = window.PROPOSAL;
  const deck = document.getElementById('proposal');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const list = values => `<ul class="dash-list">${values.map(value => `<li>${escape(value)}</li>`).join('')}</ul>`;

  function richText(value) {
    const output = [];
    let paragraph = [];
    let bullets = [];
    const flushParagraph = () => {
      if (paragraph.length) output.push(`<p>${escape(paragraph.join(' '))}</p>`);
      paragraph = [];
    };
    const flushBullets = () => {
      if (bullets.length) output.push(list(bullets));
      bullets = [];
    };
    for (const line of String(value ?? '').split(/\r?\n/).map(line => line.trim())) {
      if (!line) { flushParagraph(); flushBullets(); }
      else if (line.startsWith('—')) { flushParagraph(); bullets.push(line.replace(/^—\s*/, '')); }
      else { flushBullets(); paragraph.push(line); }
    }
    flushParagraph();
    flushBullets();
    return output.join('');
  }

  const number = value => `<span class="step-number" aria-hidden="true"><span>${value}</span></span>`;
  const structureStep = (item, index) => `<li><span class="structure-index" aria-hidden="true">${index}</span><span class="structure-node" aria-hidden="true"></span><h3>${escape(item.title)}</h3></li>`;
  const logo = `<span class="brand-logo" role="img" aria-label="${escape(proposal.meta.brand)}"><img class="brand-icon" src="assets/logo-icon.png" width="600" height="465" alt=""><span class="brand-wordmark" aria-hidden="true"></span></span>`;
  const heading = slide => `<header class="slide-header"><h2 id="${escape(slide.id)}-title">${escape(slide.title)}<span class="heading-mark" aria-hidden="true"></span></h2></header>`;
  const images = slide => slide.images.map(image => `<img class="${escape(image.className)}" src="${escape(image.src)}" alt="${escape(image.alt)}" decoding="async">`).join('');
  const money = value => Number.isFinite(value) ? `${new Intl.NumberFormat('ru-RU').format(value)} ₽` : 'Уточняется';
  const rowTotal = row => Number.isFinite(row.quantity) && Number.isFinite(row.unitPrice) ? row.quantity * row.unitPrice : null;
  const sum = values => values.every(Number.isFinite) ? values.reduce((total, value) => total + value, 0) : null;
  const groupTotal = group => sum(group.rows.map(rowTotal));
  const duration = value => value ? `<span class="estimate-duration">${escape(value)}</span>` : '';
  const contactIcons = {
    website: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5a17 17 0 0 0 14 0M5 17.5a17 17 0 0 1 14 0"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>'
  };
  const workflowTimeline = slide => `${heading(slide)}${slide.intro ? `<p class="section-intro workflow-intro">${escape(slide.intro)}</p>` : ''}<ol class="workflow-timeline" role="list">${slide.items.map((item, index) => `<li><span class="workflow-index" aria-hidden="true">${index + 1}</span><span class="workflow-node" aria-hidden="true"></span><div class="workflow-copy"><h3>${escape(item.title)}</h3><div class="workflow-body">${richText(item.body)}</div></div></li>`).join('')}</ol>`;
  const journeySteps = slide => `${heading(slide)}<div class="journey"><img class="journey-path" src="assets/journey-path.svg" width="829" height="333.662" alt="" aria-hidden="true"><ol class="journey-steps" role="list">${slide.items.map((item, index) => `<li class="journey-step"><span class="journey-number" aria-hidden="true"><img class="journey-number-top" src="assets/journey-number-top.svg" width="56" height="6" alt=""><span>${index + 1}</span><img class="journey-number-bottom" src="assets/${index === 2 ? 'journey-number-bottom.svg' : 'journey-number-top.svg'}" width="56" height="6" alt=""></span><div class="journey-copy"><h3>${escape(item.title)}</h3><div class="journey-body">${richText(item.body)}</div></div></li>`).join('')}</ol></div>`;

  function estimate(slide) {
    const subtotal = sum(slide.groups.map(groupTotal));
    const table = groups => `<table class="estimate-table"><caption class="visually-hidden">${escape(slide.title)} — ${groups.map(group => escape(group.title)).join(', ')}</caption><colgroup><col class="estimate-service-col"><col class="estimate-quantity-col"><col><col></colgroup><thead><tr><th scope="col">Услуга</th><th scope="col">Кол-во</th><th scope="col">Цена</th><th scope="col">Стоимость</th></tr></thead>${groups.map(group => `<tbody><tr class="estimate-group"><th colspan="4" scope="colgroup">${escape(group.title)}</th></tr>${group.rows.map(row => `<tr><th scope="row">${escape(row.label)}</th><td>${escape(row.quantity)}</td><td>${money(row.unitPrice)}</td><td>${money(rowTotal(row))}</td></tr>`).join('')}<tr class="estimate-subtotal"><th colspan="3" scope="row">${escape(group.totalLabel)}${duration(group.duration)}</th><td>${money(groupTotal(group))}</td></tr></tbody>`).join('')}</table>`;
    return `${heading(slide)}<div class="estimate-content${slide.split ? ' estimate-split' : ''}"><p class="estimate-intro">${escape(slide.intro)}</p>${slide.split ? `<div class="estimate-tables">${slide.groups.map(group => table([group])).join('')}</div>` : table(slide.groups)}<div class="estimate-total"><span>${escape(slide.totalLabel)}${duration(slide.duration)}</span><strong>${money(subtotal)}</strong></div>${slide.baseAmount ? `<div class="estimate-project-total"><span>Полная стоимость проекта с базовой разработкой${duration(slide.projectDuration)}</span><strong>${money(Number.isFinite(subtotal) ? slide.baseAmount + subtotal : null)}</strong></div>` : ''}<div class="estimate-notes">${richText(slide.note)}</div></div>`;
  }

  const layouts = {
    cover: slide => `<div class="cover-copy"><h1 id="${slide.id}-title">${escape(slide.title).replace(/\n/g, '<br>')}</h1><p>${escape(slide.subtitle)}</p></div><div class="cover-art">${images(slide)}</div><p class="cover-platform">${escape(slide.platform)}</p>`,
    team: slide => `${heading(slide)}<div class="team-grid">${slide.members.map(member => `<article class="team-member"><img class="team-photo" src="${escape(member.photo)}" alt="${escape(member.alt)}" decoding="async"><div class="team-copy"><h3>${escape(member.name)}</h3><p class="team-role">${escape(member.role)}</p><p class="team-location"><span role="img" aria-label="Беларусь">🇧🇾</span> ${escape(member.location)}</p><p class="team-description">${escape(member.description)}</p></div></article>`).join('')}</div>`,
    about: slide => `${heading(slide)}<div class="about-content"><p class="about-intro">${escape(slide.intro)}</p><div class="about-grid"><div class="about-offer"><p class="about-audience">${escape(slide.offer.audience)}</p><p class="about-offer-label">${escape(slide.offer.label)}</p><p class="about-offer-price"><span>${escape(slide.offer.prefix)}</span><strong>${escape(slide.offer.price)}</strong><span>${escape(slide.offer.unit)}</span></p><p class="about-offer-body">${escape(slide.offer.body)}</p></div><div class="about-priorities"><h3>${escape(slide.heading)}</h3><ul class="about-cards">${slide.cards.map(card => `<li><h4>${escape(card.title)}</h4><p>${escape(card.body)}</p></li>`).join('')}</ul></div></div></div>`,
    list: slide => `${heading(slide)}<div class="list-content ${escape(slide.variant ?? '')}"><h3>${escape(slide.heading)}</h3><div class="glass-card">${list(slide.items)}</div></div>`,
    structure: slide => `${heading(slide)}<div class="structure-content${slide.extraItems ? ' structure-with-extras' : ''}"><div class="structure-group-primary">${slide.extraItems ? '<h3 class="structure-group-title">Сокращённый состав</h3>' : ''}<ol class="structure-list structure-timeline structure-timeline-primary" role="list">${slide.items.map((item, index) => structureStep(item, index + 1)).join('')}</ol></div>${slide.extraItems ? `<div class="structure-group-secondary"><h3 class="structure-group-title">Остальные разделы из ТЗ</h3><ol class="structure-list structure-timeline structure-timeline-secondary" start="${slide.items.length + 1}" role="list">${slide.extraItems.map((item, index) => structureStep(item, slide.items.length + index + 1)).join('')}</ol><div class="structure-extra-note">${richText(slide.extraNote)}</div></div>` : ''}<div class="structure-note">${richText(slide.note)}</div></div>`,
    steps: slide => slide.layout === 'journey' ? journeySteps(slide) : slide.layout === 'timeline' ? workflowTimeline(slide) : `${heading(slide)}${slide.intro ? `<p class="section-intro">${escape(slide.intro)}</p>` : ''}<ol class="steps-grid columns-${slide.columns}${slide.accent ? ' accent-steps' : ''}">${slide.items.map((item, index) => `<li class="step">${number(index + 1)}<div><h3>${escape(item.title)}</h3><div class="step-body">${richText(item.body)}</div></div></li>`).join('')}</ol>`,
    pricing: slide => `${heading(slide)}<div class="pricing-content"><dl class="pricing-rows">${slide.rows.map(row => `<div class="price-row"><dt>${escape(row.label)}</dt><dd><span class="price-value">${escape(row.value)}</span></dd></div>`).join('')}</dl><p class="pricing-note">${escape(slide.note)}</p></div>`,
    contact: slide => `${heading(slide)}<p class="contact-subtitle">${escape(slide.subtitle)}</p><div class="contact-content"><img class="contact-photo" src="${escape(slide.photo)}" alt="${escape(slide.photoAlt)}" decoding="sync"><div class="contact-copy"><h3>${escape(slide.name)}</h3><p class="contact-role">${escape(slide.role)}</p><div class="contact-divider" aria-hidden="true"></div><div class="contact-body">${richText(slide.body)}</div><a class="contact-portfolio" href="${escape(slide.portfolioUrl)}" target="_blank" rel="noopener noreferrer">${escape(slide.portfolioLabel)}<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></a><ul class="contact-socials" aria-label="Сайт и социальные сети">${slide.links.map(link => `<li><a href="${escape(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(link.label)}" title="${escape(link.label)}">${contactIcons[link.icon] ?? contactIcons.website}</a></li>`).join('')}</ul></div></div>`,
    estimate,
    terms: slide => `${heading(slide)}<p class="section-intro">${escape(slide.intro)}</p><div class="terms-grid">${slide.items.map((item, index) => `<div><div class="step">${number(index + 1)}<div><h3>${escape(item.title)}</h3><div class="step-body">${richText(item.body)}</div></div></div>${index === 0 && slide.payments?.length ? `<dl class="payment-rows">${slide.payments.map(payment => `<div><dt>${escape(payment.label)}</dt><dd>${escape(payment.value)}</dd></div>`).join('')}</dl>` : ''}</div>`).join('')}</div>`,
    performance: slide => `${heading(slide)}<div class="performance-grid"><div><div class="performance-intro prose">${richText(slide.intro)}</div><h3>Ограничения</h3><div class="glass-card prose">${richText(slide.limits)}</div></div><div><h3>Критерии оценки</h3><div class="glass-card prose">${richText(slide.criteria)}<h4>Оценка отзывчивости интерфейса (INP)</h4>${richText(slide.responsiveness)}</div><aside class="performance-note prose">${richText(slide.note)}</aside></div></div>`,
    references: slide => `${heading(slide)}<div class="reference-masonry">${[0, 2].map(start => `<div class="reference-column">${slide.images.slice(start, start + 2).map(image => `<figure class="reference-tile"><img src="${escape(image.src)}" alt="${escape(image.alt)}" width="${escape(image.width)}" height="${escape(image.height)}" decoding="async"></figure>`).join('')}</div>`).join('')}</div>`
  };

  document.title = `${proposal.meta.title} — ${proposal.meta.brand}`;
  document.getElementById('document-status').textContent = proposal.meta.status;
  document.querySelector('.document-label').textContent = proposal.meta.title;

  for (const slide of proposal.slides) {
    const shell = document.createElement('div');
    shell.className = 'slide-shell';
    const section = document.createElement('section');
    section.className = `slide slide-${slide.type}`;
    section.id = slide.id;
    section.setAttribute('aria-labelledby', `${slide.id}-title`);
    section.innerHTML = logo + layouts[slide.type](slide);
    shell.append(section);
    deck.append(shell);
  }

  const shells = [...deck.children];
  const contents = document.getElementById('contents-dialog');
  const contentsList = document.getElementById('contents-list');
  const previousButton = document.getElementById('previous-slide');
  const nextButton = document.getElementById('next-slide');
  const modeButton = document.getElementById('presentation-mode');
  const fullscreenButton = document.getElementById('fullscreen');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = Math.max(0, proposal.slides.findIndex(slide => `#${slide.id}` === location.hash));
  let presenting = false;
  let navigationTarget = null;
  let navigationTimeout;

  contentsList.innerHTML = proposal.slides.map((slide, index) => `<li><a href="#${escape(slide.id)}" data-slide="${index}"><span>${String(index + 1).padStart(2, '0')}</span>${escape(slide.title).replace(/\n/g, ' ')}</a></li>`).join('');

  function updateCurrent(index) {
    current = index;
    document.getElementById('slide-counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(shells.length).padStart(2, '0')}`;
    document.getElementById('reading-progress').style.width = `${(index + 1) / shells.length * 100}%`;
    previousButton.disabled = index === 0;
    nextButton.disabled = index === shells.length - 1;
    shells.forEach((shell, position) => { shell.dataset.active = String(position === index); });
    contentsList.querySelectorAll('a').forEach((link, position) => {
      if (position === index) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    // file:// previews do not always allow history manipulation.
    try { history.replaceState(null, '', `#${proposal.slides[index].id}`); } catch { /* Navigation still works. */ }
  }

  function goTo(index, instant = false) {
    const target = Math.max(0, Math.min(shells.length - 1, index));
    updateCurrent(target);
    navigationTarget = target;
    clearTimeout(navigationTimeout);
    if (presenting) window.scrollTo({ top: 0, behavior: 'instant' });
    else shells[target].scrollIntoView({ behavior: instant || prefersReducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
    navigationTimeout = setTimeout(() => { navigationTarget = null; }, 1200);
  }

  let scrollQueued = false;
  function trackReading() {
    if (scrollQueued || presenting || navigationTarget !== null) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      const guide = window.innerHeight * 0.36;
      let best = 0;
      let distance = Infinity;
      shells.forEach((shell, index) => {
        const box = shell.getBoundingClientRect();
        const nextDistance = box.top <= guide && box.bottom >= guide ? 0 : Math.min(Math.abs(box.top - guide), Math.abs(box.bottom - guide));
        if (nextDistance < distance) { distance = nextDistance; best = index; }
      });
      if (best !== current) updateCurrent(best);
      scrollQueued = false;
    });
  }

  function togglePresentation() {
    presenting = !presenting;
    document.body.classList.toggle('presenting', presenting);
    modeButton.setAttribute('aria-pressed', String(presenting));
    modeButton.setAttribute('aria-label', presenting ? 'Режим чтения' : 'Режим презентации');
    goTo(current, true);
  }

  let toastTimeout;
  function notify(message) {
    const toast = document.getElementById('toast');
    clearTimeout(toastTimeout);
    toast.textContent = message;
    toast.hidden = false;
    toastTimeout = setTimeout(() => { toast.hidden = true; }, 4500);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else notify('Полноэкранный режим доступен через меню браузера.');
    } catch { notify('Не удалось включить полноэкранный режим. Используйте меню браузера.'); }
  }

  previousButton.addEventListener('click', () => goTo(current - 1));
  nextButton.addEventListener('click', () => goTo(current + 1));
  modeButton.addEventListener('click', togglePresentation);
  fullscreenButton.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute('aria-pressed', String(active));
    fullscreenButton.setAttribute('aria-label', active ? 'Выйти из полноэкранного режима' : 'На весь экран');
  });
  document.getElementById('print').addEventListener('click', async () => {
    await document.fonts.ready;
    await Promise.all([...deck.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
    window.print();
  });
  document.getElementById('open-contents').addEventListener('click', () => contents.showModal());
  contents.querySelector('.close-dialog').addEventListener('click', () => contents.close());
  contents.addEventListener('click', event => {
    const link = event.target.closest('[data-slide]');
    if (link) { event.preventDefault(); contents.close(); goTo(Number(link.dataset.slide)); }
    else if (event.target === contents) {
      const box = contents.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) contents.close();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || contents.open || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); goTo(current + 1); }
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); goTo(current - 1); }
    else if (event.key === 'Home') { event.preventDefault(); goTo(0); }
    else if (event.key === 'End') { event.preventDefault(); goTo(shells.length - 1); }
    else if (event.key.toLowerCase() === 'p' || event.key.toLowerCase() === 'з') togglePresentation();
    else if (event.key.toLowerCase() === 'f' || event.key.toLowerCase() === 'а') toggleFullscreen();
    else if (event.key === 'Escape' && presenting) togglePresentation();
  });
  window.addEventListener('scroll', trackReading, { passive: true });
  window.addEventListener('resize', trackReading);
  window.addEventListener('hashchange', () => {
    const index = proposal.slides.findIndex(slide => `#${slide.id}` === location.hash);
    if (index !== -1) goTo(index, true);
  });
  updateCurrent(current);
  if (current > 0) requestAnimationFrame(() => goTo(current, true));
})();
