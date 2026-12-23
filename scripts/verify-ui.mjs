import { chromium } from 'playwright';
import fs from 'node:fs';

const outputDir = process.argv[2] || './.verify-output';
const base = 'http://localhost:3001';
const browser = await chromium.launch({ headless: true });
const report = { pages: [], interactions: {}, errors: [] };

async function inspect(path, name, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport });
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const previousBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 500));
    window.scrollTo(0, 0);
    document.documentElement.style.scrollBehavior = previousBehavior;
  });
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => [...document.images].every((image) => image.complete), null, { timeout: 30000 }).catch(() => {});
  const data = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() || '',
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    images: document.images.length,
    pendingImages: [...document.images].filter((image) => !image.complete).length,
    pendingImageSources: [...document.images].filter((image) => !image.complete).map((image) => image.src),
    brokenImages: [...document.images].filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src),
    hiddenMotionBlocks: [...document.querySelectorAll('[data-motion="reveal"]')].filter((element) => {
      const style = getComputedStyle(element);
      return style.visibility === 'hidden' || Number(style.opacity) === 0;
    }).length,
  }));
  await page.screenshot({ path: `${outputDir}/ui-${name}.png`, fullPage: true });
  report.pages.push({ name, path, ...data, consoleErrors, pageErrors });
  if (consoleErrors.length || pageErrors.length) report.errors.push({ name, consoleErrors, pageErrors });
  return page;
}

const home = await inspect('/', 'home-verified');
await home.locator('input[aria-label="Ürün ara"]').fill('Kodak');
await home.waitForTimeout(300);
report.interactions.searchResults = await home.locator('.search-results a').count();
await home.getByRole('button', { name: 'Kategoriler' }).click();
report.interactions.categoryDrawer = await home.locator('.drawer-panel').isVisible();
await home.locator('.drawer-header button').click();
await home.close();

const category = await inspect('/kategori/fotograf-makineleri', 'category-verified');
report.interactions.categoryProducts = await category.locator('.product-card').count();
await category.close();

const categoryPage2 = await inspect('/kategori/fotograf-makineleri?tp=2', 'category-page2-verified');
report.interactions.categoryPage2 = {
  heading: await categoryPage2.locator('h1').textContent(),
  previousButtons: await categoryPage2.getByRole('button', { name: 'Önceki sayfa' }).count(),
  nextButtons: await categoryPage2.getByRole('button', { name: 'Sonraki sayfa' }).count(),
};
await categoryPage2.close();

const product = await inspect('/urun/kodak-fun-saver-flasli-39-poz-tek-kullanimlik-fotograf-makinesi', 'product-verified');
const firstImage = await product.locator('.gallery-main img').getAttribute('src');
await product.locator('.gallery-thumbs button').nth(1).click();
const secondImage = await product.locator('.gallery-main img').getAttribute('src');
report.interactions.galleryChanged = firstImage !== secondImage;
await product.close();

const mobile = await inspect('/', 'home-mobile', { width: 390, height: 844 });
report.interactions.mobileNoHorizontalOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
await mobile.close();

await browser.close();
fs.writeFileSync(`${outputDir}/ui-verification.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
