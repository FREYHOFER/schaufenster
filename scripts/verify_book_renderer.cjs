#!/usr/bin/env node

const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');

async function main() {
  const explicitBaseUrl = process.argv[2];
  const baseUrls = explicitBaseUrl ? [explicitBaseUrl] : getDefaultBaseUrls();
  const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });

  try {
    const attempts = [];

    for (const baseUrl of baseUrls) {
      try {
        const results = await inspectBaseUrl(browser, baseUrl);
        const failed = results.some(hasFailedResult);
        const payload = { baseUrl, results };
        if (attempts.length) payload.attempts = attempts;
        process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
        if (failed) process.exitCode = 1;
        return;
      } catch (error) {
        attempts.push({ baseUrl, error: error.message });
        if (explicitBaseUrl) throw error;
      }
    }

    process.stdout.write(`${JSON.stringify({ attempts }, null, 2)}\n`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

function getDefaultBaseUrls() {
  const urls = [];
  const add = (url) => {
    if (!urls.includes(url)) urls.push(url);
  };

  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) {
        add(`http://${address.address}:4173/schaufenster`);
      }
    }
  }

  add('http://localhost:4173/schaufenster');
  add('http://127.0.0.1:4173/schaufenster');
  return urls;
}

async function inspectBaseUrl(browser, baseUrl) {
  const results = [];
  const { slides } = await import(pathToFileURL(path.join(process.cwd(), 'src', 'slides.js')).href);
  const collectionTargets = slides
    .map((slide, index) => ({ slide, slideNumber: index + 1 }))
    .filter(({ slide }) => slide.type === 'collection')
    .map(({ slide, slideNumber }) => ({
      slideNumber,
      collectionSlug: `${slugify(slide.title)}-${slideNumber}`
    }));
  const representativeTargets = collectionTargets.filter((_, index) => index < 4);

  for (const target of [
    { label: 'fire-tv-1080p', viewport: { width: 1920, height: 1080 }, requiresSingleBookLayout: true },
    { label: 'desktop', viewport: { width: 1600, height: 1000 } },
    { label: 'mobile', viewport: { width: 390, height: 844 } },
  ]) {
    const targets = target.requiresSingleBookLayout ? collectionTargets : representativeTargets;

    for (const collection of targets) {
      results.push(await inspectCollectionViewport(
        browser,
        baseUrl,
        target,
        collection.slideNumber,
        collection.collectionSlug
      ));
    }
  }

  return results;
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'collection';
}

function hasFailedResult(result) {
  if (result.kind === 'collection') {
    return (
      !result.hasContent
      || result.errorOverlay
      || !result.hasCollectionGrid
      || !result.foregroundCardsVisible
      || (result.requiresSingleBookLayout && (
        !result.hasExactlyOneVisibleCard
        || !result.visibleCardsHaveQrCodes
        || !result.qrCodesUseSvgUrls
        || !result.qrCodesLargeEnough
        || !result.qrCodesInViewport
      ))
      || !result.hasParticles
      || result.has3dRenderer
      || result.errors.length
      || result.failedResources.length
    );
  }

}

function makeSlideUrl(baseUrl, slideNumber) {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = new URL(normalized);
  url.searchParams.set('slide', String(slideNumber));
  url.searchParams.set('pause', '1');
  return url.toString();
}

