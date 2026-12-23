import './styles.css';
import { slideDurationMs, slides } from './slides.js';

const assetBaseUrl = (import.meta.env && import.meta.env.BASE_URL) || '/';

const refs = {
  root: document.documentElement,
  slide: document.querySelector('#slide'),
  eyebrow: document.querySelector('#eyebrow'),
  visual: document.querySelector('#visual'),
  kicker: document.querySelector('#kicker'),
  title: document.querySelector('#title'),
  author: document.querySelector('#author'),
  audience: document.querySelector('#audience'),
  focus: document.querySelector('#focus'),
  note: document.querySelector('#note'),
  slideProgress: document.querySelector('#slideProgress'),
  progressFill: document.querySelector('#progressFill'),
  pauseToggle: document.querySelector('#pauseToggle'),
  previousSlide: document.querySelector('#previousSlide'),
  nextSlide: document.querySelector('#nextSlide')
};

const params = new URLSearchParams(window.location.search);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let currentIndex = getInitialIndex();
let advanceTimeoutId;
let manualPaused = params.get('pause') === '1' || params.get('pause') === 'true';
let resizeTimeoutId;
let touchStartX;
let touchStartY;

function normalizeIndex(index) {
  return ((index % slides.length) + slides.length) % slides.length;
}

function getInitialIndex() {
  const rawIndex = params.get('index');
  const rawSlide = params.get('slide');
  const raw = rawSlide ?? rawIndex;

  if (!raw) {
    return 0;
  }

  const value = Number.parseInt(raw, 10);

  if (!Number.isFinite(value)) {
    return 0;
  }

  const index = rawSlide ? value - 1 : value;
  return normalizeIndex(index);
}

function isPaused() {
  return manualPaused;
}

function getVideoType(src) {
  if (/\.webm($|\?)/i.test(src)) return 'video/webm';
  if (/\.ogv|\.ogg($|\?)/i.test(src)) return 'video/ogg';
  return 'video/mp4';
}

function isDirectVideo(src = '') {
  return /\.(mp4|webm|ogv|ogg|mov)($|\?)/i.test(src);
}

function renderSymbol(slide) {
  refs.visual.dataset.media = 'symbol';
  refs.visual.textContent = slide.symbol;
}

function preloadImage(src, priority = 'low') {
  if (!src) return;
  const image = new Image();
  image.decoding = 'async';
  image.loading = 'eager';
  image.fetchPriority = priority;
  image.src = src;
}

function renderImage(slide) {
  refs.visual.dataset.media = 'image';
  preloadImage(slide.media.src, 'high');

  const shell = document.createElement('div');
  shell.className = 'cover-shell';

  const image = document.createElement('img');
  image.className = 'cover-image';
  image.src = slide.media.src;
  image.alt = slide.media.alt || `Cover von ${slide.title}`;
  image.decoding = 'async';
  image.loading = 'eager';
  image.fetchPriority = 'high';
  image.addEventListener('error', () => renderSymbol(slide), { once: true });

  shell.append(image);
  refs.visual.append(shell);
}

