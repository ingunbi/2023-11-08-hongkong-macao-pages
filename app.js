(() => {
  'use strict';
  const journal = window.TRAVEL_JOURNAL;
  if (!journal || !Array.isArray(journal.days) || !journal.days.length) return;
  const days = journal.days;
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const shortDate = (value) => value.slice(5).replace('-', '.');
  const dateLabel = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00:00`));
  const photos = [];
  const photoIndices = new Map();
  days.forEach((day) => (day.photos || []).forEach((photo) => { photoIndices.set(photo.src, photos.length); photos.push({ ...photo, date: day.date, place: day.place }); }));
  const image = (photo) => `<img src="${escapeHTML(photo.thumb || photo.src)}" alt="${escapeHTML(photo.alt)}" width="${Number(photo.width)}" height="${Number(photo.height)}" loading="lazy" decoding="async">`;
  const photoFigure = (photo, lead = false) => `<figure class="city-photo${lead ? ' lead-photo' : ''}"><button type="button" data-photo-index="${photoIndices.get(photo.src)}" aria-label="${escapeHTML(photo.alt)} — 이날의 사진 크게 보기">${image(photo)}</button><figcaption><span>FRAME ${String(photoIndices.get(photo.src) + 1).padStart(2, '0')}</span><span>${escapeHTML(photo.caption)}</span></figcaption></figure>`;
  const sceneNotes = (day) => {
    const scenes = day.scenes || [];
    return scenes.length || day.note ? `<details class="city-scenes"><summary>이날의 장면 메모${scenes.length ? ` · ${scenes.length}` : ''}</summary>${scenes.length ? `<div class="scene-list">${scenes.map((scene) => `<section><h4>${escapeHTML(scene.title)}</h4><p>${escapeHTML(scene.text)}</p></section>`).join('')}</div>` : ''}${day.note ? `<p class="day-note">${escapeHTML(day.note)}</p>` : ''}</details>` : '';
  };
  function laneDay(day) {
    const ownPhotos = day.coverPhotos?.length ? day.coverPhotos : (day.photos || []).slice(0, 3);
    const paragraphs = day.paragraphs || [];
    return `<article class="lane-day" id="day/${day.date}" data-date="${day.date}" aria-labelledby="title-${day.date}"><p class="day-meta"><time datetime="${day.date}">${escapeHTML(dateLabel(day.date))}</time> · ${(day.photos || []).length} FRAMES</p><h3 id="title-${day.date}" tabindex="-1">${escapeHTML(day.title)}</h3><p class="day-place">${escapeHTML(day.place)}</p><p class="day-lead">${escapeHTML(day.lead)}</p>${paragraphs[0] ? `<div class="day-copy"><p>${escapeHTML(paragraphs[0])}</p></div>` : ''}${ownPhotos[0] ? photoFigure(ownPhotos[0], true) : ''}${paragraphs.length > 1 ? `<div class="day-copy">${paragraphs.slice(1).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join('')}</div>` : ''}${ownPhotos.length > 1 ? `<div class="supporting-photos">${ownPhotos.slice(1).map((photo) => photoFigure(photo)).join('')}</div>` : ''}${sceneNotes(day)}<button type="button" class="day-album" data-album-date="${day.date}">이날의 사진 ${day.photos.length}장 모두 보기 ↗</button></article>`;
  }
  document.querySelector('#hongkong-days').innerHTML = days.slice(0, 2).map(laneDay).join('');
  document.querySelector('#macao-days').innerHTML = days.slice(2, 4).map(laneDay).join('');
  const home = days[4];
  document.querySelector('#return-day').innerHTML = `<article class="bridge-day" id="day/${home.date}" data-date="${home.date}" aria-labelledby="title-${home.date}"><p class="day-meta"><time datetime="${home.date}">${escapeHTML(dateLabel(home.date))}</time> · ${(home.photos || []).length} FRAMES</p><h3 id="title-${home.date}" tabindex="-1">${escapeHTML(home.title)}</h3><p class="day-place">${escapeHTML(home.place)}</p><p class="day-lead">${escapeHTML(home.lead)}</p><div class="bridge-photos">${(home.coverPhotos?.length ? home.coverPhotos : (home.photos || []).slice(0, 3)).map((photo) => photoFigure(photo)).join('')}</div><div class="bridge-copy">${(home.paragraphs || []).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join('')}</div>${sceneNotes(home)}<button type="button" class="day-album" data-album-date="${home.date}">이날의 사진 ${home.photos.length}장 모두 보기 ↗</button></article>`;
  const portalPhotos = journal.portalPhotos || [days[0]?.coverPhotos?.[2] || days[0]?.photos?.[2], days[2]?.coverPhotos?.[0] || days[2]?.photos?.[0]];
  const portalInfo = [{ view: 'hongkong', en: 'HONG<br>KONG', ko: '홍콩 · 11.08—09', number: '01' }, { view: 'macao', en: 'MACAO', ko: '마카오 · 11.10—11', number: '02' }];
  document.querySelector('#top').innerHTML = portalInfo.map((city, index) => {
    const photo = portalPhotos[index];
    if (!photo) return '';
    return `<a class="city-portal portal-${city.view}" href="#${city.view}" data-portal-view="${city.view}" aria-label="${city.view === 'hongkong' ? '홍콩' : '마카오'}의 여행기 펼치기"><img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.alt)}" width="${photo.width}" height="${photo.height}" fetchpriority="high"><span class="portal-number">TWO CITIES / ${city.number}</span><div class="portal-type"><h2>${city.en}</h2><p class="portal-caption"><span>${city.ko}</span><span aria-hidden="true">↘</span></p></div></a>`;
  }).join('');
  const dialog = document.querySelector('#photo-dialog');
  let viewerIndices = [];
  let viewerPosition = 0;
  let opener;
  function renderPhoto() {
    const photo = photos[viewerIndices[viewerPosition]];
    document.querySelector('#viewer-image').src = photo.src;
    document.querySelector('#viewer-image').alt = photo.alt;
    document.querySelector('#viewer-caption').textContent = `${dateLabel(photo.date)}${photo.timeKnown !== false && photo.capturedAt ? ` ${photo.capturedAt.slice(11, 16)}` : ''} · ${photo.caption}`;
    document.querySelector('#viewer-counter').textContent = `${String(viewerPosition + 1).padStart(2, '0')} / ${String(viewerIndices.length).padStart(2, '0')}`;
    document.querySelector('#photo-prev').disabled = viewerIndices.length < 2;
    document.querySelector('#photo-next').disabled = viewerIndices.length < 2;
  }
  function openPhotos(indices, index, trigger, scope) {
    if (!indices.length || !photos[index]) return;
    viewerIndices = [...indices];
    viewerPosition = viewerIndices.indexOf(index);
    if (viewerPosition < 0) return;
    opener = trigger;
    document.querySelector('#viewer-scope').textContent = scope;
    renderPhoto();
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('photo-open');
    document.querySelector('#photo-close').focus();
  }
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-photo-index]');
    if (!trigger) return;
    const index = Number(trigger.dataset.photoIndex);
    const date = photos[index].date;
    const indices = trigger.closest('#archive-grid') ? [...filteredIndices] : photos.map((photo, ownIndex) => ({ photo, ownIndex })).filter(({ photo }) => photo.date === date).map(({ ownIndex }) => ownIndex);
    openPhotos(indices, index, trigger, trigger.closest('#archive-grid') && activeFilter === 'all' ? `닷새의 사진 ${indices.length}장` : `${shortDate(date)} · ${indices.length}장`);
  });
  document.querySelector('#show-all-photos').addEventListener('click', (event) => openPhotos(photos.map((_, index) => index), 0, event.currentTarget, `두 도시의 사진 전체 ${photos.length}장`));
  function stepPhoto(step) { if (!viewerIndices.length) return; viewerPosition = (viewerPosition + step + viewerIndices.length) % viewerIndices.length; renderPhoto(); }
  document.querySelector('#photo-prev').addEventListener('click', () => stepPhoto(-1));
  document.querySelector('#photo-next').addEventListener('click', () => stepPhoto(1));
  document.querySelector('#photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.body.classList.remove('photo-open'); if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true }); });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); stepPhoto(event.key === 'ArrowLeft' ? -1 : 1); } });
  dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.querySelector('figure').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });

  const allIndices = photos.map((_, index) => index);
  let filteredIndices = [...allIndices];
  let activeFilter = 'all';
  let visibleCount = 0;
  const PAGE_SIZE = 48;
  const timeLabel = (photo) => photo.timeKnown === false ? '' : photo.timeLabel || photo.capturedAt?.slice(11, 16) || '';
  function archiveFrame(index) {
    const photo = photos[index];
    const time = timeLabel(photo);
    return `<figure class="archive-frame"><button type="button" class="archive-photo" data-photo-index="${index}" aria-label="${shortDate(photo.date)} ${escapeHTML(time)} · ${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}<span aria-hidden="true">↗</span></button><figcaption><div><time datetime="${escapeHTML(photo.timeKnown === false ? photo.date : photo.capturedAt || photo.date)}">${shortDate(photo.date)} ${escapeHTML(time)}</time><span>${String(index + 1).padStart(3, '0')}</span></div><p>${escapeHTML(photo.caption)}</p></figcaption></figure>`;
  }
  function loadArchive(focusNew = false) {
    const next = filteredIndices.slice(visibleCount, visibleCount + PAGE_SIZE);
    document.querySelector('#archive-grid').insertAdjacentHTML('beforeend', next.map(archiveFrame).join(''));
    visibleCount += next.length;
    document.querySelector('#archive-progress').textContent = `${visibleCount} / ${filteredIndices.length}장`;
    const more = document.querySelector('#load-more');
    more.hidden = visibleCount >= filteredIndices.length;
    more.textContent = `사진 ${Math.min(PAGE_SIZE, filteredIndices.length - visibleCount)}장 더 보기 ↓`;
    document.querySelector('#archive-complete').hidden = !more.hidden;
    if (focusNew && next.length) document.querySelector(`#archive-grid [data-photo-index="${next[0]}"]`).focus({ preventScroll: true });
  }
  function setFilter(date) {
    if (date !== 'all' && !days.some((day) => day.date === date)) return;
    activeFilter = date;
    filteredIndices = allIndices.filter((index) => date === 'all' || photos[index].date === date);
    visibleCount = 0;
    document.querySelector('#archive-grid').innerHTML = '';
    document.querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === date)));
    document.querySelector('#archive-count').textContent = `${date === 'all' ? '전체' : shortDate(date)} · ${filteredIndices.length}장 · 촬영 순`;
    loadArchive();
  }
  document.querySelector('#archive-filters').innerHTML = `<button type="button" data-filter="all" aria-pressed="true">전체 <span>${photos.length}</span></button>${days.map((day) => `<button type="button" data-filter="${day.date}" aria-pressed="false">${shortDate(day.date)} <span>${day.photos.length}</span></button>`).join('')}`;
  document.querySelector('#archive-filters').addEventListener('click', (event) => { const button = event.target.closest('[data-filter]'); if (button) setFilter(button.dataset.filter); });
  document.querySelector('#load-more').addEventListener('click', () => loadArchive(true));
  document.addEventListener('click', (event) => { const button = event.target.closest('[data-album-date]'); if (button) { setFilter(button.dataset.albumDate); document.querySelector('#archive').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); document.querySelector(`[data-filter="${button.dataset.albumDate}"]`).focus({ preventScroll: true }); } });
  setFilter('all');
  let swipeStart = null;
  const viewerFigure = dialog.querySelector('figure');
  viewerFigure.addEventListener('pointerdown', (event) => { if (event.isPrimary) swipeStart = { x: event.clientX, y: event.clientY }; });
  viewerFigure.addEventListener('pointerup', (event) => { if (!swipeStart) return; const dx = event.clientX - swipeStart.x; const dy = event.clientY - swipeStart.y; swipeStart = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) stepPhoto(dx < 0 ? 1 : -1); });
  viewerFigure.addEventListener('pointercancel', () => { swipeStart = null; });

  const views = ['hongkong', 'macao', 'return'];
  const dayView = (date) => date === home.date ? 'return' : days.slice(0, 2).some((day) => day.date === date) ? 'hongkong' : 'macao';
  function selectView(view, { history = true, scroll = true } = {}) {
    if (!views.includes(view)) return;
    if (dialog.open) dialog.close();
    document.body.dataset.cityView = view;
    document.querySelectorAll('.city-switcher button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    if (history && location.hash !== `#${view}`) window.history.pushState(null, '', `#${view}`);
    if (scroll) requestAnimationFrame(() => document.getElementById(view)?.scrollIntoView({ behavior: 'auto', block: 'start' }));
  }
  document.querySelector('.city-switcher').addEventListener('click', (event) => { const button = event.target.closest('[data-view]'); if (button) selectView(button.dataset.view); });
  document.querySelector('#top').addEventListener('click', (event) => { const portal = event.target.closest('[data-portal-view]'); if (!portal) return; event.preventDefault(); selectView(portal.dataset.portalView); });
  document.querySelector('.city-switcher').addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = views.indexOf(button.dataset.view);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? views.length - 1 : (index + (event.key === 'ArrowLeft' ? -1 : 1) + views.length) % views.length;
    selectView(views[next]);
    document.querySelector(`.city-switcher [data-view="${views[next]}"]`).focus({ preventScroll: true });
  });
  function followHash() {
    const match = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/);
    if (match && days.some((day) => day.date === match[1])) {
      selectView(dayView(match[1]), { history: false, scroll: false });
      requestAnimationFrame(() => { const target = document.getElementById(`day/${match[1]}`); target?.scrollIntoView({ behavior: 'auto', block: 'start' }); target?.querySelector('h3')?.focus({ preventScroll: true }); });
    } else if (views.includes(location.hash.slice(1))) selectView(location.hash.slice(1), { history: false });
  }
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  requestAnimationFrame(followHash);
  document.querySelector('#copy-link').addEventListener('click', async () => { const status = document.querySelector('#copy-status'); try { await navigator.clipboard.writeText(location.href); status.textContent = '페이지 링크를 복사했습니다.'; } catch { status.textContent = '주소창의 링크를 복사해 주세요.'; } });
})();
