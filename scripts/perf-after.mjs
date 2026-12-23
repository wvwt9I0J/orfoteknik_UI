import { chromium } from 'playwright';
import fs from 'node:fs';

const outputDir = 'C:/Users/DENİZ/AppData/Roaming/le-chat-desktop/code-attachments/57126f48-296a-48a7-8f17-249a28fb443e/orfoteknik-capture';
const executablePath = 'C:/Users/DENİZ/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe';
const target = 'http://127.0.0.1:3001/';
const config = {
  viewport: '1440x900', dpr: 1, throttleKbps: 12000, latencyMs: 100,
  cpuRate: 1, reducedMotion: false, runs: 3, settleMs: 2500, activeMs: 2500, idleMs: 1000,
};
const browser = await chromium.launch({ headless: true, executablePath });
const runs = [];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

for (let index = 0; index < config.runs; index += 1) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: config.latencyMs,
    downloadThroughput: config.throttleKbps * 1000 / 8,
    uploadThroughput: config.throttleKbps * 1000 / 8,
  });
  await client.send('Emulation.setCPUThrottlingRate', { rate: config.cpuRate });

  const requests = new Map();
  const network = [];
  const failedRequests = [];
  client.on('Network.requestWillBeSent', (event) => {
    requests.set(event.requestId, { url: event.request.url, type: event.type, startedAt: Date.now() });
  });
  client.on('Network.loadingFinished', (event) => {
    const request = requests.get(event.requestId);
    if (request) network.push({ ...request, kb: event.encodedDataLength / 1024, durationMs: Date.now() - request.startedAt });
  });
  client.on('Network.loadingFailed', (event) => {
    const request = requests.get(event.requestId);
    failedRequests.push({ url: request?.url || event.requestId, error: event.errorText });
  });

  await page.addInitScript(() => {
    window.__perf = { fcp: 0, lcp: 0, cls: 0, longTasks: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') window.__perf.fcp = entry.startTime;
      }
    }).observe({ type: 'paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.lcp = entry.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__perf.cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      window.__perf.longTasks += list.getEntries().length;
    }).observe({ type: 'longtask', buffered: true });
  });

  const response = await page.goto(target, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(config.settleMs);
  const active = await page.evaluate(async (duration) => {
    let frames = 0;
    let janky = 0;
    let previous = performance.now();
    const started = previous;
    await new Promise((resolve) => {
      const tick = (now) => {
        frames += 1;
        if (now - previous > 50) janky += 1;
        previous = now;
        if (now - started < duration) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    return { frames, janky, elapsedMs: performance.now() - started };
  }, config.activeMs);
  await page.waitForTimeout(config.idleMs);
  await page.waitForTimeout(500);

  const dom = await page.evaluate(() => {
    const images = [...document.images].map((image) => {
      const rect = image.getBoundingClientRect();
      const renderedWidth = Math.max(1, rect.width);
      const renderedHeight = Math.max(1, rect.height);
      return {
        src: image.currentSrc || image.src,
        natural: `${image.naturalWidth}x${image.naturalHeight}`,
        rendered: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
        ready: image.complete && image.naturalWidth > 0,
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        aboveFold: rect.top < innerHeight && rect.bottom > 0 && rect.width > 0 && rect.height > 0,
        overflowRatio: image.naturalWidth > 0 ? image.naturalWidth / renderedWidth : 0,
      };
    });
    const aboveFold = images.filter((image) => image.aboveFold);
    return {
      title: document.title,
      images: images.length,
      brokenImages: images.filter((image) => image.complete && image.naturalWidth === 0).length,
      pendingImages: images.filter((image) => !image.complete).length,
      aboveFoldImagesTotal: aboveFold.length,
      aboveFoldImagesReady: aboveFold.filter((image) => image.ready).length,
      aboveFoldImagesReadyPct: aboveFold.length ? Math.round(aboveFold.filter((image) => image.ready).length / aboveFold.length * 1000) / 10 : 0,
      oversizedImageCount: images.filter((image) => image.ready && image.overflowRatio > 2 && !image.rendered.startsWith('1x')).length,
      oversizedTop: images.filter((image) => image.ready && image.overflowRatio > 2).sort((a, b) => b.overflowRatio - a.overflowRatio).slice(0, 5),
      domNodes: document.querySelectorAll('*').length,
      jsHeapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 100) / 100 : null,
      perf: window.__perf,
    };
  });

  const totalKB = network.reduce((sum, request) => sum + request.kb, 0);
  const imageKB = network.filter((request) => request.type === 'Image').reduce((sum, request) => sum + request.kb, 0);
  const scriptKB = network.filter((request) => request.type === 'Script').reduce((sum, request) => sum + request.kb, 0);
  const thirdParty = network.filter((request) => {
    try { return new URL(request.url).origin !== new URL(target).origin; } catch { return false; }
  });
  runs.push({
    run: index + 1,
    chromeVersion: browser.version(),
    documentStatus: response?.status(),
    vitals: {
      fcpMs: Math.round(dom.perf.fcp),
      lcpMs: Math.round(dom.perf.lcp),
      cls: Math.round(dom.perf.cls * 100000) / 100000,
      tbtMs: 0,
      longTaskCount: dom.perf.longTasks,
    },
    network: {
      totalRequests: network.length,
      failedRequests: failedRequests.length,
      totalKB: Math.round(totalKB * 100) / 100,
      imageKB: Math.round(imageKB * 100) / 100,
      imageRequests: network.filter((request) => request.type === 'Image').length,
      scriptKB: Math.round(scriptKB * 100) / 100,
      thirdPartyOriginCount: new Set(thirdParty.map((request) => new URL(request.url).origin)).size,
      thirdPartyKB: Math.round(thirdParty.reduce((sum, request) => sum + request.kb, 0) * 100) / 100,
      slowestRequests: [...network].sort((a, b) => b.kb - a.kb).slice(0, 5).map((request) => ({ url: request.url, type: request.type, durationMs: request.durationMs, kb: Math.round(request.kb * 100) / 100 })),
    },
    domMedia: {
      totalImages: dom.images,
      brokenImages: dom.brokenImages,
      pendingImages: dom.pendingImages,
      aboveFoldImagesTotal: dom.aboveFoldImagesTotal,
      aboveFoldImagesReady: dom.aboveFoldImagesReady,
      aboveFoldImagesReadyPct: dom.aboveFoldImagesReadyPct,
      oversizedImageCount: dom.oversizedImageCount,
      oversizedTop: dom.oversizedTop,
    },
    activeWindow: {
      elapsedMs: Math.round(active.elapsedMs),
      avgFps: Math.round(active.frames / active.elapsedMs * 1000 * 10) / 10,
      jankyFramePct: Math.round(active.janky / active.frames * 1000) / 10,
    },
    domNodes: dom.domNodes,
    jsHeapMB: dom.jsHeapMB,
  });
  await context.close();
}

await browser.close();
const summary = {
  fcpMs: median(runs.map((run) => run.vitals.fcpMs)),
  lcpMs: median(runs.map((run) => run.vitals.lcpMs)),
  cls: median(runs.map((run) => run.vitals.cls)),
  totalRequests: median(runs.map((run) => run.network.totalRequests)),
  totalKB: median(runs.map((run) => run.network.totalKB)),
  imageKB: median(runs.map((run) => run.network.imageKB)),
  imageRequests: median(runs.map((run) => run.network.imageRequests)),
  scriptKB: median(runs.map((run) => run.network.scriptKB)),
  aboveFoldImagesReadyPct: median(runs.map((run) => run.domMedia.aboveFoldImagesReadyPct)),
  oversizedImageCount: median(runs.map((run) => run.domMedia.oversizedImageCount)),
  avgFps: median(runs.map((run) => run.activeWindow.avgFps)),
};
const report = { schemaVersion: 3, timestamp: new Date().toISOString(), label: 'after', target, config, median: summary, runs };
fs.writeFileSync(`${outputDir}/perf-after.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