async function inspectCollectionViewport(browser, baseUrl, target, slideNumber, collectionSlug) {
  const errors = [];
  const failedResources = [];
  const page = await browser.newPage({ viewport: target.viewport, deviceScaleFactor: 1 });

  try {
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400) failedResources.push(`${response.status()} ${response.url()}`);
    });

    await page.goto(makeSlideUrl(baseUrl, slideNumber), { waitUntil: 'load', timeout: 30000 });
    await page.waitForFunction(() => {
      return Array.from(document.querySelectorAll('.collection-cover img')).every((image) => (
        image.complete && image.naturalWidth > 100 && image.naturalHeight > 100
      ));
    }, null, { timeout: 30000 });
    await page.waitForFunction((requiresSingleBookLayout) => {
      const isVisible = (card) => {
        const rect = card.getBoundingClientRect();
        const styles = window.getComputedStyle(card);
        return (
          rect.width > 100
          && rect.height > 140
          && Number(styles.opacity) > 0.85
          && styles.display !== 'none'
          && styles.visibility !== 'hidden'
          && rect.right > 0
          && rect.bottom > 0
          && rect.left < window.innerWidth
          && rect.top < window.innerHeight
        );
      };
      const foregroundCards = Array.from(document.querySelectorAll('.collection-card'));
      const visibleForegroundCards = foregroundCards.filter(isVisible);

      if (!visibleForegroundCards.length) return false;
      if (!requiresSingleBookLayout) return true;
      if (visibleForegroundCards.length !== 1) return false;

      return visibleForegroundCards.every((card) => {
        const qr = card.querySelector('.collection-qr img');
        if (!qr || !qr.complete || qr.naturalWidth <= 0 || qr.naturalHeight <= 0) return false;

        const rect = qr.getBoundingClientRect();
        const styles = window.getComputedStyle(qr);
        return (
          Number(styles.opacity) > 0.85
          && styles.display !== 'none'
          && styles.visibility !== 'hidden'
          && rect.width >= 260
          && rect.height >= 260
          && rect.left >= 0
          && rect.top >= 0
          && rect.right <= window.innerWidth
          && rect.bottom <= window.innerHeight
        );
      });
    }, target.requiresSingleBookLayout === true, { timeout: 30000 });
    await page.waitForTimeout(200);

    const screenshot = path.join(os.tmpdir(), `schaufenster-collection-${collectionSlug}-${target.label}.png`);
    const result = await page.evaluate((requiresSingleBookLayout) => {
      const slide = document.querySelector('#slide');
      const visual = document.querySelector('#visual');
      const foregroundTitles = Array.from(document.querySelectorAll('.collection-details h2'))
        .map((node) => node.textContent.trim())
        .filter(Boolean);
      const foregroundCards = Array.from(document.querySelectorAll('.collection-card'));
      const isVisible = (card) => {
        const rect = card.getBoundingClientRect();
        const styles = window.getComputedStyle(card);
        return (
          rect.width > 100
          && rect.height > 140
          && Number(styles.opacity) > 0.85
          && styles.display !== 'none'
          && styles.visibility !== 'hidden'
          && rect.right > 0
          && rect.bottom > 0
          && rect.left < window.innerWidth
          && rect.top < window.innerHeight
        );
      };
      const visibleForegroundCards = foregroundCards.filter(isVisible);
      const qrCodes = visibleForegroundCards.map((card) => {
        const image = card.querySelector('.collection-qr img');
        if (!image) return { missing: true };

        const rect = image.getBoundingClientRect();
        const styles = window.getComputedStyle(image);
        const src = image.currentSrc || image.getAttribute('src') || '';
        const pathname = src ? new URL(src, window.location.href).pathname : '';

        return {
          src,
          isSvg: /\.svg$/i.test(pathname),
          loaded: image.complete && image.naturalWidth > 0 && image.naturalHeight > 0,
          visible: Number(styles.opacity) > 0.85 && styles.display !== 'none' && styles.visibility !== 'hidden',
          renderedWidth: rect.width,
          renderedHeight: rect.height,
          fullyInViewport: rect.left >= 0
            && rect.top >= 0
            && rect.right <= window.innerWidth
            && rect.bottom <= window.innerHeight,
        };
      });
      const qrSources = qrCodes.map((qr) => qr.src).filter(Boolean);

      return {
        title: document.querySelector('#title')?.textContent || '',
        hasContent: document.body.innerText.trim().length > 0,
        errorOverlay: document.querySelectorAll('.vite-error-overlay, #webpack-dev-server-client-overlay').length,
        visualMedia: visual?.dataset.media || null,
        slideType: slide?.dataset.type || null,
        slideTheme: slide?.dataset.theme || null,
        requiresSingleBookLayout,
        hasCollectionGrid: !!document.querySelector('.collection-grid'),
        foregroundCardCount: foregroundCards.length,
        visibleForegroundCardCount: visibleForegroundCards.length,
        foregroundCardsVisible: visibleForegroundCards.length > 0,
        hasExactlyOneVisibleCard: visibleForegroundCards.length === 1,
        visibleCardsHaveQrCodes: qrCodes.length === visibleForegroundCards.length
          && qrCodes.every((qr) => qr.loaded && qr.visible),
        qrCodesUseSvgUrls: qrCodes.length === 1
          && qrCodes.every((qr) => qr.isSvg),
        qrCodesLargeEnough: qrCodes.length === 1
          && qrCodes.every((qr) => qr.renderedWidth >= 260 && qr.renderedHeight >= 260),
        qrCodesInViewport: qrCodes.length === 1 && qrCodes.every((qr) => qr.fullyInViewport),
        foregroundTitles,
        qrCodes,
        hasParticles: !!document.querySelector('.particles'),
        has3dRenderer: !!document.querySelector('.book-renderer-shell, .book-3d-canvas, canvas.book-3d-canvas'),
      };
    }, target.requiresSingleBookLayout === true);

    await page.screenshot({ path: screenshot, fullPage: true });

    return {
      kind: 'collection',
      collectionSlug,
      slideNumber,
      label: target.label,
      viewport: target.viewport,
      ...result,
      errors,
      failedResources,
      screenshot,
    };
  } finally {
    await page.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
