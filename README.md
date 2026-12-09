# Omkar Jadhav portfolio

Edit projects.json to add a project. The array order controls display order.
Live projects that have an `id`, `slug`, `url` and `theme` also get their own
page at `/projects/<slug>/` and appear in the public API (see below).
Copy an existing entry, update its name, description and HTTPS URL, and set
published to true. To use a screenshot, place it in dist and add image and
imageAlt fields. Unpublished entries are skipped.

Run node build.mjs and deploy the dist directory. The build generates static
HTML from the project list and requires no dependencies.

Edit skills.json to update skills. Set section to "other" for a project
without a public site. Open dist/index.html after building to preview.

## GitHub Pages

Copy this source to a GitHub repository with a main branch. In Settings →
Pages, choose GitHub Actions as the source. Run the Deploy portfolio
workflow from Actions or push to main. Later pushes to main rebuild the
site automatically. For a repository named portfolio under
omkarjadhav4349, the usual URL is https://omkarjadhav4349.github.io/portfolio/.

## Project pages and screenshots

Each live project in projects.json carries: `tagline`, `description` (short),
`about` (long), `highlights`, `tags`, `url`, optional `founderUrl`, and a
`theme` palette (`bg`, `panel`, `ink`, `muted`, `accent`, `onAccent`, `line`,
plus optional `glow` and `art`). Add a `themes` map for named variants, for
example JugaadDocs has `naruto` and `one-piece`; a variant only needs the keys
it changes. Preview a variant with `/projects/jugaaddocs/?theme=naruto`.

To capture screenshots (needs Playwright locally; nothing is added to the
build or CI):

    npm i --no-save playwright && npx playwright install chromium
    node scripts/screenshots.mjs          # or: node scripts/screenshots.mjs cardcost
    node build.mjs

The script visits the pages listed in each project's `shots`, adds a phone view
of the home page, saves JPEGs to dist/img/<slug>/ and fills `images` in
projects.json. Images are shown as a crossfading carousel; with
prefers-reduced-motion it stays still and can be stepped manually.

## Public API

The build writes `dist/api/projects.json`, served at
`https://omkarjadhav4349.github.io/portfolio/api/projects.json`. Set the
`SITE_URL` environment variable when building if the site moves to another
address, so image and page links stay correct.

Show "more from the founder" on another site, leaving out the current project:

    const API = 'https://omkarjadhav4349.github.io/portfolio/api/projects.json';
    const { projects } = await (await fetch(API)).json();
    const others = projects.filter(project => project.id !== 'jugaaddocs');
    // each entry has name, tagline, url, images[], theme and themes{}
    // card.style.setProperty('--accent', project.theme.accent) and so on