function renderCollection(slide) {
  refs.visual.dataset.media = 'collection';
  const scene = document.createElement('div');
  scene.className = 'collection-scene';

  const grid = document.createElement('section');
  const isSingle = slide.media.items.length === 1;
  grid.className = isSingle ? 'collection-grid collection-grid--single' : 'collection-grid';
  grid.setAttribute(
    'aria-label',
    isSingle
      ? `${slide.title}: Buchtipp zum direkten Bestellen`
      : `${slide.title}: zwei Buchtipps zum direkten Bestellen`
  );

  slide.media.items.forEach((item, index) => {
    preloadImage(item.src, 'high');
    preloadImage(getQrSource(item.isbn), 'high');

    const card = document.createElement('article');
    card.className = 'collection-card';
    card.setAttribute('aria-label', `${item.title} von ${item.author}: QR-Code zum Bestellen`);

    const cover = document.createElement('div');
    cover.className = 'collection-cover';

    const image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt || `Cover von ${item.title}`;
    image.decoding = 'async';
    image.loading = 'eager';
    image.fetchPriority = 'high';
    image.addEventListener('error', () => card.classList.add('is-missing'), { once: true });

    const content = document.createElement('div');
    content.className = 'collection-content';

    const details = document.createElement('div');
    details.className = 'collection-details';

    const label = document.createElement('p');
    label.className = 'collection-label';
    label.textContent = item.label;
    label.hidden = !item.label;

    const title = document.createElement('h2');
    title.textContent = item.title;

    const author = document.createElement('p');
    author.className = 'collection-author';
    author.textContent = item.author;

    const focusText = item.focus || '';
    const focus = document.createElement('p');
    focus.className = 'collection-focus';
    focus.textContent = focusText;
    focus.hidden = !focusText;

    const order = document.createElement('div');
    order.className = 'collection-order';

    const qr = document.createElement('div');
    qr.className = 'collection-qr';

    const qrImage = document.createElement('img');
    qrImage.src = getQrSource(item.isbn);
    qrImage.alt = `QR-Code zum Bestellen von ${item.title} im Onlineshop`;
    qrImage.width = 420;
    qrImage.height = 420;
    qrImage.decoding = 'sync';
    qrImage.loading = 'eager';
    qrImage.fetchPriority = 'high';
    qrImage.addEventListener('error', () => card.classList.add('is-qr-missing'), { once: true });

    const orderCopy = document.createElement('div');
    orderCopy.className = 'collection-order-copy';

    const orderCue = document.createElement('p');
    orderCue.className = 'collection-order-cue';
    orderCue.textContent = isSingle ? 'Scannen & bestellen' : 'Jetzt scannen & bestellen';

    const availability = document.createElement('p');
    availability.className = 'collection-availability';
    availability.textContent = item.availability?.label || 'Abholung im Laden';

    qr.append(qrImage);
    orderCopy.append(orderCue, availability);
    if (!isSingle) {
      const shopLink = document.createElement('a');
      shopLink.className = 'collection-shop-link';
      shopLink.href = item.shopUrl;
      shopLink.target = '_blank';
      shopLink.rel = 'noopener noreferrer';
      shopLink.textContent = 'Im Shop öffnen';
      orderCopy.append(shopLink);
    }
    order.append(qr, orderCopy);

    cover.append(image);
    details.append(label, title, author, focus);
    content.append(details, order);
    card.append(cover, content);
    grid.append(card);
  });

  scene.append(grid);
  refs.visual.append(scene);
}

function renderVideo(slide) {
  refs.visual.dataset.media = 'video';
  const video = document.createElement('video');
  video.className = 'visual-video';
  video.autoplay = true;
  video.loop = slide.media.loop !== false;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  video.setAttribute('autoplay', '');
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-label', slide.media.alt || slide.title);

  if (video.loop) {
    video.setAttribute('loop', '');
  }

  if (slide.media.poster) {
    video.poster = slide.media.poster;
  }

  const source = document.createElement('source');
  source.src = slide.media.src;
  source.type = getVideoType(slide.media.src);
  video.append(source);
  video.addEventListener('error', () => renderSymbol(slide), { once: true });
  video.addEventListener('canplay', () => video.play().catch(() => {}), { once: true });

  refs.visual.append(video);
  video.play().catch(() => {});
  return video;
}

function renderCommunity(slide) {
  refs.visual.dataset.media = 'community-card';
  const card = document.createElement('div');
  card.className = 'community-panel';

  if (slide.nextEvent) {
    const label = document.createElement('p');
    label.className = 'community-panel__eyebrow';
    label.textContent = slide.nextEvent.eyebrow;

    const day = document.createElement('p');
    day.className = 'community-panel__day';
    day.textContent = slide.nextEvent.day;

    const meta = document.createElement('p');
    meta.className = 'community-panel__meta';
    meta.textContent = slide.nextEvent.meta;

    const divider = document.createElement('div');
    divider.className = 'community-panel__divider';

    const title = document.createElement('p');
    title.className = 'community-panel__title';
    title.textContent = slide.nextEvent.title;

    const topic = document.createElement('p');
    topic.className = 'community-panel__topic';
    topic.textContent = slide.nextEvent.topic;

    const place = document.createElement('p');
    place.className = 'community-panel__place';
    place.textContent = slide.nextEvent.place;

    card.append(label, day, meta, divider, title, topic, place);
  }

  refs.visual.append(card);
}

