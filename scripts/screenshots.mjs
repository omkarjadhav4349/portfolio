// Dev-only helper (not used by the build or CI).
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/screenshots.mjs            # every project
//   node scripts/screenshots.mjs cardcost   # just one slug
// For each project it captures the pages listed in "shots" (1280x800) plus a
// 390x844 phone view of the home page, saves them to dist/img/<slug>/ and
// rewrites the "images" list in projects.json. Then run: node build.mjs
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const only = new Set(process.argv.slice(2));
const projects = JSON.parse(await readFile('projects.json', 'utf8'));
const browser = await chromium.launch();

const capture = async (context, url, file, quality) => {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: file, type: 'jpeg', quality });
  await page.close();
};

for (const project of projects) {
  if (!project.slug || !project.shots?.length || (only.size && !only.has(project.slug))) continue;
  const dir = `dist/img/${project.slug}`;
  await mkdir(dir, { recursive: true });
  const base = new URL(project.url);
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const images = [];
  for (const shot of project.shots) {
    await capture(desktop, new URL(shot.path, base).href, `${dir}/${shot.name}.jpg`, 80);
    images.push({ src: `img/${project.slug}/${shot.name}.jpg`, alt: shot.alt, width: 1280, height: 800 });
  }
  await capture(phone, base.href, `${dir}/home-mobile.jpg`, 78);
  images.push({ src: `img/${project.slug}/home-mobile.jpg`, alt: `${project.name} home page on a phone`, width: 390, height: 844 });
  await desktop.close();
  await phone.close();
  project.images = images;
  console.log(`${project.name}: ${images.length} images`);
}

await browser.close();
await writeFile('projects.json', JSON.stringify(projects, null, 2) + '\n');
