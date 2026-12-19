import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

// The site is published in a sub-folder, so these can break without anyone seeing it here.
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const head = read('partials/head.html');

test('every page has its own title, description and share image, and stays out of search', () => {
  const seen = new Set();
  for (const page of pages) {
    const html = read(page).replace('<!-- include head -->', head);
    const title = html.match(/<title>([^<]+)</)?.[1];
    const description = html.match(/name="description"\s+content="([^"]+)"/)?.[1];
    assert.ok(title && description, page);
    assert.ok(!seen.has(title) && !seen.has(description), `${page} repeats another page`);
    seen.add(title).add(description);
    assert.match(html, /name="robots" content="noindex"/, page);
    assert.match(html, /<!-- share tags -->/, page);
    const image = new URL(`public/images/share/${page.replace('.html', '.jpg')}`, root);
    assert.ok(existsSync(image) && statSync(image).size < 150 * 1024, `${page} share image`);
  }
});

test('nothing starts at the top of the domain', () => {
  const source = readdirSync(new URL('src/', root)).map((f) => `src/${f}`);
  const partials = readdirSync(new URL('partials/', root)).map((f) => `partials/${f}`);
  for (const file of [...pages, ...partials, ...source]) {
    const found = read(file).match(/(?:(?:href|src|srcset|action)=["']|url\(["']?|(?:fetch|import|assign)\(["'`])\/(?!\/)[^"')]*/g);
    assert.equal(found, null, `${file}: ${found}`);
  }
  assert.match(read('vite.config.js'), /base: '\.\/'/);
});

test('the dental commission note stays beside the testimonials switch', () => {
  assert.match(read('src/config.js'), /National Dental Commission[\s\S]{0,400}showTestimonials/);
});

test('the focus ring takes its colour from the surface, not from the button text', () => {
  assert.match(read('src/style.css'), /:focus-visible \{\n\s+outline: 3px solid var\(--ring\)/);
});
