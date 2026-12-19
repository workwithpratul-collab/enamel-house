import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Every page shares its head, header, footer and booking: <!-- include header -->
// is replaced by partials/header.html.
const partials = {
  name: 'partials',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<!-- include (\w+) -->/g, (_, name) =>
        readFileSync(new URL(`./partials/${name}.html`, import.meta.url), 'utf8').trim(),
      ),
  },
};

const pages = ['index', 'implants', 'teeth-alignment', 'root-canal', 'how-it-works', '404'];

export default defineConfig({
  base: './',
  plugins: [partials],
  build: { rollupOptions: { input: pages.map((name) => `${name}.html`) } },
});