function renderVisual(slide) {
  refs.visual.replaceChildren();
  refs.visual.textContent = '';
  refs.visual.dataset.media = slide.media?.kind || (slide.type === 'community' ? 'community-card' : 'symbol');
  refs.visual.toggleAttribute('aria-hidden', slide.media?.kind !== 'collection' && slide.type !== 'community');

  if (slide.type === 'community' && slide.nextEvent) {
    renderCommunity(slide);
    return null;
  }

  if (slide.media?.kind === 'image' && slide.media.src) {
    renderImage(slide);
    return null;
  }

  if (slide.media?.kind === 'collection' && slide.media.items?.length) {
    return renderCollection(slide);
  }

  if (slide.media?.kind === 'video' && slide.media.src) {
    return renderVideo(slide);
  }

  if (slide.media?.kind === 'instagram') {
    if (isDirectVideo(slide.media.src)) {
      return renderVideo({ ...slide, media: { ...slide.media, kind: 'video' } });
    }
  }

  renderSymbol(slide);
  return null;
}

function getQrSource(isbn) {
  return `${assetBaseUrl}qr/${encodeURIComponent(isbn)}.svg`;
}

function setOptionalText(ref, value) {
  ref.textContent = value || '';
  ref.hidden = !value;
}

function setClampedText(ref, value) {
  setOptionalText(ref, value);

  if (!value) {
    ref.removeAttribute('title');
    return;
  }

  const fullText = value.trim();
  ref.textContent = fullText;
  ref.removeAttribute('title');

  if (ref.scrollHeight <= ref.clientHeight + 1) {
    return;
  }

  let low = 0;
  let high = fullText.length;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    ref.textContent = `${fullText.slice(0, mid).trimEnd()}...`;

    if (ref.scrollHeight <= ref.clientHeight + 1) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const hardClip = fullText.slice(0, Math.max(0, high)).trimEnd();
  const wordClip = hardClip.replace(/\s+\S*$/, '').trimEnd();
  ref.textContent = `${wordClip || hardClip}...`;
  ref.title = fullText;
}

function getSlideDuration(slide) {
  return slide.durationMs || slideDurationMs;
}

function getVideoDuration(video, fallbackMs) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) {
    return fallbackMs;
  }

  return Math.max(fallbackMs, Math.ceil(video.duration * 1000) + 1200);
}

function scheduleNextSlide(durationMs) {
  window.clearTimeout(advanceTimeoutId);

  if (!isPaused()) {
    advanceTimeoutId = window.setTimeout(nextSlide, durationMs);
  }
}

function updateProgress(index) {
  if (refs.slideProgress) {
    refs.slideProgress.textContent = `${index + 1}/${slides.length}`;
  }

  if (refs.progressFill) {
    refs.progressFill.style.setProperty('--progress', `${((index + 1) / slides.length) * 100}%`);
  }
}

function updatePauseButton() {
  if (!refs.pauseToggle) {
    return;
  }

  const label = manualPaused ? 'Diashow fortsetzen' : 'Diashow pausieren';
  refs.pauseToggle.setAttribute('aria-label', label);
  refs.pauseToggle.title = label;
  refs.pauseToggle.textContent = manualPaused ? '▶' : 'Ⅱ';
}

function getProgressColor(palette, isLight) {
  const channels = palette.map((color) => {
    const normalized = color.replace('#', '');
    return [
      Number.parseInt(normalized.slice(0, 2), 16),
      Number.parseInt(normalized.slice(2, 4), 16),
      Number.parseInt(normalized.slice(4, 6), 16)
    ];
  });
  const average = channels[0].map((value, index) => Math.round((value + channels[1][index]) / 2));
  const complement = average.map((value) => 255 - value);
  const mixTarget = isLight ? 24 : 245;
  const mixAmount = isLight ? 0.34 : 0.22;
  const contrasted = complement.map((value) => Math.round(value * (1 - mixAmount) + mixTarget * mixAmount));

  return `rgb(${contrasted.join(' ')})`;
}

function syncUrlToSlide(index) {
  params.set('slide', String(index + 1));
  params.delete('index');

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
}

function seededValue(seed) {
  const value = Math.sin(seed) * 10000;
  return value - Math.floor(value);
}

let particleAnimationTimerId;

function stopParticleAnimation() {
  if (particleAnimationTimerId) {
    window.clearInterval(particleAnimationTimerId);
    particleAnimationTimerId = undefined;
  }
}

