// Screenshots via puppeteer from ~/workspace/phase1-web-foundations/tools
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire('/home/hatch/workspace/phase1-web-foundations/tools/package.json');
const puppeteer = require('puppeteer');
const BASE = process.argv[2] || 'http://127.0.0.1:4182';
const OUT = new URL('../evidence/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [];
async function shot(name, path, width, height, { login } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, isMobile: width < 500, hasTouch: width < 500 });
  if (login) {
    await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.type('#email', login[0]); await page.type('#password', login[1]);
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}),
      page.evaluate(() => document.querySelector('form button[type=submit], form button.btn-primary')?.click())]);
    await page.waitForFunction(() => !!localStorage.getItem('amplivo_token'), { timeout: 30000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));
  }
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => (document.querySelector('h1')?.textContent || '').trim().length > 2, { timeout: 30000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 2200));
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
    title: document.title, h1: document.querySelector('h1')?.textContent?.slice(0, 80) || '',
  }));
  await page.screenshot({ path: `${OUT}${name}.png` });
  const ok = overflow.scrollWidth <= overflow.innerWidth + 1;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name} (${width}px) scrollWidth=${overflow.scrollWidth} innerWidth=${overflow.innerWidth} h1="${overflow.h1}"`);
  await page.close();
}
await shot('home-desktop', '/', 1440, 900);
await shot('home-mobile', '/', 390, 844);
await shot('services-desktop', '/services', 1440, 900);
await shot('work-desktop', '/work', 1440, 900);
await shot('work-detail-desktop', '/work/stylekart-fashion-ecommerce', 1440, 900);
await shot('pricing-mobile', '/pricing', 390, 844);
await shot('contact-quote-desktop', '/contact?type=quote', 1440, 900);
await shot('dashboard-desktop', '/dashboard', 1440, 900, { login: ['demo@amplivo.demo', 'Demo@1234'] });
await shot('admin-desktop', '/admin', 1440, 900, { login: ['admin@amplivo.demo', 'Admin@123'] });
await shot('admin-mobile', '/admin', 390, 844, { login: ['admin@amplivo.demo', 'Admin@123'] });
await browser.close();
console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
