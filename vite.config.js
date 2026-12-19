import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Where the site will be published. Share images need the full address, because the apps that
// show them do not know which page they came from. 404.html uses it too.
const SITE = 'https://workwithpratul-collab.github.io/enamel-house/';

const shareTags = (html, path) => {
  const name = path.split('/').pop().replace('.html', '');
  const title = html.match(/<title>([^<]+)<\/title>/)[1].trim();
  const description = html.match(/name="description"\s+content="([^"]+)"/)[1];
  const image = `${SITE}images/share/${name}.jpg`;
  const meta = (key, value, kind = 'property') => `<meta ${kind}="${key}" content="${value}" />`;
  return [
    meta('og:type', 'website'),
    meta('og:site_name', 'Enamel House'),
    meta('og:locale', 'en_IN'),
    meta('og:url', `${SITE}${name === 'index' ? '' : `${name}.html`}`),
    meta('og:title', title),
    meta('og:description', description),
    meta('og:image', image),
    meta('og:image:type', 'image/jpeg'),
    meta('og:image:width', 1200),
    meta('og:image:height', 630),
    meta('og:image:alt', `The first screen of this page: ${title}`),
    meta('twitter:card', 'summary_large_image', 'name'),
    meta('twitter:title', title, 'name'),
    meta('twitter:description', description, 'name'),
    meta('twitter:image', image, 'name'),
  ].join('\n    ');
};

// Every page shares its head, header, footer and booking: <!-- include header -->
// is replaced by partials/header.html.
const partials = {
  name: 'partials',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) =>
      html
        .replace(/<!-- include (\w+) -->/g, (_, name) =>
          readFileSync(new URL(`./partials/${name}.html`, import.meta.url), 'utf8').trim(),
        )
        .replace('<!-- share tags -->', () => shareTags(html, path))
        .replaceAll('%SITE%', SITE),
  },
};

const pages = ['index', 'implants', 'teeth-alignment', 'root-canal', 'how-it-works', '404'];

export default defineConfig({
  base: './',
  plugins: [partials],
  build: { rollupOptions: { input: pages.map((name) => `${name}.html`) } },
});