function animateHeatParticles(specs) {
  stopParticleAnimation();

  const animate = () => {
    const seconds = window.performance.now() / 1000;

    specs.forEach((spec) => {
      const rawProgress = (seconds / spec.duration + spec.offset) % 1;
      const easedProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
      const fadeIn = Math.min(rawProgress / 0.16, 1);
      const fadeOut = rawProgress > 0.72 ? Math.max(0, (1 - rawProgress) / 0.28) : 1;
      const opacity = spec.opacity * fadeIn * fadeOut;
      const sway = Math.sin(rawProgress * Math.PI * 2 + spec.wobble) * spec.sway;
      const x = spec.driftX * easedProgress + sway;
      const y = 24 + spec.driftY * easedProgress;
      const scale = 0.45 + easedProgress * 1.05;

      spec.element.style.opacity = opacity.toFixed(3);
      spec.element.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
    });
  };

  animate();
  particleAnimationTimerId = window.setInterval(animate, 50);
}

function renderParticles(slide, index) {
  stopParticleAnimation();
  refs.slide.querySelector('.particles')?.remove();

  if (slide.type === 'poster') {
    return;
  }

  const field = document.createElement('div');
  field.className = 'particles';
  field.setAttribute('aria-hidden', 'true');

  const count = slide.type === 'book' ? 42 : 24;
  const colors = slide.palette;
  const specs = [];

  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement('span');
    const seed = (index + 1) * 97 + i * 17;
    const size = 1.6 + seededValue(seed + 1) * 5.4;
    const driftX = -78 + seededValue(seed + 2) * 156;
    const driftY = -180 - seededValue(seed + 3) * 320;
    const startY = 78 + seededValue(seed + 5) * 32;
    const duration = 6.5 + seededValue(seed + 6) * 8.5;
    const opacity = 0.18 + seededValue(seed + 7) * 0.32;
    const blur = seededValue(seed + 8) * 1.8;
    const offset = seededValue(seed + 9);
    const sway = 8 + seededValue(seed + 10) * 26;
    const wobble = seededValue(seed + 11) * Math.PI * 2;

    particle.style.setProperty('--x', `${seededValue(seed + 4) * 100}%`);
    particle.style.setProperty('--y', `${startY}%`);
    particle.style.setProperty('--size', `${size}px`);
    particle.style.setProperty('--delay', `${offset * duration * -1}s`);
    particle.style.setProperty('--heat-duration', `${duration}s`);
    particle.style.setProperty('--particle-blur', `${blur.toFixed(2)}px`);
    particle.style.setProperty('--particle-color', colors[i % colors.length]);
    field.append(particle);
    specs.push({
      element: particle,
      driftX,
      driftY,
      duration,
      offset,
      opacity,
      sway,
      wobble
    });
  }

  refs.slide.prepend(field);
  if (!reducedMotionQuery.matches) {
    animateHeatParticles(specs);
  }
}

function renderSlide(index) {
  const slide = slides[index];
  const [from, to] = slide.palette;
  const baseDuration = getSlideDuration(slide);
  const isLight = slide.type === 'book' || slide.theme === 'light' || slide.theme === 'poster';

  refs.root.style.setProperty('--accent-from', from);
  refs.root.style.setProperty('--accent-to', to);
  refs.root.style.setProperty('--progress-color', getProgressColor(slide.palette, isLight));
  refs.root.style.setProperty('--text', isLight ? '#20231f' : '#fffaf2');
  refs.root.style.setProperty('--muted', isLight ? 'rgba(32, 35, 31, 0.68)' : 'rgba(255, 250, 242, 0.7)');
  syncUrlToSlide(index);

  refs.slide.dataset.type = slide.type;
  refs.slide.dataset.theme = slide.type === 'book' ? 'book-white' : slide.theme || 'dark';
  refs.slide.dataset.media = slide.media?.kind || 'symbol';
  refs.eyebrow.textContent = slide.eyebrow;
  setOptionalText(refs.kicker, slide.kicker);
  refs.title.textContent = slide.title;
  refs.author.textContent = slide.author;
  setOptionalText(refs.author, slide.author);
  setOptionalText(refs.audience, slide.audience);
  setClampedText(refs.focus, slide.focus);
  refs.slide.querySelector('.community-list')?.remove();
  if (slide.type === 'community' && Array.isArray(slide.communityItems) && slide.communityItems.length) {
    const list = document.createElement('ul');
    list.className = 'community-list';
    slide.communityItems.forEach((entry) => {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = entry.heading;
      const span = document.createElement('span');
      span.textContent = entry.text;
      li.append(strong, span);
      list.append(li);
    });
    refs.note.before(list);
  }
  setOptionalText(refs.note, slide.note);
  updateProgress(index);
  updatePauseButton();
  renderParticles(slide, index);
  const visualResult = renderVisual(slide);

  const mediaElement = visualResult instanceof HTMLVideoElement ? visualResult : null;

  scheduleNextSlide(baseDuration);

  if (mediaElement instanceof HTMLVideoElement) {
    const syncVideoDuration = () => {
      const videoDuration = getVideoDuration(mediaElement, baseDuration);
      scheduleNextSlide(videoDuration);
      mediaElement.play().catch(() => {});
    };

    if (mediaElement.readyState >= 1) {
      syncVideoDuration();
    } else {
      mediaElement.addEventListener('loadedmetadata', syncVideoDuration, { once: true });
    }
  }

  refs.slide.classList.remove('is-active');
  window.requestAnimationFrame(() => refs.slide.classList.add('is-active'));
}

function nextSlide() {
  currentIndex = normalizeIndex(currentIndex + 1);
  renderSlide(currentIndex);
}

function previousSlide() {
  currentIndex = normalizeIndex(currentIndex - 1);
  renderSlide(currentIndex);
}

function setPaused(nextPaused) {
  manualPaused = nextPaused;

  if (manualPaused) {
    params.set('pause', '1');
    window.clearTimeout(advanceTimeoutId);
  } else {
    params.delete('pause');
  }

  updatePauseButton();
  syncUrlToSlide(currentIndex);

  if (!manualPaused) {
    renderCurrentSlide();
  }
}

function togglePaused() {
  setPaused(!manualPaused);
}

function handleKeyboardNavigation(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }

  if (event.key === ' ') {
    event.preventDefault();
    togglePaused();
    return;
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    nextSlide();
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    previousSlide();
  }
}

function handlePointerNavigation(event) {
  if (event.pointerType === 'touch') {
    return;
  }

  const rect = refs.slide.getBoundingClientRect();
  const position = (event.clientX - rect.left) / rect.width;

  if (position <= 0.22) {
    refs.slide.dataset.navHover = 'previous';
    return;
  }

  if (position >= 0.78) {
    refs.slide.dataset.navHover = 'next';
    return;
  }

  delete refs.slide.dataset.navHover;
}

function clearPointerNavigation() {
  delete refs.slide.dataset.navHover;
}

function handleTouchStart(event) {
  if (event.pointerType !== 'touch') {
    return;
  }

  touchStartX = event.clientX;
  touchStartY = event.clientY;
}

function handleTouchEnd(event) {
  if (event.pointerType !== 'touch' || touchStartX === undefined || touchStartY === undefined) {
    return;
  }

  const deltaX = event.clientX - touchStartX;
  const deltaY = event.clientY - touchStartY;
  touchStartX = undefined;
  touchStartY = undefined;

  if (Math.abs(deltaX) < 52 || Math.abs(deltaX) < Math.abs(deltaY) * 1.35) {
    return;
  }

  if (deltaX < 0) {
    nextSlide();
  } else {
    previousSlide();
  }
}

function handleResize() {
  window.clearTimeout(resizeTimeoutId);
  resizeTimeoutId = window.setTimeout(renderCurrentSlide, 140);
}

function bindNavigation() {
  refs.pauseToggle?.addEventListener('click', togglePaused);
  refs.nextSlide?.addEventListener('click', nextSlide);
  refs.previousSlide?.addEventListener('click', previousSlide);
  refs.slide.addEventListener('pointermove', handlePointerNavigation);
  refs.slide.addEventListener('pointerdown', handleTouchStart);
  refs.slide.addEventListener('pointerup', handleTouchEnd);
  refs.slide.addEventListener('pointerleave', clearPointerNavigation);
  window.addEventListener('keydown', handleKeyboardNavigation);
  window.addEventListener('resize', handleResize);
}

function renderCurrentSlide() {
  renderSlide(currentIndex);
}

bindNavigation();
renderCurrentSlide();

document.addEventListener('visibilitychange', () => {
  window.clearTimeout(advanceTimeoutId);

  if (document.visibilityState === 'visible') {
    renderCurrentSlide();
  } else {
    stopParticleAnimation();
  }
});

reducedMotionQuery.addEventListener('change', renderCurrentSlide);
